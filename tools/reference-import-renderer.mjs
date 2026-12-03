import { timingSafeEqual } from 'node:crypto';
import { parse } from 'parse5';
import { referenceSourceDocument, referenceSourceLimits } from './reference-source-snapshot.mjs';

const viewports = { desktop: { width: 1366, height: 768 }, phone: { width: 390, height: 844 } };
const maxPages = 3;
const maxSections = 20;
const maxImageBytes = 1024 * 1024;
const maxTotalBytes = 4 * maxImageBytes;
const maxRequestBytes = 256 * 1024;
const maxResponseBytes = 6 * maxImageBytes;
export const referenceRenderLimits = Object.freeze({ requestBytes: maxRequestBytes, responseBytes: maxResponseBytes });
const renderTimeout = 18_000;
const stepTimeout = 2_000;
const metadataTimeout = 1_500;
const maxIdentityLength = 5_000;
const identityRefreshMargin = 60_000;
const maxIdentityLifetime = 65 * 60_000;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const tokenPattern = /^[A-Za-z0-9_-]{32,128}$/;
const identityPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const sectionTags = new Set(['h1', 'h2', 'h3', 'h4', 'p', 'img', 'figure']);
const layoutPatterns = new Set(['hero', 'split', 'gallery', 'grid']);
const ignored = new Set(['script', 'style', 'template', 'noscript', 'svg', 'iframe', 'object', 'form', 'input', 'button']);
const screenshotSettings = { type: 'jpeg', quality: 73, animations: 'disabled', caret: 'hide', timeout: stepTimeout };
const reconstructionSource = 'static-reconstruction';
const sanitizedSource = 'sanitized-source';

function* nodes(root) {
  const pending = root ? [root] : [];
  for (let visited = 0; pending.length && visited < 18_000; visited++) {
    const node = pending.pop();
    if (ignored.has(node.tagName) || node.attrs?.some(item => item.name === 'hidden')) continue;
    yield node;
    const children = node.childNodes ?? [];
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
}

const bounded = (value, length) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, length) : '';
const attribute = (node, name) => node?.attrs?.find(item => item.name === name)?.value ?? '';
const knownId = value => typeof value === 'string' && idPattern.test(value);
const mediaTag = tag => tag === 'img' || tag === 'figure';

function layoutHint(value) {
  if (!knownId(value?.groupId) || !layoutPatterns.has(value.pattern)) return undefined;
  return { groupId: value.groupId, pattern: value.pattern, ...(knownId(value.cardId) && { cardId: value.cardId }) };
}

function textContent(node, limit) {
  let text = '';
  for (const child of nodes(node)) {
    if (child.nodeName === '#text') text += ` ${child.value}`;
    if (text.length > limit * 4) break;
  }
  return bounded(text, limit);
}

function labels(element) {
  return [...nodes(element)].filter(node => node.tagName === 'a').slice(0, 14)
    .map(node => textContent(node, 60) || bounded(attribute(node, 'aria-label'), 60)).filter(Boolean);
}

function dimensions(image) {
  const width = Number(attribute(image, 'width'));
  const height = Number(attribute(image, 'height'));
  return [width, height].every(value => Number.isInteger(value) && value > 0 && value <= 20_000) ? { width, height } : null;
}

export function referenceRenderTargets(routes) {
  return routes.filter(route => knownId(route.id) && typeof route.html === 'string' && route.html.length <= 2_000_000)
    .slice(0, maxPages);
}

function boundedSnapshot(value) {
  if (typeof value?.html !== 'string' || typeof value.css !== 'string' ||
      Buffer.byteLength(value.html) > referenceSourceLimits.htmlBytes ||
      Buffer.byteLength(value.css) > referenceSourceLimits.cssBytes) return undefined;
  return { html: value.html, css: value.css };
}

