import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { acceptPortfolioContent, acceptPortfolioTile, capturePortfolioView, normalizePortfolioManifest, PortfolioError } from '../playground/portfolio-export.mjs';
import { composePortfolio, portfolioDevices, portfolioTileHeight } from '../playground/portfolio-pdf.mjs';
import { archiveInputs } from './release-inputs.mjs';

const home = 'https://wpsandbox.wordpress.net/scope:proof/';
const routes = [
  { key: 'post-1', label: '  Home ', url: home },
  { key: 'post-5', label: 'À propos', url: home + 'about/' },
  { key: 'specials', label: 'Specials', url: home + '?post_type=food_special' },
];

function outlineDestinations(pdf) {
  const reference = (body, key) => Number(body.match(new RegExp(`/${key} (\\d+) 0 R`))?.[1]) || undefined;
  const object = id => pdf.match(new RegExp(`\\n${id} 0 obj\\n([^\\n]+)`))[1];
  const catalog = object(reference(pdf.slice(pdf.lastIndexOf('trailer')), 'Root'));
  const pageIds = [...object(reference(catalog, 'Pages')).matchAll(/(\d+) 0 R/g)].map(match => Number(match[1]));
  assert.match(catalog, /\/Lang \(en\)/);
  assert.doesNotMatch(catalog, /\/StructTreeRoot|\/MarkInfo/);
  const visited = new Set();
  function walk(parent) {
    const container = object(parent);
    const entries = [];
    let previous;
    let count = 0;
    for (let id = reference(container, 'First'); id; previous = id, id = reference(object(id), 'Next')) {
      assert(!visited.has(id), `Outline item ${id} recurs`);
      visited.add(id);
      const item = object(id);
      assert.equal(reference(item, 'Parent'), parent);
      assert.equal(reference(item, 'Prev'), previous);
      const title = Buffer.from(item.match(/\/Title <FEFF([\da-f]+)>/i)[1], 'hex').swap16().toString('utf16le');
      const page = pageIds.indexOf(Number(item.match(/\/Dest \[(\d+) 0 R \/Fit\]/)[1])) + 1;
      assert(page > 0);
      const children = walk(id);
      entries.push(children.count ? [title, page, children.entries] : [title, page]);
      count += 1 + children.count;
    }
    assert.equal(reference(container, 'Last'), previous);
    assert.equal(Number(container.match(/\/Count (\d+)/)?.[1] ?? 0), count);
    return { entries, count };
  }
  return walk(reference(catalog, 'Outlines')).entries;
}

test('both starters receive the PDF bridge from the fixtures archive', () => {
  const archives = archiveInputs({ media: {} });
  assert.deepEqual(archives.map(([name]) => name), ['food-site.zip', 'food-site-core.zip', 'bakery-fixtures.zip']);
  const fixtures = new Map(archives.find(([name]) => name === 'bakery-fixtures.zip')[1]);
  assert.equal(fixtures.get('bagged-layouts/workspace-portfolio.php'), 'tools/workspace-portfolio.php');
});

test('portfolio routes are canonical, unique, public candidates inside the active WordPress scope', () => {
  const manifest = normalizePortfolioManifest({ home, name: 'Local Bakery', pages: routes }, home);
  assert.equal(manifest.watermark, false);
  assert.equal(normalizePortfolioManifest({ home, pages: routes, watermark: true }, home).watermark, true);
  assert.equal(normalizePortfolioManifest({ home, pages: routes, watermark: 'true' }, home).watermark, false);
  assert.deepEqual(manifest.pages.map(({ label, url }) => [label, url]), [
    ['Home', home], ['À propos', home + 'about/'], ['Specials', home + '?post_type=food_special'],
  ]);
  for (const invalid of [
    'https://example.org/menu', 'https://wpsandbox.wordpress.net/scope:foreign/about/', home + 'wp-admin/users.php',
    home + 'wp-content/theme', home + 'about/?preview=true', home + 'about/#section', home + '%2fwp-admin',
    home + 'x/../../wp-login.php', home + '?page_id=88&preview=true', home + '?next=https://example.org',
  ]) {
    assert.throws(() => normalizePortfolioManifest({ home, pages: [{ ...routes[1], url: invalid }] }, home));
  }
  assert.throws(() => normalizePortfolioManifest({ home, pages: [routes[0], routes[0]] }, home));
  assert.throws(() => normalizePortfolioManifest({ home, pages: [routes[0], { ...routes[1], url: home }] }, home));
});

