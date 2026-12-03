import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { CaptureError } from './public-capture.mjs';
import { applyReferenceLayout, prepareReferenceRebuild, resumeReferenceRebuild } from './reference-rebuild.mjs';

const origin = 'https://merchant.example.org';
const cdn = 'https://cdn.shopify.com';
function pngChunk(type, data) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4);
  data.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}
const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');
const pngEnd = pngChunk('IEND', Buffer.alloc(0));
function pngRaster(width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  const pixels = deflateSync(Buffer.alloc((width + 1) * height));
  return Buffer.concat([pngSignature, pngChunk('IHDR', header), pngChunk('IDAT', pixels), pngEnd]);
}
const png = pngRaster(1, 1);
const oversized = pngRaster(3000, 3000);
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAMABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABwAF/8QAGhABAAEFAAAAAAAAAAAAAAAAAAIEBjaCsv/EABUBAQEAAAAAAAAAAAAAAAAAAAQG/8QAHBEAAgICAwAAAAAAAAAAAAAAAAEFNAJxcrHB/9oADAMBAAIRAxEAPwA5I9rY5Sb9yHBHtbHKTfuQc3XW/GNgrGXF9o2EklyrP//Z', 'base64');
const card = `<li class="grid__item"><div class="card-wrapper"><a href="/collections/winter/products/glass"><img src="${cdn}/s/files/glass.png?width=1000" alt="Glass merch photo" width="800" height="1000"></a>
  <h3><a href="/products/glass">Glass to take home</a></h3><span class="price-item--regular">From LE 320.00 EGP</span><span>Sold out</span></div></li>`;
const cardWithoutDetail = `<li class="grid__item"><a href="/products/beans"><img src="/images/connect.png" alt="Beans"></a>
  <h3><a href="/products/beans">Unreachable beans</a></h3><span>LE 120.00 EGP</span></li>`;
