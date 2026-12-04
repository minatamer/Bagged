import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import test from 'node:test';
import { CaptureError, fetchPublicDocument } from './public-capture.mjs';
import { discoverReferenceSite, resumeReferenceDiscovery, takeReferenceDiscoveryContinuation } from './reference-import-discovery.mjs';

const origin = 'https://merchant.example.org';
const absolute = path => new URL(path, origin).href;
const location = path => '<loc>' + absolute(path).replaceAll('&', '&amp;') + '</loc>';
const index = paths => '<sitemapindex>' + paths.map(path => '<sitemap>' + location(path) + '</sitemap>').join('') + '</sitemapindex>';
const sitemap = paths => '<urlset>' + paths.map(path => '<url>' + location(path) + '</url>').join('') + '</urlset>';
const html = (name, body = '') => '<main><h1>' + name + '</h1>' + body + '</main>';
const status = number => Object.assign(new CaptureError('network'), { statusCode: number });

function site(documents = {}, { robots = status(404) } = {}) {
  const visits = [];
  const fetchPage = async (target, options) => {
    const url = new URL(target);
    assert.equal(url.origin, origin);
    assert.equal(new URL(options.base).origin, origin);
    assert(options.allowUrl(url), 'current crawl policy should approve ' + url.href);
    visits.push(url.pathname + url.search);
    const body = url.pathname === '/robots.txt' ? robots : documents[url.pathname + url.search];
    if (body instanceof Error) throw body;
    if (body == null) throw status(404);
    const type = url.pathname.endsWith('.xml.gz') ? 'application/gzip'
      : url.pathname.endsWith('.xml') ? 'application/xml'
      : url.pathname === '/robots.txt' ? 'text/plain' : 'text/html';
    return { url, bytes: Buffer.from(body), type };
  };
  return { visits, fetchPage };
}

test('retries a temporary page failure once, retains finished pages, and skips explicit restrictions', async () => {
  const fixture = site({ '/': html('Merchant', '<a href="/retry">Retry</a><a href="/gone">Gone</a><a href="/wait">Wait</a>'),
    '/retry': html('Recovered', '<a href="/new">New</a>'), '/new': html('New'), '/wait': status(429) });
  let calls = 0;
  const run = limits => discoverReferenceSite(origin, { limits, async fetchPage(target, options) {
    if (new URL(target).pathname === '/retry' && ++calls === 1) throw status(503);
    return fixture.fetchPage(target, options);
  } });
  const result = await run();
  assert.equal(calls, 2);
  assert.equal(fixture.visits.filter(path => path === '/').length, 1);
  assert.equal(fixture.visits.filter(path => path === '/gone').length, 1);
  assert.equal(fixture.visits.filter(path => path === '/wait').length, 1);
  assert.equal(result.routes.find(route => route.url === absolute('/gone')).reason, 'not-found');
  assert.equal(result.routes.find(route => route.url === absolute('/wait')).reason, 'rate-limited');
  assert.equal(result.routes.find(route => route.url === absolute('/retry')).status, 'fetched');
  assert.equal(result.routes.find(route => route.url === absolute('/new')).status, 'fetched');

  calls = 0;
  const bounded = await run({ pages: 4 });
  assert.equal(calls, 1);
  assert.equal(bounded.routes.find(route => route.url === absolute('/retry')).status, 'failed');
});