test('the capture accepts bounded, contiguous JPEG sections only', () => {
  const tile = { top: 200, height: 240, pixelWidth: 591, pixelHeight: 360, bytes: new Uint8Array([255, 216, 255, 217]).buffer };
  const options = { width: 394, expectedTop: 200, maxTileHeight: 700, availableBytes: 4 };
  assert.deepEqual(acceptPortfolioTile(tile, options), tile);
  for (const bad of [{ top: 201 }, { height: 0 }, { pixelWidth: 580 }, { bytes: new Uint8Array([1, 2, 3, 4]).buffer }]) {
    assert.throws(() => acceptPortfolioTile({ ...tile, ...bad }, options));
  }
  assert.throws(() => acceptPortfolioTile(tile, { ...options, availableBytes: 3 }), /size limit/);
  assert.throws(() => acceptPortfolioTile({ ...tile, top: 27990 }, { ...options, expectedTop: 27990 }));
});

test('capture retries one transient failure with a clean frame and leaves unrelated views independent', async () => {
  const [full, tablet, phone] = portfolioDevices;
  const signal = new AbortController().signal;
  const attempts = [];
  const capture = async (_page, device, _signal, _bytes, freshRenderer) => {
    attempts.push([device.key, Boolean(freshRenderer)]);
    const count = attempts.filter(([key]) => key === device.key).length;
    if (device === full && count === 1) throw new PortfolioError('Renderer missing', 'renderer');
    if (device === tablet) throw new PortfolioError('Preview did not connect', 'connection');
    if (device === phone && count === 1) throw new PortfolioError('Photo missing', 'photo');
    return device.key;
  };
  assert.equal(await capturePortfolioView(routes[0], full, signal, 1024, capture), 'full');
  await assert.rejects(() => capturePortfolioView(routes[0], tablet, signal, 1024, capture), /Preview did not connect/);
  assert.equal(await capturePortfolioView(routes[1], phone, signal, 1024, capture), 'phone');
  assert.deepEqual(attempts, [['full', false], ['full', true], ['tablet', false], ['tablet', false], ['phone', false], ['phone', false]]);
  let called = 0;
  const cancelled = new AbortController();
  await assert.rejects(() => capturePortfolioView(routes[0], full, cancelled.signal, 1024, async () => {
    called++;
    cancelled.abort();
    throw new PortfolioError('Renderer missing', 'renderer');
  }), { name: 'AbortError' });
  assert.equal(called, 1);
});

