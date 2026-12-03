import assert from 'node:assert/strict';
import test from 'node:test';
import { parseFragment } from 'parse5';
import { prepareReferenceInspiration } from './reference-inspiration.mjs';

const origin = 'https://source.example';

function fixture() {
  const routes = [
    { id: 'home', kind: 'home', url: origin + '/', title: 'Copper Counter' },
    { id: 'story', kind: 'page', url: origin + '/pages/copper-story', title: 'The Copper Story' },
    { id: 'catalog', kind: 'collection', url: origin + '/collections/summer-sale', title: 'Copper Specials' },
    { id: 'item-a', kind: 'product', url: origin + '/products/copper-glass', title: 'Copper Glass' },
    { id: 'item-b', kind: 'product', url: origin + '/products/silver-jar', title: 'Silver Jar' },
    { id: 'visit', kind: 'blog', url: origin + '/blogs/news', title: 'Copper Counter downtown' },
    { id: 'story-alias', kind: 'page', url: origin + '/about', redirectedTo: 'story' },
    { id: 'cart', kind: 'commerce', url: origin + '/cart' },
  ];
  const fetched = routes.slice(0, 6);
  const markup = [
    `<section class="split"><img src="/assets/copper-logo.png" alt="Copper location" width="480" height="360">
      <h1>Copper Counter</h1><p>The Copper tagline</p><a href="/about">Copper history</a></section>
      <p>Another Copper description</p><a href="/cart">Open cart</a>
      <form><p>Store credentials</p></form>`,
    '<header><h1>Copper history</h1></header><p>Founding story</p><h2>Secret recipe</h2><p>Proprietary copy</p>',
    `<h1>Summer discount</h1><ul class="product-grid"><li><a href="/products/copper-glass">
      <img src="/private-photo.png" alt="Copper Glass" width="300" height="500"><h2>Copper Glass</h2><p>EGP 99.50</p></a></li>
      <li><h2>Silver Jar</h2><a href="/products/silver-jar">Buy today</a><p>EGP 29.99</p></li></ul>`,
    '<h1>Copper Glass</h1><p>Advertised price EGP 99</p><img src="/glass.png" width="800" height="630">',
    '<h1>Silver Jar</h1>',
    '<h1>Find the Copper Counter</h1><p>A street address</p><a href="https://offsite.example/">Open booking</a>',
  ];
  const mains = new Map(fetched.map((route, index) =>
    [route.id, parseFragment(`<main>${markup[index]}</main>`).childNodes[0]]));
  const hero = mains.get('home').childNodes[0].childNodes.filter(node => node.tagName);
  const structure = {
    sectionIds: new Map([[hero[0], 'photo-s0'], [hero[1], 'home-s1']]),
    hints: new Map(hero.map(node => [node, { pattern: 'split', groupId: 'home-split' }])),
  };
  const navigation = {
    header: [
      { routeId: 'home', label: 'Copper café' },
      { label: 'Copper shop', children: [{ routeId: 'catalog', label: 'Copper bundle', children: [
        { routeId: 'item-a', label: 'Copper glass' },
      ] }] },
      { routeId: 'story-alias', label: 'Copper details' },
      { routeId: 'visit', label: 'LOCATIONS' },
      { routeId: 'cart', label: 'View cart' },
    ],
    footer: [{ routeId: 'visit', label: 'Our Copper shop' }, { url: 'https://offsite.example/', label: 'External booking' }],
  };
  const byUrl = new Map(routes.map(route => [route.url, route.redirectedTo ?? route.id]));
  return {
    fetched, routes, navigation, mains, structures: new Map([['home', structure]]),
    choices: new Map([['home', [{ sectionId: 'home-s1', pattern: 'split', evidenceId: 'sample' }]]]),
    applyLayout: sections => sections,
    linkTarget(node) {
      const href = node.attrs.find(attribute => attribute.name === 'href')?.value;
      return href ? byUrl.get(URL.parse(href, origin)?.href) : null;
    },
  };
}

test('design reference keeps the page, section, and nested link topology with original provisional text', () => {
  const evidence = fixture();
  const choicesReceived = [];
  const result = prepareReferenceInspiration({ ...evidence, applyLayout(sections, choices) {
    choicesReceived.push(choices);
    return sections;
  } });
  assert.deepEqual(result.pages.map(({ title }) => title), ['Home', 'Our story', 'Collection 1', 'Item 1', 'Item 2', 'Visit']);
  assert.deepEqual(result.navigation, {
    header: [
      { label: 'Home', pageId: 'home' },
      { label: 'Browse the catalog', children: [
        { label: 'Collection 1', pageId: 'catalog', children: [{ label: 'Item 1', pageId: 'item-a' }] },
      ] },
      { label: 'Our story', pageId: 'story' },
      { label: 'Visit', pageId: 'visit' },
    ],
    footer: [{ label: 'Visit', pageId: 'visit' }],
  });
  const [home, story] = result.pages;
  assert.deepEqual(home.sections.slice(0, 4).map(section => section.type), ['image', 'heading', 'text', 'link']);
  assert(home.sections.slice(0, 4).every(section => section.sourceLayout.groupId === 'home-split'));
  assert.equal(home.sections[0].sectionId, 'photo-s0');
  assert.equal(home.sections[1].text, 'Home');
  assert.equal(home.sections[3].pageId, 'story');
  assert.equal(story.sections[0].text, 'Our story');
  assert.match(result.pages.find(page => page.id === 'visit').sections[1].text, /opening hours/);
  assert.deepEqual(choicesReceived[0], evidence.choices.get('home'));
  assert.match(JSON.stringify(result.reviewIssues), /own form/);
  assert.match(JSON.stringify(result.reviewIssues), /menu destinations/);
  for (const pageId of ['home', 'visit']) assert(result.reviewIssues.some(issue =>
    issue.pageId === pageId && issue.reason === 'Some source links need a destination you provide.'));
  assert.doesNotMatch(JSON.stringify(result), /Copper|Silver|EGP|99\.50|https:|\.png|Proprietary|Store credentials/);
});