test('keeps public header actions and recovers the main menu before crawling the sitemap', async () => {
  const source = site({
    '/': '<header><a href="/">Brand</a><nav aria-label="Primary"><a href="/about/">About</a></nav>' +
      '<div><a href="/contact">Contact</a><a href="/products">Shop online</a><a href="/about/">Duplicate</a>' +
      '<a href="/cart">Cart</a><a href="/my-account/">My account</a><a href="/contact?region=other">Switch regions</a>' +
      '<a href="https://other.example.org/order">Order elsewhere</a></div>' +
      '<nav aria-label="Utility"><a href="/press">Press</a></nav></header>' + html('Home') +
      '<footer><a href="/products/journeys/">Journeys</a><a href="/products/">Catalog</a></footer>',
    '/about/': html('About'), '/contact': html('Contact'), '/products/': html('Catalog'), '/press': html('Press'),
    '/products/journeys/': '<body class="page-template-default">' + html('Journeys',
      '<ul class="products columns-3"><li><a href="/product/coffee/">Coffee</a></li></ul>') + '</body>',
    '/sitemap.xml': sitemap(['/contact/', '/products/', '/product/coffee/']), '/product/coffee/': html('Coffee'),
  });
  let aboutAttempts = 0;
  let redirectAttempts = 0;
  const result = await discoverReferenceSite(origin, { async fetchPage(target, options) {
    if (new URL(target).pathname === '/about/' && aboutAttempts++ === 0) throw status(503);
    if (new URL(target).pathname === '/products') {
      redirectAttempts++;
      throw new DOMException('Redirect took too long', 'TimeoutError');
    }
    return source.fetchPage(target, options);
  } });
  assert.equal(aboutAttempts, 2);
  assert.equal(redirectAttempts, 1);
  assert.deepEqual(source.visits.slice(0, 7), ['/robots.txt', '/', '/contact', '/products/journeys/', '/about/', '/products/', '/sitemap.xml']);
  assert.deepEqual(result.navigation.header.map(item => item.label), ['About', 'Contact', 'Shop online']);
  assert.equal(result.routes.find(route => route.url.endsWith('/products/')).kind, 'collection');
  assert.equal(result.routes.find(route => route.url.endsWith('/products/journeys/')).kind, 'collection');
  assert.equal(result.routes.find(route => route.url.endsWith('/product/coffee/')).kind, 'product');
  assert.equal(result.routes.filter(route => /\/products\/?$/.test(route.url)).length, 1);
  assert.equal(result.routes.filter(route => /\/contact\/?$/.test(route.url) && route.kind !== 'filtered-view').length, 1);
  assert(!source.visits.some(path => /cart|my-account|\?region/.test(path)));
});

test('recovers nonsemantic header actions and confirms a catalog for a regional disclosure', async () => {
  const switcher = `<details><summary aria-label="Choose regional store">🇪🇬 Shop</summary>
    <a href="/?switch=local&amp;token=demo&amp;route=/products/">Domestic</a>
    <a href="/?switch=international&amp;token=demo&amp;route=/products/">International</a></details>`;
  const source = site({ '/': `<section><div><div><a href="/" aria-label="Merchant home"></a>
    <div><nav><nav>${switcher}</nav><a href="/about/">Heritage</a><a href="/branches/">Branches</a></nav></div>
    <div><a href="/contact">Contact</a><a href="/products">Order Online</a><a href="/cart">Cart</a>
    <a href="/hidden" hidden>Hidden</a></div></div>
    <dialog><a href="/mobile-only">Drawer link</a></dialog></div></section>` +
    html('Merchant', '<a href="/story">Story</a>') + '<footer><a href="/policy/">Policy</a><a href="/contact/">Contact</a></footer>',
    '/about/': html('About'), '/branches/': html('Branches'), '/contact/': html('Contact'), '/products': html('Catalog'),
    '/policy/': html('Policy'), '/sitemap.xml': sitemap(['/products']),
  });
  const result = await discoverReferenceSite(origin, source);
  assert.deepEqual(result.navigation.header.map(item => item.label), ['Shop', 'Heritage', 'Branches', 'Contact', 'Order Online']);
  assert.equal(result.navigation.header[0].routeId, result.navigation.header.at(-1).routeId);
  assert.equal(result.navigation.header[0].adaptation, 'public-catalog');
  assert.equal(result.navigation.footer[0].label, 'Policy');
  assert.equal(result.routes.find(route => route.id === result.navigation.header[3].routeId).status, 'fetched');
  assert(!source.visits.includes('/contact'));
  assert(!source.visits.some(path => /switch=|\/cart/.test(path)));
  assert(!JSON.stringify(result.navigation).includes('token='));

  const unrelated = site({ '/': `<div><a href="/">Brand</a><nav>${switcher}
    <a href="/about/">About</a></nav></div><main><a href="/products">Catalog outside header</a></main>` });
  const fallback = await discoverReferenceSite(origin, unrelated);
  assert.deepEqual(fallback.navigation.header.map(item => item.label), ['Choose regional store', 'About']);
  assert.equal(fallback.navigation.header[0].kind, 'group');

  const noHeader = await discoverReferenceSite(origin, site({ '/': `<main><a href="/">Home</a><nav><a href="/products">In this page</a></nav></main>` }));
  assert.deepEqual(noHeader.navigation.header, []);
});

