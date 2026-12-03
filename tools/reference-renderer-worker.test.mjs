import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createChromiumLauncher, createReferenceWorker } from './reference-renderer/worker.mjs';
import { createCloudRunRendererIdentity, createRemoteReferenceRenderer, prepareReferenceRenderPages,
  renderReferenceScreenshots } from './reference-import-renderer.mjs';

const fixtureToken = 'test-renderer-worker-key-at-least-32';
const fixtureHeaders = { 'x-serverless-authorization': 'Bearer platform-fixture',
  authorization: `Bearer ${fixtureToken}`, 'content-type': 'application/json' };
const pages = [{ id: 'home', title: 'Fixture', sections: [{ id: 'home-s0', tag: 'h1', text: 'Fixture cafe' }] }];
const endpoint = 'https://fixture-worker.a.run.app/render';
const audience = new URL(endpoint).origin;
const managed = { K_SERVICE: 'bagged-app', K_REVISION: 'bagged-app-qa' };

function identityFixture(exp, target = audience) {
  const claims = Buffer.from(JSON.stringify({ aud: target, exp })).toString('base64url');
  return `fixture-header.${claims}.fixture-signature`;
}

const identityResponse = value => new Response(value, { headers: { 'Metadata-Flavor': 'Google' } });

function request({ path = '/render', method = 'POST', headers = fixtureHeaders, body = JSON.stringify(pages), signal } = {}) {
  return new Request(`https://fixture-worker.run.app${path}`, { method, headers, signal,
    ...(method === 'POST' && { body }) });
}

test('worker requires platform and shared authorization before administering any render operation', async () => {
  let launches = 0;
  const { handle } = createReferenceWorker({ token: fixtureToken, launchBrowser() { launches++; } });
  const absent = { authorization: fixtureHeaders.authorization, 'content-type': 'application/json' };
  assert.equal((await handle(request({ headers: absent }))).status, 401);
  assert.equal((await handle(request({ headers: { ...fixtureHeaders, authorization: 'Bearer missing' } }))).status, 401);
  assert.equal((await handle(request({ method: 'GET' }))).status, 405);
  assert.equal((await handle(request({ path: '/render?remote=example' }))).status, 404);
  assert.equal((await handle(request({ path: '/anything-else' }))).status, 404);
  assert.equal((await handle(request({ body: '[invalid' }))).status, 400);
  const response = await handle(request({ body: '[]' }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), []);
  assert.equal(launches, 0);
});

function stalledBrowser() {
  const contentStarted = Promise.withResolvers();
  const closed = [];
  let launches = 0;
  return { closed, started: contentStarted.promise, launches: () => launches, async launch() {
    launches++;
    return {
      async newContext() {
        return { async route() {}, async routeWebSocket() {},
          async newPage() {
            return { setContent() { contentStarted.resolve(); return new Promise(() => {}); } };
          },
          async close() { closed.push('context'); },
        };
      },
      async close() { closed.push('browser'); },
    };
  } };
}

test('single-job admission, service shutdown and disconnected request cleanup', async () => {
  const browser = stalledBrowser();
  const worker = createReferenceWorker({ token: fixtureToken, launchBrowser: browser.launch });
  const client = new AbortController();
  const openRequest = worker.handle(request({ signal: client.signal }));
  await browser.started;
  const overloaded = await worker.handle(request());
  assert.equal(overloaded.status, 429);
  assert.equal(overloaded.headers.get('retry-after'), '2');
  assert.equal(browser.launches(), 1);
  client.abort();
  assert.equal((await openRequest).status, 503);
  assert.deepEqual(browser.closed, ['context', 'browser']);

  const newerBrowser = stalledBrowser();
  const stopping = createReferenceWorker({ token: fixtureToken, launchBrowser: newerBrowser.launch });
  const active = stopping.handle(request());
  await newerBrowser.started;
  await stopping.stop();
  assert.equal((await active).status, 503);
  assert.deepEqual(newerBrowser.closed, ['context', 'browser']);
  assert.equal((await stopping.handle(request())).status, 503);
  assert.equal(newerBrowser.launches(), 1);
});

