import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { analyzeCapture, capturePublicSite } from './migration-capture.mjs';
import { fetchPublicDocument, isPublicAddress, normalizePublicUrl } from './public-capture.mjs';

const root = new URL('https://restaurant.example.org/');
const page = `<!doctype html><html><head><meta property="og:site_name" content="Juniper Kitchen">
<script type="application/ld+json">{"@type":"Restaurant","name":"Juniper Kitchen","openingHours":["Mo 09:00-17:00"],
"hasMenu":{"@type":"Menu","hasMenuItem":[{"@type":"MenuItem","name":"Lunch bowl","offers":{"price":12.5,"priceCurrency":"USD"}}]}}</script></head>
<body><main><h1>Lunch at Juniper</h1><p>Lunch bowl US$12.50</p><p>Green salad €8.20</p><p>Market loaf $6.00</p>
<a href="/menu/">Menu</a><a href="https://elsewhere.example.org/contact">Contact</a><iframe src="https://elsewhere.example.org/"></iframe>
<form><input></form><script>/* the capture must exclude this source */</script></main></body></html>`;

function response(statusCode, headers = {}, chunks = []) {
  return Object.assign(Readable.from(chunks), { statusCode, headers });
}
const publicPeer = { address: '8.8.8.8', family: 4 };
const signal = () => new AbortController().signal;

test('only public DNS answers and an approved same-host HTTPS path reach the downloader', async () => {
  for (const address of ['127.0.0.1', '169.254.169.254', '100.64.0.3', '10.0.0.2', '192.168.1.1', '::1', '::ffff:8.8.8.8', 'fc01::5', '2002::1']) {
    assert.equal(isPublicAddress(address), false, address);
  }
  assert(isPublicAddress(publicPeer.address));
  assert(isPublicAddress('2606:4700:4700::1111'));
  for (const uri of ['http://restaurant.example.org/', 'https://127.0.0.1/', 'https://[::1]/', 'https://restaurant.example.org:8443/', 'https://user@restaurant.example.org/']) {
    assert.throws(() => normalizePublicUrl(uri));
  }
  assert.throws(() => normalizePublicUrl('https://elsewhere.example.org/', root));
  let calls = 0;
  await assert.rejects(fetchPublicDocument(root.href, {
    resolve: async () => [publicPeer, { address: '192.168.0.1', family: 4 }],
    get: async () => { calls++; },
  }), /destination/);
  assert.equal(calls, 0);
  await assert.rejects(fetchPublicDocument(root.href, {
    resolve: async () => [publicPeer],
    get: async () => { calls++; return response(302, { location: 'https://elsewhere.example.org/' }); },
  }));
  assert.equal(calls, 1);
});

test('redirects are resolved again and HTML is restricted by media type, encoding and byte bound', async () => {
  const visits = [];
  let lookups = 0;
  const resolve = async () => { lookups++; return [publicPeer]; };
  const actual = await fetchPublicDocument(root.href, {
    resolve,
    get: async (target, peer) => {
      visits.push(target.pathname);
      assert.deepEqual(peer, publicPeer);
      return target.pathname === '/' ? response(301, { location: '/menu/' })
        : response(200, { 'content-type': 'text/html; charset=utf-8' }, [Buffer.from('Menu')]);
    },
  });
  assert.deepEqual(visits, ['/', '/menu/']);
  assert.equal(lookups, 2);
  assert.equal(actual.bytes.toString(), 'Menu');
  for (const [headers, error] of [[{ 'content-type': 'image/svg+xml' }, /format/],
    [{ 'content-type': 'text/html', 'content-encoding': 'gzip' }, /format/], [{ 'content-type': 'text/html' }, /size/]]) {
    await assert.rejects(fetchPublicDocument(root.href, {
      resolve, max: 20,
      get: async () => response(200, headers, [Buffer.alloc(30)]),
    }), error);
  }
});

test('cancelled capture does not resolve or connect to a source', async () => {
  const stop = new AbortController();
  const reason = new Error('Import cancelled');
  stop.abort(reason);
  await assert.rejects(fetchPublicDocument(root.href, {
    signal: stop.signal,
    resolve: () => assert.fail('A cancelled import must not start DNS work'),
    get: () => assert.fail('A cancelled import must not connect'),
  }), error => error === reason);

  const pending = new AbortController();
  await assert.rejects(fetchPublicDocument(root.href, {
    signal: pending.signal,
    resolve: async () => {
      queueMicrotask(() => pending.abort(reason));
      return new Promise(() => {});
    },
    get: () => assert.fail('A cancelled import must not connect'),
  }), error => error === reason);
});

test('content and screenshot data retain USD and exclude executable elements and off-site requests', async () => {
  const analyzed = analyzeCapture([{ url: root, html: page }], root);
  assert.equal(analyzed.name, 'Juniper Kitchen');
  assert.deepEqual(analyzed.hours, ['Mo 09:00-17:00']);
  assert.equal(analyzed.menu[0].price, 'US$12.50');
  assert.deepEqual(analyzed.menu.slice(1).map(item => item.price), ['', '']);
  assert.equal(analyzed.uncertainPrices, 2);
  assert.doesNotMatch(JSON.stringify(analyzed.snapshot), /iframe|form|input|script|https?:/);
  const fetched = [];
  const captured = await capturePublicSite(root.href, signal(), async input => {
    fetched.push(input);
    return { url: new URL(input), bytes: Buffer.from(page) };
  });
  assert.deepEqual(fetched, [root.href, new URL('menu/', root).href]);
  assert.equal(captured.pages.length, 2);
});

test('visit extraction recognizes matching hours and rejects a late conflicting schedule', () => {
  const html = '<main><h1>Juniper Kitchen</h1><address>12 Pine Road</address>' +
    '<p>Mon–Fri 9am – 5pm</p><p>MON 09:00–17:00</p><p>Sat 10am to 4pm</p>' +
    '<p>Sunday Closed</p><p>Su closed</p></main>';
  const single = analyzeCapture([{ url: root, html }], root);
  assert.equal(single.visitNeedsReview, false);
  assert.deepEqual(single.hours, ['Mon–Fri 9am – 5pm', 'Sat 10am to 4pm', 'Sunday Closed']);
  assert.deepEqual(single.details, ['12 Pine Road']);

  const other = new URL('/locations/', root);
  const repeats = Array.from({ length: 10 }, (_, i) => `<p>Wednesday: 09:00–17:00 (listing ${i + 1})</p>`).join('');
  const conflict = analyzeCapture([{ url: root, html }, { url: other, html: `<main>${repeats}<p>WED 8am – 4pm</p></main>` }], root);
  assert.equal(conflict.visitNeedsReview, true);
  assert.deepEqual(conflict.hours, []);
  assert.deepEqual(conflict.details, []);
  assert.equal(conflict.name, 'Juniper Kitchen');
  assert.ok(conflict.snapshot.tree);
});

test('multiple structured restaurant addresses need a location choice even with matching hours', () => {
  const schema = [12, 35].map(number => ({
    '@type': 'Bakery', name: 'Juniper Kitchen', address: { streetAddress: `${number} Pine Road` }, openingHours: ['Mo 09:00-17:00'],
  }));
  const html = `<head><script type="application/ld+json">${JSON.stringify(schema)}</script></head><main><h1>Juniper Kitchen</h1></main>`;
  const result = analyzeCapture([{ url: root, html }], root);
  assert.equal(result.visitNeedsReview, true);
  assert.deepEqual(result.hours, []);
  assert.deepEqual(result.details, []);
});