test('chooses the same three temporary retries when fetches finish in a different order', async () => {
  const paths = ['/about', '/menu', '/visit', '/contact'];
  const pages = Object.fromEntries(paths.map(path => [path, html(path)]));
  pages['/'] = '<header><nav>' + paths.map(path => `<a href="${path}">${path}</a>`).join('') + '</nav></header>' + html('Home');
  const run = async delays => {
    const fixture = site(pages);
    const retried = new Set();
    const result = await discoverReferenceSite(origin, { async fetchPage(target, options) {
      const path = new URL(target).pathname;
      if (paths.includes(path) && !retried.has(path)) {
        retried.add(path);
        await new Promise(resolve => setTimeout(resolve, delays[paths.indexOf(path)]));
        throw status(503);
      }
      return fixture.fetchPage(target, options);
    } });
    return result.routes.filter(route => route.retried && route.status === 'fetched').map(route => new URL(route.url).pathname);
  };
  assert.deepEqual(await run([8, 1, 3, 1]), paths.slice(0, 3));
  assert.deepEqual(await run([1, 8, 1, 3]), paths.slice(0, 3));
});

test('inventory includes Shopify-style sitemap routes at default limits and keeps desktop navigation, footer, and skipped controls', async () => {
  const products = Array.from({ length: 20 }, (_, index) => '/products/part-' + (index + 1));
  const collections = ['fresh', 'winter', 'caps', 'mugs', 'beans', 'cold', 'gifts'].map(name => '/collections/' + name);
  const pages = ['/pages/story', '/pages/delivery', '/pages/join', '/pages/contact', '/pages/exchange', '/pages/about', '/pages/swym-share-wishlist'];
  const articles = ['/blogs/locations', '/blogs/locations/downtown'];
  const routes = ['/', ...products, ...collections, ...pages, ...articles];
  assert.equal(routes.length, 37);
  const productMap = '/sitemap_products_1.xml?from=10&to=99';
  const sitemapPaths = [productMap, '/sitemap_collections_1.xml', '/sitemap_pages_1.xml', '/sitemap_blogs_1.xml', '/sitemap_articles_1.xml', '/sitemap_misc_1.xml'];
  const documents = Object.fromEntries(routes.map(path => [path, html(path)]));
  documents['/'] = '<header><nav class="header__inline-menu"><ul><li><a href="/">Home</a></li>' +
    '<li><a href="/pages/story">Story</a></li><li><details><summary>Shop</summary><ul>' +
    collections.slice(0, 4).map(path => '<li><a href="' + path + '">' + path.split('/').at(-1) + '</a></li>').join('') +
    '</ul></details></li><li><a href="/blogs/locations">Locations</a></li>' +
    '<li><a href="/customer_authentication/redirect?token=private">Account</a></li>' +
    '<li><a href="/cart">Cart</a></li></ul></nav></header>' +
    html('Merchant', '<a href="/collections/winter/products/part-1">Featured coffee</a>' +
      '<a href="/collections/winter?filter.v.price.gte=20">Price filter</a>' +
      '<a href="/pages/story/?utm_source=test#i">Same story</a>' +
      '<a href="//cdn.other.example.org/public/info?token=private">External information</a>') +
    '<footer><a href="/pages/contact">Contact</a><div class="footer__copyright">' +
    '<small><a href="/">Merchant name</a></small><a href="/pages/exchange">Exchange policy</a></div></footer>';
  documents['/sitemap.xml'] = index(sitemapPaths);
  documents[productMap] = sitemap(products);
  documents[sitemapPaths[1]] = sitemap(collections);
  documents[sitemapPaths[2]] = sitemap(pages);
  documents[sitemapPaths[3]] = sitemap([articles[0]]);
  documents[sitemapPaths[4]] = sitemap([articles[1]]);
  documents[sitemapPaths[5]] = sitemap(['/', '/agents.md']);

  const fixture = site(documents, { robots: 'User-agent: *\nDisallow:\nSitemap: ' + absolute('/sitemap.xml') });
  const progress = [];
  const result = await discoverReferenceSite(origin, { fetchPage: fixture.fetchPage, onProgress: data => progress.push(data) });
  const byPath = path => result.routes.find(route => route.url === absolute(path) && route.kind !== 'filtered-view');
  assert.equal(result.routes.filter(route => route.status === 'fetched').length, 36);
  assert.equal(result.routes.filter(route => route.kind === 'product').length, 20);
  assert(result.routes.filter(route => route.kind === 'article').some(route => route.url === absolute(articles[1])));
  assert.equal(byPath('/pages/swym-share-wishlist').status, 'skipped');
  assert.equal(byPath('/agents.md').reason, 'outside-import-scope');
  assert.equal(byPath('/customer_authentication/redirect').status, 'skipped');
  assert.equal(byPath('/cart').status, 'skipped');
  assert(result.routes.some(route => route.kind === 'filtered-view' && route.status === 'skipped'));
  assert(!fixture.visits.some(path => /cart|customer_authentication|wishlist|agents\.md|filter/.test(path)));
  assert.equal(result.routes.filter(route => route.url === absolute('/pages/story')).length, 1);
  assert.equal(result.routes.filter(route => route.id === byPath('/products/part-1').id).length, 1);
  assert(fixture.visits.includes(productMap));
  assert.equal(result.sitemapStatus.status, 'complete');
  assert.equal(result.truncated, false);

  assert.deepEqual(result.navigation.header.map(item => item.label), ['Home', 'Story', 'Shop', 'Locations', 'Account', 'Cart']);
  assert.deepEqual(result.navigation.header[2].children.map(item => item.routeId), collections.slice(0, 4).map(path => byPath(path).id));
  assert.deepEqual(result.navigation.footer.map(item => item.label), ['Contact', 'Exchange policy']);
  assert.equal(result.externalLinks[0].url, 'https://cdn.other.example.org/public/info');
  assert.doesNotMatch(JSON.stringify(result.navigation), /token=private/);
  assert.equal(progress[0].pending, 1);
  assert(progress.some(step => step.pending > 1 && step.discovered > step.completed));
  assert(progress.every((step, index) => index === 0 || step.discovered >= progress[index - 1].discovered));
  assert.equal(progress.at(-1).fetched, 36);
  assert.equal(progress.at(-1).completed, result.routes.length);
  assert.equal(progress.at(-1).pending, 0);
});

