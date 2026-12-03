import assert from 'node:assert/strict';
import test from 'node:test';
import { createRemoteReferenceRenderer, handleReferenceRenderRequest, prepareReferenceRenderPages,
  referenceRenderLimits, referenceSourceSnapshotBudget, renderReferenceScreenshots } from './reference-import-renderer.mjs';
import { prepareReferenceSourceSnapshots } from './reference-source-snapshot.mjs';

const token = 'an-isolated-renderer-fixture-token-2026';
const endpoint = 'https://renderer-fixture.a.run.app/render';
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJCIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAMABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABwAF/8QAGhABAAEFAAAAAAAAAAAAAAAAAAIEBjaCsv/EABUBAQEAAAAAAAAAAAAAAAAAAAQG/8QAHBEAAgICAwAAAAAAAAAAAAAAAAEFNAJxcrHB/9oADAMBAAIRAxEAPwA5I9rY5Sb9yHBHtbHKTfuQc3XW/GNgrGXF9o2EklyrP//Z', 'base64');
const routes = [{ id: 'home', title: 'The Test Cafe', url: 'https://example.test/', html: `
<header><nav><a href="https://external.test/story">Story</a><a aria-label="Search" href="/search"></a></nav></header>
<main><script>unsafe-original-script</script><style>body{background:url(https://external.test/css)}</style>
<h1>Beans &lt;iframe&gt;</h1><p hidden>concealed</p><p>Roasted on site</p>
<img width="800" height="600" alt="Coffee bag" src="https://external.test/coffee.jpg" onerror="alert(1)"></main>
<footer><a href="/contact">Contact</a></footer>` }];
const rolesByPage = new Map([['home', [{ id: 'home-s0', role: 'hero' }]]]);
const sourceSnapshot = {
  html: '<html lang="en"><body class="storefront"><main class="source-grid"><h1 data-section="home-s0">Coffee by the window</h1><p>Shade in the morning</p></main></body></html>',
  css: '.source-grid{display:grid;grid-template-columns:2fr 1fr}@media(max-width:500px){.source-grid{grid-template-columns:1fr}}',
};

function browserHarness({ cancel, phoneFailure = false, cropIds = ['home-s0'] } = {}) {
  const calls = [];
  const launchBrowser = async () => ({
    async close() { calls.push('close-browser'); },
    async newContext(options) {
      calls.push(options);
      return {
        async close() { calls.push('close-context'); },
        async route(pattern, handler) {
          assert.equal(pattern, '**/*');
          await handler({ abort: reason => calls.push(reason) });
        },
        async routeWebSocket(pattern, handler) {
          assert.equal(pattern, '**/*');
          handler({ close: () => calls.push('close-socket') });
        },
        async newPage() {
          return {
            async setContent(markup, settings) {
              calls.push(markup);
              assert.equal(settings.waitUntil, 'domcontentloaded');
              if (phoneFailure && options.viewport.width === 390) throw new Error('Phone interrupted');
              cancel?.();
            },
            locator(selector) {
              assert.ok(cropIds.some(id => selector === `[data-section="${id}"]`));
              return { async boundingBox() { return { x: -2, y: 100.5, width: 500, height: 1400 }; } };
            },
            async screenshot(settings) {
              calls.push(settings);
              return jpeg;
            },
          };
        },
      };
    },
  });
  return { calls, launchBrowser };
}

test('extracts typed labels and image dimensions without sending source URLs, source code or hidden content', () => {
  const [page] = prepareReferenceRenderPages(routes, { rolesByPage });
  assert.deepEqual(page.header, ['Story', 'Search']);
  assert.deepEqual(page.footer, ['Contact']);
  assert.equal(page.cropId, 'home-s0');
  assert.deepEqual(page.sections, [{ id: 'home-s0', tag: 'h1', text: 'Beans <iframe>', image: null },
    { id: 'home-s1', tag: 'p', text: 'Roasted on site', image: null },
    { id: 'home-s2', tag: 'img', text: 'Coffee bag', image: { width: 800, height: 600 } }]);
  assert.doesNotMatch(JSON.stringify(page), /https:|external\.test|concealed|unsafe-original-script|onerror/);
  assert.equal(prepareReferenceRenderPages(routes, { rolesByPage: new Map() })[0].cropId, undefined);
  assert.equal(prepareReferenceRenderPages(Array.from({ length: 8 }, (_, index) => ({ ...routes[0], id: `p${index}` }))).length, 3);
});