test('capture pins a working desktop photo, recovering the same attachment or its bundled seasonal backup', async () => {
  const script = await readFile(new URL('../wp-content/themes/food-site/assets/portfolio-preview.js', import.meta.url), 'utf8');
  const media = `${home}wp-content/uploads/2026/12/seasonal-christmas`;
  const large = `${media}-1024x683.jpg`;
  const original = `${media}.jpg`;
  const bundled = 'data:image/jpeg;base64,YmFrZXJ5';
  const frozen = 'data:image/jpeg;base64,cGhvdG8=';
  const scope = { origin: 'http://127.0.0.1:46235', route: 'specials', token: 'catalog' };
  function prepare(available, fixtureKey = 'seasonal-christmas') {
    const requests = [];
    const attrs = new Map([['src', large], ['srcset', `${large} 1024w`], ['sizes', '100vw']]);
    const image = { currentSrc: large, dataset: { baggedPhotoFixture: fixtureKey, baggedPhotoOriginal: original },
      getAttribute: name => attrs.get(name), removeAttribute: name => attrs.delete(name), getClientRects: () => [{}],
      closest: () => null, decode: async () => {} };
    const parent = { postMessage() {} };
    let receive;
    runInNewContext(script, {
      window: { parent, baggedPortfolioCapture: scope, html2canvas() {} },
      document: {
        images: [image], styleSheets: [], baseURI: home, documentElement: { scrollHeight: 800 },
        fonts: { ready: Promise.resolve() }, body: { scrollHeight: 800, querySelectorAll: () => [] },
        head: { append() {} }, createElement: () => ({}),
        querySelector: () => ({ textContent: JSON.stringify({ 'seasonal-christmas': bundled }) }),
      },
      addEventListener: (_, listener) => { receive = listener; }, removeEventListener() {},
      matchMedia: () => ({ matches: true }), getComputedStyle: () => ({}), scrollTo() {},
      requestAnimationFrame: callback => callback(), innerHeight: 900, location: new URL(home), URL,
      AbortSignal, setTimeout, clearTimeout,
      async fetch(url) {
        requests.push(url.href);
        return { ok: available.includes(url.href), blob: async () => ({ size: 8 }) };
      },
      FileReader: class { readAsDataURL() { this.result = frozen; this.onload(); } },
      Image: class { async decode() { assert.ok(this.src === frozen || this.src === bundled); } },
    });
    return new Promise(resolve => receive({ source: parent, origin: scope.origin,
      data: { ...scope, type: 'bagged:portfolio:capture', width: 1440, tileHeight: 650 },
      ports: [{ close() {}, postMessage: message => resolve({ type: message.type, code: message.code, requests,
        source: image.src, responsive: attrs.has('srcset') || attrs.has('sizes') }) }],
    }));
  }
  for (const [available, requests, source] of [
    [[large], [large], frozen], [[original], [large, original], frozen], [[], [large, original], bundled],
  ]) {
    assert.deepEqual(await prepare(available), { type: 'rendering', code: undefined, requests, source, responsive: false });
  }
  assert.deepEqual(await prepare([], 'unrelated-photo'), { type: 'error', code: 'photo', requests: [large, original],
    source: undefined, responsive: true });
});

test('PDF includes ordered bookmarks, landscape sheets, continuation and omission labels, and a valid xref', async () => {
  const jpg = await readFile(new URL('../fixtures/media/preview/country-sourdough.jpg', import.meta.url));
  const bytes = jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength);
  const [full, tablet, phone] = portfolioDevices;
  assert.deepEqual(portfolioDevices.map(device => device.width), [1440, 768, 394]);
  const capture = (page, device, count) => ({ page, device, width: device.width,
    tiles: Array.from({ length: count }, (_, index) => ({ bytes, pixelWidth: 720, pixelHeight: 540,
      top: index * portfolioTileHeight(device), height: portfolioTileHeight(device) })) });
  const pdf = await composePortfolio({
    name: 'Café (Proof)', website: 'https://bagged.example/',
    captures: [capture(routes[0], full, 2), capture(routes[0], tablet, 1), capture(routes[0], phone, 2),
      capture(routes[1], phone, 1), capture(routes[2], tablet, 1)],
    omitted: [{ page: routes[1], device: tablet }],
  });
  assert.equal(pdf.type, 'application/pdf');
  const text = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.match(text, /\/MediaBox \[0 0 842 595\]/);
  assert.match(text, /\/Type \/Pages \/Count 9\b/);
  assert.match(text, /Opening views/);
  assert.match(text, /Full \| 1440 px \| 2 of 2/);
  assert.match(text, /Tablet omitted/);
  assert.deepEqual(outlineDestinations(text), [
    ['Cover', 1], ['Pages in this portfolio', 2],
    ['Home', 3, [['Full complete view', 4], ['Tablet complete view', 6]]],
    ['Specials', 7, [['Tablet complete view', 7]]],
    ['Phone views', 8, [['Home', 8], ['À propos', 8]]],
  ]);
  const brief = await composePortfolio({ name: 'Brief', captures: [capture(routes[0], full, 1)] });
  const briefText = Buffer.from(await brief.arrayBuffer()).toString('latin1');
  assert.match(briefText, /\/Type \/Pages \/Count 2\b/);
  assert.doesNotMatch(briefText, /Pages in this portfolio/);
  assert.deepEqual(outlineDestinations(briefText), [['Cover', 1], ['Home', 2, [['Full complete view', 2]]]]);
  assert.match(text, /\/URI \(https:\/\/bagged\.example\/\)/);
  assert.match(text, /\/Subtype \/Link[^\n]+\/Dest \[\d+ 0 R \/Fit\]/);
  assert.doesNotMatch(text, /\(Built with Bagged\)/);
  const start = Number(text.match(/startxref\n(\d+)\n%%EOF/)[1]);
  assert.equal(text.slice(start, start + 4), 'xref');
  const xref = text.slice(start).split('\n').slice(3, -6);
  for (const [index, line] of xref.entries()) {
    const offset = Number(line.slice(0, 10));
    assert.ok(text.slice(offset).startsWith(`${index + 1} 0 obj\n`));
  }
  await assert.rejects(() => composePortfolio({ name: 'Proof', captures: [], signal: AbortSignal.abort() }), { name: 'AbortError' });
  const marked = await composePortfolio({ name: 'Proof', captures: [capture(routes[0], full, 1)], watermark: true });
  const markedText = Buffer.from(await marked.arrayBuffer()).toString('latin1');
  const sheets = Number(markedText.match(/\/Type \/Pages \/Count (\d+)/)[1]);
  assert.equal(markedText.match(/\(Built with Bagged\)/g)?.length, sheets);
});