test('an interior entry still discovers the home page and enforces the longest applicable robots rules', async () => {
  const fixture = site({
    '/story': html('Story'),
    '/': '<header><nav><a href="/menu">Food menu</a></nav></header>' +
      html('Home', '<a href="/private">Private</a><a href="/private/public">Public exception</a>' +
        '<a href="/%73ecret">Encoded</a><a href="/promotion.php">Short URL</a>'),
    '/menu': html('Food menu'),
    '/private/public': html('Public exception'),
    '/promotion.php': html('Promotion'),
    '/sitemap.xml': sitemap(['/private', '/private/public', '/secret', '/story']),
  }, { robots: 'User-agent: Other\nDisallow: /\nUser-agent: *\nDisallow: /menu\n' +
      'User-agent: Bagged\nDisallow: /private\nAllow: /private/public\nDisallow: /secret$' });
  const result = await discoverReferenceSite(absolute('/story'), { fetchPage: fixture.fetchPage });
  assert.equal(result.source, absolute('/story'));
  assert(fixture.visits.includes('/'));
  assert(fixture.visits.includes('/menu'));
  assert(fixture.visits.includes('/private/public'));
  assert(!fixture.visits.some(path => ['/private', '/secret', '/%73ecret'].includes(path)));
  assert.equal(result.navigation.header[0].label, 'Food menu');
  assert.deepEqual(result.routes.filter(route => route.reason === 'robots-excluded').map(route => new URL(route.url).pathname).sort(),
    ['/%73ecret', '/private', '/secret']);
});

