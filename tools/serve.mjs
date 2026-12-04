import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createAssistant } from './assistant.mjs';
import { guideFiles } from './release-inputs.mjs';
import { capturePublicSite } from './migration-capture.mjs';
import { prepareReferenceRebuild, resumeReferenceRebuild } from './reference-rebuild.mjs';
import { createReferenceReviewSessions } from './reference-review-sessions.mjs';
import { prepareReferenceSourceSnapshots, referenceSourceDocument } from './reference-source-snapshot.mjs';
import { CaptureError, normalizePublicUrl } from './public-capture.mjs';
import { runtimeConfig, turnstileAction } from './runtime-config.mjs';

const { env, local, container, publicSiteImport, legacySiteCapture, referenceFixtureCopy, port, parsedOrigin, sitekey, secret,
  fixture: localFixture, alternateHost, summary, fatal } = runtimeConfig();
if (fatal.length) throw new Error(fatal.join('. '));
const hostedCandidate = new URL(import.meta.url).searchParams.get('profile') === 'hosted-reference'
  ? (await import('./reference-renderer/candidate-profile.mjs')).createHostedReferenceCandidate()
  : null;
const fixture = localFixture || Boolean(hostedCandidate);
const assistant = createAssistant({ local: local && !container, publicSiteImport, hostedReference: Boolean(hostedCandidate), env });
const referenceReviews = createReferenceReviewSessions();
const origin = parsedOrigin?.origin || '';
const disposableReferenceCopy = Boolean(hostedCandidate) || referenceFixtureCopy;
const referenceFixture = disposableReferenceCopy ? await import('./reference-import-fixture.mjs') : undefined;
const referenceFixturePreview = disposableReferenceCopy ? await import('./reference-import-fixture-preview.mjs') : undefined;
const referenceRenderer = hostedCandidate?.render ?? (publicSiteImport
  ? (await import('./reference-renderer/local-transport.mjs')).createLocalReferenceRenderer({
    root: fileURLToPath(new URL('../', import.meta.url)),
  }) : undefined);

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const bakery = join(root, 'bakery');
const editor = join(root, 'portfolio-demo');
const product = join(root, 'product');
const receipt = JSON.parse(await readFile(join(root, 'release.json')));
const demoPath = '/demo';
const samplePath = demoPath + '/sample';
const legacyDemoPath = '/editor';
const legacySamplePath = '/bakery';
const faviconPath = '/favicon.png';
const resourcePrefix = `${demoPath}/releases/${receipt.release}/`;
const blueprintPaths = new Map([
  ['bakery', resourcePrefix + 'blueprint.json'],
  ['scratch', resourcePrefix + 'scratch-blueprint.json'],
]);
const secureAdmission = parsedOrigin?.protocol === 'https:';
const admissionCookie = secureAdmission ? '__Secure-bagged-admission' : 'bagged-admission';
const startPath = demoPath + '/start';
const officialPlayground = 'https://playground.wordpress.net';
const wordpressSandbox = 'https://wpsandbox.wordpress.net';
const verification = 'https://challenges.cloudflare.com';
const maxLiveChecks = 8;
let liveChecks = 0;
const resourceOrigins = new Set([officialPlayground, wordpressSandbox]);
const routeFiles = new Map(receipt.routes.map(route => [route, route === '/404.html'
  ? '404.html' : route.slice(1) + 'index.html']));
const guideAssets = new Set(guideFiles.filter(file => file !== 'index.html'));
const canonicalSamplePage = path => routeFiles.has(path + '/') ? path + '/' : routeFiles.has(path) ? path : null;
const bakeryAssetPath = /^\/wp-(?:content|includes)\//;
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.eot': 'application/vnd.ms-fontobject',
  '.json': 'application/json; charset=utf-8', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8',
};
const baseCsp = "default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'";
const bakeryCsp = baseCsp + "; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'";
const guideCsp = baseCsp + `; img-src 'self' data:; style-src 'self'; script-src 'self' ${verification}; font-src 'self'; connect-src 'self' ${verification}; frame-src ${officialPlayground} ${wordpressSandbox} ${verification}`;
const renderGuide = html => html
  .replace('__BAGGED_TURNSTILE_FIXTURE__', fixture ? 'yes' : 'no')
  .replace('__BAGGED_REFERENCE_FIXTURE_COPY__', disposableReferenceCopy ? 'yes' : 'no')
  .replace('__BAGGED_HOSTED_REFERENCE_CANDIDATE__', hostedCandidate ? 'yes' : 'no')
  .replace('__BAGGED_SITEKEY__', fixture || summary.problems.length ? '' : sitekey);