test('source evidence uses the body landmark and consumes only the existing serialized request budget', () => {
  const roleMain = [{ ...routes[0], html: '<h1>Header chrome</h1><article role="main"><h1>Body title</h1></article>' }];
  const [main] = prepareReferenceRenderPages(roleMain, { rolesByPage, sourceSnapshots: new Map([['home', sourceSnapshot]]) });
  assert.deepEqual(main.sections, [{ id: 'home-s0', tag: 'h1', text: 'Body title', image: null }]);
  assert.deepEqual(main.snapshot, sourceSnapshot);

  const samples = Array.from({ length: 3 }, (_, index) => ({ ...routes[0], id: `route-${index}` }));
  const largeSnapshot = { html: '<body><main>' + 'é'.repeat(26 * 1024 - 64) + '</main></body>', css: ' '.repeat(76 * 1024),
    unsupportedField: 'discarded' };
  const brokenSnapshot = { html: 'é'.repeat(26 * 1024 + 1), css: '' };
  const pages = prepareReferenceRenderPages(samples, {
    sourceSnapshots: new Map([[samples[0].id, brokenSnapshot], [samples[1].id, largeSnapshot], [samples[2].id, largeSnapshot]]),
  });
  assert.equal(pages.length, 3);
  assert.deepEqual(pages.map(page => !!page.snapshot), [false, true, false]);
  assert.deepEqual(Object.keys(pages[1].snapshot), ['html', 'css']);
  assert.ok(Buffer.byteLength(JSON.stringify(pages)) < 256 * 1024);
});

test('shares one bounded request across three large source pages, keeping base CSS and truthful capture provenance', async () => {
  const samples = Array.from({ length: 3 }, (_, index) => ({ id: `route-${index}`, title: `Storefront ${index}`,
    url: 'https://example.test/', html: '<head><link rel="stylesheet" href="/utilities.css">' +
      '<link rel="stylesheet" href="/base.css"></head><main><h1>Original heading</h1>' +
      `<p class="feature">${'Visible café text. '.repeat(28)}</p>`.repeat(65) + '</main>',
  }));
  const wideStyle = '.base::before{content:"café";color:rebeccapurple}'.repeat(920);
  const styleBodies = new Map([['/base.css', wideStyle], ['/utilities.css', '.utility{margin:10px;padding:12px}'.repeat(610)]]);
  const fetchPage = async address => ({ url: address, type: 'text/css', bytes: Buffer.from(styleBodies.get(new URL(address).pathname)) });
  const full = await prepareReferenceSourceSnapshots(samples, { fetchPage });
  assert.equal(full.size, 3);
  assert([...full.values()].every(snapshot => Buffer.byteLength(JSON.stringify(snapshot)) > 106_000));
  assert.equal(prepareReferenceRenderPages(samples, { sourceSnapshots: full }).filter(page => page.snapshot).length, 2);

  const preparedPages = prepareReferenceRenderPages(samples);
  const sourceSnapshots = await prepareReferenceSourceSnapshots(samples, { fetchPage,
    totalSnapshotBytes: referenceSourceSnapshotBudget(preparedPages) });
  const pages = prepareReferenceRenderPages(samples, { preparedPages, sourceSnapshots });
  assert.ok(Buffer.byteLength(JSON.stringify(pages)) <= referenceRenderLimits.requestBytes);
  assert.deepEqual(pages.map(page => page.snapshot?.css), Array(3).fill(`${wideStyle}\n`));
  assert.ok(pages.every(page => page.snapshot.html.endsWith('</main></body></html>')));
  assert.ok([...sourceSnapshots.values()].every(snapshot => snapshot.omittedStylesheets === 1));

  const cropIds = preparedPages.map(page => page.cropId);
  const shots = await renderReferenceScreenshots(pages, { launchBrowser: browserHarness({ cropIds }).launchBrowser });
  const fullViews = shots.filter(shot => !shot.sectionId);
  assert.deepEqual(fullViews.map(({ pageId, viewport, source }) => [pageId, viewport, source]),
    samples.flatMap(({ id }) => [['desktop', 'sanitized-source'], ['phone', 'sanitized-source']].map(view => [id, ...view])));
  const partial = await renderReferenceScreenshots(pages, { launchBrowser: browserHarness({ cropIds, phoneFailure: true }).launchBrowser });
  assert.equal(partial.filter(shot => !shot.sectionId).length, 3);
  assert(partial.every(shot => shot.viewport === 'desktop'));
});