test('limits leave explicit remaining routes and accept only bounded same-site sitemap documents', async () => {
  const fixture = site({
    '/': html('Home', '<a href="/menu">Menu</a>'),
    '/menu': html('Menu', '<a href="/menu?page=2">Next page</a>'),
    '/sitemap.xml': index(['/one.xml.gz', 'https://other.example.org/sitemap.xml']),
    '/one.xml.gz': gzipSync(Buffer.from(sitemap(['/menu', '/menu?page=2', '/three']))),
  });
  const result = await discoverReferenceSite(origin, { fetchPage: fixture.fetchPage, limits: { pages: 2 } });
  assert.equal(result.truncated, true);
  assert.equal(result.sitemapStatus.status, 'partial');
  assert.equal(result.sitemapStatus.documents.at(-1).reason, 'different-origin');
  assert.equal(result.robotsStatus, 'absent');
  assert.deepEqual(result.routes.filter(route => route.reason === 'page-limit').map(route => new URL(route.url).pathname), ['/menu', '/three']);
  assert(result.routes.some(route => route.url.endsWith('/menu?page=2')));
  assert(!fixture.visits.includes('/menu?page=2'));
});

test('a rate-limited robots response stops discovery without a retry or a storefront request', async () => {
  const fixture = site({ '/': html('Home') }, { robots: status(429) });
  const result = await discoverReferenceSite(origin, { fetchPage: fixture.fetchPage });
  assert.deepEqual(fixture.visits, ['/robots.txt']);
  assert.equal(result.robotsStatus, 'unreachable');
  assert.equal(result.robotsFailure, 'rate-limited');
  assert.equal(result.routes[0].status, 'skipped');
  assert.equal(result.routes[0].reason, 'robots-unavailable');
  assert.equal(result.truncated, true);
});

test('robots timeouts get one retry and only a successful policy read unlocks crawling', async () => {
  const fixture = site({ '/': html('Home', '<a href="/private-page">Private</a>') },
    { robots: 'User-agent: *\nDisallow: /private-page' });
  const timeout = new Error('The operation was aborted', { cause: new DOMException('Timed out', 'TimeoutError') });
  const scanWithTimeout = async failures => {
    const attempts = [];
    const result = await discoverReferenceSite(origin, {
      fetchPage(target, options) {
        attempts.push(new URL(target).pathname);
        if (attempts.length <= failures) throw timeout;
        return fixture.fetchPage(target, options);
      },
    });
    return { attempts, result };
  };
  const recovered = await scanWithTimeout(1);
  assert.deepEqual(recovered.attempts, ['/robots.txt', '/robots.txt', '/', '/sitemap.xml']);
  assert.equal(recovered.result.robotsStatus, 'fetched');
  assert.equal(recovered.result.routes.find(route => route.url.endsWith('/private-page')).reason, 'robots-excluded');

  const blocked = await scanWithTimeout(2);
  assert.deepEqual(blocked.attempts, ['/robots.txt', '/robots.txt']);
  assert.equal(blocked.result.robotsStatus, 'unreachable');
  assert.equal(blocked.result.robotsFailure, 'timeout');
  assert.equal(blocked.result.routes[0].reason, 'robots-unavailable');
});

test('a slow robots connection retries another validated address with a longer deadline', async () => {
  const robots = 'User-agent: *\nDisallow: /private-page';
  const source = site({ '/': html('Home', '<a href="/private-page">Private</a>') }, { robots });
  const first = { address: '8.8.8.8', family: 4 };
  const second = { address: '1.1.1.1', family: 4 };
  const attempts = [];
  const progress = [];
  const result = await discoverReferenceSite(origin, {
    onProgress: update => progress.push(update),
    fetchPage(target, options) {
      if (new URL(target).pathname !== '/robots.txt') return source.fetchPage(target, options);
      return fetchPublicDocument(target, {
        ...options,
        resolve: async () => attempts.length ? [second, first] : [first, second],
        async get(url, peer) {
          attempts.push({ peer, timeoutMs: options.timeoutMs });
          if (peer === first) throw new DOMException('Timed out', 'TimeoutError');
          return Object.assign(Readable.from([Buffer.from(robots)]), {
            statusCode: 200, headers: { 'content-type': 'text/plain' },
          });
        },
      });
    },
  });
  assert.deepEqual(attempts, [{ peer: first, timeoutMs: undefined }, { peer: second, timeoutMs: 12_000 }]);
  assert.deepEqual(progress.filter(step => step.robotsAttempt).map(step => step.robotsAttempt), [1, 2]);
  assert.deepEqual(source.visits, ['/', '/sitemap.xml']);
  assert.equal(result.robotsStatus, 'fetched');
  assert.equal(result.routes.find(route => route.url === absolute('/private-page')).reason, 'robots-excluded');
});