const routePaths = ['/', '/collections/winter', '/products/glass', '/pages/help', '/pages/delivery'];
const sitemap = '<urlset>' + routePaths.map(path => `<url><loc>${origin}${path}</loc></url>`).join('') + '</urlset>';
const productMarkup = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'Product', name: 'Glass to take home', description: '<p>Reusable cold brew glass.</p>',
  offers: [
    { '@type': 'Offer', price: '320.00', priceCurrency: 'EGP', availability: 'https://schema.org/OutOfStock', url: '/products/glass?variant=3501' },
    { '@type': 'Offer', price: '400.00', priceCurrency: 'EGP', availability: 'https://schema.org/OutOfStock', url: '/products/glass?variant=5001' },
  ],
})}</script><script type="application/json" id="ProductJson-product">{"variants":[{"id":3501,"public_title":"350 ml"},{"id":5001,"public_title":"500 ml"}]}</script>`;

function fixtures({ detail = productMarkup, home, collection, productContent, mediaFixtures = [], stylesheets = [], robots } = {}) {
  const visits = [];
  const documents = new Map(Object.entries({
    '/': home ?? `<header><nav><ul><li><a href="/">Home</a></li><li><details><summary>Shop</summary><ul><li><a href="/collections/winter">Winter collection</a></li></ul></details></li>
      <li><a href="/pages/delivery">Delivery</a></li><li><a href="/cart">Cart</a></li><li><a href="/account">Account</a></li></ul></nav></header><main><h1>Merchant</h1>
      <picture><source srcset="/images/home.png?width=600 600w, /images/home.png?width=1000 1000w"><img src="/images/home.png" width="1000" height="750" alt="Coffee at home"></picture>
      <img src="https://unapproved.invalid/media/tile.png" width="850" height="500" alt="Unapproved illustration">
      <h2>Winter merch</h2><ul>${card}</ul><p>Visit the café.</p><a href="/pages/delivery">Delivery partners</a></main><footer><a href="/pages/help">Help</a></footer>`,
    '/collections/winter': collection ?? `<main><h1>Winter collection</h1><ul>${card}${cardWithoutDetail}</ul></main>`,
    '/products/glass': `${detail}${productContent ?? `<main><h1>Glass to take home</h1><p>Glassware for the café and your kitchen.</p>
      <img src="${cdn}/s/files/glass.png?width=1000" alt="Glass merch photo" width="800" height="1000"></main>`}`,
    '/pages/help': '<main><h1>Help</h1><p>Ask about merch.</p></main>',
    '/pages/delivery': '<main><h1>Delivery</h1><a href="https://delivery.example.org/order?private=test">External delivery</a></main>',
    '/sitemap.xml': sitemap,
  }));
  if (robots) documents.set('/robots.txt', robots);
  const css = new Map(stylesheets);
  const media = new Map([
    [origin + '/images/home.png?width=1000', oversized],
    [origin + '/images/home.png?width=600', Uint8Array.from(png)],
    [cdn + '/s/files/glass.png?width=1000', png],
    [origin + '/images/connect.png', Buffer.from('<script>bad document</script>')],
    ...mediaFixtures,
  ]);
  return {
    visits,
    async fetchPage(target, options) {
      const url = new URL(target);
      assert.equal(new URL(options.base).origin, url.origin);
      assert.equal(options.allowUrl(url), true);
      visits.push(url.href);
      if (options.accept === 'image/jpeg,image/png,image/webp') {
        assert.equal(options.allowUrl(new URL('https://unapproved.invalid/media/tile.png')), false);
        assert.equal(options.allowUrl(new URL(cdn + '/unrelated/tile.png')), false);
        assert.equal(options.allowUrl(new URL('https://merchant.example.org/wp-admin/')), false);
        const asset = media.get(url.href);
        return { url, bytes: asset?.bytes ?? asset, type: asset?.type ?? 'image/png' };
      }
      const path = url.pathname + url.search;
      if (options.accept === 'text/css') {
        assert.equal(options.allowUrl(new URL('https://other.example/main.css')), false);
        assert.equal(options.allowUrl(new URL(origin + '/disabled-source.css')), false);
        if (!css.has(path)) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
        return { url, bytes: Buffer.from(css.get(path)), type: 'text/css' };
      }
      if (!documents.has(path)) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
      return { url, bytes: Buffer.from(documents.get(path)), type: path === '/robots.txt' ? 'text/plain' :
        path.endsWith('.xml') ? 'application/xml' : 'text/html' };
    },
  };
}

const optionsFor = fixture => ({ fetchPage: fixture.fetchPage, env: { FAKE_MODE: 'true' } });

test('a local review attempts more than 32 photos and starts with a representative image from each page', async () => {
  const gallery = Array.from({ length: 40 }, (_, index) => `/images/gallery-${index + 1}.png`);
  const entrance = '/images/entrance.png';
  const source = fixtures({
    home: `<main><h1>Owned bakery</h1><a href="/pages/help">Visit</a>${gallery.map(path => `<img src="${path}">`).join('')}</main>`,
    mediaFixtures: [...gallery, entrance].map(path => [origin + path, png]),
  });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(source), local: true, purpose: 'migration',
    async fetchPage(target, options) {
      if (target === origin + '/pages/help') return {
        url: new URL(target), type: 'text/html', bytes: Buffer.from(`<main><h1>Visit</h1><img src="${entrance}"></main>`),
      };
      return source.fetchPage(target, options);
    },
  });
  assert.equal(review.evidenceSummary.mediaBudget, 128);
  assert(review.evidenceSummary.mediaRecovered > 40);
  assert(source.visits.indexOf(origin + entrance) > source.visits.indexOf(origin + gallery[0]));
  assert(source.visits.indexOf(origin + entrance) < source.visits.indexOf(origin + gallery[4]));
  assert(review.evidenceSummary.mediaBytes <= 5_120_000);
});

test('the review lists repeated external actions once while keeping distinct destinations', async () => {
  const source = fixtures({ home: `<main><h1>Visit</h1>
    <a href="https://maps.example.org/north?tracking=one">Directions</a>
    <a href="https://maps.example.org/north?tracking=two">Directions</a>
    <a href="https://maps.example.org/south">Directions</a></main>` });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(source), purpose: 'migration' });
  assert.deepEqual(review.reviewIssues.filter(issue => issue.label === 'Directions').map(issue => issue.url), [
    'https://maps.example.org/north', 'https://maps.example.org/south',
  ]);
});

test('drafts use the brand and useful navigation titles and identify forms needing setup', async () => {
  const fixture = fixtures({ home: `<meta property="og:site_name" content="Merchant"><title>Merchant – Merchant</title>
    <header><nav><ul><li><a href="/">Home</a></li><li><a href="/pages/help">Locations</a></li></ul></nav></header>
    <main><h2>Fresh coffee every day</h2></main><footer><form id="ContactFooter"><input type="email"></form></footer>` });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration',
    async fetchPage(target, options) {
      if (target === origin + '/pages/help') return { url: new URL(target), type: 'text/html', bytes: Buffer.from(`
        <title>News – Merchant</title><main><h2>Lake District</h2><h2>Contact form</h2>
        <form id="ContactForm" action="/contact"><input type="email"><textarea></textarea></form>
        <form action="/search"><input type="search"></form></main>`) };
      return fixture.fetchPage(target, options);
    },
  });
  const draft = path => review.pages.find(page => page.id === review.routes.find(route => new URL(route.url).pathname === path)?.id);
  assert.equal(draft('/').title, 'Merchant');
  assert(draft('/').sections.some(section => section.text === 'Fresh coffee every day'));
  assert.equal(draft('/pages/help').title, 'Locations');
  assert(draft('/pages/help').sections.some(section => section.text === 'Lake District'));
  assert(draft('/pages/help').sections.some(section => section.text === 'Add a contact form in WordPress to receive messages from this page.'));
  assert.deepEqual(review.reviewIssues.filter(issue => /Contact form|Newsletter signup/.test(issue.label ?? ''))
    .map(issue => [issue.label, issue.pageId]), [['Newsletter signup', undefined], ['Contact form', draft('/pages/help').id]]);
});

function publicStorefront(documents) {
  return prepareReferenceRebuild(origin, {
    purpose: 'migration', local: true,
    async fetchPage(target, options) {
      const url = new URL(target);
      assert.equal(url.origin, origin);
      assert.equal(options.allowUrl(url), true);
      if (url.pathname.startsWith('/photos/')) return { url, bytes: png, type: 'image/png' };
      const html = documents[url.pathname];
      if (!html) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
      return { url, bytes: Buffer.from(html), type: 'text/html' };
    },
  });
}

test('custom product cards retain linked products, visible prefix prices and a safe header text identity', async () => {
  const listing = (path, title, price) => `<li><a class="retail-tile" href="${path}">
    <img src="/photos${path}.png" alt="${title}"><div class="commerce-product__title">${title}</div>
    <div class="pricing-amount">${price}</div></a></li>`;
  const ground = listing('/product/morning', 'Morning roast', 'EGP&nbsp;1,200');
  const decaf = listing('/product/decaf', 'House decaf', 'EGP 750');
  const result = await publicStorefront({
    '/': '<div><a href="/"><img src="/photos/help.png" alt="Back to start"></a>' +
      '<a class="retail-header__brand" href="/" aria-label="River Roasters home">' +
      '<img src="/photos/wordmark.svg" alt="River Roasters"></a><nav><a href="/products/">All Products</a></nav></div>' +
      '<main><h1>Good mornings ahead</h1><a href="/products/">Order online</a></main>',
    '/products/': '<main><h1>All Products</h1><ul class="products">' + ground + decaf + '</ul></main>',
    '/product/morning': '<title>Morning roast — River Roasters</title><main><img src="/photos/roast.png" alt="Original roast">' +
      '<form><select name="attribute_grind"><option value="">Choose a grind</option><option value="whole">Whole Bean</option>' +
      '<option value="press">French Press</option><option value="disabled" disabled>Unavailable</option></select></form>' +
      '<h2>Related products</h2><ul>' + decaf + '</ul></main>',
    '/product/decaf': '<main><h1>House decaf</h1><img src="/photos/decaf.png" alt="Original decaf"></main>',
  });
  const page = path => result.pages.find(candidate => candidate.id === result.routes.find(route => new URL(route.url).pathname === path).id);
  const products = path => page(path).sections.flatMap(section => section.type === 'products' ? section.items : []);
  assert.equal(result.identity.title, 'River Roasters');
  assert.equal(result.identity.logo.mediaId, undefined);
  assert.deepEqual(products('/'), []);
  assert(page('/').sections.some(section => section.type === 'link' && section.pageId === page('/products/').id));
  assert.deepEqual(products('/products/').map(({ name, price, currency, pageId }) => ({ name, price, currency, pageId })), [
    { name: 'Morning roast', price: 'EGP 1,200', currency: 'EGP', pageId: page('/product/morning').id },
    { name: 'House decaf', price: 'EGP 750', currency: 'EGP', pageId: page('/product/decaf').id },
  ]);
  const primary = products('/product/morning').find(item => item.pageId === page('/product/morning').id);
  assert.equal(page('/product/morning').title, 'Morning roast');
  assert.equal(primary.price, 'EGP 1,200');
  assert.deepEqual(primary.variants.map(option => option.name), ['Whole Bean', 'French Press']);
  assert.equal(primary.image.alt, 'Original roast');
  assert(products('/product/morning').some(item => item.name === 'House decaf'));
  assert.equal(page('/product/morning').sections.filter(section => section.type === 'image').length, 0);
});

test('landmark-free identity excludes unmarked, off-origin and main or footer brand links', async () => {
  const result = await publicStorefront({
    '/': '<div><a href="/" aria-label="Landing home"><img src="/photos/picture.png" alt="Wrong unmarked title"></a>' +
      '<a class="site-brand" href="https://third-party.example.org/">Wrong destination</a></div>' +
      '<main><h1>Plain storefront</h1><a class="brand" href="/">Wrong content title</a></main>' +
      '<footer><a class="brand" href="/">Wrong footer title</a></footer>',
  });
  assert.equal(result.identity, undefined);
  assert.equal(result.pages[0].title, 'Plain storefront');
});

test('conflicting public catalog amounts do not supply an inferred product detail price', async () => {
  const listing = price => `<main><h1>Coffee</h1><div><a href="/product/whole-bean"><h3>Whole bean</h3>` +
    `<span class="price">${price}</span></a></div></main>`;
  const result = await publicStorefront({
    '/': '<main><h1>Merchant</h1><a href="/collections/first">First catalog</a><a href="/collections/other">Other catalog</a></main>',
    '/collections/first': listing('EGP 750'),
    '/collections/other': listing('EGP 1,200'),
    '/product/whole-bean': '<main><h1>Whole bean</h1><p>Available as a whole bean roast.</p></main>',
  });
  const detail = result.pages.find(page => page.title === 'Whole bean');
  assert.equal(detail.sections.find(section => section.type === 'products').items[0].price, '');
});

test('a long directory keeps every location without turning repeated card anchors into repeated blocks', async () => {
  const documents = {};
  const tiles = Array.from({ length: 12 }, (_, index) => {
    const path = `/venues/store-${index}`;
    documents[path] = `<main><h1>Branch ${index}</h1><p>Hours and directions.</p></main>`;
    const target = `<a href="${path}">`;
    return `<div><article class="author-venue-card">${target}<img src="/photos/venue-${index}.png" alt="Branch photo"></a>` +
      `<h3>${target}Branch ${index}</a></h3><p>Notes about branch ${index}</p>${target}View More</a>` +
      `${target}Open details</a></article></div>`;
  });
  documents['/'] = '<main><h1>Our branches</h1><div class="branch-directory">' + tiles.join('') + '</div></main>';
  const result = await publicStorefront(documents);
  const home = result.pages.find(page => page.title === 'Our branches');
  const branchLinks = home.sections.filter(section => section.type === 'link');
  assert.equal(branchLinks.length, 12);
  assert.equal(new Set(branchLinks.map(link => link.pageId)).size, 12);
  assert.equal(home.sections.filter(section => section.type === 'image').length, 12);
  assert.equal(home.sections.filter(section => section.type === 'heading').length, 13);
  assert.equal(new Set(branchLinks.map(link => link.layoutGroup)).size, 3);
  assert(!result.reviewIssues.some(issue => issue.pageId === home.id && /section count/.test(issue.reason)));
});

test('product body keeps descriptive copy and option prices while removing isolated commerce labels', async () => {
  const fixture = fixtures({ productContent: `<main><h1>Glass to take home</h1><p>Made in small batches.</p>
    <p>In stock</p><ul><li>350 ml · 320 EGP · Sold out</li></ul><p>Our first run sold out in spring.</p></main>` });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const product = review.pages.find(page => page.title === 'Glass to take home');
  assert.deepEqual(product.sections.filter(section => section.type === 'text').map(section => section.text),
    ['Made in small batches.', '350 ml · 320 EGP', 'Our first run sold out in spring.']);
});

test('continuing a reviewed crawl preserves old pages and media while sharing the original media and render budgets', async () => {
  const paths = Array.from({ length: 51 }, (_, index) => '/pages/entry-' + (index + 1));
  const image = path => `<img src="${path}" alt="Owner-cleared media">`;
  const stableMedia = Array.from({ length: 30 }, (_, index) => '/images/existing-' + (index + 1) + '.png');
  const missing = '/images/unavailable.png';
  const firstNew = '/images/newly-captured.png';
  const secondNew = '/images/beyond-budget.png';
  const home = `<meta property="og:site_name" content="Owned Café"><header><nav><a href="/">Home</a><a href="${paths[0]}">About</a></nav></header>
    <main><h1>Owned Café</h1>${[...stableMedia, missing].map(image).join('')}</main>`;
  const originallyAvailable = [firstNew, secondNew, ...stableMedia];
  const docs = new Map(paths.map(path => [path, `<main><h1>${path}</h1><p>Original review copy</p></main>`]));
  docs.set('/', home);
  docs.set('/sitemap.xml', '<urlset>' + ['/', ...paths].map(path => `<url><loc>${origin}${path}</loc></url>`).join('') + '</urlset>');
  docs.set(paths[47], '<main><h1>New gallery</h1>' + [stableMedia[0], missing, firstNew, secondNew].map(image).join('') + '</main>');
  function crawl(visits) {
    return async (target, options) => {
      const url = new URL(target);
      assert.equal(url.origin, origin);
      assert.equal(options.allowUrl(url), true);
      visits.push(url.pathname);
      if (originallyAvailable.includes(url.pathname)) return { url, type: 'image/png', bytes: png };
      if (!docs.has(url.pathname)) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
      return { url, type: url.pathname.endsWith('.xml') ? 'application/xml' : 'text/html', bytes: Buffer.from(docs.get(url.pathname)) };
    };
  }

  const firstVisits = [];
  let offered;
  let renderCalls = 0;
  const first = await prepareReferenceRebuild(origin, { purpose: 'migration', fetchPage: crawl(firstVisits), env: { FAKE_MODE: 'true' },
    onContinuation(value) { offered = value; }, render(routes) {
      renderCalls++;
      return [{ id: routes[0].id + '-image', pageId: routes[0].id, bytes: jpeg, viewport: 'desktop', mime: 'image/jpeg' }];
    },
  });
  assert.equal(first.pages.length, 48);
  assert.equal(first.continuation.status, 'available');
  assert.equal(first.continuation.remaining, 4);
  assert.equal(first.continuation.expiresAt, offered.expiresAt);
  assert.equal(first.evidenceSummary.mediaAttempted, 31);
  assert.equal(first.evidenceSummary.mediaRecovered, 30);
  assert(firstVisits.includes(missing));
  assert(!firstVisits.includes(firstNew));
  assert.equal(first.evidenceSummary.renderedViews, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(offered.capability)), {});
  assert(!Object.hasOwn(first.continuation, 'capability'));

  const lateVisits = [];
  await assert.rejects(resumeReferenceRebuild(JSON.parse(JSON.stringify(first.continuation)), { fetchPage: crawl(lateVisits) }), /continuation-unavailable/);
  assert.deepEqual(lateVisits, []);
  docs.set('/', `<main><h1>Owner's site changed in the meantime</h1></main>`);
  const tail = await resumeReferenceRebuild(offered.capability, { fetchPage: crawl(lateVisits), purpose: 'inspiration',
    render() { renderCalls++; throw new Error('never render twice'); },
  });
  assert.equal(renderCalls, 1);
  assert.equal(tail.purpose, first.purpose);
  assert.equal(tail.pages.length, 52);
  assert.equal(tail.truncated, false);
  assert.deepEqual(tail.pages.slice(0, 48), first.pages);
  assert.deepEqual(tail.layoutPlan, first.layoutPlan);
  assert.deepEqual(tail.identity, first.identity);
  assert.deepEqual(tail.navigation, first.navigation);
  assert.deepEqual(tail.sitemapStatus, first.sitemapStatus);
  assert.equal(tail.evidenceSummary.renderedViews, first.evidenceSummary.renderedViews);
  assert.deepEqual(lateVisits, ['/robots.txt', ...paths.slice(47), firstNew]);
  assert.equal(tail.evidenceSummary.mediaAttempted, 32);
  assert.equal(tail.evidenceSummary.mediaRecovered, 31);
  assert.equal(tail.evidenceSummary.mediaBytes, first.evidenceSummary.mediaBytes + png.length);
  assert.deepEqual(tail.assets.slice(0, 31), first.assets);
  assert.equal(tail.assets.at(-2).data, png.toString('base64'));
  assert.equal(tail.assets.at(-1).failure, 'count');
  assert.equal(tail.continuation.status, 'unavailable');
  await assert.rejects(resumeReferenceRebuild(offered.capability, { fetchPage: crawl(lateVisits) }), /continuation-unavailable/);
});