test('worker enforces its request deadline and closes the stalled browser before releasing capacity', async () => {
  const browser = stalledBrowser();
  const worker = createReferenceWorker({ token: fixtureToken, launchBrowser: browser.launch, timeoutMs: 50 });
  const alive = setTimeout(() => {}, 100);
  try {
    assert.equal((await worker.handle(request())).status, 504);
    assert.deepEqual(browser.closed, ['context', 'browser']);
    assert.equal((await worker.handle(request({ body: '[]' }))).status, 200);
  } finally {
    clearTimeout(alive);
  }
});

test('Chromium launcher requires the sandbox and provides a fixed process environment', async () => {
  const launch = createChromiumLauncher({ launch: options => options });
  const options = await launch({ signal: new AbortController().signal });
  assert.equal(options.chromiumSandbox, true);
  assert.equal(options.timeout, 4_000);
  assert.ok(options.args.includes('--host-resolver-rules=MAP * ~NOTFOUND'));
  assert.deepEqual(Object.keys(options.env).sort(), ['HOME', 'LANG', 'PATH', 'TMPDIR']);
  const aborted = new AbortController();
  aborted.abort();
  assert.throws(() => launch({ signal: aborted.signal }), { name: 'AbortError' });
});

test('renderer Docker build inputs pin matching browser and library versions and admit only runtime files', async () => {
  const text = path => readFile(new URL(path, import.meta.url), 'utf8');
  const [dockerfile, ignore, manifestText, lockText] = await Promise.all([
    text('../Dockerfile.reference-renderer'), text('../Dockerfile.reference-renderer.dockerignore'),
    text('./reference-renderer/package.json'), text('./reference-renderer/package-lock.json'),
  ]);
  const manifest = JSON.parse(manifestText);
  const lock = JSON.parse(lockText);
  const version = /FROM mcr\.microsoft\.com\/playwright:v([0-9.]+)-noble@sha256:[a-f0-9]{64}/.exec(dockerfile)?.[1];
  assert.ok(version);
  assert.equal(manifest.dependencies['playwright-core'], version);
  assert.equal(lock.packages['node_modules/playwright-core'].version, version);
  assert.match(lock.packages['node_modules/playwright-core'].integrity, /^sha512-/);
  assert.match(dockerfile, /npm ci --omit=dev --ignore-scripts/);
  assert.match(dockerfile, /USER pwuser/);
  assert.equal(ignore.trim().split(/\r?\n/)[0], '**');
  for (const line of dockerfile.matchAll(/^COPY (.+) \.[^\r\n]*$/gm)) {
    for (const file of line[1].split(' ')) assert.ok(ignore.trim().split(/\r?\n/).includes(`!${file}`), file);
  }
  assert.doesNotMatch(ignore, /\*\*\s+!\.env|!dist|!\.local|!\.git/);
});