/** Size the source snapshots against the same JSON envelope the worker validates. */
export function referenceSourceSnapshotBudget(pages) {
  const snapshotKeyBytes = Buffer.byteLength(',"snapshot":');
  return Math.max(0, maxRequestBytes - Buffer.byteLength(JSON.stringify(pages)) - snapshotKeyBytes * pages.length);
}

/** Keep a typed reconstruction for every sampled route, with room for bounded source evidence when available. */
export function prepareReferenceRenderPages(routes, { rolesByPage, layoutByPage, sourceSnapshots, preparedPages } = {}) {
  const pages = preparedPages?.map(page => ({ ...page })) ?? referenceRenderTargets(routes).map(route => {
    const doc = parse(route.html);
    const all = [...nodes(doc)];
    const header = all.find(node => node.tagName === 'header') ?? all.find(node => node.tagName === 'nav');
    const main = all.find(node => node.tagName === 'main' || attribute(node, 'role') === 'main') ?? doc;
    const footer = all.find(node => node.tagName === 'footer');
    const roles = rolesByPage?.get(route.id);
    const layouts = layoutByPage?.get(route.id);
    const sections = [...nodes(main)].filter(node => sectionTags.has(node.tagName)).slice(0, maxSections)
      .flatMap((node, index) => {
        const image = node.tagName === 'img' ? node : node.tagName === 'figure'
          ? [...nodes(node)].find(item => item.tagName === 'img') : undefined;
        const id = `${route.id}-s${index}`;
        if (!knownId(id)) return [];
        const layout = layoutHint(layouts?.get(id));
        return [{ id, tag: node.tagName, text: image ? bounded(attribute(image, 'alt'), 120) || textContent(node, 120)
          : textContent(node, 280), image: image ? dimensions(image) : null, ...(layout && { layout }) }];
      });
    const eligible = rolesByPage ? sections.filter(section => roles?.some(role => role.id === section.id)) : sections;
    const crop = eligible.find(section => section.tag === 'h1') ?? eligible[0];
    return { id: route.id, title: bounded(route.title, 120), header: labels(header), footer: labels(footer), sections,
      cropId: crop?.id };
  });
  if (sourceSnapshots?.size) {
    let bytes = Buffer.byteLength(JSON.stringify(pages));
    for (const page of pages) {
      const snapshot = boundedSnapshot(sourceSnapshots.get(page.id));
      if (!snapshot) continue;
      const additional = Buffer.byteLength(JSON.stringify({ ...page, snapshot })) - Buffer.byteLength(JSON.stringify(page));
      if (additional + bytes > maxRequestBytes) continue;
      page.snapshot = snapshot;
      bytes += additional;
    }
  }
  return pages;
}

