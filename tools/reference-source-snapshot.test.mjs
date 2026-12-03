import assert from 'node:assert/strict';
import test from 'node:test';
import { parse } from 'parse5';
import { prepareReferenceSourceSnapshots, referenceSourceDocument, referenceSourceLimits } from './reference-source-snapshot.mjs';

const origin = 'https://fixture.example.org';

function* nodes(root) {
  yield root;
  for (const child of root.childNodes ?? []) yield* nodes(child);
}

const element = (tree, name) => [...nodes(tree)].find(node => node.tagName === name);
const attribute = (node, name) => node?.attrs?.find(item => item.name === name)?.value;

test('uses bounded source markup and media queries while dropping navigable resources and forged markers', async () => {
  const html = `<!doctype html><html lang="en" class="site"><head>
    <base href="https://elsewhere.example.org/"><meta http-equiv="refresh" content="0; url=/unwanted">
    <style>.hero{display:grid;grid-template-columns:1fr 1fr}
      @media (width < 600px){.hero{grid-template-columns:1fr}}</style>
    </head><body class="store"><header><a href="https://outside.example.org/" class="home">Brand</a></header>
    <div role="main"><section class="hero"><h1 data-section="forged" onclick="ignored()">Fresh morning coffee</h1>
    <figure><img loading="lazy" width="900" height="600" src="/image.jpg" srcset="/image-2.jpg 2x" alt="Counter"></figure>
    <p class="blurb" style="display:grid;gap:20px">A sunny counter</p>
    <p style="background:url(https://outside.example.org/identity)">Always available</p>
    <form action="/checkout"><input name="private"><p>Checkout widget</p></form>
    <script>runOriginal()</script><iframe src="/frame">fallback</iframe><svg><foreignObject><p>Embedded SVG</p></foreignObject></svg>
    <shop-panel class="custom"><span>Source component layout</span></shop-panel></section></div></body></html>`;
  const snapshots = await prepareReferenceSourceSnapshots([{ id: 'fixture', url: origin, html }], {
    rolesByPage: new Map([['fixture', [{ id: 'fixture-s0' }, { id: 'fixture-s2' }]]]),
  });
  const snapshot = snapshots.get('fixture');
  assert.match(snapshot.css, /@media \(width < 600px\)/);
  const readBack = referenceSourceDocument(snapshot, new Set(['fixture-s0', 'fixture-s2']));
  const doc = parse(readBack);
  assert.equal(attribute(element(doc, 'html'), 'class'), 'site');
  assert.equal(attribute(element(doc, 'body'), 'class'), 'store');
  assert.equal(attribute(element(doc, 'h1'), 'data-section'), 'fixture-s0');
  assert.equal(attribute(element(doc, 'figure'), 'data-section'), undefined);
  const img = element(doc, 'img');
  assert.deepEqual(Object.fromEntries(img.attrs.map(attr => [attr.name, attr.value])),
    { width: '900', height: '600', alt: '', 'data-section': 'fixture-s2' });
  assert.match(readBack, /:where\(img\[width="900"\]\[height="600"\]\)\{aspect-ratio:900\/600}/);
  assert.match(readBack, /:where\(img\).*\.hero\{display:grid/);
  assert.match(readBack, /\.hero\{grid-template-columns:1fr}/);
  assert.equal(attribute(element(doc, 'a'), 'href'), undefined);
  assert.equal(attribute(element(doc, 'p'), 'style'), 'display:grid;gap:20px');
  assert.ok(element(doc, 'shop-panel'));
  assert.doesNotMatch(readBack, /forged|onclick|<svg|Embedded SVG|<form|private|Checkout widget|<script|<iframe|<base|outside\.example/);
  assert.match(readBack, /default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'/);
});

test('fetches link CSS once with original rule order and inline media scope', async () => {
  const html = `<style>.before{color:#000}</style><link rel="stylesheet" href="/assets/styles.css?v=4" media="screen and (max-width: 740px)">
    <style>.later{color:#fff}</style><main><h1>Same header</h1></main>`;
  const visited = [];
  const snapshots = await prepareReferenceSourceSnapshots(['/shop', '/story'].map((path, index) => ({
    id: `page${index}`, finalUrl: origin + path, html,
  })), {
    async fetchPage(address, options) {
      visited.push([address, options.accept, options.max]);
      assert.strictEqual(options.allowUrl(new URL(address)), true);
      assert.strictEqual(options.allowUrl(new URL(origin + '/assets/revised.css')), true);
      assert.strictEqual(options.allowUrl(new URL(origin + '/wp-admin/private.css')), false);
      assert.strictEqual(options.allowUrl(new URL('https://elsewhere.example.org/assets/styles.css')), false);
      return { url: new URL(address), bytes: Buffer.from('.remote{display:grid}'), type: 'text/css' };
    },
  });
  assert.deepEqual(visited, [[origin + '/assets/styles.css?v=4', 'text/css', referenceSourceLimits.cssBytes]]);
  assert.match(snapshots.get('page0').css, /\.before\{color:#000}[\s\S]+@media screen and \(max-width: 740px\)\{\n\.remote\{display:grid}\n}[\s\S]+\.later\{color:#fff}/);
  assert.equal(snapshots.get('page0').css, snapshots.get('page1').css);
});

test('does not admit off-origin, disallowed, active MIME, or oversized stylesheets', async () => {
  const html = `<link rel="stylesheet" href="https://elsewhere.example.org/site.css"><link rel="stylesheet" href="/blocked.css">
    <link rel="alternate stylesheet" href="/alternate.css"><link rel="stylesheet" disabled href="/disabled.css">
    <link rel="stylesheet" href="/shop?action=unsafe"><link rel="stylesheet" href="/wrong-mime.css">
    <link rel="stylesheet" href="/oversized.css"><link rel="stylesheet" href="/redirected.css">
    <style>/* .fake { color: red } */</style><main><h1>Still usable markup</h1></main>`;
  const visited = [];
  const snapshots = await prepareReferenceSourceSnapshots([{ id: 'home', url: origin, html }], {
    allowStylesheet: url => !['/blocked.css', '/private.css'].includes(url.pathname),
    async fetchPage(address, options) {
      const path = new URL(address).pathname;
      visited.push(path);
      assert.equal(options.allowUrl(new URL(origin + '/private.css')), false);
      const bytes = Buffer.from(path === '/oversized.css' ? '.hero{display:flex}'.repeat(5000) : '.hero{display:flex}');
      return {
        url: path === '/redirected.css' ? origin + '/private.css' : address,
        bytes, type: path === '/wrong-mime.css' ? 'text/html' : 'text/css',
      };
    },
  });
  assert.deepEqual(visited, ['/wrong-mime.css', '/oversized.css', '/redirected.css']);
  assert.equal(snapshots.size, 0);
});

test('prioritizes base and content styles over earlier utility links while keeping the cascade order', async () => {
  const utility = Array.from({ length: 12 }, (_, index) => `<link rel="stylesheet" href="/utility-${index}.css">`).join('');
  const content = Array.from({ length: 9 }, (_, index) => `<link rel="stylesheet" href="/content-${index}.css">`).join('');
  const html = `<head>${utility}<link rel="stylesheet" href="/base.css"></head><main><h1>Storefront</h1>
    ${content}<style>.final{color:blue}</style></main>`;
  const requested = [];
  let inFlight = 0;
  let peak = 0;
  const snapshots = await prepareReferenceSourceSnapshots([{ id: 'home', url: origin, html }], {
    async fetchPage(address) {
      const name = new URL(address).pathname.slice(1, -4);
      requested.push(name);
      peak = Math.max(peak, ++inFlight);
      await Promise.resolve();
      inFlight--;
      return { url: address, bytes: Buffer.from(`.${name}{display:grid}`), type: 'text/css' };
    },
  });
  assert.deepEqual(requested, ['base', ...Array.from({ length: 9 }, (_, index) => `content-${index}`)]);
  assert.equal(peak, 3);
  const snapshot = snapshots.get('home');
  assert.match(snapshot.css, /\.base\{display:grid}[\s\S]+\.content-0\{display:grid}[\s\S]+\.content-8\{display:grid}[\s\S]+\.final\{color:blue}/);
  assert.equal(snapshot.omittedStylesheets, 12);
});

test('worker revalidates guessed HTML and escapes a closing style tag before composing the document', () => {
  const html = `<html onload="owned()"><head><link rel="stylesheet" href="https://site.example.org/active.css">
    <script>head side</script></head><body><h1 data-section="home-s0" onclick="owned()">Read</h1>
    <h2 data-section="home-s0">Duplicate</h2><p data-section="fake">Unknown</p>
    <a href="https://site.example.org/active">Link</a></body></html>`;
  const css = 'h1{color:red} </sTyLe><script>owned()</script><style>body{color:black}';
  const result = referenceSourceDocument({ html, css }, new Set(['home-s0']));
  const doc = parse(result);
  const body = element(doc, 'body');
  assert.equal([...nodes(doc)].filter(node => node.tagName === 'style').length, 2);
  assert.equal(element(doc, 'script'), undefined);
  assert.equal(element(doc, 'link'), undefined);
  assert.equal(attribute(element(body, 'a'), 'href'), undefined);
  assert.equal(attribute(element(body, 'h1'), 'data-section'), 'home-s0');
  assert.equal(attribute(element(body, 'h2'), 'data-section'), undefined);
  assert.equal(attribute(element(body, 'p'), 'data-section'), undefined);
  assert.ok(!result.includes('onload=') && !result.includes('onclick='));
  assert.equal(referenceSourceDocument({ html, css }, new Set(['not-present'])), null);
  assert.equal(referenceSourceDocument({ html: '<body>  </body>', css }), null);
  assert.equal(referenceSourceDocument({ html, css: ' '.repeat(referenceSourceLimits.cssBytes + 1) }), null);
});

test('preserves a well-formed leading sample within UTF-8 markup and styles budgets', async () => {
  const html = '<main><h1 style="padding:20px">Coffee counter</h1>' +
    Array.from({ length: 500 }, () => `<p class="example">${'🎨'.repeat(50)}</p>`).join('') + '</main>';
  const snapshot = (await prepareReferenceSourceSnapshots([{ id: 'sample', url: origin, html }])).get('sample');
  assert(Buffer.byteLength(snapshot.html) <= referenceSourceLimits.htmlBytes);
  assert(snapshot.html.endsWith('</main></body></html>'));
  assert.match(snapshot.html, /Coffee counter/);
  assert(referenceSourceDocument(snapshot, new Set(['sample-s0'])));
  assert.equal((await prepareReferenceSourceSnapshots([{ id: 'unmeasured', url: origin, html: '<p>No visual CSS</p>' }])).size, 0);
});

test('cancellation exits stylesheet acquisition instead of producing a partial result', async () => {
  const control = new AbortController();
  const html = '<link rel="stylesheet" href="/site.css"><h1>Some content</h1>';
  await assert.rejects(prepareReferenceSourceSnapshots([{ id: 'home', url: origin, html }], {
    signal: control.signal,
    async fetchPage(_address, { signal }) {
      control.abort(new Error('fixture stopped'));
      signal.throwIfAborted();
    },
  }), /fixture stopped/);
});
