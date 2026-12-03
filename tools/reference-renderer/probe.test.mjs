import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createReferenceRendererProbe } from './probe.mjs';
import { createReferenceWorker } from './worker.mjs';

const endpoint = 'https://private-worker.europe-west1.run.app/render';
const audience = new URL(endpoint).origin;
const fixtureId = 'renderer-probe-v1';
const token = 'fixture-only-secret-00000000000000';
const env = { K_SERVICE: 'probe-service', K_REVISION: 'probe-service-fixture-001', BAGGED_REFERENCE_PROBE: fixtureId,
  BAGGED_REFERENCE_RENDERER_URL: endpoint, BAGGED_REFERENCE_RENDERER_TOKEN: token };
const now = () => 1_800_000_000_000;
const claims = Buffer.from(JSON.stringify({ aud: audience, exp: now() / 1000 + 3600 })).toString('base64url');
const managedToken = `fixture-header.${claims}.fixture-signature`;
const callerCredential = 'incoming-caller-identity';

// Only the JPEG frame envelope is needed for the probe's fixture transport tests.
function jpegFrame(width, height) {
  const bytes = Buffer.from('ffd8ffc0000b080001000101011100fffe000600000000ffd9', 'hex');
  bytes.writeUInt16BE(height, 7);
  bytes.writeUInt16BE(width, 9);
  return bytes;
}

const request = ({ path = '/probe', headers = { 'x-serverless-authorization': `Bearer ${callerCredential}` },
  method = 'POST', body, signal } = {}) => new Request('https://probe.run.app' + path, { method, headers, body, signal });

function metadata(url, options) {
  assert.equal(new URL(url).searchParams.get('audience'), audience);
  assert.equal(options.headers['Metadata-Flavor'], 'Google');
  return new Response(managedToken, { headers: { 'metadata-flavor': 'Google' } });
}

test('isolated caller sends one fixed fixture through managed identity and reports bounded responsive results', async () => {
  let requests = 0;
  const worker = createReferenceWorker({ token, async launchBrowser() {
    return { async close() {}, async newContext({ viewport }) {
      return { async close() {}, async route() {}, async routeWebSocket() {}, async newPage() {
        return { async setContent(html) { assert.match(html, /Fresh bread at sunrise/); assert.match(html, /min-height: 72px/); },
          locator(selector) {
            assert.match(selector, /renderer-probe-v1-s0/);
            return { async boundingBox() { return { x: 16, y: 50, width: viewport.width > 600 ? 520 : 280,
              height: viewport.width > 600 ? 60 : 72 }; } };
          },
          async screenshot({ clip }) { return jpegFrame(clip?.width ?? viewport.width, clip?.height ?? viewport.height); } };
      } };
    } };
  } });
  const probe = createReferenceRendererProbe({ env, now, fetchMetadata: metadata, async fetchRenderer(url, init) {
    requests++;
    assert.equal(url.href, endpoint);
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.authorization, `Bearer ${token}`);
    assert.equal(init.headers['x-serverless-authorization'], `Bearer ${managedToken}`);
    assert.doesNotMatch(JSON.stringify(init.headers), new RegExp(callerCredential));
    assert.equal(JSON.parse(init.body).length, 1);
    assert.match(init.body, /probe-copy/);
    assert.doesNotMatch(init.body, /href=|https:/);
    return worker.handle(new Request(url, init));
  } });
  const result = await probe(request());
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  const receipt = await result.json();
  assert.deepEqual(receipt.views.map(view => [view.viewport, view.width, view.height, view.sectionId]), [
    ['desktop', 1366, 768, undefined], ['desktop', 520, 60, `${fixtureId}-s0`],
    ['phone', 390, 844, undefined], ['phone', 280, 72, `${fixtureId}-s0`],
  ]);
  assert.equal(receipt.callerRevision, env.K_REVISION);
  assert.equal(receipt.probe, fixtureId);
  assert(Number.isInteger(receipt.elapsedMs));
  assert(receipt.views.every(view => view.bytes === 25));
  assert(receipt.views.every(view => view.source === 'sanitized-source'));
  assert.doesNotMatch(JSON.stringify(receipt), /base64|Bearer|fixture-only-secret|credential|private-worker/i);
  assert.equal(requests, 1);
});