function validatedPages(value) {
  if (!Array.isArray(value) || value.length > maxPages) throw new TypeError('Invalid reconstruction pages');
  const pageIds = new Set();
  return value.map(page => {
    if (!knownId(page?.id) || pageIds.has(page.id) || !Array.isArray(page.sections) || page.sections.length > maxSections) {
      throw new TypeError('Invalid reconstruction page');
    }
    pageIds.add(page.id);
    const sectionIds = new Set();
    const sections = page.sections.map(section => {
      if (!knownId(section?.id) || sectionIds.has(section.id) || !sectionTags.has(section.tag)) {
        throw new TypeError('Invalid reconstruction section');
      }
      sectionIds.add(section.id);
      const image = section.image;
      const size = image && [image.width, image.height].every(n => Number.isInteger(n) && n > 0 && n <= 20_000);
      const layout = layoutHint(section.layout);
      return { id: section.id, tag: section.tag, text: bounded(section.text, 280),
        image: size ? { width: image.width, height: image.height } : null, ...(layout && { layout }) };
    });
    const links = items => Array.isArray(items) ? items.slice(0, 14).map(label => bounded(label, 60)).filter(Boolean) : [];
    const snapshot = boundedSnapshot(page.snapshot);
    return { id: page.id, title: bounded(page.title, 120), sections, header: links(page.header), footer: links(page.footer),
      cropId: sectionIds.has(page.cropId) ? page.cropId : undefined, ...(snapshot && { snapshot }) };
  });
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = text => text.replace(/[&<>"']/g, character => entities[character]);

function sectionMarkup(section, cropGroup = false) {
  const label = escape(section.text);
  const size = section.image ? `${section.image.width} × ${section.image.height}` : '';
  const ratio = section.image ? ` style="aspect-ratio:${section.image.width}/${section.image.height}"` : '';
  const inner = mediaTag(section.tag)
    ? `<div class="media"${ratio}><span>${label || 'Image'}${size ? `<small>${size}</small>` : ''}</span></div>`
    : `<${section.tag}>${label}</${section.tag}>`;
  return `<section${cropGroup ? '' : ` data-section="${section.id}"`}>${inner}</section>`;
}

function sectionLayouts(sections, cropId) {
  const groups = [];
  for (const section of sections) {
    const group = groups.at(-1);
    const layout = section.layout;
    if (layout && group?.layout?.groupId === layout.groupId && group.layout.pattern === layout.pattern) group.sections.push(section);
    else groups.push({ layout, sections: [section] });
  }
  return groups.map(group => {
    if (!group.layout) return sectionMarkup(group.sections[0]);
    const { pattern } = group.layout;
    const cropGroup = group.sections.some(section => section.id === cropId);
    const markup = section => sectionMarkup(section, cropGroup && section.id === cropId);
    let content = group.sections.map(markup).join('');
    if (pattern === 'split') {
      const text = group.sections.filter(section => !mediaTag(section.tag)).map(markup).join('');
      const media = group.sections.filter(section => mediaTag(section.tag)).map(markup).join('');
      if (!text || !media) return group.sections.map(section => sectionMarkup(section)).join('');
      const columns = mediaTag(group.sections[0].tag) ? [media, text] : [text, media];
      content = columns.map(column => `<div>${column}</div>`).join('');
    } else if (pattern === 'grid') {
      const cards = [];
      for (const section of group.sections) {
        const id = section.layout.cardId ?? section.id;
        if (cards.at(-1)?.id === id) cards.at(-1).markup.push(markup(section));
        else cards.push({ id, markup: [markup(section)] });
      }
      content = cards.map(card => `<div class="layout-card">${card.markup.join('')}</div>`).join('');
    }
    return `<div class="layout layout-${pattern}"${cropGroup ? ` data-section="${cropId}"` : ''}>${content}</div>`;
  }).join('');
}

function reconstructionDocument(page) {
  const labels = items => items.map(label => `<span>${escape(label)}</span>`).join('');
  const sections = sectionLayouts(page.sections, page.cropId);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#253047;font:16px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
header,footer{padding:16px max(24px,calc((100% - 1120px) / 2));background:#eff2f7}
header strong{display:block;margin-bottom:8px}nav{display:flex;flex-wrap:wrap;gap:.4em 1.2em;font-size:.85rem}
main{width:min(calc(100% - 48px),1120px);margin:28px auto}section{margin-top:.75rem}
h1,h2,h3,h4,p{margin:0}h1{font-size:clamp(1.8rem,4vw,3rem);line-height:1.1}.media{min-height:100px;max-height:45vh;display:grid;place-items:center;padding:20px;border:1px dashed #8091ad;background:#edf0f8;text-align:center}.media small{display:block}
.layout{margin-top:.75rem;display:grid;gap:12px}.layout>section,.layout>div>section:first-child{margin-top:0}
.layout-hero{background:#eff2f7;padding:clamp(16px,3vw,32px)}.layout-split{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}
.layout-grid,.layout-gallery{grid-template-columns:repeat(3,minmax(0,1fr))}.layout-card{border:1px solid #dbe0e9;padding:12px}
@media(max-width:540px){main{width:calc(100% - 32px);margin:20px auto}header,footer{padding:12px 16px}nav{gap:.25em .8em}.layout-split,.layout-grid,.layout-gallery{grid-template-columns:minmax(0,1fr)}}
</style></head><body><header><strong>${escape(page.title)}</strong><nav>${labels(page.header)}</nav></header>
<main>${sections}</main><footer><nav>${labels(page.footer)}</nav></footer></body></html>`;
}

function abortable(signal, work, closeLate) {
  signal.throwIfAborted();
  let onAbort;
  const abort = new Promise((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
  });
  const run = Promise.resolve().then(() => {
    signal.throwIfAborted();
    return work();
  }).then(result => {
    if (signal.aborted && closeLate) void closeQuietly(result);
    return result;
  });
  return Promise.race([abort, run]).finally(() => signal.removeEventListener('abort', onAbort));
}

async function closeQuietly(resource) {
  if (resource) await abortable(AbortSignal.timeout(1_000), () => resource.close()).catch(() => {});
}

const signalWithTimeout = (signal, timeout) => signal ? AbortSignal.any([signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout);

function jpegBytes(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= 25 && bytes.length <= maxImageBytes &&
    bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
}

const cropFor = page => page.sections.find(section => section.id === page.cropId);
const shotId = (pageIndex, viewport, crop) => `capture-${pageIndex}-${viewport}${crop ? '-section' : ''}`;

/** Render evidence in a fresh isolated, offline Playwright context per viewport. */
export async function renderReferenceScreenshots(pages, { launchBrowser, signal, report = () => {} }) {
  const revisions = validatedPages(pages);
  if (!revisions.length) return [];
  const work = signalWithTimeout(signal, renderTimeout);
  const shots = [];
  let totalBytes = 0;
  let browser;
  const total = revisions.reduce((sum, page) => sum + (cropFor(page) ? 4 : 2), 0);
  const record = (bytes, page, pageIndex, viewport, source, section) => {
    if (!jpegBytes(bytes) || totalBytes + bytes.length > maxTotalBytes) return;
    totalBytes += bytes.length;
    shots.push({ id: shotId(pageIndex, viewport, section), pageId: page.id, viewport, mime: 'image/jpeg', bytes, source,
      ...(section && { sectionId: section.id }) });
    const action = source === sanitizedSource ? 'Captured source layout for' : 'Reconstructed';
    report({ stage: 'capture', completed: shots.length, total, detail: `${action} ${page.title || 'a page'} · ${viewport}.` });
  };
  try {
    browser = await abortable(work, () => launchBrowser({ signal: work }), true);
    for (const [index, pageData] of revisions.entries()) {
      work.throwIfAborted();
      const sourceDocument = pageData.snapshot && referenceSourceDocument(pageData.snapshot, new Set(pageData.sections.map(section => section.id)));
      const markup = sourceDocument || reconstructionDocument(pageData);
      const source = sourceDocument ? sanitizedSource : reconstructionSource;
      for (const [viewport, size] of Object.entries(viewports)) {
        work.throwIfAborted();
        let context;
        try {
          context = await abortable(work, () => browser.newContext({ viewport: size, deviceScaleFactor: 1,
            offline: true, javaScriptEnabled: false, serviceWorkers: 'block' }), true);
          await abortable(work, () => context.route('**/*', route => route.abort('blockedbyclient')));
          await abortable(work, () => context.routeWebSocket('**/*', socket => socket.close()));
          const page = await abortable(work, () => context.newPage());
          await abortable(work, () => page.setContent(markup, { waitUntil: 'domcontentloaded', timeout: stepTimeout }));
          record(await abortable(work, () => page.screenshot(screenshotSettings)), pageData, index, viewport, source);
          const section = cropFor(pageData);
          if (section) {
            const box = await abortable(work, () => page.locator(`[data-section="${section.id}"]`).boundingBox({ timeout: stepTimeout }));
            if (!box) continue;
            const x = Math.max(0, Math.ceil(box.x));
            const y = Math.max(0, Math.ceil(box.y));
            const width = Math.min(size.width, Math.floor(box.x + box.width)) - x;
            const height = Math.min(size.height, Math.floor(box.y + box.height), y + 320) - y;
            if (width >= 8 && height >= 8) {
              const bytes = await abortable(work, () => page.screenshot({ ...screenshotSettings, clip: { x, y, width, height } }));
              record(bytes, pageData, index, viewport, source, section);
            }
          }
        } catch {
          work.throwIfAborted();
        } finally {
          await closeQuietly(context);
        }
      }
    }
  } catch (error) {
    signal?.throwIfAborted();
    if (!shots.length || !work.aborted) throw error;
  } finally {
    await closeQuietly(browser);
  }
  signal?.throwIfAborted();
  return shots;
}

async function readText(message, byteLimit, signal) {
  if (!message.body || Number(message.headers.get('content-length')) > byteLimit) throw new TypeError('Invalid renderer payload');
  const reader = message.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await abortable(signal, () => reader.read());
      if (done) break;
      size += value.byteLength;
      if (size > byteLimit) throw new TypeError('Renderer payload exceeded its limit');
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString('utf8');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function readJson(message, byteLimit, signal) {
  if (!/^application\/json(?:\s*;|$)/i.test(message.headers.get('content-type') ?? '')) throw new TypeError('Invalid renderer payload');
  return JSON.parse(await readText(message, byteLimit, signal));
}

function normalizeToken(token) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) throw new TypeError('Configure a renderer token');
  return `Bearer ${token}`;
}

/** Handler for a separate isolated renderer. The caller installs Playwright and supplies the browser launcher. */
export async function handleReferenceRenderRequest(request, { token, launchBrowser }) {
  const expected = Buffer.from(normalizeToken(token));
  const presented = Buffer.from(request.headers.get('authorization') ?? '');
  if (presented.length !== expected.length || !timingSafeEqual(presented, expected)) return new Response(null, { status: 401 });
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  let pages;
  try {
    pages = validatedPages(await readJson(request, maxRequestBytes, signalWithTimeout(request.signal, stepTimeout)));
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    const shots = await renderReferenceScreenshots(pages, { launchBrowser, signal: request.signal });
    return Response.json(shots.map(shot => ({ ...shot, bytes: Buffer.from(shot.bytes).toString('base64') })),
      { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503 });
  }
}

function rendererEndpoint(endpoint) {
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || !/^(?:[a-z0-9-]+\.){1,3}run\.app$/.test(url.hostname) || url.username || url.password ||
      url.port || url.search || url.hash || url.pathname !== '/render') throw new TypeError('Configure a fixed Cloud Run renderer endpoint');
  return url;
}

const validIdentity = value => typeof value === 'string' && value.length <= maxIdentityLength && identityPattern.test(value);

/** Mint one fixed service audience through Cloud Run's managed identity endpoint. */
export function createCloudRunRendererIdentity({ endpoint, env = process.env, fetchMetadata = globalThis.fetch, now = Date.now }) {
  const audience = rendererEndpoint(endpoint).origin;
  if (!env.K_SERVICE || !env.K_REVISION) throw new TypeError('Renderer identity requires a managed Cloud Run service');
  const metadata = new URL('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity');
  metadata.searchParams.set('audience', audience);
  let cached;
  let pending;

  async function refresh() {
    const signal = AbortSignal.timeout(metadataTimeout);
    try {
      const response = await abortable(signal, () => fetchMetadata(metadata.href, { redirect: 'error',
        headers: { 'Metadata-Flavor': 'Google' }, signal }));
      if (!response.ok || response.headers.get('metadata-flavor') !== 'Google') {
        await response.body?.cancel();
        throw new TypeError('Identity metadata was unavailable');
      }
      const token = (await readText(response, maxIdentityLength + 32, signal)).trim();
      if (!validIdentity(token)) throw new TypeError('Unexpected identity format');
      // Cloud Run verifies the signature. Read claims here only to validate the recipient and cache lifetime.
      const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
      const expiry = claims.exp * 1000;
      const lifetime = expiry - now();
      if (claims.aud !== audience || !Number.isSafeInteger(claims.exp) || lifetime <= identityRefreshMargin || lifetime > maxIdentityLifetime) {
        throw new TypeError('Unexpected identity claims');
      }
      cached = { token, refreshAt: expiry - identityRefreshMargin };
      return token;
    } catch {
      throw new Error('Renderer identity is unavailable');
    }
  }

  return async (requestedAudience, signal) => {
    if (requestedAudience !== audience) throw new Error('Renderer identity audience is invalid');
    signal?.throwIfAborted();
    if (cached?.refreshAt > now()) return cached.token;
    if (!pending) pending = refresh().finally(() => { pending = undefined; });
    const request = pending;
    return signal ? abortable(signal, () => request) : request;
  };
}

/** Share the renderer job payload and JPEG validation across offline and HTTP transports. */
export function createReferenceRenderer(request) {
  return async (routes, signal, report = () => {}, options) => {
    const pages = prepareReferenceRenderPages(routes, options);
    if (!pages.length) return [];
    const work = signalWithTimeout(signal, renderTimeout + 4_000);
    work.throwIfAborted();
    const response = await request(JSON.stringify(pages), work);
    if (!response.ok) throw new Error('The renderer was unavailable');
    const payload = await readJson(response, maxResponseBytes, work);
    if (!Array.isArray(payload) || payload.length > maxPages * 4) throw new TypeError('Invalid renderer response');
    const shots = [];
    const ids = new Set();
    let totalBytes = 0;
    for (const item of payload) {
      const index = pages.findIndex(page => page.id === item?.pageId);
      const page = pages[index];
      if (!page || !Object.hasOwn(viewports, item.viewport) || ids.has(item.id) ||
          !(item.source === reconstructionSource || item.source === sanitizedSource && page.snapshot) ||
          item.mime !== 'image/jpeg' || typeof item.bytes !== 'string' || item.bytes.length > Math.ceil(maxImageBytes / 3) * 4) continue;
      const crop = item.sectionId == null ? undefined : cropFor(page);
      if ((item.sectionId != null && item.sectionId !== crop?.id) || item.id !== shotId(index, item.viewport, crop)) continue;
      const bytes = Buffer.from(item.bytes, 'base64');
      if (!jpegBytes(bytes) || totalBytes + bytes.length > maxTotalBytes) continue;
      totalBytes += bytes.length;
      ids.add(item.id);
      shots.push({ id: item.id, pageId: page.id, viewport: item.viewport, mime: 'image/jpeg', bytes, source: item.source,
        ...(crop && { sectionId: crop.id }) });
    }
    if (shots.length) {
      const widths = new Set(shots.map(shot => shot.viewport)).size === 2 ? 'desktop and phone' : shots[0].viewport;
      const kind = shots.some(shot => shot.source === sanitizedSource) ? 'layout views' : 'reconstructed views';
      report({ stage: 'capture', detail: `Received ${kind} for ${widths}.` });
    }
    return shots;
  };
}

/** The endpoint comes from trusted service configuration. It never comes from a submitted website address. */
export function createRemoteReferenceRenderer({ endpoint, token, getIdentityToken, fetch = globalThis.fetch }) {
  const url = rendererEndpoint(endpoint);
  const authorization = normalizeToken(token);
  return createReferenceRenderer(async (body, signal) => {
    const headers = { authorization, 'content-type': 'application/json' };
    if (getIdentityToken) {
      const identity = await getIdentityToken(url.origin, signal);
      if (!validIdentity(identity)) throw new Error('Renderer identity is unavailable');
      headers['x-serverless-authorization'] = `Bearer ${identity}`;
    }
    return fetch(url, { method: 'POST', redirect: 'error', headers, body, signal });
  });
}