test('renders only inert markup in isolated desktop and phone contexts and clips a section inside each viewport', async () => {
  const { calls, launchBrowser } = browserHarness();
  const progress = [];
  const [full, crop, phone, phoneCrop] = await renderReferenceScreenshots(prepareReferenceRenderPages(routes),
    { launchBrowser, report: event => progress.push(event) });
  assert.deepEqual(calls.filter(item => item.viewport), [
    { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, offline: true, javaScriptEnabled: false, serviceWorkers: 'block' },
    { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, offline: true, javaScriptEnabled: false, serviceWorkers: 'block' },
  ]);
  for (const html of calls.filter(item => typeof item === 'string' && item.startsWith('<!doctype'))) {
    assert.match(html, /default-src 'none'/);
    assert.match(html, /Beans &lt;iframe&gt;/);
    assert.match(html, /aspect-ratio:800\/600.*800 × 600/);
    assert.doesNotMatch(html, /<iframe|https:|unsafe-original-script|alert\(|href=/);
  }
  assert.deepEqual(calls.filter(item => item.clip).map(({ clip }) => clip), [
    { x: 0, y: 101, width: 498, height: 320 }, { x: 0, y: 101, width: 390, height: 320 },
  ]);
  assert.deepEqual([full.viewport, crop.sectionId, phone.viewport, phoneCrop.sectionId], ['desktop', 'home-s0', 'phone', 'home-s0']);
  assert.equal(full.source, 'static-reconstruction');
  assert.equal(full.mime, 'image/jpeg');
  assert.equal(full.bytes, jpeg);
  for (const expected of ['blockedbyclient', 'close-socket', 'close-context']) {
    assert.equal(calls.filter(item => item === expected).length, 2);
  }
  assert.equal(calls.at(-1), 'close-browser');
  assert.deepEqual(progress.map(event => [event.completed, event.total]), [[1, 4], [2, 4], [3, 4], [4, 4]]);
});

test('returns completed views on one viewport failure and closes everything on caller cancellation', async () => {
  const partial = browserHarness({ phoneFailure: true });
  const pages = prepareReferenceRenderPages(routes);
  const shots = await renderReferenceScreenshots(pages, partial);
  assert.equal(shots.length, 2);
  assert.ok(shots.every(shot => shot.viewport === 'desktop'));
  assert.deepEqual(partial.calls.slice(-2), ['close-context', 'close-browser']);

  const controller = new AbortController();
  const interrupted = browserHarness({ cancel: () => controller.abort(new Error('Cancelled by user')) });
  await assert.rejects(renderReferenceScreenshots(pages, { ...interrupted, signal: controller.signal }), /Cancelled by user/);
  assert.equal(interrupted.calls.filter(item => item.type === 'jpeg').length, 0);
  assert.deepEqual(interrupted.calls.slice(-2), ['close-context', 'close-browser']);
});

test('captures sanitized source breakpoints over the worker protocol with isolated viewports', async () => {
  const { calls, launchBrowser } = browserHarness();
  const extra = { id: 'menu', title: 'Menu', html: '<main><h1>Counter menu</h1></main>' };
  const client = createRemoteReferenceRenderer({ endpoint, token, fetch: (url, init) => {
    const payload = JSON.parse(init.body);
    assert.deepEqual(payload[0].snapshot, sourceSnapshot);
    assert.equal(payload[1].snapshot, undefined);
    return handleReferenceRenderRequest(new Request(url, init), { token, launchBrowser });
  } });
  const shots = await client([...routes, extra], undefined, undefined, { rolesByPage, sourceSnapshots: new Map([['home', sourceSnapshot]]) });
  const documents = calls.filter(item => typeof item === 'string' && /^<!doctype/i.test(item));
  assert.equal(documents.length, 4);
  for (const html of documents.slice(0, 2)) {
    assert.match(html, /default-src 'none'/);
    assert.match(html, /class="storefront"/);
    assert.match(html, /@media\(max-width:500px\)/);
    assert.match(html, /Coffee by the window/);
    assert.doesNotMatch(html, /<script|<iframe|unsafe-original-script|onerror=/i);
  }
  assert.deepEqual(shots.map(({ viewport, sectionId, source }) => [viewport, sectionId ?? null, source]), [
    ['desktop', null, 'sanitized-source'], ['desktop', 'home-s0', 'sanitized-source'],
    ['phone', null, 'sanitized-source'], ['phone', 'home-s0', 'sanitized-source'],
    ['desktop', null, 'static-reconstruction'], ['phone', null, 'static-reconstruction'],
  ]);
  assert.ok(documents.slice(2).every(html => html.includes('Counter menu') && !html.includes('source-grid')));
  assert.ok(calls.filter(item => item.viewport).every(options => options.offline && !options.javaScriptEnabled && options.serviceWorkers === 'block'));
  assert.equal(calls.filter(item => item === 'blockedbyclient').length, 4);
  assert.equal(calls.filter(item => item === 'close-socket').length, 4);
});

test('the worker degrades an invalid optional snapshot to its typed reconstruction', async () => {
  const [page] = prepareReferenceRenderPages(routes, { rolesByPage });
  const { calls, launchBrowser } = browserHarness();
  const response = await handleReferenceRenderRequest(new Request(endpoint, { method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify([{ ...page, snapshot: { html: [], css: 'body{color:red}' } }]),
  }), { token, launchBrowser });
  assert.equal(response.status, 200);
  assert.ok((await response.json()).every(shot => shot.source === 'static-reconstruction'));
  const documents = calls.filter(item => typeof item === 'string' && /^<!doctype/i.test(item));
  assert.equal(documents.length, 2);
  assert.ok(documents.every(html => html.includes('Beans &lt;iframe&gt;') && !html.includes('color:red')));
});

test('worker rejects unauthenticated, invalid and oversized jobs before constructing a browser', async () => {
  let launches = 0;
  const config = { token, launchBrowser: async () => { launches++; } };
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  assert.equal((await handleReferenceRenderRequest(new Request(endpoint), config)).status, 401);
  assert.equal((await handleReferenceRenderRequest(new Request(endpoint, { headers }), config)).status, 405);
  assert.equal((await handleReferenceRenderRequest(new Request(endpoint, { method: 'POST', headers,
    body: JSON.stringify([{ id: 'a', sections: [{ id: 'escape', tag: 'iframe' }] }]) }), config)).status, 400);
  assert.equal((await handleReferenceRenderRequest(new Request(endpoint, { method: 'POST', headers,
    body: ' '.repeat(256 * 1024 + 1) }), config)).status, 400);
  assert.equal(launches, 0);
});

test('production client connects to the fixed authenticated worker without a listener or raw HTML', async () => {
  const { launchBrowser } = browserHarness();
  const client = createRemoteReferenceRenderer({ endpoint, token, getIdentityToken: async audience => {
    assert.equal(audience, 'https://renderer-fixture.a.run.app');
    return 'header.payload.signature';
  }, fetch: async (url, init) => {
    assert.equal(url.href, endpoint);
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers['x-serverless-authorization'], 'Bearer header.payload.signature');
    assert.doesNotMatch(init.body, /https:|external\.test|unsafe-original-script|onerror/);
    const result = await handleReferenceRenderRequest(new Request(url, init), { token, launchBrowser });
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    const [first, ...others] = await result.json();
    return Response.json([{ ...first, source: 'sanitized-source' }, first, ...others, first,
      { ...first, pageId: 'outside' }, { ...first, sectionId: 'missing' }]);
  } });
  const shots = await client(routes, undefined, undefined, { rolesByPage });
  assert.equal(shots.length, 4);
  assert.deepEqual(shots[0].bytes, jpeg);
  assert.ok(shots.every(shot => shot.pageId === 'home' && shot.source === 'static-reconstruction'));
  assert.throws(() => createRemoteReferenceRenderer({ endpoint: 'http://127.0.0.1:46235/', token }), /fixed Cloud Run/);
  assert.throws(() => createRemoteReferenceRenderer({ endpoint: 'https://example.test/', token }), /fixed Cloud Run/);
});