const frontendWatch = local && !container && process.argv.includes('--watch-frontend')
  ? (await import('./frontend-watch.mjs')).watchFrontend(origin, renderGuide) : null;
const productCsp = baseCsp + "; img-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; media-src 'self'"
  + (frontendWatch ? "; connect-src 'self'" : '');
const fileGroups = { bakery, 'portfolio-demo': editor, product };
const guideHtml = renderGuide(await readFile(join(editor, 'index.html'), 'utf8'));
const blueprintTemplates = new Map(await Promise.all([...blueprintPaths.values()].map(async path =>
  [path, await readFile(join(editor, path.slice(demoPath.length + 1)), 'utf8')])));

function within(path, prefix) {
  return path === prefix || path.startsWith(prefix + '/');
}

function resourceCors(request, response) {
  response.setHeader('Vary', 'Origin');
  if (resourceOrigins.has(request.headers.origin)) {
    response.setHeader('Access-Control-Allow-Origin', request.headers.origin);
  }
}

function respond(response, status, body, type = 'text/plain; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body) });
  response.end(body);
}

function json(response, status, data) {
  return respond(response, status, JSON.stringify(data), contentTypes['.json']);
}

async function bounded(readable, bound) {
  const result = [];
  let length = 0;
  for await (const chunk of readable.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > bound) {
      readable.resume();
      return null;
    }
    result.push(chunk);
  }
  return Buffer.concat(result, length).toString('utf8');
}

async function validateToken(token, disconnected) {
  if (fixture) return token === 'bagged-local-test' ? 'verified' : 'rejected_proof';
  const timeout = AbortSignal.timeout(4500);
  const signal = AbortSignal.any([timeout, disconnected]);
  try {
    const result = await fetch(verification + '/turnstile/v0/siteverify', {
      method: 'POST', redirect: 'error', signal, body: new URLSearchParams({ secret, response: token }),
    });
    if (!result.ok || !result.body) return 'provider_unavailable';
    const raw = await bounded(Readable.fromWeb(result.body), 8192);
    if (raw === null) return 'provider_unavailable';
    const data = JSON.parse(raw);
    if (typeof data?.success !== 'boolean') return 'provider_unavailable';
    if (!data.success) {
      const codes = Array.isArray(data['error-codes']) ? data['error-codes'] : [];
      if (codes.includes('invalid-input-secret') || codes.includes('missing-input-secret')) return 'provider_configuration';
      if (codes.includes('internal-error')) return 'provider_unavailable';
      return codes.includes('timeout-or-duplicate') ? 'expired_or_duplicate' : 'rejected_proof';
    }
    if (data.hostname !== parsedOrigin.hostname) return 'hostname_mismatch';
    return data.action === turnstileAction ? 'verified' : 'action_mismatch';
  } catch {
    return timeout.aborted ? 'provider_timeout' : 'provider_unavailable';
  }
}

function recordLocalVerification(outcome) {
  if (local && !fixture) console.info(`[bagged] Turnstile ${outcome} (${parsedOrigin?.hostname ?? 'unconfigured'}, ${turnstileAction})`);
}