const homeWithLayout = `<meta property="og:site_name" content="Roast Studio"><meta name="tagline" content="Good coffee for slow mornings">
  <header><a href="/" class="wordmark"><img src="/images/logo.png" srcset="/images/logo-dense.png 2x, /images/logo.png 1x" width="240" height="86" alt="Store logo"></a></header>
  <main><section class="image-with-text"><img src="/images/opening.jpg" width="960" height="640" alt="Morning service">
    <h1>Coffee and things</h1><p>Roasted for the neighborhood.</p><a href="/pages/help">Plan your visit</a></section>
    <h2>Our neighbors</h2><ul class="multicolumn-list grid source-class-with-private-style" style="background: url(https://other.example.example/never)">
    <li><img src="/images/customer.png" alt="The early riser"><h3>The early riser</h3><p>Starts with a double.</p></li>
    <li><img src="/images/afternoon.png" alt="The afternoon regular"><h3>The afternoon regular</h3><p>Likes something on ice.</p></li></ul>
    <h2>Around the café</h2><section data-layout="gallery"><figure><img src="/images/counter.png" alt="Coffee counter"><figcaption>The front counter</figcaption></figure>
    <figure><img src="/images/window.png" alt="Window seat"></figure></section>
    <section class="hero"><h2>Visit again</h2><p>Meet us around the corner.</p></section>
    <iframe src="https://third-party.example.invalid/widget"></iframe></main>`;

