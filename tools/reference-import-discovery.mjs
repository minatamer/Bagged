import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { parse, parseFragment } from 'parse5';
import { CaptureError, fetchPublicDocument, normalizePublicUrl } from './public-capture.mjs';

const defaults = { pages: 48, routes: 400, sitemaps: 8, milliseconds: 60_000 };
const ceilings = { pages: 60, routes: 800, sitemaps: 16, milliseconds: 90_000 };
const sitemapBytes = 600_000;
const pageBytes = 900_000;
const robotsRetryMilliseconds = 12_000;
const continuationTtl = 120_000;
const continuationBytes = 8 * 1024 * 1024;
const continuationPages = 12;
const continuationMilliseconds = 30_000;
const offeredContinuations = new WeakMap();
const retainedContinuations = new WeakMap();
const sitemapTypes = 'application/xml,text/xml,text/plain,application/gzip,application/x-gzip';
const skippedTags = new Set(['script', 'style', 'template', 'iframe', 'form', 'svg', 'noscript']);
const contentParameters = new Set(['p', 'page', 'paged', 'page_id']);
const trackingParameter = /^(?:utm_.+|gclid|fbclid|msclkid|_ga)$/i;
const collectionProduct = /\/collections\/[^/]+(?=\/products\/)/i;
const routeRank = new Map(['entry', 'site-home', 'header', 'footer', 'redirect', 'canonical', 'content', 'sitemap'].map((name, index) => [name, index]));
const primaryRank = routeRank.get('footer');
const routePriority = route => Math.min(...route.sources.map(key => routeRank.get(key)));
const compareRoutePriority = (left, right) => routePriority(left) - routePriority(right);
const isSitemap = url => /\.xml(?:\.gz)?$/i.test(url.pathname);

const tags = node => node.childNodes ?? [];
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value ?? '';
const clean = value => value.replace(/\s+/g, ' ').trim().slice(0, 180);

function* elements(root, { skip = skippedTags, cap = 16_000 } = {}) {
  const pending = [root];
  while (pending.length && cap-- > 0) {
    const node = pending.pop();
    if (skip.has(node.tagName)) continue;
    yield node;
    const children = tags(node);
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
}

function label(node) {
  const explicit = attr(node, 'aria-label') || attr(node, 'title') || attr(node, 'alt');
  return explicit ? clean(explicit) : visibleLabel(node);
}

function visibleLabel(node) {
  let text = '';
  for (const child of elements(node, { cap: 180 })) {
    text += child.nodeName === '#text' ? ' ' + child.value : child.tagName === 'img' ? ' ' + attr(child, 'alt') : '';
    if (text.length >= 500) break;
  }
  return clean(text);
}

function publicLink(value, page, root) {
  if (!value || value.trimStart().startsWith('#') || /[\u0000-\u001f\\]/.test(value)) return null;
  try {
    const url = normalizePublicUrl(new URL(value, page).href);
    return linkIdentity(url, root);
  } catch {
    return null;
  }
}

function linkIdentity(url, root) {
  if (url.origin !== root.origin) {
    // External URLs are display-only. Do not retain query strings that might contain access tokens.
    url.search = '';
    return { url, identity: url.href, kind: 'external', reason: 'different-origin' };
  }
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return null; }
  if (/[\u0000-\u001f\\]/.test(path)) return null;
  const unsupported = [
    ['account', /\/(?:accounts?|my-account|login|logout|log-in|log-out|sign-in|sign-out|sign-up|register|customer-account|customer_authentication|wp-admin|admin|wp-login\.php)(?:\/|$)/i],
    ['commerce', /\/(?:cart|checkout|checkouts|orders|wishlist|wishlists|swym-share-wishlist|payment)(?:\/|$)/i],
    ['search', /\/(?:search|search-results)(?:\/|$)/i],
    ['non-page', /\/(?:wp-json|feed|feeds|\.well-known)(?:\/|$)|\.(?:xml|gz|json|txt|md|pdf|css|js|jpe?g|png|svg|gif|webp|avif|ico|mp[34]|woff2?|zip)$/i],
  ].find(([, pattern]) => pattern.test(path));
  for (const key of [...url.searchParams.keys()]) if (trackingParameter.test(key)) url.searchParams.delete(key);
  const parameters = [...url.searchParams];
  const queryView = parameters.some(([key, value]) => !contentParameters.has(key) || !/^[1-9]\d{0,7}$/.test(value));
  const kind = unsupported?.[0] ?? (queryView ? 'filtered-view'
    : /\/products?\/[^/]/i.test(path) ? 'product'
    : /\/products\/?$/i.test(path) || /\/collections?(?:\/|$)/i.test(path) ? 'collection'
    : /\/(?:blogs|news|articles)\/[^/]+\/.+/i.test(path) ? 'article'
    : /\/(?:blogs|news|articles)(?:\/|$)/i.test(path) ? 'blog'
    : path === '/' && !url.search ? 'home' : 'page');
  const reason = unsupported ? 'outside-import-scope' : queryView ? 'non-content-query' : '';
  if (reason) {
    url.search = '';
  } else {
    url.searchParams.sort();
  }
  const identityPath = url.pathname.replace(collectionProduct, '').replace(/\/+$/, '') || '/';
  return { url, identity: url.origin + identityPath + url.search + (queryView ? '#filtered-view' : ''), kind, reason };
}