async function verifyStart(request, response, subject) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { error: 'method' });
  }
  if (!origin) return json(response, 503, { error: 'verification_config' });
  if (request.headers.origin !== origin) {
    recordLocalVerification('wrong_origin');
    return json(response, 403, { error: 'origin' });
  }
  const type = request.headers['content-type']?.split(';', 1)[0].trim();
  if (type !== 'application/json') return json(response, 415, { error: 'content_type' });
  if (Number(request.headers['content-length']) > 3072) return json(response, 413, { error: 'size' });
  const raw = await bounded(request, 3072);
  if (raw === null) return json(response, 413, { error: 'size' });
  let data;
  try { data = JSON.parse(raw); } catch { return json(response, 400, { error: 'request' }); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return json(response, 400, { error: 'request' });
  if (Object.hasOwn(data, 'token') && (typeof data.token !== 'string' || !data.token.trim() || data.token.length > 2048)) {
    return json(response, 400, { error: 'proof' });
  }
  const starter = data.starter === undefined ? 'bakery' : data.starter;
  const blueprint = blueprintPaths.get(starter);
  if (!blueprint) return json(response, 400, { error: 'starter' });
  if (!hostedCandidate && summary.problems.length) {
    recordLocalVerification('configuration_incomplete');
    return json(response, 503, { error: 'verification_config' });
  }
  const cookiePrefix = admissionCookie + '=';
  const cookie = request.headers.cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(cookiePrefix));
  const admission = cookie?.slice(cookiePrefix.length);
  let access = assistant.resume(admission, subject);
  if (data.token) {
    if (!fixture && liveChecks >= maxLiveChecks) {
      response.setHeader('Retry-After', '2');
      return json(response, 503, { error: 'unavailable' });
    }
    if (!fixture) ++liveChecks;
    const disconnected = new AbortController();
    const abortVerification = () => disconnected.abort();
    response.once('close', abortVerification);
    let outcome;
    try {
      outcome = await validateToken(data.token, disconnected.signal);
    } finally {
      response.off('close', abortVerification);
      if (!fixture) --liveChecks;
    }
    if (response.destroyed) return;
    recordLocalVerification(outcome);
    if (outcome === 'provider_configuration') return json(response, 503, { error: 'verification_config' });
    if (outcome === 'provider_unavailable' || outcome === 'provider_timeout') return json(response, 503, { error: 'unavailable' });
    if (outcome !== 'verified') return json(response, 403, { error: 'verification' });
    access = assistant.resume(admission, subject);
    if (!access) {
      const grant = assistant.grant(subject);
      const flags = `Path=${startPath}; HttpOnly; SameSite=Strict; Expires=${new Date(grant.expires).toUTCString()}`;
      response.setHeader('Set-Cookie', `${cookiePrefix}${grant.admission}; ${flags}${secureAdmission ? '; Secure' : ''}`);
      access = grant.access;
    }
  }
  if (!access) return json(response, 428, { error: 'proof_required' });
  if (!data.token) recordLocalVerification('reused');
  const fallback = new URL(officialPlayground);
  fallback.searchParams.set('storage', 'temp');
  fallback.searchParams.set('can-save', 'no');
  fallback.searchParams.set('blueprint-url', origin + blueprint);
  return json(response, 200, {
    blueprint, client: resourcePrefix + 'client/index.js', ...(!hostedCandidate && { fallback: fallback.href }), assistant: access,
  });
}

async function workspaceAction(request, response, maxBody, handler, { stream = false } = {}) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { error: 'method' });
  }
  if (!origin || request.headers.origin !== origin) return json(response, 403, { error: 'origin' });
  if (request.headers['content-type']?.split(';', 1)[0].trim() !== 'application/json') {
    return json(response, 415, { error: 'content_type' });
  }
  if (Number(request.headers['content-length']) > maxBody) return json(response, 413, { error: 'size' });
  const raw = await bounded(request, maxBody);
  if (raw === null) return json(response, 413, { error: 'size' });
  let data;
  try { data = JSON.parse(raw); } catch { return json(response, 400, { error: 'request' }); }
  const abort = new AbortController();
  const disconnected = () => { if (!response.writableEnded) abort.abort(); };
  response.once('close', disconnected);
  let streaming = false;
  function progress(event) {
    if (abort.signal.aborted) return;
    if (!streaming) {
      response.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8' });
      streaming = true;
    }
    response.write(JSON.stringify({ type: 'progress', ...event }) + '\n');
  }
  try {
    const { status, ...result } = await handler(data, abort.signal, stream ? progress : undefined);
    if (abort.signal.aborted) return;
    if (streaming) return response.end(JSON.stringify({ type: status === 200 ? 'result' : 'error', ...result }) + '\n');
    return json(response, status, result);
  } finally {
    response.off('close', disconnected);
  }
}