test('owned migration retains distinctive section groups, approved logo and six recovered visual slots', async () => {
  const opening = await readFile(new URL('../fixtures/media/tomato-focaccia-sandwich.jpg', import.meta.url));
  assert(opening.length > 160_000 && opening.length < 224_000);
  const mediaFixtures = ['/images/logo-dense.png', '/images/customer.png', '/images/afternoon.png', '/images/counter.png', '/images/window.png']
    .map(path => [origin + path, png]);
  mediaFixtures.push([origin + '/images/opening.jpg', { bytes: opening, type: 'image/jpeg' }]);
  const fixture = fixtures({ home: homeWithLayout, mediaFixtures });
  const inspection = [];
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration',
    render(routes, _signal, _report, { layoutByPage, rolesByPage }) {
      const id = routes.find(route => route.kind === 'home').id;
      inspection.push(...layoutByPage.get(id).values());
      assert.equal(rolesByPage.get(id)[0].role, 'media');
      return [];
    },
  });
  assert.equal(review.purpose, 'migration');
  assert.equal(review.identity.title, 'Roast Studio');
  assert.equal(review.identity.tagline, 'Good coffee for slow mornings');
  assert.deepEqual([review.identity.logo.width, review.identity.logo.height], [240, 86]);
  assert(review.assets.find(asset => asset.id === review.identity.logo.mediaId)?.data);
  assert(fixture.visits.includes(origin + '/images/logo-dense.png'));
  const sections = review.pages.find(page => page.id === review.routes.find(route => route.kind === 'home').id).sections;
  assert.deepEqual(sections.slice(0, 4).map(section => [section.type, section.layout]), [
    ['image', 'split'], ['heading', 'split'], ['text', 'split'], ['link', 'split'],
  ]);
  const cards = sections.filter(section => section.layout === 'grid');
  assert.deepEqual(cards.map(section => section.type), ['image', 'heading', 'text', 'image', 'heading', 'text']);
  assert.equal(new Set(cards.map(section => section.layoutGroup)).size, 1);
  assert.equal(new Set(cards.map(section => section.layoutCard)).size, 2);
  const gallery = sections.filter(section => section.layout === 'gallery');
  assert.deepEqual(gallery.map(section => section.alt), ['Coffee counter', 'Window seat']);
  assert.equal(gallery[0].caption, 'The front counter');
  assert.equal(sections.find(section => section.text === 'Visit again').layout, 'hero');
  assert(inspection.some(layout => layout.pattern === 'grid' && layout.cardId));
  assert(inspection.some(layout => layout.pattern === 'gallery'));
  const mainPhotos = sections.filter(section => section.type === 'image').concat(review.identity.logo);
  assert.equal(mainPhotos.length, 6);
  assert(mainPhotos.every(photo => review.assets.find(asset => asset.id === photo.mediaId)?.data));
  assert.equal(review.assets.find(asset => asset.id === sections[0].mediaId).mime, 'image/jpeg');
  assert(!fixture.visits.some(url => /third-party|never/.test(url)));
  assert.doesNotMatch(JSON.stringify({ identity: review.identity, sections, inspection }), /source-class-with-private-style|background:|iframe|https:\/\/other/);
});

test('logo fallback retains safe dimensions while inspiration excludes the source identity and media', async () => {
  const home = `<meta property="og:site_name" content="Original Brand"><header><a href="/" class="logo">
    <svg viewBox="0 0 360 120" aria-label="Original Brand"><use href="https://unknown.invalid/logo.svg"></use></svg></a></header>
    <main><h1>Welcome</h1><p>Original copy.</p></main>`;
  const migration = fixtures({ home });
  const migrated = await prepareReferenceRebuild(origin, { ...optionsFor(migration), purpose: 'migration' });
  assert.deepEqual(migrated.identity.logo, { type: 'image', alt: 'Original Brand', width: 360, height: 120, reason: 'Add an approved replacement photo.' });
  assert(!migration.visits.some(url => url.endsWith('.svg')));
  const inspiration = fixtures({ home: homeWithLayout });
  const inspired = await prepareReferenceRebuild(origin, { ...optionsFor(inspiration), purpose: 'inspiration' });
  assert.equal(inspired.purpose, 'inspiration');
  assert.equal(inspired.identity, undefined);
  assert.deepEqual(inspired.assets, []);
  assert(!inspiration.visits.some(url => url.includes('/images/')));
});

test('reference rebuild migrates ordered navigation, native inner links and catalog prices, types and photos', async () => {
  const fixture = fixtures();
  const progress = [];
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration', report: progress.push.bind(progress) });
  const page = path => review.pages.find(entry => entry.id === review.routes.find(route => route.url === origin + path)?.id);
  const catalog = path => page(path).sections.find(section => section.type === 'products')?.items;
  const home = page('/');
  assert.deepEqual(review.navigation.header.map(item => item.label), ['Home', 'Shop', 'Delivery', 'Browse catalog']);
  assert.deepEqual(review.navigation.header[1].children, [{ label: 'Winter collection', pageId: page('/collections/winter').id, children: [] }]);
  assert.deepEqual(review.navigation.footer.map(item => item.label), ['Help']);
  assert.deepEqual(review.navigationEvidence.header.filter(item => /account|cart/i.test(item.label)).map(item => item.label), ['Cart', 'Account']);
  assert(review.routes.some(route => route.url === origin + '/products/beans' && route.status === 'failed'));
  assert(!fixture.visits.some(url => /\/cart|\/account|unapproved\.invalid|delivery\.example/.test(url)));

  const [glass, beans] = catalog('/collections/winter');
  assert.equal(glass.name, 'Glass to take home');
  assert.equal(glass.pageId, page('/products/glass').id);
  assert.equal(glass.price, 'From LE 320.00 EGP');
  assert.equal(glass.currency, 'EGP');
  assert.equal(Object.hasOwn(glass, 'availability'), false);
  assert.deepEqual(glass.variants, [
    { name: '350 ml', currency: 'EGP', price: '320.00' },
    { name: '500 ml', currency: 'EGP', price: '400.00' },
  ]);
  assert.equal(beans.name, 'Unreachable beans');
  assert.equal(beans.price, 'LE 120.00 EGP');
  assert.equal(Object.hasOwn(beans, 'availability'), false);
  assert.equal(beans.pageId, undefined);
  assert(review.reviewIssues.some(issue => issue.label === 'Unreachable beans'));
  assert.equal(catalog('/products/glass')[0].price, 'From 320.00');
  assert.equal(catalog('/products/glass')[0].description, 'Reusable cold brew glass.');
  const homeCatalog = home.sections.findIndex(section => section.type === 'products');
  assert.equal(home.sections[homeCatalog - 1].text, 'Winter merch');
  assert.equal(home.sections[homeCatalog + 1].text, 'Visit the café.');
  assert.equal(catalog('/')[0].image.mediaId, glass.image.mediaId);
  assert(home.sections.some(section => section.type === 'link' && section.pageId === page('/pages/delivery').id));
  assert(review.reviewIssues.some(issue => issue.url === 'https://delivery.example.org/order'));
  assert.doesNotMatch(JSON.stringify(review), /<script|\?private=test/);

  const openingPhoto = home.sections.find(section => section.alt === 'Coffee at home');
  const downloaded = review.assets.find(asset => asset.id === openingPhoto.mediaId);
  assert.equal(downloaded.data, png.toString('base64'));
  assert.deepEqual([downloaded.width, downloaded.height], [1, 1]);
  assert.deepEqual([openingPhoto.width, openingPhoto.height], [1000, 750]);
  assert(fixture.visits.includes(origin + '/images/home.png?width=1000'));
  assert(fixture.visits.includes(origin + '/images/home.png?width=600'));
  assert(fixture.visits.includes(cdn + '/s/files/glass.png?width=1000'));
  assert(home.sections.some(section => section.alt === 'Unapproved illustration' && !section.mediaId && section.reason));
  assert(review.assets.find(asset => asset.id === beans.image.mediaId).reason);
  const mediaProgress = progress.filter(event => event.stage === 'media');
  assert.equal(mediaProgress[0].completed, 0);
  assert.equal(mediaProgress.at(-1).completed, mediaProgress.at(-1).total);
});