test('managed identity requests only the configured worker audience and refreshes its bounded cache', async () => {
  let epoch = 1_800_000_000_000;
  let metadataCalls = 0;
  const acquire = createCloudRunRendererIdentity({ endpoint, env: managed, now: () => epoch, fetchMetadata: async (url, init) => {
    metadataCalls++;
    assert.equal(url, 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=https%3A%2F%2Ffixture-worker.a.run.app');
    assert.equal(init.redirect, 'error');
    assert.deepEqual(init.headers, { 'Metadata-Flavor': 'Google' });
    return identityResponse(identityFixture(epoch / 1000 + 3600));
  } });
  const identities = await Promise.all([acquire(audience), acquire(audience)]);
  assert.equal(identities[0], identities[1]);
  assert.equal(metadataCalls, 1);
  await assert.rejects(acquire('https://another.run.app'), /audience is invalid/);

  epoch += 3539_000;
  assert.equal(await acquire(audience), identities[0]);
  assert.equal(metadataCalls, 1);
  epoch += 1_000;
  assert.notEqual(await acquire(audience), identities[0]);
  assert.equal(metadataCalls, 2);
  assert.throws(() => createCloudRunRendererIdentity({ endpoint, env: { K_SERVICE: managed.K_SERVICE } }), /managed Cloud Run/);
  assert.throws(() => createCloudRunRendererIdentity({ endpoint: 'https://example.test/render', env: managed }), /fixed Cloud Run/);
});

test('failed managed identity never reaches the renderer and malformed metadata never enters the cache', async () => {
  const epoch = 1_800_000_000;
  let metadataCalls = 0;
  let renderCalls = 0;
  const metadata = [identityResponse(identityFixture(epoch + 3600, 'https://other.run.app')),
    identityResponse(identityFixture(epoch + 30)), identityResponse(identityFixture(epoch + 99_000)),
    identityResponse('a'.repeat(6_000)), new Response(identityFixture(epoch + 3600)),
    identityResponse(identityFixture(epoch + 3600))];
  const acquire = createCloudRunRendererIdentity({ endpoint, env: managed, now: () => epoch * 1000,
    fetchMetadata: async () => metadata[metadataCalls++] });
  const remote = createRemoteReferenceRenderer({ endpoint, token: fixtureToken, getIdentityToken: acquire, fetch: async (url, init) => {
    renderCalls++;
    assert.equal(url.href, endpoint);
    assert.equal(init.headers.authorization, fixtureHeaders.authorization);
    assert.equal(init.headers['x-serverless-authorization'], `Bearer ${identityFixture(epoch + 3600)}`);
    return Response.json([]);
  } });
  const routes = [{ id: 'home', title: 'Fixture', html: '<main><h1>Fixture cafe</h1></main>' }];
  for (let attempt = 0; attempt < 5; attempt++) await assert.rejects(remote(routes), /Renderer identity is unavailable/);
  assert.equal(renderCalls, 0);
  assert.deepEqual(await remote(routes), []);
  assert.equal(renderCalls, 1);
  assert.equal(metadataCalls, 6);
});

test('one cancelled import does not cancel or repeat identity acquisition for another import', async () => {
  const epoch = 1_800_000_000;
  const metadata = Promise.withResolvers();
  let metadataCalls = 0;
  const acquire = createCloudRunRendererIdentity({ endpoint, env: managed, now: () => epoch * 1000, fetchMetadata: async () => {
    metadataCalls++;
    return metadata.promise;
  } });
  const caller = new AbortController();
  const first = acquire(audience, caller.signal);
  const second = acquire(audience);
  caller.abort();
  await assert.rejects(first, { name: 'AbortError' });
  metadata.resolve(identityResponse(identityFixture(epoch + 3600)));
  assert.equal(await second, identityFixture(epoch + 3600));
  assert.equal(metadataCalls, 1);
});

test('managed metadata cannot make a render wait past the identity deadline', async () => {
  const acquire = createCloudRunRendererIdentity({ endpoint, env: managed, fetchMetadata: () => new Promise(() => {}) });
  const keepAlive = setTimeout(() => {}, 2_500);
  try {
    await assert.rejects(acquire(audience), /Renderer identity is unavailable/);
  } finally {
    clearTimeout(keepAlive);
  }
});

test('explicit layout hints reach the inert reconstruction without transporting external styles or code', async () => {
  const html = '<main><h1>Welcome</h1><p>Daily baking</p><img alt="Bread" src="https://outside.test/raw.jpg"><p>Open daily</p></main>';
  const split = { groupId: 'section-a', pattern: 'split', css: 'url(https://outside.test/unsafe.css)' };
  const hints = new Map([['home-s0', split], ['home-s1', split], ['home-s2', split],
    ['home-s3', { groupId: 'section-b', pattern: 'evil-pattern' }]]);
  const sourcePages = prepareReferenceRenderPages([{ id: 'home', title: 'Fixture', html }], { layoutByPage: new Map([['home', hints]]) });
  assert.deepEqual(sourcePages[0].sections.map(section => section.layout), [
    { groupId: 'section-a', pattern: 'split' }, { groupId: 'section-a', pattern: 'split' },
    { groupId: 'section-a', pattern: 'split' }, undefined,
  ]);
  const views = [];
  await renderReferenceScreenshots(sourcePages, { launchBrowser: async () => ({
    async newContext() {
      return { async route() {}, async routeWebSocket() {}, async close() {}, async newPage() {
        return { async screenshot() { return new Uint8Array(); }, async setContent(markup) { views.push(markup); },
          locator() { return { async boundingBox() { return null; } }; } };
      } };
    },
    async close() {},
  }) });
  assert.equal(views.length, 2);
  for (const markup of views) {
    assert.match(markup, /class="layout layout-split" data-section="home-s0"><div><section><h1>Welcome<\/h1>/);
    assert.match(markup, /<section data-section="home-s3"><p>Open daily/);
    assert.match(markup, /@media.*layout-split.*grid-template-columns:minmax\(0,1fr\)/);
    assert.doesNotMatch(markup, /outside\.test|evil-pattern|unsafe\.css/);
  }
});