test('requires the separate managed profile and denies any caller-supplied render inputs', async () => {
  for (const override of [{ BAGGED_REFERENCE_PROBE: undefined }, { K_SERVICE: undefined }, { K_REVISION: undefined },
    { BAGGED_REFERENCE_RENDERER_URL: 'https://merchant.example.org/render' },
    { BAGGED_REFERENCE_RENDERER_URL: endpoint + '?path=extra' }, { BAGGED_REFERENCE_RENDERER_TOKEN: 'short' }]) {
    assert.throws(() => createReferenceRendererProbe({ env: { ...env, ...override } }));
  }
  const probe = createReferenceRendererProbe({ env, fetchMetadata: () => assert.fail('Rejection must occur before identity acquisition') });
  assert.equal((await probe(request({ path: '/probe?url=public' }))).status, 404);
  assert.equal((await probe(request({ path: '/demo/reference-import' }))).status, 404);
  const wrongMethod = await probe(request({ method: 'GET' }));
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get('allow'), 'POST');
  assert.equal((await probe(request({ headers: {} }))).status, 401);
  assert.equal((await probe(request({ body: 'https://test.example' }))).status, 400);
  assert.equal((await probe(request({ headers: { 'x-serverless-authorization': 'Bearer fixture', 'transfer-encoding': 'chunked' } }))).status, 400);
});

test('reports incomplete or malformed captures without returning image bytes', async () => {
  const desktop = { id: 'capture-0-desktop', viewport: 'desktop', pageId: fixtureId, source: 'sanitized-source',
    mime: 'image/jpeg', bytes: jpegFrame(1366, 768).toString('base64') };
  // The envelope is present, but the dimensions cannot be read from an image frame.
  const badPhone = Buffer.concat([Buffer.from('ffd8', 'hex'), Buffer.alloc(21), Buffer.from('ffd9', 'hex')]);
  const payload = [desktop, { ...desktop, id: 'capture-0-phone', viewport: 'phone', bytes: badPhone.toString('base64') },
    { ...desktop, id: 'capture-0-desktop-section', sectionId: `${fixtureId}-s0` }];
  const probe = createReferenceRendererProbe({ env, now, fetchMetadata: metadata, fetchRenderer: async () => Response.json(payload) });
  const result = await probe(request());
  assert.equal(result.status, 502);
  const receipt = await result.json();
  assert.equal(receipt.error, 'incomplete-capture');
  assert.deepEqual(receipt.views.map(view => view.id), ['capture-0-desktop']);
});

test('admits one request at a time, forwards cancellation and recovers after transport failure', async () => {
  const reached = Promise.withResolvers();
  let attempts = 0;
  const probe = createReferenceRendererProbe({ env, now, fetchMetadata: metadata, async fetchRenderer(_url, { signal }) {
    if (++attempts === 2) throw new Error(token);
    reached.resolve();
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  } });
  const controller = new AbortController();
  const first = probe(request({ signal: controller.signal }));
  await reached.promise;
  const busy = await probe(request());
  assert.equal(busy.status, 429);
  assert.equal(busy.headers.get('retry-after'), '2');
  controller.abort();
  const cancelled = await first;
  assert.equal(cancelled.status, 503);
  assert.equal((await cancelled.json()).error, 'cancelled');
  const failed = await probe(request());
  assert.equal(failed.status, 502);
  const body = await failed.text();
  assert.match(body, /renderer-unavailable/);
  assert(!body.includes(token));
  assert.equal(attempts, 2);
});

test('separate probe recipe allows only its locked runtime and stays out of the main image', async () => {
  const [recipe, ignore, mainRecipe] = await Promise.all([
    readFile(new URL('./Dockerfile.probe', import.meta.url), 'utf8'),
    readFile(new URL('./Dockerfile.probe.dockerignore', import.meta.url), 'utf8'),
    readFile(new URL('../../Dockerfile', import.meta.url), 'utf8'),
  ]);
  assert.deepEqual(ignore.trim().split(/\r?\n/), ['**', '!package.json', '!package-lock.json', '!tools/',
    '!tools/reference-import-renderer.mjs', '!tools/reference-source-snapshot.mjs', '!tools/reference-renderer/', '!tools/reference-renderer/probe.mjs']);
  const copyInputs = [...recipe.matchAll(/^COPY (?:--chown=node:node )?(.+) \.\S*$/gm)]
    .flatMap(match => match[1].split(' '));
  assert.deepEqual(copyInputs, ['package.json', 'package-lock.json', 'tools/reference-import-renderer.mjs',
    'tools/reference-source-snapshot.mjs', 'tools/reference-renderer/probe.mjs']);
  assert.match(recipe, /^USER node$/m);
  assert.match(recipe, /npm ci --omit=dev --ignore-scripts/);
  assert.doesNotMatch(recipe, /playwright|OPENAI|TURNSTILE|dist\//i);
  assert.doesNotMatch(mainRecipe, /probe\.mjs/);
});