test('photo capture admits static raster files and uses a fallback for animation or non-uploadable dimensions', async () => {
  const webp = await readFile(new URL('../landing/hero-honey-oak.webp', import.meta.url));
  assert.equal(webp.toString('latin1', 12, 16), 'VP8 ');
  const width = webp.readUInt16LE(26) & 0x3fff;
  const height = webp.readUInt16LE(28) & 0x3fff;
  const riffChunk = (name, data) => {
    const header = Buffer.alloc(8);
    header.write(name);
    header.writeUInt32LE(data.length, 4);
    return Buffer.concat([header, data, Buffer.alloc(data.length % 2)]);
  };
  const webpFile = (...chunks) => {
    const contents = Buffer.concat([Buffer.from('WEBP'), ...chunks]);
    const riff = Buffer.alloc(8);
    riff.write('RIFF');
    riff.writeUInt32LE(contents.length, 4);
    return Buffer.concat([riff, contents]);
  };
  const canvas = Buffer.alloc(10);
  canvas.writeUIntLE(width - 1, 4, 3);
  canvas.writeUIntLE(height - 1, 7, 3);
  const staticWebp = webpFile(riffChunk('VP8X', canvas), webp.subarray(12));
  canvas[0] = 0x02;
  const frame = Buffer.alloc(16);
  frame.writeUIntLE(width - 1, 6, 3);
  frame.writeUIntLE(height - 1, 9, 3);
  frame.writeUIntLE(100, 12, 3);
  const animatedWebp = webpFile(riffChunk('VP8X', canvas), riffChunk('ANIM', Buffer.alloc(6)),
    riffChunk('ANMF', Buffer.concat([frame, webp.subarray(12)])));

  const timing = Buffer.alloc(8);
  timing.writeUInt32BE(2);
  const frameControl = sequence => {
    const data = Buffer.alloc(26);
    data.writeUInt32BE(sequence);
    data.writeUInt32BE(1, 4);
    data.writeUInt32BE(1, 8);
    data.writeUInt16BE(1, 20);
    data.writeUInt16BE(2, 22);
    return data;
  };
  const secondFrame = Buffer.concat([Buffer.from([0, 0, 0, 2]), deflateSync(Buffer.from([0, 255]))]);
  const animatedPng = Buffer.concat([
    png.subarray(0, 33), pngChunk('acTL', timing), pngChunk('fcTL', frameControl(0)),
    png.subarray(33, -12), pngChunk('fcTL', frameControl(1)), pngChunk('fdAT', secondFrame), pngEnd,
  ]);
  const images = [
    ['static', '/images/static.webp', { bytes: staticWebp, type: 'image/webp' }],
    ['animation WebP', '/images/animated.webp', { bytes: animatedWebp, type: 'image/webp' }],
    ['animation PNG', '/images/animated.png', animatedPng],
    ['high pixel count', '/images/oversized.png', oversized],
  ];
  const fallback = '/images/fallback.png';
  const home = '<main><h1>Merchant</h1>' + images.map(([label, path]) =>
    '<img alt="' + label + '" src="' + path + '" srcset="' + path + ' 1000w,' + fallback + ' 300w">').join('') + '</main>';
  const fixture = fixtures({ home, mediaFixtures: [...images.map(([, path, resource]) => [origin + path, resource]),
    [origin + fallback, png]] });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const assets = new Map(review.assets.map(asset => [asset.alt, asset]));
  assert.deepEqual([assets.get('static').width, assets.get('static').height, assets.get('static').mime],
    [width, height, 'image/webp']);
  for (const label of ['animation WebP', 'animation PNG', 'high pixel count']) {
    const recovered = assets.get(label);
    assert.deepEqual([recovered.width, recovered.height, recovered.mime, recovered.data], [1, 1, 'image/png', png.toString('base64')]);
  }
});

test('catalog cards prefer a usable responsive photo or inherit the exact linked product photo', async () => {
  const preferred = cdn + '/s/files/glass.png?width=720';
  const large = cdn + '/s/files/glass.png?width=1000';
  const productCard = photos => `<ul><li class="grid__item"><div class="card-wrapper">
    <a href="/collections/winter/products/glass">${photos}<h3>Glass to take home</h3></a></div></li></ul>`;
  const placeholder = '<img alt="Generic card placeholder" src="data:image/png;base64,iVBORw0KGgo=" width="800" height="800">';
  const lazyPhoto = `<img alt="Glass on the counter" width="640" height="800" data-src="${large}"
    data-srcset="${large} 1000w, ${preferred} 720w">`;
  const fixture = fixtures({
    home: `<main><h1>Merchant</h1>${productCard(placeholder + lazyPhoto)}</main>`,
    collection: `<main><h1>Winter collection</h1>${productCard(placeholder)}</main>`,
    mediaFixtures: [[preferred, png]],
  });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const item = path => {
    const route = review.routes.find(route => route.url === origin + path);
    return review.pages.find(page => page.id === route.id).sections.find(section => section.type === 'products').items[0];
  };
  const home = item('/');
  const winter = item('/collections/winter');
  const glass = item('/products/glass');
  assert.deepEqual(home.image, { type: 'image', alt: 'Glass on the counter', width: 640, height: 800, mediaId: glass.image.mediaId });
  assert.equal(winter.pageId, glass.pageId);
  assert.deepEqual(winter.image, glass.image);
  assert(review.assets.find(asset => asset.id === glass.image.mediaId)?.data);
  assert.equal(fixture.visits.filter(url => url === preferred).length, 1);
  assert(!fixture.visits.includes(large));
});

test('collection product grids keep the first canonical card while authored Home groups remain separate', async () => {
  const repeated = card.replaceAll('/collections/winter/products/glass', '/products/glass?view=group')
    .replace('320.00', '500.00');
  const group = (title, items) => '<section><h2>' + title + '</h2><ul>' + items + '</ul></section>';
  const fixture = fixtures({
    home: '<main><h1>Merchant</h1>' + group('Featured today', card) + group('Browse by collection', repeated) + '</main>',
    collection: '<main><h1><span class="visually-hidden">Collection:</span> Winter collection</h1><h2>2 products</h2>' + group('Winter products', card) +
      group('More to browse', repeated + cardWithoutDetail) + '</main>',
  });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const catalog = path => {
    const route = review.routes.find(route => route.url === origin + path);
    return review.pages.find(page => page.id === route.id).sections.filter(section => section.type === 'products')
      .map(section => section.items.map(item => [item.name, item.price]));
  };
  assert.deepEqual(catalog('/collections/winter'), [
    [['Glass to take home', 'From LE 320.00 EGP']],
    [['Unreachable beans', 'LE 120.00 EGP']],
  ]);
  const collectionId = review.routes.find(route => route.url === origin + '/collections/winter').id;
  const collection = review.pages.find(page => page.id === collectionId);
  assert.equal(collection.title, 'Winter collection');
  assert(collection.sections.some(section => section.type === 'heading' && section.text === 'Winter collection'));
  assert(!collection.sections.some(section => /^(?:Collection:|2 products$)/.test(section.text ?? '')));
  assert.deepEqual(catalog('/'), [
    [['Glass to take home', 'From LE 320.00 EGP']],
    [['Glass to take home', 'From LE 500.00 EGP']],
  ]);
});

test('use responsive WordPress renditions and omit inline emoji from photo slots', async () => {
  const photo = '/wp-content/uploads/2026/10/counter';
  const small = photo + '-480x320.png';
  const wide = photo + '-1024x682.png';
  const alternate = photo + '-960x640.png';
  const lazy = '/images/lazy-counter.png';
  const flag = '/images/emoji-flag.png';
  const fixture = fixtures({ home: `<main><h1>Merchant</h1>
    <picture><source type="image/avif" srcset="${photo}-1024x682.avif 1024w">
    <source type="image/png" data-lazy-srcset="${wide} 1024w, ${small} 480w"><img alt="First slot"></picture>
    <img srcset="${alternate} 960w, ${small} 480w" alt="Repeated photo">
    <picture><source type="image/png" srcset="${lazy}"><img alt="Lazy slot"></picture>
    <img class="wp-smiley emoji" src="${flag}" alt="Flag"></main>`,
    mediaFixtures: [small, lazy].map(path => [origin + path, png]),
  });
  const result = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const home = result.pages.find(page => page.id === result.routes.find(route => route.url === origin + '/').id);
  const photos = home.sections.filter(section => section.type === 'image');
  assert.deepEqual(photos.map(photo => photo.alt), ['First slot', 'Repeated photo', 'Lazy slot']);
  assert.equal(photos[0].mediaId, photos[1].mediaId);
  assert.notEqual(photos[0].mediaId, photos[2].mediaId);
  assert(photos.every(photo => result.assets.find(asset => asset.id === photo.mediaId)?.data));
  assert.equal(fixture.visits.filter(url => url === origin + small).length, 1);
  assert(!fixture.visits.includes(origin + flag));
  assert(!fixture.visits.includes(origin + alternate));
  assert(!fixture.visits.some(url => url.endsWith('.avif')));
});