function navigationEntries(root, resolve, resolveDisclosure) {
  let remaining = 1200;
  function read(node, depth = 0) {
    if (remaining-- <= 0 || depth > 48 || skippedTags.has(node.tagName)) return [];
    if (node.tagName === 'a') {
      const item = resolve(node);
      return item ? [{ ...item, children: [] }] : [];
    }
    if (node.tagName === 'button' && (attr(node, 'aria-expanded') || attr(node, 'aria-haspopup'))) {
      const title = label(node);
      return title ? [{ label: title, kind: 'group', children: [] }] : [];
    }
    const children = tags(node);
    if (node.tagName === 'details') {
      const summary = children.find(child => child.tagName === 'summary');
      const nested = children.filter(child => child !== summary).flatMap(child => read(child, depth + 1));
      const title = summary && label(summary);
      if (title && nested.length && nested.every(item => item.kind === 'filtered-view' || item.kind === 'external')) {
        const destination = resolveDisclosure?.(node, visibleLabel(summary).replace(/^\p{Regional_Indicator}{2}\s*/u, '') || title);
        if (destination) return [{ ...destination, children: [] }];
      }
      return title && nested.length ? [{ label: title, kind: 'group', children: nested }] : nested;
    }
    if (node.tagName === 'li') {
      const isList = child => /^(?:ul|ol|menu)$/.test(child.tagName);
      const own = children.filter(child => !isList(child)).flatMap(child => read(child, depth + 1));
      const nested = children.filter(isList).flatMap(child => read(child, depth + 1));
      if (own.length === 1 && nested.length) {
        return [{ ...own[0], children: [...own[0].children, ...nested] }];
      }
      return [...own, ...nested];
    }
    return children.flatMap(child => read(child, depth + 1));
  }
  const seen = new Set();
  return read(root).filter(item => {
    const key = item.adaptation ? `${item.routeId}:${item.label}` : item.routeId || item.url || item.label;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function navigationRoot(document, region, page, site) {
  const candidates = [...elements(document)];
  const landmark = candidates.find(node => node.tagName === region ||
    attr(node, 'role') === (region === 'header' ? 'banner' : 'contentinfo'));
  if (!landmark) {
    if (region === 'footer') return {};
    const nav = candidates.find(node => isNavigation(node) && isOutsideHeaderNavigation(node, document));
    return { nav, landmark: nav && inferredHeader(nav, page, site), inferred: true };
  }
  if (region === 'footer') return { nav: landmark };
  const navs = [...elements(landmark)].filter(isNavigation);
  const nav = navs.find(node => /(?:primary|main|inline)/i.test(attr(node, 'aria-label') || attr(node, 'class'))) ?? navs[0] ?? landmark;
  return { nav, landmark };
}

function isNavigation(node) {
  return node.tagName === 'nav' || attr(node, 'role') === 'navigation';
}

function isContentRegion(node) {
  return ['main', 'article', 'aside', 'footer', 'dialog'].includes(node.tagName) ||
    ['main', 'complementary', 'contentinfo', 'dialog'].includes(attr(node, 'role'));
}

function inferredHeader(nav, page, site) {
  for (let parent = nav.parentNode, depth = 0; parent && parent.tagName !== 'body' && depth < 12;
    parent = parent.parentNode, depth++) {
    let hasBrand = false;
    let hasContents = false;
    for (const node of elements(parent)) {
      if (!isOutsideHeaderNavigation(node, parent)) continue;
      if (isContentRegion(node) && node.tagName !== 'dialog' && attr(node, 'role') !== 'dialog') hasContents = true;
      if (node.tagName === 'a' && label(node) && publicLink(attr(node, 'href'), page, site)?.kind === 'home') hasBrand = true;
    }
    if (hasContents) return null;
    if (hasBrand) return parent;
  }
  return null;
}

function isOutsideHeaderNavigation(node, landmark) {
  for (let current = node, depth = 0; current && depth < 48; current = current.parentNode, depth++) {
    if (current === landmark) return true;
    if ((current !== node && (isNavigation(current) || isContentRegion(current))) || attr(current, 'aria-hidden') === 'true' ||
        current.attrs?.some(item => item.name === 'hidden' || item.name === 'inert')) return false;
  }
  return false;
}

function confirmedDisclosureLink(disclosure, page, root, catalogs) {
  const matches = new Set();
  for (const anchor of elements(disclosure, { cap: 120 })) {
    if (anchor.tagName !== 'a') continue;
    const href = attr(anchor, 'href');
    if (publicLink(href, page, root)?.kind !== 'filtered-view') continue;
    for (const value of new URL(href, page).searchParams.values()) {
      if (!value.startsWith('/') || value.startsWith('//')) continue;
      const link = publicLink(value, page, root);
      if (catalogs.has(link?.identity)) matches.add(link.identity);
    }
  }
  return matches.size === 1 ? catalogs.get([...matches][0]) : null;
}

function isProductCollection(page, main, document) {
  if (!/\/products\/[^/]+\/?$/i.test(page.pathname)) return false;
  const body = [...elements(document)].find(node => node.tagName === 'body');
  if (body && /(?:^|\s)single-product(?:\s|$)/.test(attr(body, 'class'))) return false;
  for (const anchor of elements(main)) {
    if (anchor.tagName !== 'a') continue;
    const link = publicLink(attr(anchor, 'href'), page, page);
    if (link?.kind !== 'product' || link.reason || !/\/product\/[^/]+\/?$/i.test(link.url.pathname)) continue;
    for (let parent = anchor.parentNode, depth = 0; parent && parent !== main && depth < 24; parent = parent.parentNode, depth++) {
      if (['ol', 'ul'].includes(parent.tagName) && attr(parent, 'class').split(/\s+/).includes('products')) return true;
    }
  }
  return false;
}

function inFooterCredits(anchor, footer) {
  for (let node = anchor.parentNode; node && node !== footer; node = node.parentNode) {
    if (/(?:^|[\s_-])(?:copyright|credits?|site-info)(?:$|[\s_-])/i.test(`${attr(node, 'class')} ${attr(node, 'id')}`)) return true;
  }
  return false;
}

const childNamed = (node, name) => tags(node).filter(child => child.tagName?.split(':').at(-1) === name);

function readSitemap(bytes, type) {
  const unpacked = type?.includes('gzip') || (bytes[0] === 31 && bytes[1] === 139)
    ? gunzipSync(bytes, { maxOutputLength: sitemapBytes }) : bytes;
  const xml = unpacked.toString('utf8');
  if (/<!DOCTYPE/i.test(xml)) throw new CaptureError('format');
  const document = parseFragment(xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, text) =>
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
  const index = childNamed(document, 'sitemapindex')[0];
  const root = index ?? childNamed(document, 'urlset')[0];
  if (!root) throw new CaptureError('format');
  const locations = childNamed(root, index ? 'sitemap' : 'url').flatMap(item =>
    childNamed(item, 'loc').map(node => tags(node).map(text => text.value ?? '').join('').trim())).filter(Boolean);
  return { index: Boolean(index), locations };
}

function readRobots(bytes) {
  const hints = [];
  const groups = [];
  let group = { agents: [], rules: [] };
  for (const line of bytes.toString('utf8').split(/\r?\n/)) {
    const [, key, value] = /^\s*([a-z-]+)\s*:\s*([^#]*?)\s*(?:#.*)?$/i.exec(line) ?? [];
    if (!key) continue;
    if (key.toLowerCase() === 'sitemap' && value) hints.push(value);
    if (key.toLowerCase() === 'user-agent') {
      if (group.rules.length) {
        groups.push(group);
        group = { agents: [], rules: [] };
      }
      group.agents.push(value.toLowerCase());
    }
    if (group.agents.length && value.startsWith('/') && /^(?:disallow|allow)$/i.test(key)) {
      group.rules.push({ allowed: key.toLowerCase() === 'allow', pattern: value });
    }
  }
  groups.push(group);
  const custom = groups.filter(item => item.agents.includes('bagged'));
  const rules = (custom.length ? custom : groups.filter(item => item.agents.includes('*'))).flatMap(item => item.rules);
  return { hints, rules };
}

function matchesRobotsRule(path, pattern) {
  const anchored = pattern.endsWith('$');
  const [prefix, ...segments] = (anchored ? pattern.slice(0, -1) : pattern).split('*');
  if (!path.startsWith(prefix)) return false;
  let next = prefix.length;
  for (const [index, segment] of segments.entries()) {
    if (anchored && index === segments.length - 1 && segment) {
      return path.endsWith(segment) && path.length - segment.length >= next;
    }
    const match = path.indexOf(segment, next);
    if (match === -1) return false;
    next = match + segment.length;
  }
  return !anchored || !segments.length && next === path.length || pattern.endsWith('*$');
}

function robotsAllows(rules, url) {
  const normalize = value => value.replace(/[^\u0000-\u007f]+/gu, encodeURI).replace(/%([a-f\d]{2})/gi, (_, hex) => {
    const character = String.fromCharCode(Number.parseInt(hex, 16));
    return /^[a-z\d_.~-]$/i.test(character) ? character : '%' + hex.toUpperCase();
  });
  const path = normalize(url.pathname + url.search);
  let best;
  for (const rule of rules) {
    if (!matchesRobotsRule(path, normalize(rule.pattern))) continue;
    if (!best || rule.pattern.length > best.pattern.length ||
      rule.pattern.length === best.pattern.length && rule.allowed) best = rule;
  }
  return best?.allowed ?? true;
}

function failureReason(error) {
  if ([404, 410].includes(error?.statusCode)) return 'not-found';
  if ([401, 403].includes(error?.statusCode)) return 'access-restricted';
  if (error?.statusCode === 429) return 'rate-limited';
  if (error instanceof CaptureError && ['url', 'network', 'destination', 'redirect', 'format', 'size'].includes(error.message)) return error.message;
  if (error?.name === 'TimeoutError' || error?.cause?.name === 'TimeoutError') return 'timeout';
  return 'network';
}

function retryableFetchFailure(error, reason = failureReason(error)) {
  return ['network', 'timeout'].includes(reason) &&
    (error?.statusCode === undefined || [408, 500, 502, 503, 504].includes(error.statusCode));
}

function checkpoint(state, routes) {
  const bodies = [];
  let size = 0;
  const records = [];
  for (const [key, { html, ...route }] of routes) {
    records.push([key, route]);
    if (html === undefined) continue;
    if (Buffer.byteLength(html) > pageBytes) return null;
    const body = gzipSync(html, { level: 1 });
    size += body.byteLength;
    if (size > continuationBytes) return null;
    bodies.push([key, body]);
  }
  const metadata = JSON.stringify({ ...state, records });
  if (Buffer.byteLength(metadata) + size > continuationBytes) return null;
  return { metadata, bodies, expiresAt: Date.now() + continuationTtl };
}

/** Transfer a single opaque capability to a trusted server owner. The inventory itself carries no resumable state. */
export function takeReferenceDiscoveryContinuation(inventory) {
  const capability = offeredContinuations.get(inventory);
  offeredContinuations.delete(inventory);
  return capability;
}

const stylesheetPolicies = new WeakMap();

export function referenceSourceAllowsStylesheet(inventory, url) {
  return stylesheetPolicies.get(inventory)?.(url) === true;
}

/** Resume only a retained crawl checkpoint. Client JSON has no authority to request any crawl. */
export async function resumeReferenceDiscovery(capability, { signal, fetchPage = fetchPublicDocument, onProgress } = {}) {
  signal?.throwIfAborted();
  const saved = retainedContinuations.get(capability);
  if (!saved) throw new CaptureError('continuation-unavailable');
  retainedContinuations.delete(capability);
  if (Date.now() >= saved.expiresAt) throw new CaptureError('continuation-expired');
  const { source, records, ...state } = JSON.parse(saved.metadata);
  const routes = new Map(records);
  for (const [key, body] of saved.bodies) routes.get(key).html = gunzipSync(body, { maxOutputLength: pageBytes }).toString('utf8');
  return crawlReferenceSite(source, { signal, fetchPage, onProgress, restored: { ...state, routes } });
}

/** Discover a bounded public route inventory. Fetched HTML is internal evidence, not a browser or model payload. */
export async function discoverReferenceSite(source, { signal, fetchPage = fetchPublicDocument, limits = {}, onProgress,
  continueAtPageLimit = false } = {}) {
  return crawlReferenceSite(source, { signal, fetchPage, limits, onProgress, continueAtPageLimit });
}

async function crawlReferenceSite(source, { signal, fetchPage, limits = {}, onProgress, continueAtPageLimit, restored }) {
  const root = normalizePublicUrl(source);
  const startedAt = performance.now();
  const bounds = restored ? { ...restored.bounds, pages: Math.min(ceilings.pages, restored.attempted + continuationPages),
    milliseconds: Math.floor(Math.max(0, Math.min(continuationMilliseconds, ceilings.milliseconds - restored.elapsed))) }
    : Object.fromEntries(Object.entries(defaults).map(([key, value]) =>
    [key, Number.isInteger(limits[key]) ? Math.max(0, Math.min(limits[key], ceilings[key])) : value]));
  const clock = AbortSignal.timeout(bounds.milliseconds);
  const work = signal ? AbortSignal.any([signal, clock]) : clock;
  signal?.throwIfAborted();
  const routes = restored?.routes ?? new Map();
  const externalLinks = new Map(restored?.externalLinks);
  const navigation = restored?.navigation ?? { header: [], footer: [] };
  const sitemapStatus = restored?.sitemapStatus ?? { status: 'unavailable', documents: [] };
  const retryableRoutes = new Set();
  const directoryAliases = new Map();
  const inferredHeaderActions = new Set();
  let retriesRemaining = restored ? 0 : 3;
  let truncated = restored?.truncated ?? false;
  let rules = [];
  let attempted = restored?.attempted ?? 0;
  let robotsStatus = 'unknown';
  let robotsFailure;

  const allowedByRobots = target => robotsAllows(rules, target) && (!restored || robotsAllows(restored.rules, target));

  const report = robotsAttempt => {
    const totals = { fetched: 0, failed: 0, skipped: 0, pending: 0, redirected: 0 };
    for (const route of routes.values()) totals[route.status]++;
    onProgress?.({
      phase: 'discovery', discovered: routes.size, completed: routes.size - totals.pending, ...totals,
      sitemapDiscovered: sitemapStatus.documents.length,
      sitemapChecked: sitemapStatus.documents.filter(document => document.status !== 'pending').length,
      ...(robotsAttempt && { robotsAttempt }),
    });
  };

  function register(link, title, origin) {
    if (!link) return null;
    if (link.kind === 'external') {
      if (externalLinks.has(link.identity)) return externalLinks.get(link.identity);
      if (externalLinks.size >= 150) {
        truncated = true;
        return null;
      }
      const external = { url: link.url.href, label: title || link.url.hostname, kind: 'external', status: 'skipped', reason: link.reason };
      externalLinks.set(link.identity, external);
      return external;
    }
    const existing = routes.get(link.identity);
    if (existing) {
      if (!existing.sources.includes(origin)) existing.sources.push(origin);
      if (!existing.title && title) existing.title = title;
      if (!link.reason && !link.url.search && link.url.href === `${existing.url}/`) {
        directoryAliases.set(existing, link.url);
      }
      if (link.url.href !== existing.url && existing.kind === 'product' &&
        collectionProduct.test(new URL(existing.url).pathname) && !collectionProduct.test(link.url.pathname) &&
        (existing.status === 'pending' || existing.status === 'failed')) {
        existing.url = link.url.href;
        existing.status = 'pending';
        delete existing.reason;
      }
      return existing;
    }
    if (routes.size >= bounds.routes && origin !== 'entry') {
      truncated = true;
      return null;
    }
    const route = {
      id: createHash('sha256').update(link.identity).digest('hex').slice(0, 24), url: link.url.href,
      title, kind: link.kind, status: link.reason ? 'skipped' : 'pending', sources: [origin],
      ...(link.reason && { reason: link.reason }),
    };
    routes.set(link.identity, route);
    return route;
  }

  function scanPage(route, page, document) {
    const main = [...elements(document)].find(node => node.tagName === 'main' || attr(node, 'role') === 'main') ?? document;
    const heading = [...elements(main)].find(node => node.tagName === 'h1');
    const title = [...elements(document)].find(node => node.tagName === 'title');
    if (route.kind === 'product' && isProductCollection(page, main, document)) route.kind = 'collection';
    route.title = (heading && label(heading)) || (title && label(title)) || route.title || page.pathname;
    if (route.sources.includes('entry') || route.sources.includes('site-home')) {
      for (const region of ['header', 'footer']) {
        if (navigation[region].length) continue;
        const { nav, landmark, inferred } = navigationRoot(document, region, page, root);
        if (!nav) continue;
        function resolveAnchor(anchor, action = false) {
          const name = label(anchor);
          const link = publicLink(attr(anchor, 'href'), page, root);
          const ref = register(link, name, region);
          if (ref?.id && inferred && action) inferredHeaderActions.add(ref);
          if (ref?.kind === 'home' && region === 'footer' && inFooterCredits(anchor, nav)) return null;
          return ref && { label: name || ref.url, kind: ref.kind, ...(ref.id ? { routeId: ref.id } : { url: ref.url }) };
        }
        const actions = [];
        const catalogs = new Map();
        if (region === 'header' && landmark && nav !== landmark) {
          for (const anchor of elements(landmark)) {
            if (anchor.tagName !== 'a' || !isOutsideHeaderNavigation(anchor, landmark)) continue;
            const link = publicLink(attr(anchor, 'href'), page, root);
            if (!link || link.reason || link.kind === 'home' || !label(anchor)) continue;
            actions.push(anchor);
            if (link.kind === 'collection' && !link.url.search) catalogs.set(link.identity, anchor);
          }
        }
        const menu = navigationEntries(nav, resolveAnchor, (disclosure, name) => {
          if (!catalogs.size) return null;
          const anchor = confirmedDisclosureLink(disclosure, page, root, catalogs);
          const item = anchor && resolveAnchor(anchor, true);
          return item && { ...item, label: name, adaptation: 'public-catalog' };
        });
        const seen = new Set(menu.filter(item => !item.adaptation).map(item => item.routeId));
        for (const anchor of actions) {
          const action = resolveAnchor(anchor, true);
          if (!action || seen.has(action.routeId)) continue;
          seen.add(action.routeId);
          menu.push({ ...action, children: [] });
        }
        navigation[region] = menu;
      }
    }
    for (const node of elements(document)) {
      if (node.tagName === 'a') register(publicLink(attr(node, 'href'), page, root), label(node), 'content');
      if (node.tagName === 'link' && /^(?:canonical|next)$/i.test(attr(node, 'rel'))) {
        const origin = attr(node, 'rel').toLowerCase() === 'canonical' ? 'canonical' : 'content';
        register(publicLink(attr(node, 'href'), page, root), '', origin);
      }
    }
  }

  async function fetchRoute(route) {
    const target = normalizePublicUrl(route.url, root);
    if (robotsStatus === 'unreachable') return { reason: 'robots-unavailable', skipped: true };
    if (!allowedByRobots(target)) return { reason: 'robots-excluded', skipped: true };
    if (attempted >= bounds.pages || work.aborted) {
      if (work.aborted) truncated = true;
      return { reason: work.aborted ? 'time-limit' : 'page-limit', skipped: true };
    }
    attempted++;
    try {
      const reply = await fetchPage(target.href, {
        base: root, signal: work, max: pageBytes,
        allowUrl(next) {
          const candidate = linkIdentity(new URL(next), root);
          return Boolean(candidate && !candidate.reason && next.origin === root.origin && allowedByRobots(next));
        },
      });
      signal?.throwIfAborted();
      if (clock.aborted) throw clock.reason;
      if (!reply?.bytes || reply.bytes.length > pageBytes) throw new CaptureError('size');
      const final = linkIdentity(normalizePublicUrl(String(reply.url), root), root);
      if (!final || final.reason || !allowedByRobots(final.url)) return { reason: 'redirect-outside-scope', skipped: true };
      return { final, html: reply.bytes.toString('utf8') };
    } catch (error) {
      signal?.throwIfAborted();
      if (clock.aborted) {
        truncated = true;
        return { reason: 'time-limit', skipped: true };
      }
      const reason = failureReason(error);
      return { reason, requestedUrl: target.href, retryable: !route.retried && retryableFetchFailure(error, reason) };
    }
  }

  function recordRoute(route, result) {
    if (route.status !== 'pending') return;
    if (!result.html && !result.final) {
      if (result.requestedUrl && result.requestedUrl !== route.url) return;
      route.status = result.skipped ? 'skipped' : 'failed';
      route.reason = result.reason;
      retryableRoutes.delete(route);
      if (result.retryable) retryableRoutes.add(route);
      return;
    }
    const target = result.final.url.href === route.url ? route : (register(result.final, route.title, 'redirect') ?? route);
    if (target !== route) {
      route.status = 'redirected';
      route.redirectedTo = target.id;
      route.finalUrl = result.final.url.href;
      for (const tag of ['entry', 'site-home']) {
        if (route.sources.includes(tag) && !target.sources.includes(tag)) target.sources.unshift(tag);
      }
    }
    if (target.status !== 'pending') return;
    target.status = 'fetched';
    target.finalUrl = result.final.url.href;
    target.html = result.html;
    scanPage(target, result.final.url, parse(result.html));
  }

  const entry = restored ? routes.get(linkIdentity(new URL(root), root).identity) : register(linkIdentity(new URL(root), root), '', 'entry');
  if (!entry) throw new CaptureError('url');
  if (!restored && (root.pathname !== '/' || root.search)) register(linkIdentity(new URL('/', root), root), '', 'site-home');
  if (restored) {
    for (const route of routes.values()) {
      if (route.status !== 'skipped' || route.reason !== 'page-limit') continue;
      route.status = 'pending';
      delete route.reason;
    }
  }
  let hints = [];
  const robotsUrl = new URL('/robots.txt', root);
  const triedRobotsPeers = new Set();
  for (let attempt = 0; attempt < 2; attempt++) {
    report(attempt + 1);
    try {
      const robots = await fetchPage(robotsUrl.href, {
        base: root, signal: work, accept: 'text/plain', max: 32_000,
        triedPeers: triedRobotsPeers, timeoutMs: attempt ? robotsRetryMilliseconds : undefined,
        allowUrl: next => next.href === robotsUrl.href,
      });
      if (robots.bytes.length > 32_000) throw new CaptureError('size');
      ({ hints, rules } = readRobots(robots.bytes));
      robotsStatus = 'fetched';
      break;
    } catch (error) {
      signal?.throwIfAborted();
      const reason = failureReason(error);
      if (!attempt && !work.aborted && retryableFetchFailure(error, reason)) continue;
      robotsStatus = reason === 'not-found' ? 'absent' : 'unreachable';
      if (robotsStatus === 'unreachable') {
        robotsFailure = clock.aborted ? 'timeout' : reason;
        truncated = true;
      }
      break;
    }
  }
  async function readSitemaps() {
    let sitemapLimited = false;
    const sitemapQueue = [];
    const sitemapUrls = new Set();
    const unavailableSitemaps = new Map();
    function addSitemap(value, base) {
      try {
        const url = normalizePublicUrl(new URL(value, base).href);
        if (url.origin !== root.origin || !isSitemap(url)) {
          url.search = '';
          if (unavailableSitemaps.size < 20) unavailableSitemaps.set(url.href, {
            url: url.href, status: 'skipped', reason: url.origin !== root.origin ? 'different-origin' : 'unsupported-sitemap-path',
          });
          sitemapLimited = true;
          return;
    }
        if (sitemapUrls.has(url.href)) return;
        if (sitemapQueue.length >= bounds.sitemaps + 20) {
          sitemapLimited = true;
          return;
    }
        sitemapUrls.add(url.href);
        sitemapQueue.push(url);
        sitemapStatus.documents.push({ url: url.href, status: 'pending' });
      } catch { /* The sitemap hints cannot expand the crawl origin or enable other protocols. */ }
    }
    for (const hint of hints) addSitemap(hint, root);
    addSitemap('/sitemap.xml', root);
    for (let index = 0; index < sitemapQueue.length; index++) {
      const url = sitemapQueue[index];
      const document = sitemapStatus.documents[index];
      if (index >= bounds.sitemaps || work.aborted || robotsStatus === 'unreachable' || !robotsAllows(rules, url)) {
        document.status = 'skipped';
        document.reason = work.aborted ? 'time-limit' : index >= bounds.sitemaps ? 'sitemap-limit'
          : robotsStatus === 'unreachable' ? 'robots-unavailable' : 'robots-excluded';
        sitemapLimited = true;
      } else {
        try {
          const reply = await fetchPage(url.href, {
            base: root, signal: work, accept: sitemapTypes, max: sitemapBytes,
            allowUrl: next => next.origin === root.origin && isSitemap(next) && robotsAllows(rules, next),
          });
          signal?.throwIfAborted();
          if (reply.bytes.length > sitemapBytes) throw new CaptureError('size');
          const final = normalizePublicUrl(String(reply.url), root);
          if (!robotsAllows(rules, final)) throw new CaptureError('redirect');
          const map = readSitemap(reply.bytes, reply.type);
          document.status = 'fetched';
          document.kind = map.index ? 'index' : 'urls';
          document.entries = map.locations.length;
          for (const value of map.locations) {
            if (map.index) addSitemap(value, final);
            else register(publicLink(value, final, root), '', 'sitemap');
          }
        } catch (error) {
          signal?.throwIfAborted();
          document.status = 'failed';
          document.reason = failureReason(error);
        }
      }
      report();
  }
    const workingSitemaps = sitemapStatus.documents.filter(document => document.status === 'fetched');
    sitemapStatus.documents.push(...unavailableSitemaps.values());
    if (workingSitemaps.length || sitemapLimited) {
      sitemapStatus.status = !sitemapLimited && workingSitemaps.length === sitemapStatus.documents.length ? 'complete' : 'partial';
  }
    if (sitemapLimited) truncated = true;
    if (unavailableSitemaps.size) report();
  }
  function queueRetries(rank) {
    const remaining = Math.min(retriesRemaining, bounds.pages - attempted);
    if (!remaining || work.aborted) return false;
    const retry = [...retryableRoutes].filter(route => route.status === 'failed' && routePriority(route) <= rank)
      .sort(compareRoutePriority).slice(0, remaining);
    for (const route of retry) {
      const alias = directoryAliases.get(route);
      if (alias && allowedByRobots(alias)) route.url = alias.href;
      route.status = 'pending';
      route.retried = true;
      delete route.reason;
    }
    retriesRemaining -= retry.length;
    if (retry.length) report();
    return retry.length > 0;
  }

  async function readRoutes(rank = Infinity) {
    while (true) {
      signal?.throwIfAborted();
      const pending = [...routes.values()].filter(route => route.status === 'pending' && routePriority(route) <= rank);
      if (!pending.length) {
        if (!queueRetries(rank)) break;
        continue;
      }
      if (attempted >= bounds.pages || work.aborted) {
        if (work.aborted) truncated = true;
        for (const route of pending) {
          const reason = robotsStatus === 'unreachable' ? 'robots-unavailable' : !allowedByRobots(new URL(route.url)) ? 'robots-excluded'
            : work.aborted ? 'time-limit' : 'page-limit';
          recordRoute(route, { reason, skipped: true });
        }
        report();
        break;
      }
      const batch = pending.sort(compareRoutePriority).slice(0, Math.min(3, bounds.pages - attempted));
      for (const route of batch) {
        const alias = inferredHeaderActions.has(route) && directoryAliases.get(route);
        if (alias && allowedByRobots(alias)) route.url = alias.href;
      }
      const results = await Promise.all(batch.map(fetchRoute));
      for (const [index, route] of batch.entries()) {
        recordRoute(route, results[index]);
        report();
      }
    }
  }

  if (!restored) {
    // The sitemap can consume much of the crawl window. Read the public storefront's own navigation first.
    await readRoutes(primaryRank);
    await readSitemaps();
  }
  await readRoutes();
  const rows = [...routes.values()];
  const remaining = rows.filter(route => route.status === 'skipped' && route.reason === 'page-limit').length;
  const evidence = { source: entry.url, routes: rows, navigation, externalLinks: [...externalLinks.values()],
    truncated: truncated || remaining > 0, sitemapStatus, robotsStatus, ...(robotsFailure && { robotsFailure }) };
  stylesheetPolicies.set(evidence, url => robotsStatus !== 'unreachable' && url.origin === root.origin && allowedByRobots(url));
  if (!continueAtPageLimit && !restored) return evidence;
  const additional = Math.min(continuationPages, ceilings.pages - attempted);
  const elapsed = (restored?.elapsed ?? 0) + performance.now() - startedAt;
  let disposition = restored ? 'batch-used' : !remaining ? 'no-queued-pages' : !additional ? 'aggregate-page-limit'
    : elapsed >= ceilings.milliseconds ? 'time-limit' : '';
  if (!disposition) {
    const saved = checkpoint({ source: root.href, bounds, attempted, elapsed, truncated, rules, navigation, sitemapStatus,
      externalLinks: [...externalLinks] }, routes);
    if (saved) {
      const capability = Object.freeze(Object.create(null));
      retainedContinuations.set(capability, saved);
      offeredContinuations.set(evidence, capability);
      const expiring = new WeakRef(capability);
      setTimeout(() => {
        const key = expiring.deref();
        if (key) retainedContinuations.delete(key);
      }, continuationTtl).unref();
      evidence.continuation = { status: 'available', remaining, maxAttempts: additional, expiresAt: saved.expiresAt };
      return evidence;
    }
    disposition = 'checkpoint-limit';
  }
  evidence.continuation = { status: 'unavailable', remaining, reason: disposition };
  return evidence;
}
