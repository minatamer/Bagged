// Run from the repository root, or pass this file to Node on stdin in the built candidate image.
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';

const service = 'bagged-reference-image-smoke';
const host = `${service}-123.europe-west1.run.app`;
const origin = `https://${host}`;
const audience = `/projects/123456789012/locations/europe-west1/services/${service}`;
const endpoint = 'https://reference-renderer-123.europe-west1.run.app/render';
const workerAudience = new URL(endpoint).origin;
const workerToken = 'candidate-image-smoke-fixture-token-0001';
const keyEndpoint = 'https://www.gstatic.com/iap/verify/public_key-jwk';
const metadataEndpoint = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';
const assertionHeader = 'x-goog-iap-jwt-assertion';
const emitRenderRequest = process.argv.includes('--emit-render-request');
const readRenderResponse = process.argv.includes('--read-render-response');
const normalOnly = process.argv.includes('--normal-only');
assert(Number(emitRenderRequest) + Number(readRenderResponse) + Number(normalOnly) <= 1, 'Select one smoke mode');
const responsePath = process.env.BAGGED_NATIVE_RENDER_RESPONSE;
if (readRenderResponse) assert(responsePath, 'Set BAGGED_NATIVE_RENDER_RESPONSE to the native worker response file');
const workerViews = readRenderResponse ? JSON.parse(await readFile(responsePath, 'utf8')) : undefined;
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });

function assertion(subject) {
  const iat = Math.floor(Date.now() / 1000);
  const message = Buffer.from(`${encode({ alg: 'ES256', kid: 'image-smoke' })}.${encode({
    iss: 'https://cloud.google.com/iap', aud: audience, sub: subject, iat, exp: iat + 600,
  })}`);
  return `${message}.${sign('sha256', message, { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

function jpegHeader(width, height) {
  const frame = Buffer.from('ffd8ffc0000b080001000101011100fffe000600000000ffd9', 'hex');
  frame.writeUInt16BE(height, 7);
  frame.writeUInt16BE(width, 9);
  return frame.toString('base64');
}

async function invoke(handler, path, { method = 'GET', auth, data, headers = {} } = {}) {
  const request = Readable.from(data === undefined ? [] : [Buffer.from(JSON.stringify(data))]);
  request.url = path;
  request.method = method;
  request.headers = { host, ...(method === 'POST' && { origin, 'content-type': 'application/json' }),
    ...(auth && { [assertionHeader]: auth }), ...headers };
  const output = [];
  const result = { headers: {} };
  const response = new Writable({ write(chunk, encoding, complete) { output.push(chunk); complete(); } });
  response.setHeader = (name, value) => { result.headers[name.toLowerCase()] = value; };
  response.writeHead = (status, fields = {}) => {
    result.status = status;
    for (const [name, value] of Object.entries(fields)) response.setHeader(name, value);
    Object.defineProperty(response, 'headersSent', { value: true });
    return response;
  };
  const complete = finished(response);
  await handler(request, response);
  await complete;
  result.body = Buffer.concat(output);
  return result;
}

process.env = {
  K_SERVICE: service, K_REVISION: `${service}-00001-smoke`, BAGGED_CONTAINER: '1', PORT: '8080', FRONTEND_ORIGIN: origin,
  BAGGED_REFERENCE_CANDIDATE: 'workspace-v1', BAGGED_REFERENCE_CANDIDATE_IAP_AUDIENCE: audience,
  BAGGED_REFERENCE_RENDERER_URL: endpoint, BAGGED_REFERENCE_RENDERER_TOKEN: workerToken, PAID_DEMO_ENABLED: 'false',
};
if (process.platform === 'linux') assert(process.getuid() > 0, 'The candidate must run as its packaged non-root user');

const serve = pathToFileURL(resolve('tools/serve.mjs')).href;
const { handleBaggedRequest: normal } = await import(serve);
const unauthenticatedProduction = await invoke(normal, '/demo/reference-import', { method: 'POST', data: {} });
assert.equal(unauthenticatedProduction.status, 404);
assert.match((await invoke(normal, '/demo/')).body.toString(), /data-hosted-reference-candidate="no"/);

if (normalOnly) {
  console.log(JSON.stringify({ ordinaryProfileClosed: true, user: process.getuid?.() ?? null }));
} else {
  const calls = { keys: 0, metadata: 0, renderer: 0 };
  let renderRequest;
  globalThis.fetch = async (address, options) => {
    const url = new URL(address);
    if (url.href === keyEndpoint) {
      calls.keys++;
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'image-smoke' }] });
    }
    if (`${url.origin}${url.pathname}` === metadataEndpoint) {
      calls.metadata++;
      assert.equal(url.searchParams.get('audience'), workerAudience);
      assert.equal(options.headers['Metadata-Flavor'], 'Google');
      const exp = Math.floor(Date.now() / 1000) + 3600;
      return new Response(`fixture-head.${encode({ aud: workerAudience, exp })}.fixture-signature`,
        { headers: { 'Metadata-Flavor': 'Google' } });
    }
    assert.equal(url.href, endpoint, 'Only the configured renderer may be contacted');
    calls.renderer++;
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.authorization, `Bearer ${workerToken}`);
    assert.match(options.headers['x-serverless-authorization'], /^Bearer fixture-head\./);
    assert.doesNotMatch(JSON.stringify(options.headers), /x-goog-iap-jwt-assertion|accounts\.google\.com/);
    const pages = JSON.parse(options.body);
    assert.equal(pages.length, 3);
    assert(pages.every(page => page.snapshot), 'All sampled fixture pages must have a source snapshot');
    renderRequest = options.body;
    if (readRenderResponse) return Response.json(workerViews);
    const views = pages.flatMap((page, index) => [
      ['desktop', 1366, 768], ['phone', 390, 844],
    ].map(([viewport, width, height]) => ({ id: `capture-${index}-${viewport}`, pageId: page.id, viewport,
      source: 'sanitized-source', mime: 'image/jpeg', bytes: jpegHeader(width, height) })));
    return Response.json(views);
  };

  const { handleBaggedRequest: candidate } = await import(`${serve}?profile=hosted-reference`);
  const { referenceImportFixtureOrigin } = await import(pathToFileURL(resolve('tools/reference-import-fixture.mjs')).href);
  const auth = assertion('accounts.google.com:packaged-smoke');
  assert.equal((await invoke(candidate, '/demo/')).status, 401);
  const guide = await invoke(candidate, '/demo/', { auth });
  assert.equal(guide.status, 200);
  assert.match(guide.body.toString(), /data-hosted-reference-candidate="yes"/);
  assert.equal(guide.headers['cache-control'], 'private, no-store');

  const opened = await invoke(candidate, '/demo/start', { method: 'POST', auth,
    data: { starter: 'scratch', token: 'bagged-local-test' } });
  assert.equal(opened.status, 200);
  const session = JSON.parse(opened.body);
  assert.equal(session.fallback, undefined);
  assert.equal(session.assistant.mode, 'unavailable');
  assert(session.assistant.captureToken);
  assert.match(opened.headers['set-cookie'], /^__Secure-bagged-admission=/);

  const blueprintResult = await invoke(candidate, session.blueprint, { auth });
  assert.equal(blueprintResult.status, 200);
  assert.equal(blueprintResult.headers['access-control-allow-origin'], undefined);
  const blueprint = JSON.parse(blueprintResult.body);
  const theme = new URL(blueprint.steps.find(step => step.step === 'installTheme').themeData.url);
  assert.equal(theme.origin, origin);
  assert.equal((await invoke(candidate, theme.pathname)).status, 401);
  const archive = await invoke(candidate, theme.pathname, { auth });
  assert.equal(archive.status, 200);
  assert.equal(archive.headers['content-type'], 'application/zip');
  assert.equal(archive.headers['cache-control'], 'private, no-store');
  assert.equal(archive.body.readUInt32LE(0), 0x04034b50);

  const importSite = (source, authorization = auth) => invoke(candidate, '/demo/reference-import', { method: 'POST',
    auth: authorization, data: { token: session.assistant.captureToken, url: source, purpose: 'migration' } });
  assert.equal((await importSite('https://unapproved.example/')).status, 400);
  assert.equal((await importSite(referenceImportFixtureOrigin, assertion('accounts.google.com:other-reviewer'))).status, 403);
  assert.equal(calls.renderer, 0);
  const imported = await importSite(referenceImportFixtureOrigin);
  assert.equal(imported.status, 200);
  const events = imported.body.toString().trim().split('\n').map(line => JSON.parse(line));
  assert(events.some(event => event.type === 'progress' && event.stage === 'capture'));
  const { review } = events.at(-1);
  assert.equal(review.pages.length, 25);
  assert.equal(review.evidenceSummary.mediaRecovered, 10);
  assert.equal(review.evidenceSummary.responsiveSourcePages, 3);
  assert.deepEqual(calls, { keys: 1, metadata: 1, renderer: 1 });

  const receipt = { user: process.getuid?.() ?? null, ordinaryProfileClosed: true,
    pinnedZipBytes: archive.body.length, fixturePages: review.pages.length, approvedMedia: review.evidenceSummary.mediaRecovered,
    responsivePages: review.evidenceSummary.responsiveSourcePages, workerTransport: 'simulated' };

  if (readRenderResponse) {
    const { requestedPages, sourceFullViews, renderedViews } = review.evidenceSummary;
    assert.equal(requestedPages, 3);
    assert.equal(sourceFullViews, 6, 'All sampled pages need both native viewports');
    assert.equal(renderedViews, workerViews.length, 'The candidate must accept every native frame');
    const crops = workerViews.filter(view => view.sectionId != null).length;
    assert(crops > 0, 'The worker must return a native section crop');
    const lengths = workerViews.map(view => {
      assert.equal(view.source, 'sanitized-source');
      assert.equal(view.mime, 'image/jpeg');
      const bytes = Buffer.from(view.bytes, 'base64');
      assert(bytes.length > 1024, 'Expected a full JPEG payload');
      assert.equal(bytes.readUInt16BE(0), 0xffd8);
      assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
      return bytes.length;
    });
    const preview = events.find(event => event.type === 'progress' && event.stage === 'capture' && event.preview)?.preview;
    assert(preview?.title, 'The candidate must stream a labeled thumbnail');
    assert.equal(preview.source, 'sanitized-source');
    assert.equal(preview.mime, 'image/jpeg');
    assert(workerViews.some(view => view.viewport === preview.viewport && view.bytes === preview.data),
      'The streamed thumbnail must carry the exact native worker JPEG');
    Object.assign(receipt, { workerTransport: 'recorded native response', sourceFullViews, crops, renderedViews,
      jpegBytes: lengths.reduce((total, length) => total + length, 0),
      preview: { title: preview.title, viewport: preview.viewport, bytes: Buffer.from(preview.data, 'base64').length } });
  }

  console.log(emitRenderRequest ? renderRequest : JSON.stringify(receipt, null, 2));
}