test('photo outcomes distinguish an oversized source, a missing photo, and a source rate limit', async () => {
  const fallback = '/images/extra.png';
  const errors = new Map([
    ['/images/too-big.png', new CaptureError('size')],
    ['/images/missing.png', Object.assign(new CaptureError('network'), { statusCode: 404 })],
    ['/images/rate.png', Object.assign(new CaptureError('network'), { statusCode: 429 })],
  ]);
  const attempts = [];
  const home = '<main><h1>Merchant</h1>' + [...errors.keys()].map(path => `<img src="${path}" alt="${path}"` +
    (path.endsWith('/rate.png') ? ` srcset="${path} 1000w, ${fallback} 480w"` : '') + '>').join('') + '</main>';
  const review = await prepareReferenceRebuild(origin, { purpose: 'migration', async fetchPage(value, options) {
    const url = new URL(value);
    assert(options.allowUrl(url));
    attempts.push(url.pathname);
    if (errors.has(url.pathname)) throw errors.get(url.pathname);
    if (url.pathname === '/') return { url, type: 'text/html', bytes: Buffer.from(home) };
    throw Object.assign(new CaptureError('network'), { statusCode: 404 });
  } });
  assert.deepEqual({ ...review.evidenceSummary.mediaFailures }, { oversize: 1, unavailable: 1, rateLimited: 1 });
  assert(!attempts.includes(fallback));
});

test('recover a single declared solid cover beside the first heading without fetching general CSS assets', async () => {
  const cover = '/images/catalog-cover.png';
  const product = '/images/catalog-product.png';
  const misleading = '/images/late-background.png';
  const hidden = '/images/phone-cover.png';
  const external = 'https://unapproved.invalid/media/tile.png';
  const vector = '/images/unsupported.svg';
  const style = (select, resource) => `${select}{background-size:cover;background-image:url("${resource}")}`;
  const collection = `<main><style>
    #another .intro__bg{background-image:url("${misleading}");background-size:cover}
    @media (max-width: 800px){${style('#intro .intro__bg', hidden)}}
    ${style('#intro .intro__bg', origin + cover)}
    ${style('.external__bg', external)}
    ${style('.vector__bg', vector)}
    ${style('.below__bg', misleading)}
  </style><section id="intro"><div class="intro__bg" aria-hidden="true"></div><div class="external__bg"></div>
    <div class="vector__bg"></div><h1>Winter collection</h1></section>
    <section><div class="below__bg"></div><ul>${card.replace(/https:\/\/cdn\.shopify\.com\/s\/files\/glass\.png\?width=1000/, product)}</ul></section>
  </main>`;
  const fixture = fixtures({ collection, mediaFixtures: [cover, product].map(path => [origin + path, png]) });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const draft = review.pages.find(page => page.id === review.routes.find(route => route.url === origin + '/collections/winter').id);
  const recovered = draft.sections.filter(section => section.type === 'image');
  assert.deepEqual(recovered.map(section => section.alt), ['Page cover']);
  assert(review.assets.find(asset => asset.id === recovered[0].mediaId)?.data);
  const catalog = draft.sections.find(section => section.type === 'products');
  assert(catalog.items[0].image.mediaId);
  assert.notEqual(catalog.items[0].image.mediaId, recovered[0].mediaId);
  for (const path of [misleading, hidden, vector]) assert(!fixture.visits.includes(origin + path));
  assert(!fixture.visits.includes(external));

  const withNativeCover = fixtures({ collection: collection.replace('<h1>Winter collection</h1>',
    '<img src="/images/native-cover.png" alt="Existing cover"><h1>Winter collection</h1>') });
  await prepareReferenceRebuild(origin, { ...optionsFor(withNativeCover), purpose: 'migration' });
  assert(!withNativeCover.visits.includes(origin + cover));
  const inspiration = fixtures({ collection });
  await prepareReferenceRebuild(origin, { ...optionsFor(inspiration), purpose: 'inspiration' });
  assert(!inspiration.visits.includes(origin + cover));
});

test('media admission remains in review order when the last responses arrive in a different order', async () => {
  const paths = Array.from({ length: 27 }, (_, index) => `/images/cover-${index + 1}.png`);
  const home = '<main><h1>Merchant</h1>' + paths.map(path => `<img src="${path}" alt="${path}">`).join('') + '</main>';
  const pad = length => Buffer.concat([png.subarray(0, -12), pngChunk('baGd', Buffer.alloc(length - png.length - 12)), pngEnd]);
  const filled = pad(200_000);
  const final = pad(120_000);
  const run = latePath => prepareReferenceRebuild(origin, { local: true, purpose: 'migration', async fetchPage(value, options) {
    const url = new URL(value);
    assert(options.allowUrl(url));
    if (url.pathname === '/') return { url, type: 'text/html', bytes: Buffer.from(home) };
    const index = paths.indexOf(url.pathname);
    if (index === -1) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
    if (url.pathname === latePath) await new Promise(resolve => setTimeout(resolve, 12));
    return { url, type: 'image/png', bytes: index < 25 ? filled : final };
  } });
  for (const path of paths.slice(-2)) {
    const review = await run(path);
    assert.deepEqual(review.assets.filter(asset => asset.data).map(asset => asset.alt), paths.slice(0, 26));
    assert.equal(review.evidenceSummary.mediaBytes, 5_120_000);
    assert.equal(review.evidenceSummary.mediaFailures.bytes, 1);
  }
});

test('local product galleries use smaller declared renditions while editorial and remote media keep their usual size', async () => {
  const widths = [246, 493, 600, 713, 823, 990, 1946];
  const renditions = new Map(widths.map(width => [width, pngRaster(width, Math.round(width * 1.4))]));
  const mediaUrl = (name, width) => `${origin}/cdn/shop/files/${name}.png?width=${width}`;
  const photo = name => `<img src="${mediaUrl(name, 1946)}" width="1946" height="2400" alt="${name}"
    srcset="${widths.map(width => `${mediaUrl(name, width)} ${width}w`).join(', ')}">`;
  const gallery = ['front-view', 'side-view', 'rear-view'];
  const names = ['editorial', ...gallery];
  const inputs = {
    home: `<main><h1>Merchant</h1>${photo('editorial')}</main>`,
    collection: '<main><h1>Winter collection</h1></main>',
    productContent: `<main><h1>Glass to take home</h1><section class="product-gallery">${gallery.map(photo).join('')}</section></main>`,
    mediaFixtures: names.flatMap(name => widths.map(width => [mediaUrl(name, width), renditions.get(width)])),
  };
  await Promise.all([true, false].map(async local => {
    const fixture = fixtures(inputs);
    const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), local, purpose: 'migration' });
    const requestedWidths = local ? [990, 713, 493, 493] : [990, 990, 990, 990];
    for (const [index, name] of names.entries()) {
      const width = requestedWidths[index];
      assert.deepEqual(fixture.visits.filter(url => url.startsWith(mediaUrl(name, ''))), [mediaUrl(name, width)]);
      const asset = review.assets.find(item => item.alt === name);
      assert.equal(asset?.width, width);
      assert.equal(asset?.height, Math.round(width * 1.4));
    }
    const product = review.pages.find(page => page.title === 'Glass to take home');
    assert.deepEqual(product.sections.filter(section => section.type === 'image').map(section => section.alt), gallery);
    assert.equal(review.evidenceSummary.mediaBytes, requestedWidths.reduce((total, width) => total + renditions.get(width).length, 0));
  }));
});


