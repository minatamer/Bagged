import assert from 'node:assert/strict';
import test from 'node:test';
import { parse } from 'parse5';
import { renderReferenceFixturePreview } from './reference-import-fixture-preview.mjs';
import { fetchReferenceImportFixture, referenceFixtureStylesheetPath, referenceImportFixtureOrigin as origin } from './reference-import-fixture.mjs';
import { prepareReferenceRebuild } from './reference-rebuild.mjs';
import { prepareReferenceSourceSnapshots, referenceSourceDocument } from './reference-source-snapshot.mjs';

const cdnPhoto = 'https://cdn.shopify.com/s/files/1/0000/0000/files/bagged-fixture-morning-filter-coffee.jpg';

function* descendants(node) {
  for (const child of node.childNodes ?? []) {
    yield child;
    yield* descendants(child);
  }
}

function attribute(node, name) {
  return node.attrs?.find(item => item.name === name)?.value;
}

test('disposable reference transport reads only explicitly approved fixture resources', async () => {
  const { url, type, bytes } = await fetchReferenceImportFixture(cdnPhoto, { max: 224_000, accept: 'image/jpeg,image/png' });
  assert.equal(url.href, cdnPhoto);
  assert.equal(type, 'image/jpeg');
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  await assert.rejects(fetchReferenceImportFixture(`${cdnPhoto}?different=1`), /destination/);
  await assert.rejects(fetchReferenceImportFixture('https://different.example.org/'), /destination/);
  await assert.rejects(fetchReferenceImportFixture(`${origin}/`, { allowUrl: () => false }), /destination/);
  await assert.rejects(fetchReferenceImportFixture(`${origin}/`, { max: 200 }), /size/);
  await assert.rejects(fetchReferenceImportFixture(`${origin}/`, { accept: 'image/jpeg' }), /format/);
  await assert.rejects(fetchReferenceImportFixture(`${origin}/photos/unavailable-bread-counter.jpg`), { statusCode: 404 });
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(fetchReferenceImportFixture(`${origin}/`, { signal: abort.signal }), { name: 'AbortError' });
});

test('fixture previews inline all approved photos and distinguish the intended replacement slot', async () => {
  for (const [path, available, missing] of [['/', 9, 1], ['/story', 5, 0], ['/products/morrow-glass', 4, 0]]) {
    const nodes = [...descendants(parse(await renderReferenceFixturePreview(path)))];
    const images = nodes.filter(node => node.tagName === 'img');
    assert.equal(images.length, available + missing, path);
    assert.equal(images.filter(node => attribute(node, 'src')?.startsWith('data:image/')).length, available, path);
    assert.equal(images.filter(node => attribute(node, 'class') === 'fixture-missing').length, missing, path);
    assert.ok(nodes.filter(node => node.tagName === 'a').every(node =>
      attribute(node, 'href')?.startsWith('/demo/reference-fixture/')), path);
  }
});