async function captureSite(data, signal) {
  let url;
  try { url = normalizePublicUrl(data?.url); } catch { return { status: 400, error: 'url' }; }
  return assistant.capture(data?.token, async () => {
    try {
      return { status: 200, capture: await capturePublicSite(url.href, signal) };
    } catch (error) {
      return { status: 422, error: error instanceof CaptureError ? error.message : 'network' };
    }
  });
}

async function referenceImport(data, signal, report, subject) {
  if (data?.continuation !== undefined) {
    if (typeof data.continuation !== 'string' || !/^[\w-]{24}$/.test(data.continuation)) return { status: 400, error: 'continuation' };
    return assistant.capture(data.token, async () => {
      const entry = referenceReviews.take(data.token, data.continuation);
      if (!entry) return { status: 410, error: 'continuation' };
      try {
        return { status: 200, review: await resumeReferenceRebuild(entry.capability, { signal, report, fetchPage: entry.fetchPage }) };
      } catch (error) {
        return { status: 422, error: error instanceof CaptureError ? error.message : 'network' };
      }
    }, subject);
  }
  let url;
  try { url = normalizePublicUrl(data?.url); } catch { return { status: 400, error: 'url' }; }
  if (!['migration', 'inspiration'].includes(data.purpose)) return { status: 400, error: 'purpose' };
  if (hostedCandidate && !hostedCandidate.allowsSource(url)) return { status: 400, error: 'fixture-source' };
  return assistant.capture(data.token, async () => {
    try {
      let checkpoint;
      const fetchPage = url.origin === referenceFixture?.referenceImportFixtureOrigin ? referenceFixture.fetchReferenceImportFixture : undefined;
      const review = await prepareReferenceRebuild(url.href, { purpose: data.purpose, signal, report, env,
        fetchPage, onContinuation: result => { checkpoint = result; },
        render: referenceRenderer, provider: env.AI_PROVIDER || env.BAGGED_AI_PROVIDER || (local ? 'codex' : 'openai'), local });
      if (checkpoint) {
        const handle = referenceReviews.add(data.token, { ...checkpoint, fetchPage });
        review.continuation = handle ? { ...review.continuation, handle } : {
          status: 'unavailable', remaining: review.continuation.remaining, reason: 'capacity',
        };
      }
      return { status: 200, review };
    } catch (error) {
      return { status: 422, error: error instanceof CaptureError ? error.message : 'network' };
    }
  }, subject);
}

async function renderFixtureSourceReplay(path) {
  const { fetchReferenceImportFixture: fetchPage, referenceImportFixtureOrigin } = referenceFixture;
  const url = new URL(path, referenceImportFixtureOrigin);
  if (url.origin !== referenceImportFixtureOrigin) return null;
  const { bytes } = await fetchPage(url.href, { accept: 'text/html' });
  const route = { id: 'fixture-source', url: url.href, html: bytes.toString('utf8') };
  const snapshots = await prepareReferenceSourceSnapshots([route], { fetchPage, signal: AbortSignal.timeout(7_000) });
  const snapshot = snapshots.get(route.id);
  return snapshot ? referenceSourceDocument(snapshot) : null;
}