test('a large local catalog keeps each gallery and prioritizes equivalent photo positions under the same byte limit', async () => {
  const groups = ['summer', 'winter', 'counter'];
  const collectionPaths = groups.map(group => '/collections/' + group);
  const products = Array.from({ length: 10 }, (_, index) => {
    const id = 'merch-' + (index + 1);
    return { id, path: '/products/' + id, group: index % groups.length,
      photos: Array.from({ length: 9 }, (_, photo) => id + '-angle-' + (photo + 1)) };
  });
  const editorial = Array.from({ length: 4 }, (_, index) => 'story-' + (index + 1));
  const renditionBytes = new Map([[320, 24_000], [493, 82_000], [713, 112_000], [1946, 210_000]]);
  const renditions = new Map([...renditionBytes].map(([width, count]) => [width,
    Buffer.concat([png.subarray(0, -12), pngChunk('baGd', Buffer.alloc(count - png.length - 12)), png.subarray(-12)]),
  ]));
  const filePath = name => '/cdn/shop/files/' + name + '.png';
  const image = name => '<img alt="' + name + '" src="' + filePath(name) + '?width=1946" srcset="' +
    [...renditions.keys()].map(width => filePath(name) + '?width=' + width + ' ' + width + 'w').join(', ') + '">';
  const documents = new Map();
  documents.set('/', '<header><nav>' + collectionPaths.map((path, index) => '<a href="' + path + '">' + groups[index] + '</a>').join('') +
    '</nav></header><main><h1>Merchant</h1>' + editorial.map(image).join('') + '</main>');
  for (const [index, path] of collectionPaths.entries()) {
    const cards = products.filter(product => product.group === index).map(product =>
      '<li><article class="card-wrapper"><a href="' + product.path + '">' + image(product.photos[0]) + '<h2>' + product.id + '</h2></a></article></li>');
    documents.set(path, '<main><h1>' + groups[index] + '</h1><ul>' + cards.join('') + '</ul></main>');
  }
  for (const product of products) {
    documents.set(product.path, '<main><h1>' + product.id + '</h1><section class="product-gallery">' +
      product.photos.map(image).join('') + '</section></main>');
  }
  documents.set('/sitemap.xml', '<urlset>' +
    [...documents.keys()].map(path => '<url><loc>' + origin + path + '</loc></url>').join('') + '</urlset>');
  const files = new Set([...editorial, ...products.flatMap(product => product.photos)].map(filePath));
  const visits = [];
  const result = await prepareReferenceRebuild(origin, { local: true, purpose: 'migration', async fetchPage(value, options) {
    const url = new URL(value);
    assert.equal(options.allowUrl(url), true);
    if (files.has(url.pathname)) {
      visits.push(url.pathname + url.search);
      return { url, type: 'image/png', bytes: renditions.get(Number(url.searchParams.get('width'))) };
    }
    if (!documents.has(url.pathname)) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
    return { url, bytes: Buffer.from(documents.get(url.pathname)), type: url.pathname.endsWith('.xml') ? 'application/xml' : 'text/html' };
  } });
  const protectedCount = editorial.length + products.length;
  const compactCount = products.flatMap(product => product.photos.slice(1)).length;
  assert(protectedCount * renditionBytes.get(713) + compactCount * renditionBytes.get(493) > 5_120_000);
  assert.equal(result.evidenceSummary.mediaBytes, protectedCount * renditionBytes.get(713) + compactCount * renditionBytes.get(320));
  assert.equal(result.evidenceSummary.mediaRecovered, files.size);
  assert.equal(result.evidenceSummary.mediaAttempted, files.size);
  const attempts = (product, slot, width) => visits.indexOf(filePath(product.photos[slot]) + '?width=' + width);
  assert(products.every(product => attempts(product, 0, 713) >= 0 && attempts(product, 1, 320) >= 0));
  assert(Math.max(...products.map(product => attempts(product, 1, 320))) <
    Math.min(...products.map(product => attempts(product, 2, 320))));
  const ready = new Set(result.assets.filter(asset => asset.data).map(asset => asset.id));
  for (const product of products) {
    const route = result.routes.find(candidate => candidate.url === origin + product.path);
    const page = result.pages.find(candidate => candidate.id === route.id);
    const gallery = page.sections.filter(section => section.type === 'image');
    assert.deepEqual(gallery.map(section => section.alt), product.photos);
    assert(gallery.every(section => ready.has(section.mediaId)));
  }
});

test('inspiration creates one original draft per fetched route and remaps generic navigation and catalog links', async () => {
  const fixture = fixtures();
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'inspiration' });
  assert.deepEqual(review.pages.map(page => page.id), review.routes.filter(route => route.status === 'fetched').map(route => route.id));
  const page = title => review.pages.find(entry => entry.title === title);
  assert.deepEqual(review.assets, []);
  assert.equal(review.navigation.header[0].pageId, page('Home').id);
  assert.ok(review.navigation.header.some(entry => entry.children?.some(child => child.pageId === page('Collection 1').id)));
  assert.deepEqual(review.navigation.footer, [{ label: 'Help', pageId: page('Help').id }]);
  assert.doesNotMatch(JSON.stringify({ pages: review.pages, navigation: review.navigation }), /Merchant|Glass to take home|EGP|cdn\.shopify|https?:\/\//);
  const opening = page('Home').sections.find(section => section.type === 'image');
  assert.deepEqual([opening.width, opening.height], [1000, 750]);
  assert.equal(opening.reason, 'Add a photo owned by your business.');
  assert(page('Collection 1').sections.some(section => section.type === 'link' && section.pageId === page('Item 1').id));
  assert(review.routes.some(route => route.kind === 'product' && route.status === 'fetched'));
  assert(!fixture.visits.some(url => /cdn\.shopify|\/images\//.test(url)));
});

test('public product option markup can name individually verified variants when the embedded product data is absent', async () => {
  const detail = productMarkup.split('<script type="application/json"')[0] +
    '<form><select name="id"><option value="5001">500 ml</option><option value="3501">350 ml</option></select></form>';
  const fixture = fixtures({ detail });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const product = review.routes.find(route => route.kind === 'product' && route.status === 'fetched');
  const items = review.pages.find(page => page.id === product.id).sections.find(section => section.type === 'products').items;
  assert.deepEqual(items[0].variants.map(variant => [variant.name, variant.price]), [['350 ml', '320.00'], ['500 ml', '400.00']]);
  assert.doesNotMatch(JSON.stringify(review.pages), /<form|<select/);
});


test('Shopify picker data resolves exact types and omits unnamed offers and commerce statuses', async () => {
  const first = 50818610725137;
  const second = 50818610757905;
  const unnamed = 50818610757906;
  const outside = 50818610757907;
  const mixed = 50818610757908;
  const offers = [
    [first, '320.00', 'InStock'],
    [second, '400.00', 'OutOfStock'],
    [unnamed, '450.00', 'PreOrder'],
    [outside, '470.00', 'InStock'],
    [mixed, '440.00', 'InStock'],
  ].map(([id, price, status]) => ({
    '@type': 'Offer', price, priceCurrency: 'EGP', url: '/products/glass?variant=' + id,
    name: 'Variant ' + id, availability: 'https://schema.org/' + status,
  }));
  const product = JSON.stringify({ '@type': 'Product', name: 'Glass to take home', offers });
  const picker = JSON.stringify([
    { id: second, title: '500ml', public_title: '500ml', option1: '500ml', price: 40000, available: false },
    { id: first, title: '350ml', public_title: '350ml', option1: '350ml', price: 32000, available: true },
    { id: mixed, title: 'Xl / Charcoal', price: 44000 },
  ]);
  const unrelated = JSON.stringify([{ id: outside, title: 'Unrelated JSON label' }]);
  const detail = '<script type="application/ld+json">' + product + '</script>' +
    '<script type="application/json">' + unrelated + '</script>';
  const productContent = '<main><h1>Glass to take home</h1><variant-radios id="variant-radios-sample__main">' +
    '<fieldset><legend>Size</legend><input type="radio" name="Size" value="350ml"><input type="radio" name="Size" value="500ml"></fieldset>' +
    '<script type="application/json">' + picker + '</script></variant-radios></main>';
  const fixture = fixtures({ detail, productContent });
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration' });
  const detailRoute = review.routes.find(route => route.url === origin + '/products/glass');
  const item = review.pages.find(page => page.id === detailRoute.id).sections.find(section => section.type === 'products').items[0];
  assert.equal(item.price, 'From 320.00');
  assert.equal(item.currency, 'EGP');
  assert.deepEqual(item.variants, [
    { name: '350 ml', price: '320.00', currency: 'EGP' },
    { name: '500 ml', price: '400.00', currency: 'EGP' },
    { name: 'XL / Charcoal', price: '440.00', currency: 'EGP' },
  ]);
  assert.doesNotMatch(JSON.stringify(item), /availability|available|stock|Variant \d|50818610|Unrelated JSON/);
  assert(review.reviewIssues.some(issue => issue.pageId === detailRoute.id && /unnamed.*product options/.test(issue.reason)));
});

test('optional renderer receives matched section roles and transparently falls back without a configured paid provider', async () => {
  const fixture = fixtures();
  const progress = [];
  let calls = 0;
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration', provider: 'codex',
    report: event => progress.push(event), async render(routes, signal, report, { rolesByPage }) {
      calls++;
      assert(!signal.aborted);
      assert.equal(typeof report, 'function');
      const first = routes[0].id;
      const firstRole = rolesByPage.get(first)[0];
      assert.equal(firstRole.role, 'hero');
      return [{ id: first + '-shot', pageId: first, sectionId: firstRole.id, viewport: 'desktop', mime: 'image/jpeg', bytes: jpeg }];
    },
  });
  assert.equal(calls, 1);
  assert(progress.some(event => event.stage === 'capture' && /public page layout/.test(event.detail)));
  assert.equal(review.layoutSource, 'fallback');
  assert.equal(review.layoutReason, 'unavailable');
  assert.deepEqual(progress.find(event => event.preview)?.preview, { title: 'Merchant', viewport: 'desktop',
    source: 'static-reconstruction', mime: 'image/jpeg', data: jpeg.toString('base64') });
  assert.equal(review.evidenceSummary.renderedPages, 1);
  assert(review.reviewIssues.some(issue => /rendered views were unavailable/.test(issue.reason)));
  assert.equal(review.evidenceSummary.routeCounts.failed, 1);
  assert.equal(review.evidenceSummary.mediaRecovered, 2);
});

