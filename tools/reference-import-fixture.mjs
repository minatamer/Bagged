import { readFile } from 'node:fs/promises';
import { CaptureError, normalizePublicUrl } from './public-capture.mjs';

export const referenceImportFixtureOrigin = 'https://bagged-fixture.example.org';
export const referenceFixtureStylesheetPath = '/assets/storefront.css';

const storefrontStyle = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #fcf6e9; color: #2b241f; font: 1rem/1.55 system-ui, sans-serif; }
  header, main, footer { padding: clamp(1rem,4vw,3rem); }
  header, footer { background: #e8ebd8; }
  main { max-width: 72rem; margin: auto; }
  .site-branding { display: flex; gap: 1rem; align-items: center; }
  .site-branding img { width: 3.5rem; height: auto; }
  nav ul, .product-grid { list-style: none; padding: 0; }
  nav > ul { display: flex; flex-wrap: wrap; gap: .8rem 1.2rem; }
  nav li > ul { padding-inline-start: .65rem; }
  a { color: #7a321d; overflow-wrap: anywhere; }
  h1, h2, h3 { line-height: 1.12; overflow-wrap: anywhere; }
  h1 { font: 700 clamp(1.85rem,5vw,4rem)/1.02 Georgia, serif; }
  img { display: block; width: 100%; max-width: 100%; height: auto; background: #e8dfd0; border-radius: .35rem; }
  img.fixture-missing { aspect-ratio: 3 / 2; color: #5a4b3e; object-fit: contain; }
  main > img { max-width: 32rem; margin-block: 1.5rem; }
  section { margin-block: 2rem; }
  .hero, .image-with-text, .persona-grid, .image-gallery, .product-grid { display: grid; align-items: start; gap: clamp(.7rem,2vw,1.5rem); }
  .hero, .image-with-text { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .persona-grid { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .product-grid, .image-gallery { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .image-gallery figure { margin: 0; }
  .image-gallery figcaption { margin-top: .5rem; }
  .product-grid li { min-width: 0; padding: .6rem; border: 1px solid #c9baa5; }
  .product-grid li img { aspect-ratio: 1 / 1; object-fit: cover; }
  .product-grid li span + span { margin-inline-start: .35rem; }
  @media (max-width: 680px) {
    .hero,.image-with-text,.persona-grid,.image-gallery { grid-template-columns: minmax(0,1fr); }
    .product-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  }
  @media (max-width: 340px) { .product-grid { grid-template-columns: minmax(0,1fr); } }
`;

const title = 'Lantern &amp; Loaf';
const tagline = 'Slow mornings, fresh bread.';
const productPath = '/products/morning-filter-coffee';
const productPhoto = 'https://cdn.shopify.com/s/files/1/0000/0000/files/bagged-fixture-morning-filter-coffee.jpg';
const winterPath = '/collections/winter-counter';
const coffeePath = '/collections/counter-coffee';
const goodsPath = '/collections/cafe-goods';
const notesPath = '/blogs/lantern-notes';
const articlePath = `${notesPath}/behind-the-first-bake`;
const locationPath = '/blogs/locations';
const deliveryPath = '/pages/delivery';
const careersPath = '/pages/careers';
const exchangePath = '/pages/exchanges';
const photoMarkup = {
  loaf: '<img src="/photos/country-sourdough.jpg" alt="Country sourdough on a linen counter" width="560" height="700">',
  pastry: '<img src="/photos/butter-croissant.jpg" alt="A golden butter croissant" width="480" height="360">',
  latte: '<img src="/photos/iced-latte.jpg" alt="An iced latte from the café" width="480" height="360">',
  coffee: `<img src="${productPhoto}" alt="Morning filter coffee in a ceramic cup" width="480" height="360">`,
};
const winterPhotos = [
  ['seasonal-winter.jpg', 'A mug beside a winter bake', 660, 440],
  ['citrus-morning-bun.jpg', 'A glazed morning bun', 480, 360],
  ['pear-danish.jpg', 'A Danish with a sliced pear filling', 480, 360],
  ['rosemary-focaccia.jpg', 'A tray of rosemary focaccia', 640, 427],
  ['seeded-loaves.jpg', 'Seeded loaves on a bakery counter', 560, 700],
];
const [cocoa, bun, danish, focaccia, seeded] = winterPhotos.map(([file, alt, width, height]) =>
  `<img src="/photos/${file}" alt="${alt}" width="${width}" height="${height}">`);

const winterItems = [
  { slug: 'morrow-glass', name: 'Morrow Glass', price: '320.00', inStock: false, photo: photoMarkup.latte,
    description: 'A clear café glass for iced drinks at home.', gallery: [cocoa, photoMarkup.coffee],
    variants: [{ id: 3501, name: '350 ml', price: '320.00' }, { id: 5001, name: '500 ml', price: '400.00' }] },
  { slug: 'window-seat-coffee', name: 'Window Seat Coffee', price: '260.00', inStock: true, photo: photoMarkup.coffee,
    description: 'A full-bodied cup for an unhurried break.' },
  { slug: 'first-light-croissant-box', name: 'First Light Croissant Box', price: '420.00', inStock: true, photo: photoMarkup.pastry,
    description: 'Four butter croissants packed for breakfast.' },
  { slug: 'fireside-sourdough', name: 'Fireside Sourdough', price: '285.00', inStock: true, photo: photoMarkup.loaf,
    description: 'A slow-fermented loaf with a dark, crisp crust.' },
  { slug: 'winter-counter-cocoa', name: 'Winter Counter Cocoa', price: '195.00', inStock: false, photo: cocoa,
    description: 'Dark cocoa with a little brown sugar.' },
  { slug: 'cardamom-weekend-bun', name: 'Cardamom Weekend Bun', price: '150.00', inStock: true, photo: bun,
    description: 'A glazed bun with fragrant cardamom sugar.' },
  { slug: 'pear-hearth-danish', name: 'Pear Hearth Danish', price: '165.00', inStock: false, photo: danish,
    description: 'Laminated pastry with soft pears and vanilla.' },
  { slug: 'rosemary-counter-focaccia', name: 'Rosemary Counter Focaccia', price: '235.00', inStock: true, photo: focaccia,
    description: 'Focaccia topped with rosemary and flaky salt.' },
  { slug: 'seeded-morning-loaf', name: 'Seeded Morning Loaf', price: '275.00', inStock: false, photo: seeded,
    description: 'A toasted seed crust over a tender country crumb.' },
];

const header = `<header><div class="site-branding"><img class="logo" src="/photos/lantern-loaf-mark.png" alt="${title}" width="96" height="96">
<p class="site-tagline">${tagline}</p></div><nav aria-label="Main"><ul>
<li><a href="/">Home</a></li><li><a href="/story">Story</a></li>
<li><a href="/shop">Shop</a><ul><li><a href="/collections/pantry">Pantry</a><ul><li><a href="${productPath}">Morning Filter Coffee</a></li></ul></li>
<li><a href="${winterPath}">Winter at the Counter</a></li><li><a href="${coffeePath}">Counter Coffee</a></li><li><a href="${goodsPath}">Café Goods</a></li></ul></li>
<li><a href="${locationPath}">Locations</a></li><li><a href="${deliveryPath}">Delivery</a></li><li><a href="${careersPath}">Careers</a></li><li><a href="/contact">Contact</a></li>
</ul></nav></header>`;
const footer = `<footer><nav aria-label="Footer"><ul><li><a href="/hours">Hours</a></li><li><a href="/contact">Contact</a></li>
<li><a href="${locationPath}">Find the bakery</a></li><li><a href="${deliveryPath}">Delivery</a></li>
<li><a href="${exchangePath}">Exchanges</a></li></ul></nav></footer>`;

function page(name, content, headSupplement = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} | ${title}</title>
<meta property="og:site_name" content="${title}"><meta name="tagline" content="${tagline}">
<link rel="stylesheet" href="${referenceFixtureStylesheetPath}">${headSupplement}</head>
<body>${header}<main>${content}</main>${footer}</body></html>`;
}

const productSchema = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Product', name: 'Morning Filter Coffee',
  description: 'A bright house filter coffee with cocoa and orange notes.', image: productPhoto,
  offers: { '@type': 'Offer', url: `${referenceImportFixtureOrigin}${productPath}`, price: '185.00',
    priceCurrency: 'EGP', availability: 'https://schema.org/InStock' },
})}</script>`;

const productUrl = item => `/products/${item.slug}`;
const displayPrice = item => `${item.variants ? 'From ' : ''}${item.price} EGP`;
const displayStock = item => item.inStock ? 'In stock' : 'Sold out';

const excludedSourceControls = `<form action="https://external.example.org/capture-fixture-form" method="post"><button>Fixture form canary</button></form>
<iframe src="https://external.example.org/capture-fixture-frame" title="Fixture iframe canary"></iframe>
<script src="/assets/capture-fixture-script.js"></script>`;
const offSiteStylesheet = '<link rel="stylesheet" href="https://external.example.org/capture-fixture.css">';

function collectionPage(title, intro, products) {
  const cards = products.map(item => `<li class="grid__item"><article class="card-wrapper">
<a href="${productUrl(item)}">${item.photo}</a><h2><a href="${productUrl(item)}">${item.name}</a></h2>
<span class="price-item--regular">${displayPrice(item)}</span><span class="availability-badge">${displayStock(item)}</span>
</article></li>`).join('');
  return page(title, `<h1>${title}</h1><p>${intro}</p><ul class="product-grid">${cards}</ul>`);
}

function winterProductPage(item) {
  const availability = item.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
  const fullUrl = `${referenceImportFixtureOrigin}${productUrl(item)}`;
  const offer = { '@type': 'Offer', price: item.price, priceCurrency: 'EGP', availability, url: fullUrl };
  const variants = item.variants?.map(variant => ({ '@type': 'Product', name: variant.name,
    offers: { ...offer, price: variant.price, url: `${fullUrl}?variant=${variant.id}` } }));
  const schema = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': variants ? 'ProductGroup' : 'Product', name: item.name,
    description: item.description,
    offers: variants ? { ...offer, '@type': 'AggregateOffer', lowPrice: item.price, highPrice: item.variants.at(-1).price } : offer,
    ...(variants && { hasVariant: variants }),
  })}</script>`;
  const options = item.variants?.map(variant => `<li>${variant.name} · ${variant.price} EGP · ${displayStock(item)}</li>`).join('');
  return page(item.name, `<h1>${item.name}</h1><p>${item.description}</p>
<div class="image-gallery">${item.photo}${item.gallery?.join('') ?? ''}</div>
<p>${displayPrice(item)}</p><p>${displayStock(item)}</p>${options ? `<h2>Glass sizes</h2><ul>${options}</ul>` : ''}`, schema);
}

const pages = new Map([
  ['/', page('Home', `<section class="hero" aria-label="Welcome" aria-roledescription="slide"><div><h1>A fresh loaf and a slower morning</h1>
<p>Hand-shaped bread, flaky pastries and good coffee at our neighborhood counter.</p><a href="/collections/pantry">Browse the pantry</a></div>${photoMarkup.loaf}</section>
<section class="hero" aria-label="Seasonal collection" aria-roledescription="slide"><div><h2>Something warm for winter</h2>
<p>Pour a mug of cocoa and bring one of our winter bakes to the table.</p><a href="${winterPath}">Explore the winter collection</a></div>${cocoa}</section>
<section class="hero" aria-label="House coffee" aria-roledescription="slide"><div><h2>Coffee for the window seat</h2>
<p>Take your time with a freshly brewed cup from the counter.</p><a href="${coffeePath}">See the counter coffee</a></div>${photoMarkup.coffee}</section>
<section class="hero" aria-label="Find the counter" aria-roledescription="slide"><div><h2>A seat at our counter</h2>
<p>Drop in for a quiet breakfast on your way along the canal.</p><a href="${locationPath}">Find a Lantern &amp; Loaf counter</a></div>${seeded}</section>
<section class="image-with-text"><div><h2>How we start the day</h2><p>The first tray comes out just before we turn on the coffee grinder.</p>
<a href="/story">Read our story</a></div>${photoMarkup.pastry}</section>
<h2>Find your morning ritual</h2><section class="persona-grid">
<article><h3>The first cup</h3>${photoMarkup.latte}<p>Make time for a coffee before the day gets busy.</p></article>
<article><h3>The train to catch</h3>${bun}<p>Grab a glazed bun and keep the morning moving.</p></article>
<article><h3>The table to share</h3>${focaccia}<p>Split a fresh focaccia with someone at the long table.</p></article>
<article><h3>Take something home</h3><img src="/photos/unavailable-bread-counter.jpg" width="720" height="480" alt="A bread basket by the counter">
<p>Pick up something from the pantry on your way out.</p></article>
</section>${excludedSourceControls}`, offSiteStylesheet)],
  ['/story', page('Our story', `<section class="image-with-text"><div><h1>Our story</h1>
<p>Lantern &amp; Loaf began with a borrowed oven and a regular table of early risers.</p></div>${photoMarkup.pastry}</section>
<h2>A counter built for lingering</h2><p>We set out the fresh bakes within sight of the long table.</p><a href="${notesPath}">Read Counter Notes</a>
<h2>A morning in three photos</h2><section class="image-gallery" aria-label="Around the bakery">
<figure>${photoMarkup.loaf}<figcaption>The first country loaf comes out of the oven.</figcaption></figure>
<figure>${photoMarkup.coffee}<figcaption>Filter coffee waits by the window.</figcaption></figure>
<figure>${danish}<figcaption>The last pears go into the Danish.</figcaption></figure></section>`)],
  ['/shop', page('Shop', `<h1>Shop</h1><p>Take a little of the bakery home.</p><ul><li><a href="/collections/pantry">Pantry</a></li>
<li><a href="${winterPath}">Winter at the Counter</a></li><li><a href="${coffeePath}">Counter Coffee</a></li><li><a href="${goodsPath}">Café Goods</a></li></ul>`)],
  ['/collections/pantry', page('Pantry', `<h1>Pantry</h1><p>Our counter favorites for home.</p>
<ul class="product-grid"><li class="grid__item"><div class="card-wrapper"><a href="${productPath}">${photoMarkup.coffee}</a>
<h2><a href="${productPath}">Morning Filter Coffee</a></h2><span class="price-item--regular">185.00 EGP</span><span>In stock</span></div></li></ul>`)],
  [productPath, page('Morning Filter Coffee', `<h1>Morning Filter Coffee</h1><p>A bright house filter coffee with cocoa and orange notes.</p>
${photoMarkup.coffee}<p>185.00 EGP</p><p>In stock</p>`, productSchema)],
  ['/hours', page('Hours', '<h1>Hours</h1><p>Tuesday through Sunday, 8 am to 3 pm.</p>')],
  ['/contact', page('Contact', `<h1>Contact</h1><p>Ask at the counter about pastries, coffee and your next visit.</p>
<h2>Ask about a visit</h2><p>Contact the counter team about accessibility, pastry orders and opening hours.</p><a href="/hours">See opening hours</a>`)],
  [winterPath, collectionPage('Winter at the Counter', 'Coffee, fresh bakes and a few things for the kitchen.', winterItems)],
  [coffeePath, collectionPage('Counter Coffee', 'Cups we pour at the counter through the winter.', [winterItems[1]])],
  [goodsPath, collectionPage('Café Goods', 'Something to take home after your visit.', [winterItems[0], winterItems[2], winterItems[7]])],
  ...winterItems.map(item => [productUrl(item), winterProductPage(item)]),
  [notesPath, page('Counter Notes', `<h1>Counter Notes</h1><p>Small stories from the oven and coffee counter.</p>
<article><h2><a href="${articlePath}">Behind the first bake</a></h2><p>An early shift at Lantern &amp; Loaf.</p></article>`)],
  [articlePath, page('Behind the first bake', `<article><h1>Behind the first bake</h1>
<p>The bread goes into the oven before the first guest takes a seat.</p><h2>Before the doors open</h2><p>We proof the dough overnight and check the first crust by hand.</p>
${photoMarkup.loaf}<a href="${notesPath}">More counter notes</a></article>`)],
  [locationPath, page('Locations', `<h1>Locations</h1><section class="image-with-text"><div><h2>The Canal Counter</h2>
<p>Stop by the Canal Counter for fresh bread and coffee. The bakery has step-free entry at the front door.</p><a href="/hours">Check counter hours</a></div>${photoMarkup.pastry}</section>`)],
  [deliveryPath, page('Bakery delivery', `<h1>Bakery delivery</h1><section class="image-with-text"><div><h2>Bring breakfast home</h2>
<p>Ask the counter team about pastry boxes and local courier availability.</p><a href="/contact">Ask about delivery</a></div>${focaccia}</section>`)],
  [careersPath, page('Work with us', `<h1>Work with us</h1><h2>Join the counter team</h2>
<p>We welcome questions about baking and café shifts. Ask the counter team how to apply.</p><a href="/contact">Ask about careers</a>`)],
  [exchangePath, page('Exchanges', '<h1>Exchanges</h1><p>Contact the counter team with your receipt and a description of the item.</p><a href="/contact">Ask about an exchange</a>')],
]);

const assets = new Map([
  [`${referenceImportFixtureOrigin}/photos/lantern-loaf-mark.png`, ['image/png', '../wp-content/themes/food-site/assets/favicon.png']],
  [`${referenceImportFixtureOrigin}/photos/country-sourdough.jpg`, ['image/jpeg', '../fixtures/media/preview/country-sourdough.jpg']],
  [`${referenceImportFixtureOrigin}/photos/butter-croissant.jpg`, ['image/jpeg', '../fixtures/media/preview/butter-croissant.jpg']],
  [`${referenceImportFixtureOrigin}/photos/iced-latte.jpg`, ['image/jpeg', '../fixtures/media/preview/iced-latte.jpg']],
  [productPhoto, ['image/jpeg', '../fixtures/media/preview/filter-coffee.jpg']],
  ...winterPhotos.map(([file]) => [`${referenceImportFixtureOrigin}/photos/${file}`, ['image/jpeg', `../fixtures/media/preview/${file}`]]),
]);

export const referenceImportFixtureAssetFiles = Object.freeze([...new Set([...assets.values()].map(([, path]) => path.slice(3)))]);

const robots = `User-agent: *\nAllow: /\nSitemap: ${referenceImportFixtureOrigin}/sitemap.xml\n`;
const sitemap = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...pages.keys()]
  .map(path => `<url><loc>${referenceImportFixtureOrigin}${path}</loc></url>`).join('') + '</urlset>';
const capacityRecords = new Map(Array.from({ length: 40 }, (_, index) => {
  const number = index + 1;
  return [`/archive/record-${number}`, page(`Archive record ${number}`, `<h1>Archive record ${number}</h1><p>A page for capture-limit testing.</p>`)];
}));
capacityRecords.set('/archive', page('Reference archive', '<h1>Reference archive</h1><ul>' + [...capacityRecords.keys()]
  .map((path, index) => `<li><a href="${path}">Archive record ${index + 1}</a></li>`).join('') + '</ul>'));
const files = new Map([
  ['/robots.txt', ['text/plain', robots]],
  ['/sitemap.xml', ['application/xml', sitemap]],
  [referenceFixtureStylesheetPath, ['text/css', storefrontStyle]],
]);

/** In-memory public-fetch substitute for the exact disposable local fixture. */
export async function fetchReferenceImportFixture(input, { signal, allowUrl, max = 400_000, base, accept } = {}) {
  signal?.throwIfAborted();
  const url = normalizePublicUrl(input, base);
  const asset = assets.get(url.href);
  if ((url.origin !== referenceImportFixtureOrigin && !asset) || (allowUrl && allowUrl(new URL(url)) !== true)) {
    throw new CaptureError('destination');
  }
  const path = !url.search && url.pathname;
  const document = pages.get(path) ?? capacityRecords.get(path);
  const text = document ? ['text/html', document] : files.get(path);
  if (!asset && !text) {
    const missing = new CaptureError('network');
    missing.statusCode = 404;
    throw missing;
  }
  const type = (asset ?? text)[0];
  if (accept && !accept.split(',').includes(type)) throw new CaptureError('format');
  const bytes = asset ? await readFile(new URL(asset[1], import.meta.url), { signal }) : Buffer.from(text[1]);
  signal?.throwIfAborted();
  if (bytes.length > max) throw new CaptureError('size');
  return { url, type, bytes };
}