test('redirect scope is enforced before DNS and before sending any GET to a skipped destination', async () => {
  const calls = [];
  let lookups = 0;
  const fetchPage = (target, options) => fetchPublicDocument(target, {
    ...options,
    resolve: async () => { lookups++; return [{ address: '93.184.216.34', family: 4 }]; },
    get: async url => {
      calls.push(url.pathname);
      const redirects = { '/old-menu': '/menu', '/bad': '/cart/clear' };
      const body = url.pathname === '/' ? html('Home', '<a href="/old-menu">Menu</a><a href="/bad">Redirected control</a>') : html('Menu');
      const redirect = redirects[url.pathname];
      const missing = ['/robots.txt', '/sitemap.xml'].includes(url.pathname);
      return Object.assign(Readable.from(missing || redirect ? [] : [Buffer.from(body)]), {
        statusCode: redirect ? 301 : missing ? 404 : 200,
        headers: redirect ? { location: redirect } : { 'content-type': 'text/html' },
      });
    },
  });
  const result = await discoverReferenceSite(origin, { fetchPage });
  const route = path => result.routes.find(item => item.url === absolute(path));
  assert.deepEqual(calls, ['/robots.txt', '/', '/sitemap.xml', '/old-menu', '/bad', '/menu']);
  assert.equal(lookups, calls.length);
  assert.equal(route('/old-menu').status, 'redirected');
  assert.equal(route('/old-menu').redirectedTo, route('/menu').id);
  assert.equal(route('/bad').reason, 'destination');
  assert.equal(route('/cart/clear'), undefined);
});

test('cancel aborts discovery instead of reporting a completed inventory', async () => {
  const stop = new AbortController();
  const progress = [];
  const fetchPage = async (target, options) => {
    assert(options.signal instanceof AbortSignal);
    if (new URL(target).pathname === '/robots.txt') throw status(404);
    stop.abort();
    options.signal.throwIfAborted();
  };
  await assert.rejects(discoverReferenceSite(origin, { signal: stop.signal, fetchPage, onProgress: data => progress.push(data) }), /aborted/i);
  assert.equal(progress.at(-1).completed, 0);
});

test('reviewed continuation preserves the first 48 successful routes and stops at 60 aggregate page attempts', async () => {
  const paths = Array.from({ length: 62 }, (_, index) => '/pages/part-' + (index + 1));
  const docs = Object.fromEntries(paths.map(path => [path, html(path + ' ☕')]));
  docs['/'] = '<header><nav><a href="' + paths[0] + '">Menu</a></nav></header>' + html('Home');
  docs['/sitemap.xml'] = sitemap(['/pages/excluded', ...paths, '/cart']);
  const initial = site(docs, { robots: 'User-agent: *\nDisallow: /pages/excluded' });
  const first = await discoverReferenceSite(origin, { fetchPage: initial.fetchPage, continueAtPageLimit: true });
  const successful = first.routes.filter(route => route.status === 'fetched');
  assert.equal(successful.length, 48);
  assert.equal(first.continuation.status, 'available');
  assert.equal(first.continuation.remaining, 15);
  assert.equal(first.continuation.maxAttempts, 12);
  assert.equal(first.truncated, true);
  assert.equal(first.routes.find(route => route.url.endsWith('/pages/excluded')).reason, 'robots-excluded');
  assert.equal(first.routes.find(route => route.url.endsWith('/cart')).reason, 'outside-import-scope');
  const capability = takeReferenceDiscoveryContinuation(first);
  assert(capability);
  assert.equal(takeReferenceDiscoveryContinuation(first), undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(capability)), {});

  const continued = site(docs);
  const progress = [];
  const resumed = resumeReferenceDiscovery(capability, { fetchPage: continued.fetchPage, onProgress: event => progress.push(event) });
  await assert.rejects(resumeReferenceDiscovery(capability, { fetchPage: continued.fetchPage }), /continuation-unavailable/);
  const result = await resumed;
  assert.equal(result.routes.filter(route => route.status === 'fetched').length, 60);
  assert.deepEqual(result.routes.filter(route => successful.some(previous => previous.id === route.id)), successful);
  assert.deepEqual(result.sitemapStatus, first.sitemapStatus);
  assert.deepEqual(result.navigation, first.navigation);
  assert.deepEqual(continued.visits, ['/robots.txt', ...paths.slice(47, 59)]);
  assert.equal(progress[0].fetched, 48);
  assert.equal(progress[0].pending, 15);
  assert.equal(progress.at(-1).pending, 0);
  assert.equal(result.truncated, true);
  assert.deepEqual(result.continuation, { status: 'unavailable', remaining: 3, reason: 'batch-used' });
  assert.equal(takeReferenceDiscoveryContinuation(result), undefined);
});