test('URL import prepares responsive source evidence, observes robots rules, and identifies reconstructed views accurately', async () => {
  const css = '.front-cover{display:grid;grid-template-columns:2fr 1fr}@media(max-width:600px){.front-cover{grid-template-columns:1fr}}';
  const fixture = fixtures({
    home: '<link rel="stylesheet" href="/main.css"><link rel="stylesheet" href="/disabled-source.css">' +
      '<main class="front-cover"><h1>Local café</h1><p>Our location.</p><a href="/pages/help">Help</a></main>',
    robots: 'User-agent: *\nDisallow: /disabled-source.css\n',
    stylesheets: [['/main.css', css], ['/disabled-source.css', '.hidden-only{color:red}']],
  });
  const events = [];
  const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixture), purpose: 'migration',
    report: event => events.push(event),
    async render(routes, _signal, _report, { sourceSnapshots }) {
      const id = routes.find(route => route.kind === 'home').id;
      const snapshot = sourceSnapshots.get(id);
      assert.match(snapshot.html, /class="front-cover"/);
      assert.match(snapshot.css, /grid-template-columns:1fr/);
      assert.doesNotMatch(snapshot.css, /hidden-only/);
      const shot = (route, viewport) => ({ id: `${route.id}-${viewport}`, pageId: route.id, viewport, mime: 'image/jpeg',
        bytes: jpeg, source: 'sanitized-source' });
      return routes.flatMap(route => ['desktop', 'phone'].map(viewport => shot(route, viewport)));
    },
  });
  assert.equal(review.evidenceSummary.requestedPages, 3);
  assert.equal(review.evidenceSummary.responsiveSourcePages, 1);
  assert.equal(review.evidenceSummary.sourceFullViews, 2);
  assert.equal(review.evidenceSummary.renderedViews, 6);
  assert.equal(events.find(event => event.preview)?.preview.source, 'sanitized-source');
  assert.equal(fixture.visits.filter(url => url === origin + '/main.css').length, 1);
  assert(!fixture.visits.includes(origin + '/disabled-source.css'));
  assert.doesNotMatch(JSON.stringify(review), /grid-template-columns|front-cover|data:image\/jpeg/);
});

test('capture reports real responsive coverage and excludes duplicate, corrupt and unrequested views', async () => {
  for (const mode of ['complete', 'partial', 'empty']) {
    const review = await prepareReferenceRebuild(origin, { ...optionsFor(fixtures()), purpose: 'migration',
      async render(routes) {
        assert.equal(routes.length, 3);
        const complete = routes.flatMap(({ id }) => ['desktop', 'phone'].map(viewport =>
          ({ id: `${id}-${viewport}`, pageId: id, viewport, mime: 'image/jpeg', bytes: jpeg })));
        const partial = [complete[0], { ...complete[0], id: 'duplicate' },
          { ...complete[1], bytes: Buffer.from('corrupt') }, { ...complete[2], pageId: 'unexpected-page' }];
        return mode === 'complete' ? complete : mode === 'partial' ? partial : [];
      },
    });
    assert.equal(review.evidenceSummary.renderedViews, { complete: 6, partial: 1, empty: 0 }[mode]);
    assert.equal(review.evidenceSummary.renderedPages, { complete: 3, partial: 1, empty: 0 }[mode]);
    assert.equal(review.reviewIssues.some(issue => /rendered views were unavailable/.test(issue.reason)), mode !== 'complete');
  }
});

test('only screenshot-supported patterns group compatible blocks without losing or reordering source fields', () => {
  const sections = [
    { type: 'heading', text: 'One', sectionId: 'a' }, { type: 'text', text: 'Two' }, { type: 'image', mediaId: 'photo1' },
    { type: 'image', mediaId: 'photo2', sectionId: 'b' }, { type: 'image', mediaId: 'photo3' },
    { type: 'heading', text: 'Three', sectionId: 'c' }, { type: 'text', text: 'Four' },
    { type: 'heading', text: 'Five', sectionId: 'd' }, { type: 'text', text: 'Six' },
  ];
  const mapped = applyReferenceLayout(sections, [
    { sectionId: 'a', pattern: 'split', evidenceId: 'shot1' }, { sectionId: 'b', pattern: 'gallery', evidenceId: 'shot2' },
    { sectionId: 'c', pattern: 'hero', evidenceId: 'shot3' }, { sectionId: 'd', pattern: 'hero', evidenceId: null },
  ]);
  assert.deepEqual(mapped.map(section => section.layout), ['split', 'split', 'split', 'gallery', 'gallery', 'hero', 'hero', undefined, undefined]);
  assert.deepEqual(mapped.map(section => section.layoutGroup), ['a', 'a', 'a', 'b', 'b', 'c', 'c', undefined, undefined]);
  assert.deepEqual(mapped.map(({ layout, layoutGroup, ...fields }) => fields), sections.map(({ sectionId, ...fields }) => fields));
});

test('source screenshot evidence can place a photo before its editable heading, copy, and action', () => {
  const sections = [
    { type: 'image', sectionId: 'photo', width: 900, height: 600 },
    { type: 'heading', sectionId: 'intro', text: 'Welcome', level: 2 },
    { type: 'text', sectionId: 'detail', text: 'Baked daily' },
    { type: 'link', sectionId: 'visit', text: 'Visit us', pageId: 'visit-page' },
    { type: 'heading', sectionId: 'later', text: 'Events', level: 2 },
  ];
  const annotated = applyReferenceLayout(sections, [{ sectionId: 'intro', pattern: 'split', evidenceId: 'desktop' }]);
  assert.deepEqual(annotated.map(section => section.layout), ['split', 'split', 'split', 'split', undefined]);
  assert.deepEqual(annotated.map(({ layout, layoutGroup, ...section }) => section),
    sections.map(({ sectionId, ...section }) => section));
  assert(applyReferenceLayout(sections, [{ sectionId: 'intro', pattern: 'split' }]).every(section => !section.layout));
});