test('complete views retain selectable Unicode and safe links inside their screenshot bounds', async () => {
  const jpg = await readFile(new URL('../fixtures/media/preview/country-sourdough.jpg', import.meta.url));
  const bytes = jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength);
  const [full] = portfolioDevices;
  const page = { ...routes[0], url: 'https://wpsandbox.wordpress.net/scope:fixture/' };
  const box = { x: 12, y: 15, width: 145, height: 16 };
  const readable = 'Crème brûlée · US$8.29 · 抹茶';
  const content = acceptPortfolioContent({
    text: [{ ...box, value: readable }, { ...box, x: Infinity, value: 'Invalid' }],
    links: [page.url, 'https://example.com/menu?q=seasonal', 'https://wpsandbox.wordpress.net/scope:unselected/private/', 'javascript:alert(1)']
      .map(href => ({ ...box, href })),
  }, full.width, 110);
  assert.deepEqual(content.text.map(item => item.value), [readable]);
  const pdf = await composePortfolio({ name: 'Selection proof', captures: [{ page, device: full, width: full.width, content,
    tiles: [{ bytes, pixelWidth: 720, pixelHeight: 540, top: 0, height: 110 }] }] });
  const data = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.match(data, /Feff/i);
  assert.match(data, /62b98336/);
  assert.match(data, /3 Tr[^\n]+US\$8\.29/);
  assert.match(data, /\/URI \(https:\/\/example\.com\/menu\?q=seasonal\)/);
  assert.match(data, /\/Subtype \/Link[^\n]+\/Dest \[\d+ 0 R \/Fit\]/);
  assert.doesNotMatch(data, /unselected|javascript:/i);
});

test('PDF index wraps wide titles within their column and keeps complete rows above the footer', async () => {
  const jpg = await readFile(new URL('../fixtures/media/preview/country-sourdough.jpg', import.meta.url));
  const bytes = jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength);
  const [full, tablet] = portfolioDevices;
  const route = marker => ({ key: marker, label: `${'W'.repeat(36)} ${'W'.repeat(36)} ${marker}` });
  const captures = Array.from({ length: 13 }, (_, i) => ({ page: route(`Route${i}`), device: full, width: full.width,
    tiles: [{ bytes, pixelWidth: 720, pixelHeight: 540, top: 0, height: 120 }] }));
  const options = { name: 'Index proof', captures, omitted: [{ page: route('OnlyOmission'), device: tablet }] };
  const indexSheets = pdf => pdf.split('\nstream\n').filter(stream => stream.includes('(Pages in this portfolio) Tj'));
  const verify = async typography => {
    const pdf = Buffer.from(await (await composePortfolio({ ...options, typography })).arrayBuffer()).toString('latin1');
    const sheets = indexSheets(pdf);
    assert(sheets.length > 1);
    for (const stream of sheets) {
      const lines = [...stream.matchAll(/1 0 0 1 43 (\d+(?:\.\d+)?) Tm \((W+[^)]*)\) Tj/g)];
      assert(lines.length);
      for (const [, y, line] of lines) {
        assert((line.match(/W/g) || []).length * .944 * 12 <= 510);
        assert(Number(y) >= 80, 'All index text stays above the footer');
      }
    }
    const index = sheets.join('\n');
    for (const page of [...captures.map(capture => capture.page), options.omitted[0].page]) {
      assert.match(index, new RegExp(String.raw`(?:\(| )${page.key}\) Tj`));
    }
    assert.match(index, /\(Tablet omitted\) Tj/);
  };
  await verify(null);
  const widths = [];
  await verify({ title: () => null, measureLabel: (label, size) => label.length * size * .93,
    label(text, size, fill, maxWidth) { widths.push({ text, size, maxWidth }); return null; } });
  const labels = widths.filter(({ text, size }) => size === 12 && text.startsWith('W'));
  assert(labels.length);
  assert(labels.every(({ text, maxWidth }) => maxWidth === 510 && text.length * 12 * .93 <= maxWidth));
  assert.equal(widths.find(({ text }) => text === 'Tablet omitted')?.maxWidth, 226);
});