test('a deferred earlier route receives a free name when the previous draft names are retained', () => {
  const input = fixture();
  const initial = prepareReferenceInspiration(input);
  const deferred = { id: 'older-deferred', kind: 'product', url: origin + '/products/earlier', title: 'Earlier item' };
  input.fetched.splice(3, 0, deferred);
  input.routes.splice(3, 0, deferred);
  input.mains.set(deferred.id, parseFragment('<main><h1>Earlier item</h1></main>').childNodes[0]);
  const resumed = prepareReferenceInspiration({ ...input, previousTitles: new Map(initial.pages.map(page => [page.id, page.title])) });
  assert.equal(resumed.pages.find(page => page.id === deferred.id).title, 'Item 3');
  assert.deepEqual(resumed.pages.filter(page => page.id !== deferred.id), initial.pages);
  assert.deepEqual(resumed.navigation, initial.navigation);
});

test('a visible collection becomes editable cards with dimensioned image slots and internal links', () => {
  const { pages } = prepareReferenceInspiration(fixture());
  const catalog = pages.find(page => page.id === 'catalog');
  const cards = catalog.sections.filter(section => section.sourceLayout?.pattern === 'grid');
  assert.deepEqual(cards.map(section => section.type), ['heading', 'image', 'link', 'heading', 'image', 'link']);
  assert.deepEqual(cards.filter(section => section.type === 'link').map(section => section.pageId), ['item-a', 'item-b']);
  assert.deepEqual(cards.filter(section => section.type === 'image').map(({ width, height }) => [width, height]),
    [[300, 500], [800, 800]]);
  assert.equal(new Set(cards.map(section => section.sourceLayout.cardId)).size, 2);
  assert.equal(new Set(cards.map(section => section.sourceLayout.groupId)).size, 1);
  assert(!catalog.sections.some(section => section.type === 'products'));
  assert(pages.find(page => page.id === 'item-b').sections.some(section => section.type === 'image' && section.width === 800));
});

test('a same-site catalog card with an unavailable detail keeps a placeholder without a dead action', () => {
  const layout = fixture();
  layout.mains.set('catalog', parseFragment(`<main><h1>Collection</h1><ul class="product-grid">
    <li><a href="/products/copper-glass"><img width="380" height="500">Owned item</a></li>
    <li><a href="/products/unavailable"><img width="460" height="640">Unavailable privately named item</a></li>
    <li><a href="https://offsite.example/products/external">An offsite item</a></li>
  </ul></main>`).childNodes[0]);
  const result = prepareReferenceInspiration(layout);
  const catalog = result.pages.find(page => page.id === 'catalog');
  assert.deepEqual(catalog.sections.filter(section => section.type === 'link').map(section => section.pageId), ['item-a']);
  assert.deepEqual(catalog.sections.filter(section => section.type === 'image').map(({ width, height }) => [width, height]),
    [[380, 500], [460, 640]]);
  assert(result.reviewIssues.some(issue => issue.pageId === 'catalog' && /could not be linked/.test(issue.reason)));
  assert.doesNotMatch(JSON.stringify(catalog), /privately named|offsite|unavailable/);
});

test('large inputs stay within editable section, menu depth and menu size limits', () => {
  const input = fixture();
  input.mains.set('home', parseFragment('<main><h1>Heading</h1>' +
    Array.from({ length: 80 }, () => '<img width="99999" height="576">').join('') + '</main>').childNodes[0]);
  const deepLinks = [{ routeId: 'visit' }];
  for (let index = 0; index < 5; index++) deepLinks.unshift({ routeId: 'item-a', children: deepLinks.splice(0) });
  input.navigation = { header: [...deepLinks, ...Array.from({ length: 130 }, () => ({ routeId: 'story' }))],
    footer: Array.from({ length: 120 }, () => ({ routeId: 'home' })) };
  const result = prepareReferenceInspiration(input);
  const photos = result.pages[0].sections.filter(section => section.type === 'image');
  assert.equal(result.pages[0].sections.length, 64);
  assert(photos.every(section => section.width === 2400 && section.height === 576));
  function count(entries, depth = 0) {
    assert(entries.length <= 60);
    if (entries.length) assert(depth <= 3);
    return entries.reduce((total, entry) => total + 1 + count(entry.children ?? [], depth + 1), 0);
  }
  assert(count(result.navigation.header) + count(result.navigation.footer) <= 100);
  assert.match(JSON.stringify(result.reviewIssues), /section limit/);
});