test('continuation keeps origin, retries no successful page, and honors refreshed robots restrictions', async () => {
  const docs = { '/': html('Original', '<a href="/story">Story</a><a href="/closed">Closed</a><a href="/open">Open</a>'),
    '/story': html('One'), '/open': html('Open', '<a href="/next">Next</a>'), '/next': html('Allowed child') };
  const initial = site(docs);
  const review = await discoverReferenceSite(origin, { fetchPage: initial.fetchPage, limits: { pages: 2 }, continueAtPageLimit: true });
  assert.equal(review.continuation.remaining, 2);
  const next = site({ ...docs, '/': html('Original changed remotely'), '/closed': html('Disallowed now') },
    { robots: 'User-agent: *\nDisallow: /closed' });
  await assert.rejects(resumeReferenceDiscovery(JSON.parse(JSON.stringify(review.continuation)), { fetchPage: next.fetchPage }), /continuation-unavailable/);
  assert.deepEqual(next.visits, []);
  const result = await resumeReferenceDiscovery(takeReferenceDiscoveryContinuation(review), { fetchPage: next.fetchPage });
  const byPath = path => result.routes.find(route => route.url === absolute(path));
  assert.deepEqual(next.visits, ['/robots.txt', '/open', '/next']);
  assert.equal(byPath('/').title, 'Original');
  assert.equal(byPath('/story').title, 'One');
  assert.equal(byPath('/closed').reason, 'robots-excluded');
  assert.equal(byPath('/next').status, 'fetched');
  assert.equal(result.truncated, false);
  assert.equal(result.source, review.source);
  assert.deepEqual(result.continuation, { status: 'unavailable', remaining: 0, reason: 'batch-used' });
});

test('expired and over-budget checkpoints grant no continuation', async t => {
  const initial = site({ '/': html('Home', '<a href="/extra">Extra</a>') });
  const review = await discoverReferenceSite(origin, { fetchPage: initial.fetchPage, limits: { pages: 1 }, continueAtPageLimit: true });
  t.mock.method(Date, 'now', () => review.continuation.expiresAt);
  await assert.rejects(resumeReferenceDiscovery(takeReferenceDiscoveryContinuation(review), { fetchPage: initial.fetchPage }), /continuation-expired/);
  assert.deepEqual(initial.visits, ['/robots.txt', '/', '/sitemap.xml']);
  t.mock.restoreAll();

  const paths = Array.from({ length: 15 }, (_, index) => '/pages/verbose-' + (index + 1));
  const docs = Object.fromEntries(paths.map(path => [path, html(path, '<script>' + randomBytes(650_000).toString('base64') + '</script>')]));
  docs['/'] = docs[paths[0]];
  docs['/sitemap.xml'] = sitemap([...paths.slice(1), '/extra']);
  const larger = site(docs);
  const limited = await discoverReferenceSite(origin, { fetchPage: larger.fetchPage, limits: { pages: 15 }, continueAtPageLimit: true });
  assert.equal(limited.routes.filter(route => route.status === 'fetched').length, 15);
  assert.equal(limited.routes.find(route => route.url.endsWith('/extra')).reason, 'page-limit');
  assert.deepEqual(limited.continuation, { status: 'unavailable', remaining: 1, reason: 'checkpoint-limit' });
  assert.equal(takeReferenceDiscoveryContinuation(limited), undefined);
  assert.equal(limited.truncated, true);
});