test('phone sheets keep matched segments paired and pack the longer remainder in order', async () => {
  const jpg = await readFile(new URL('../fixtures/media/preview/country-sourdough.jpg', import.meta.url));
  const bytes = jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength);
  const phone = portfolioDevices.find(device => device.key === 'phone');
  const height = portfolioTileHeight(phone);
  const capture = (page, label, count) => ({ page: { ...page, label }, device: phone, width: phone.width,
    tiles: Array.from({ length: count }, (_, index) => ({ bytes, pixelWidth: 720, pixelHeight: 540,
      top: index * height, height })) });
  const short = capture(routes[0], 'Short page', 2);
  const long = capture(routes[1], 'Long page', 5);
  for (const pair of [[short, long], [long, short]]) {
    const pdf = await composePortfolio({ name: 'Phone portfolio', captures: pair });
    const text = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
    assert.equal(text.match(/\/Type \/Pages \/Count (\d+)/)?.[1], '5');
    assert.deepEqual(outlineDestinations(text), [['Cover', 1], ['Phone views', 2, pair.map(item => [item.page.label, 2])]]);
    const sheets = text.split('(Phone views) Tj').slice(1);
    const placements = sheets.map(sheet => [...sheet.matchAll(/Tm \((Short page|Long page) \| (\d+ of \d+)\) Tj/g)]
      .map(match => match[1] + ' ' + match[2]));
    assert.deepEqual(placements, [
      pair.map(item => item.page.label + ' 1 of ' + item.tiles.length),
      pair.map(item => item.page.label + ' 2 of ' + item.tiles.length),
      ['Long page 3 of 5', 'Long page 4 of 5'],
      ['Long page 5 of 5'],
    ]);
    const widths = sheets.map(sheet => [...sheet.matchAll(/re W n (\d+) 0 0 [\d.]+ (\d+) [\d.]+ cm \/I/g)]
      .map(match => [Number(match[1]), Number(match[2])]));
    assert.deepEqual(widths, [
      [[286, 74], [286, 481]],
      [[286, 74], [286, 481]],
      [[286, 74], [286, 481]],
      [[286, 278]],
    ]);
  }
  const solo = await composePortfolio({ name: 'Single phone capture', captures: [long] });
  const soloText = Buffer.from(await solo.arrayBuffer()).toString('latin1');
  assert.equal(soloText.match(/\/Type \/Pages \/Count (\d+)/)?.[1], '4');
  assert.deepEqual(outlineDestinations(soloText), [['Cover', 1], ['Phone views', 2, [['Long page', 2]]]]);
  const soloPlacements = soloText.split('(Phone views) Tj').slice(1)
    .map(sheet => [...sheet.matchAll(/Tm \(Long page \| (\d of 5)\) Tj/g)].map(match => match[1]));
  assert.deepEqual(soloPlacements, [['1 of 5', '2 of 5'], ['3 of 5', '4 of 5'], ['5 of 5']]);
});