function securityHeaders(response, scope) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.setHeader('Content-Security-Policy', scope === 'editor' ? guideCsp : scope === 'product' ? productCsp : bakeryCsp);
  response.setHeader('Cache-Control', hostedCandidate ? 'private, no-store' : 'no-cache');
  if (parsedOrigin?.protocol === 'https:' && process.env.K_SERVICE) {
    response.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  if (scope === 'editor') response.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function mediaRange(range, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end ? { start, end } : null;
}

async function sendFile(request, response, group, key, status = 200) {
  const receiptKey = `${group}/${key}`;
  if (!Object.hasOwn(receipt.files, receiptKey)) return false;
  const asset = receipt.files[receiptKey];
  if (!asset) return false;
  const file = join(fileGroups[group], key);
  const information = await stat(file);
  const headers = {
    'Content-Type': contentTypes[extname(file)] || 'application/octet-stream',
    'Content-Length': information.size,
    ETag: `"${asset.sha256}"`,
  };
  if (request.headers['if-none-match'] === headers.ETag && status === 200) {
    response.writeHead(304, { ETag: headers.ETag }).end();
    return true;
  }
  let range;
  if (headers['Content-Type'] === 'video/mp4' && status === 200) {
    headers['Accept-Ranges'] = 'bytes';
    if (request.method === 'GET' && request.headers.range &&
        (!request.headers['if-range'] || request.headers['if-range'] === headers.ETag)) {
      range = mediaRange(request.headers.range, information.size);
      if (!range) {
        response.writeHead(416, { 'Content-Range': `bytes */${information.size}` }).end();
        return true;
      }
      headers['Content-Length'] = range.end - range.start + 1;
      headers['Content-Range'] = `bytes ${range.start}-${range.end}/${information.size}`;
    }
  }
  response.writeHead(range ? 206 : status, headers);
  if (request.method === 'HEAD') response.end();
  else await pipeline(createReadStream(file, range), response);
  return true;
}

export async function handleBaggedRequest(request, response) {
  response.on('error', () => {});
  try {
    const identity = hostedCandidate ? await hostedCandidate.authenticate(request.headers) : null;
    if (hostedCandidate && !identity) {
      response.setHeader('Cache-Control', 'no-store');
      return json(response, 401, { error: 'identity' });
    }
    if (response.destroyed) return;
    const path = request.url.split('?', 1)[0];
    const workspaceEntry = path === demoPath || path === demoPath + '/';
    const legacyEntry = path === legacyDemoPath || path === legacyDemoPath + '/';
    const sample = within(path, samplePath);
    const legacyDemo = within(path, legacyDemoPath);
    const legacySample = within(path, legacySamplePath);
    const scope = legacyDemo || (within(path, demoPath) && !sample) ? 'editor'
      : path === '/' || path === faviconPath || path.startsWith('/landing/') ? 'product' : 'bakery';
    securityHeaders(response, scope);
    if (!/^\/[a-zA-Z0-9_.@()+!\/-]*$/.test(path) || path.includes('//') || /(?:^|\/)\.{1,2}(?:\/|$)/.test(path)) {
      return respond(response, 400, 'Invalid path');
    }
    const redirect = (destination, query = request.url.slice(path.length)) => response.writeHead(308, { Location: destination + query }).end();
    if (path === startPath) return await verifyStart(request, response, identity?.subject);
    if (path === demoPath + '/assistant' && !hostedCandidate) return await workspaceAction(request, response, 100_000, assistant.plan);
    if (path === demoPath + '/capture' || path === demoPath + '/reference-import') {
      const rebuilding = path.endsWith('/reference-import');
      if (rebuilding && (publicSiteImport || hostedCandidate)) {
        return await workspaceAction(request, response, 1200, (data, signal, report) =>
          referenceImport(data, signal, report, identity?.subject), { stream: true });
      }
      if (!rebuilding && legacySiteCapture) return await workspaceAction(request, response, 1200, captureSite);
      response.setHeader('Cache-Control', 'no-store');
      return json(response, 404, { error: 'unavailable' });
    }
    if (path === legacyDemoPath + '/start') {
      if (request.method !== 'POST') return await verifyStart(request, response, identity?.subject);
      response.setHeader('Cache-Control', 'no-store');
      return redirect(demoPath + '/start');
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD');
      return respond(response, 405, 'Method not allowed');
    }
    if (referenceFixturePreview && within(path, referenceFixturePreview.fixturePreviewPath)) {
      response.setHeader('Cache-Control', 'no-store');
      try {
        const fixturePath = path.slice(referenceFixturePreview.fixturePreviewPath.length) || '/';
        const replay = within(fixturePath, '/replay');
        response.setHeader('Content-Security-Policy', baseCsp + "; img-src data:; style-src 'unsafe-inline'" + (replay ? '; sandbox' : ''));
        const html = replay ? await renderFixtureSourceReplay(fixturePath.slice('/replay'.length) || '/')
          : await referenceFixturePreview.renderReferenceFixturePreview(fixturePath);
        if (!html) return respond(response, 404, 'Fixture source layout unavailable');
        return respond(response, 200, html, contentTypes['.html']);
      } catch (error) {
        if (error instanceof CaptureError) return respond(response, 404, 'Fixture page not found');
        throw error;
      }
    }
    if (alternateHost && request.headers.host?.toLowerCase() === alternateHost && (workspaceEntry || legacyEntry)) {
      response.setHeader('Cache-Control', 'no-store');
      return response.writeHead(307, { Location: origin + demoPath }).end();
    }
    if (legacyEntry || (workspaceEntry && request.url !== path)) return redirect(demoPath, '');
    if (legacyDemo) {
      const key = path.slice(legacyDemoPath.length + 1);
      const canonical = demoPath + '/' + key;
      const resource = canonical.startsWith(resourcePrefix) && Object.hasOwn(receipt.files, 'portfolio-demo/' + key);
      if (!hostedCandidate && resource) resourceCors(request, response);
      if (guideAssets.has(key) || resource) return redirect(canonical);
    }
    if (legacySample) {
      const bakeryPath = path.slice(legacySamplePath.length) || '/';
      const page = canonicalSamplePage(bakeryPath);
      if (page) return redirect(samplePath + page);
      if (bakeryAssetPath.test(bakeryPath) && Object.hasOwn(receipt.files, 'bakery' + bakeryPath)) {
        return redirect(samplePath + bakeryPath);
      }
    }
    const bakeryPath = sample ? path.slice(samplePath.length) : null;
    if (path === samplePath || (bakeryPath && routeFiles.has(bakeryPath + '/'))) {
      return redirect(path + '/');
    }
    if (scope === 'bakery' && !sample && path !== '/404.html') {
      const page = canonicalSamplePage(path);
      if (page) return redirect(samplePath + page);
    }
    if (frontendWatch && await frontendWatch.serve(request, response, workspaceEntry ? demoPath : path)) return;
    // Older browsers may still send /demo to /demo/ via a cached 308. The shell cleans the address in place.
    if (workspaceEntry) return respond(response, 200, guideHtml, contentTypes['.html']);
    if (path.startsWith(resourcePrefix)) {
      if (!hostedCandidate) {
        resourceCors(request, response);
        response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      const blueprintTemplate = blueprintTemplates.get(path);
      if (blueprintTemplate) {
        if (!origin) {
          response.setHeader('Cache-Control', 'no-store');
          return json(response, 503, { error: 'unavailable' });
        }
        return respond(response, 200, blueprintTemplate.replaceAll('__BAGGED_ORIGIN__', origin), contentTypes['.json']);
      }
    }
    if (scope === 'editor') {
      if (!legacyDemo) {
        const key = path.slice(demoPath.length + 1);
        if ((path.startsWith(resourcePrefix) || guideAssets.has(key)) && await sendFile(request, response, 'portfolio-demo', key)) return;
      }
      response.setHeader('Cache-Control', hostedCandidate ? 'private, no-store' : 'no-cache');
      return respond(response, 404, 'Guide resource not found');
    }
    if (scope === 'product') {
      const key = path === '/' ? 'index.html' : path === faviconPath ? path.slice(1) : path.slice('/landing/'.length);
      if (key && (path === '/' || key !== 'index.html') && await sendFile(request, response, 'product', key)) return;
      return respond(response, 404, 'Landing resource not found');
    }
    const assetPath = bakeryPath || path;
    const file = routeFiles.get(assetPath) || (bakeryAssetPath.test(assetPath) ? assetPath.slice(1) : null);
    if (file && (bakeryPath || file.startsWith('wp-')) && await sendFile(request, response, 'bakery', file, file === '404.html' ? 404 : 200)) return;
    await sendFile(request, response, 'bakery', '404.html', 404);
  } catch {
    if (response.headersSent) response.destroy();
    else respond(response, 500, 'The page could not be served');
  }
}

export function startBaggedServer() {
  const server = createServer(handleBaggedRequest);
  server.requestTimeout = 10_000;
  server.headersTimeout = 8000;
  server.on('close', () => frontendWatch?.close());
  server.listen(port, local || !container ? '127.0.0.1' : '0.0.0.0', () => {
    console.log(`Bagged release ${receipt.release} is listening on port ${port}.`);
    if (local) console.log(`Bagged demo ${summary.demoUrl}. Turnstile ${summary.turnstile}. See npm run check:local for setup details.`);
    if (frontendWatch) console.log('Watching landing and workspace frontend files.');
  });
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) startBaggedServer();