test('fixture serves its exact responsive source stylesheet while the viewer excludes interactive canaries', async () => {
  const options = { base: origin, accept: 'text/css', allowUrl: url => url.origin === origin };
  const { bytes } = await fetchReferenceImportFixture(referenceFixtureStylesheetPath, options);
  const stylesheet = bytes.toString('utf8');
  await assert.rejects(fetchReferenceImportFixture('https://external.example.org/capture-fixture.css', options), /url/);
  assert.match(stylesheet, /\.hero, \.image-with-text \{ grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(stylesheet, /\.persona-grid \{ grid-template-columns: repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(stylesheet, /@media \(max-width: 680px\)\s*\{\s*\.hero,\.image-with-text,\.persona-grid,\.image-gallery \{ grid-template-columns: minmax\(0,1fr\)/);
  for (const path of ['/', '/story']) {
    const source = await fetchReferenceImportFixture(path, { base: origin, accept: 'text/html' });
    const sourceNodes = [...descendants(parse(source.bytes.toString('utf8')))];
    assert(sourceNodes.some(node => node.tagName === 'link' && attribute(node, 'href') === referenceFixtureStylesheetPath));
    if (path === '/') {
      const tags = new Set(sourceNodes.map(node => node.tagName));
      assert(['form', 'iframe', 'script'].every(tag => tags.has(tag)));
      const heroImage = sourceNodes.find(node => node.tagName === 'img' && attribute(node, 'src') === '/photos/country-sourdough.jpg');
      assert.deepEqual([attribute(heroImage, 'width'), attribute(heroImage, 'height')], ['560', '700']);
    }
    const viewerHtml = await renderReferenceFixturePreview(path);
    const viewerNodes = [...descendants(parse(viewerHtml))];
    const style = viewerNodes.find(node => node.tagName === 'style');
    assert.equal(style.childNodes[0].value, stylesheet);
    assert.doesNotMatch(viewerHtml, /capture-fixture|<(?:form|iframe|link|script)\b/);
  }
});

test('source replay preserves the fixture stylesheet, section identity and image proportions', async () => {
  const routes = await Promise.all([['home', '/'], ['story', '/story']].map(async ([id, path]) => {
    const { url, bytes } = await fetchReferenceImportFixture(path, { base: origin, accept: 'text/html' });
    return { id, url: url.href, html: bytes.toString('utf8') };
  }));
  const requested = [];
  const replay = await prepareReferenceSourceSnapshots(routes, { fetchPage(url, options) {
    requested.push(url);
    return fetchReferenceImportFixture(url, options);
  } });
  assert.deepEqual(requested, [origin + referenceFixtureStylesheetPath]);
  for (const route of routes) {
    const headingId = route.id + '-s0';
    const html = referenceSourceDocument(replay.get(route.id), new Set([headingId]));
    assert.doesNotMatch(html, /capture-fixture|<(?:form|iframe|link|script)\b/);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /@media \(max-width: 680px\)/);
    const nodes = [...descendants(parse(html))];
    const heading = nodes.find(node => node.tagName === 'h1');
    assert.equal(attribute(heading, 'data-section'), headingId);
    const photos = nodes.filter(node => node.tagName === 'img');
    assert.ok(photos.some(photo => attribute(photo, 'width') === '560' && attribute(photo, 'height') === '700'));
    assert.ok(photos.every(photo => attribute(photo, 'alt') === '' && attribute(photo, 'src') === undefined));
  }
});

test('reference rebuild retains the original storefront identity and paths while recovering the expanded fixture catalog', async () => {
  const fetched = [];
  const review = await prepareReferenceRebuild(origin, { purpose: 'migration', async fetchPage(input, options) {
    fetched.push(input);
    return fetchReferenceImportFixture(input, options);
  } });
  assert.equal(review.routes.length, 25);
  assert.ok(review.routes.every(route => route.status === 'fetched'));
  const paths = new Set(review.routes.map(route => new URL(route.url).pathname));
  for (const path of ['/', '/story', '/shop', '/collections/pantry', '/products/morning-filter-coffee', '/hours', '/contact']) {
    assert.ok(paths.has(path), path);
  }
  assert.equal(review.truncated, false);
  assert.equal(review.identity.title, 'Lantern & Loaf');
  assert.equal(review.identity.tagline, 'Slow mornings, fresh bread.');
  assert.equal(review.assets.find(asset => asset.id === review.identity.logo.mediaId).mime, 'image/png');
  const [home] = review.pages;
  assert.equal(home.sections[0].text, 'A fresh loaf and a slower morning');
  const routeById = new Map(review.routes.map(route => [route.id, new URL(route.url).pathname]));
  const splits = home.sections.filter(section => section.layout === 'split');
  const splitGroups = [...new Set(splits.map(section => section.layoutGroup))];
  assert.deepEqual(splitGroups.map(id => {
    const sections = splits.filter(section => section.layoutGroup === id);
    return sections.map(section => section.type === 'link' ? [section.text, routeById.get(section.pageId)] : section.text ?? section.alt);
  }), [
    ['A fresh loaf and a slower morning', 'Hand-shaped bread, flaky pastries and good coffee at our neighborhood counter.',
      ['Browse the pantry', '/collections/pantry'], 'Country sourdough on a linen counter'],
    ['Something warm for winter', 'Pour a mug of cocoa and bring one of our winter bakes to the table.',
      ['Explore the winter collection', '/collections/winter-counter'], 'A mug beside a winter bake'],
    ['Coffee for the window seat', 'Take your time with a freshly brewed cup from the counter.',
      ['See the counter coffee', '/collections/counter-coffee'], 'Morning filter coffee in a ceramic cup'],
    ['A seat at our counter', 'Drop in for a quiet breakfast on your way along the canal.',
      ['Find a Lantern & Loaf counter', '/blogs/locations'], 'Seeded loaves on a bakery counter'],
    ['How we start the day', 'The first tray comes out just before we turn on the coffee grinder.',
      ['Read our story', '/story'], 'A golden butter croissant'],
  ]);
  const personas = home.sections.filter(section => section.layout === 'grid');
  assert.equal(new Set(personas.map(section => section.layoutGroup)).size, 1);
  assert.equal(new Set(personas.map(section => section.layoutCard)).size, 4);
  assert.deepEqual(personas.filter(section => section.type === 'heading').map(section => section.text),
    ['The first cup', 'The train to catch', 'The table to share', 'Take something home']);
  assert.ok(personas.filter(section => section.type === 'heading').every(heading =>
    personas.filter(section => section.layoutCard === heading.layoutCard).map(section => section.type).join(' ') === 'heading image text'));
  const story = review.pages.find(page => routeById.get(page.id) === '/story');
  const gallery = story.sections.filter(section => section.layout === 'gallery');
  assert.equal(new Set(gallery.map(section => section.layoutGroup)).size, 1);
  assert.deepEqual(gallery.map(section => [section.alt, section.caption]), [
    ['Country sourdough on a linen counter', 'The first country loaf comes out of the oven.'],
    ['Morning filter coffee in a ceramic cup', 'Filter coffee waits by the window.'],
    ['A Danish with a sliced pear filling', 'The last pears go into the Danish.'],
  ]);
  assert.deepEqual(review.navigation.footer.map(link => link.label), ['Hours', 'Contact', 'Find the bakery', 'Delivery', 'Exchanges']);
  const shop = review.navigation.header.find(link => link.label === 'Shop');
  assert.deepEqual(shop.children.map(link => link.label), ['Pantry', 'Winter at the Counter', 'Counter Coffee', 'Café Goods']);
  assert.equal(shop.children[0].children[0].label, 'Morning Filter Coffee');
  const productPage = review.pages.find(page => page.id === shop.children[0].children[0].pageId);
  const [product] = productPage.sections.find(section => section.type === 'products').items;
  assert.deepEqual([product.name, product.currency, product.price, product.variants], ['Morning Filter Coffee', 'EGP', '185.00', []]);
  assert.equal(Object.hasOwn(product, 'availability'), false);
  assert.ok(fetched.includes(cdnPhoto));
  assert.equal(review.evidenceSummary.mediaCandidates, 11);
  assert.equal(review.evidenceSummary.mediaRecovered, 10);
  const missing = review.assets.find(asset => !asset.data);
  assert.deepEqual([missing.alt, missing.width, missing.height], ['A bread basket by the counter', 720, 480]);
  assert.equal(missing.failure, 'unavailable');
  assert.match(missing.reason, /unavailable during the import/);
});

test('winter rack retains nine distinct cards, EGP prices and two named glass options', async () => {
  const review = await prepareReferenceRebuild(origin, { purpose: 'migration', fetchPage: fetchReferenceImportFixture });
  const byTitle = new Map(review.pages.map(page => [page.title, page]));
  const cards = title => byTitle.get(title).sections.flatMap(section => section.items ?? []);
  assert.deepEqual(['Pantry', 'Winter at the Counter', 'Counter Coffee', 'Café Goods'].map(title => cards(title).length), [1, 9, 1, 3]);
  const winter = cards('Winter at the Counter');
  assert.deepEqual(winter.map(({ name, price, currency }) => [name, price, currency]), [
    ['Morrow Glass', 'From 320.00 EGP', 'EGP'],
    ['Window Seat Coffee', '260.00 EGP', 'EGP'],
    ['First Light Croissant Box', '420.00 EGP', 'EGP'],
    ['Fireside Sourdough', '285.00 EGP', 'EGP'],
    ['Winter Counter Cocoa', '195.00 EGP', 'EGP'],
    ['Cardamom Weekend Bun', '150.00 EGP', 'EGP'],
    ['Pear Hearth Danish', '165.00 EGP', 'EGP'],
    ['Rosemary Counter Focaccia', '235.00 EGP', 'EGP'],
    ['Seeded Morning Loaf', '275.00 EGP', 'EGP'],
  ]);
  const recovered = new Set(review.assets.filter(asset => asset.data).map(asset => asset.id));
  assert.ok(winter.every(item => item.pageId && recovered.has(item.image.mediaId)));
  assert.equal(new Set(winter.map(item => item.image.mediaId)).size, 9);
  const [glass] = cards('Morrow Glass');
  assert.equal(glass.image, undefined);
  const detail = byTitle.get('Morrow Glass').sections;
  const glassGallery = detail.filter(section => section.layout === 'gallery');
  assert.deepEqual(glassGallery.map(section => section.alt),
    ['An iced latte from the café', 'A mug beside a winter bake', 'Morning filter coffee in a ceramic cup']);
  assert.ok(glassGallery.every(section => recovered.has(section.mediaId)));
  assert.equal(glassGallery[0].mediaId, winter[0].image.mediaId);
  assert.ok(detail.indexOf(glassGallery[0]) < detail.findIndex(section => section.text === 'From 320.00 EGP'));
  assert.deepEqual(glass.variants, [
    { name: '350 ml', currency: 'EGP', price: '320.00' },
    { name: '500 ml', currency: 'EGP', price: '400.00' },
  ]);
  assert.deepEqual(winter[0].variants, glass.variants);
  const catalog = review.pages.flatMap(page => page.sections.filter(section => section.type === 'products').flatMap(section => section.items));
  assert.doesNotMatch(JSON.stringify(catalog), /"availability"\s*:|\b(?:in[- ]stock|sold[- ]out|out[- ]of[- ]stock|pre[- ]?order|default title|variant\s+\d+)\b/i);
  for (const [pageTitle, heading] of [['Counter Notes', 'Behind the first bake'], ['Behind the first bake', 'Before the doors open'],
    ['Locations', 'The Canal Counter'], ['Bakery delivery', 'Bring breakfast home'], ['Work with us', 'Join the counter team'],
    ['Contact', 'Ask about a visit']]) {
    assert.ok(byTitle.get(pageTitle).sections.some(section => section.type === 'heading' && section.text === heading), pageTitle);
  }
});
