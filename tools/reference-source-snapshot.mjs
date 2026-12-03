import { parse } from 'parse5';

export const referenceSourceLimits = Object.freeze({ htmlBytes: 52 * 1024, cssBytes: 76 * 1024 });

const httpTimeout = 6500;
const stylesheetLimit = 10;
const stylesheetConcurrency = 3;
const nodeLimit = 18_000;
const depthLimit = 75;
const sectionLimit = 20;
const htmlNamespace = 'http://www.w3.org/1999/xhtml';
const sectionTag = /^(?:h[1-4]|p|img|figure)$/;
const sectionId = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const allowedTags = new Set(('a abbr address article aside b bdi bdo blockquote br button caption cite code col colgroup dd del ' +
  'details div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup hr i img ins kbd li main mark menu nav ' +
  'ol p picture pre q rp rt ruby s samp section small span strong sub summary sup table tbody td th thead time tr tfoot u ul var wbr').split(' '));
const noContent = new Set(['applet', 'audio', 'base', 'canvas', 'embed', 'form', 'frame', 'frameset', 'iframe', 'input',
  'link', 'meta', 'noscript', 'object', 'option', 'portal', 'script', 'select', 'source', 'style', 'template', 'textarea', 'track', 'video']);
const ignoredEvidence = new Set(['script', 'style', 'template', 'noscript', 'svg', 'iframe', 'object', 'form', 'input', 'button']);
const voidTags = new Set(['br', 'col', 'hr', 'img', 'wbr']);
const globalAttributes = new Set(['class', 'id', 'style', 'role', 'lang', 'dir', 'hidden', 'aria-hidden', 'aria-label',
  'aria-roledescription', 'aria-expanded', 'data-layout', 'data-section-type']);
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => value.replace(/[&<>"']/g, character => entities[character]);
const attr = (node, name) => node?.attrs?.find(item => !item.namespace && item.name === name)?.value;
const bytes = value => Buffer.byteLength(value, 'utf8');
const tagIsHtml = node => node.namespaceURI === htmlNamespace;
const children = node => node?.childNodes ?? [];
const part = (node, name) => children(node).find(child => child.tagName === name);
const allowedCustomTag = tag => /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(tag) && tag.length <= 80;
const cssHasBlock = value => /\{[^{}:]*:[^{}]+}/.test(value.replace(/\/\*[\s\S]*?\*\//g, ''));
const dimension = value => /^[1-9]\d{0,3}$/.test(value ?? '');
const jsonBytes = value => bytes(JSON.stringify(value));
const jsonStringContent = value => jsonBytes(value) - 2;
const emptySnapshotBytes = jsonBytes({ html: '', css: '' });

function* evidenceNodes(root) {
  const pending = [root];
  for (let seen = 0; pending.length && seen < nodeLimit; seen++) {
    const node = pending.pop();
    if (ignoredEvidence.has(node.tagName) || attr(node, 'hidden') !== undefined) continue;
    yield node;
    const descendants = children(node);
    for (let index = descendants.length - 1; index >= 0; index--) pending.push(descendants[index]);
  }
}

function sourceSectionIds(root, pageId, roles) {
  const main = [...evidenceNodes(root)].find(node => node.tagName === 'main' || attr(node, 'role') === 'main') ?? root;
  const matches = [...evidenceNodes(main)].filter(node => sectionTag.test(node.tagName)).slice(0, sectionLimit);
  const known = roles && new Set(roles.map(role => role.id));
  const ids = new Map();
  for (const [index, node] of matches.entries()) {
    const id = `${pageId}-s${index}`;
    if (sectionId.test(id) && (!known || known.has(id))) ids.set(node, id);
  }
  return ids;
}

function keepAttributes(node, tag, marker) {
  const result = [];
  for (const { name, value, namespace } of node.attrs ?? []) {
    if (namespace) continue;
    const imageSize = tag === 'img' && (name === 'width' || name === 'height') && dimension(value);
    const tableSize = ['td', 'th', 'col', 'colgroup'].includes(tag) && ['colspan', 'rowspan', 'span'].includes(name) && /^[1-9]\d?$/.test(value);
    if (!globalAttributes.has(name) && !(tag === 'details' && name === 'open') && !imageSize && !tableSize) continue;
    const limit = name === 'style' ? 1400 : name === 'class' ? 700 : 260;
    if (value.length > limit) continue;
    if (name === 'style') {
      // Keep resource-bearing inline CSS out of attributes. The isolated document also denies every network resource.
      if (!value.includes(':') || /\\|(?:url|src|image(?:-set)?)\s*\(|@import/i.test(value)) continue;
    }
    result.push(` ${name}="${escape(value)}"`);
  }
  // The replay reserves a photo slot while the original resource remains disabled.
  if (tag === 'img') result.push(' alt=""');
  if (marker && sectionId.test(marker)) result.push(` data-section="${marker}"`);
  if (tag === 'button') result.push(' type="button"');
  return result.join('');
}

function sanitizeMarkup(root, marker, serializedLimit = Infinity) {
  const html = part(root, 'html');
  const body = part(html, 'body');
  if (!body) return null;
  const measure = Number.isFinite(serializedLimit) ? jsonStringContent : bytes;
  const state = { chunks: [], remaining: Math.min(referenceSourceLimits.htmlBytes, serializedLimit), visited: 0, styled: false,
    mediaSizes: new Set(), content: false };
  const push = value => {
    state.remaining -= measure(value);
    state.chunks.push(value);
  };
  function write(node, depth) {
    if (depth > depthLimit || ++state.visited > nodeLimit) return;
    if (node.nodeName === '#text') {
      const text = escape(node.value.slice(0, 3600));
      if (measure(text) <= state.remaining) {
        state.content ||= Boolean(text.trim());
        push(text);
      }
      return;
    }
    const tag = node.tagName;
    if (!tagIsHtml(node) || noContent.has(tag)) return;
    if (!allowedTags.has(tag) && tag !== 'body' && tag !== 'html' && !allowedCustomTag(tag)) {
      for (const child of children(node)) write(child, depth + 1);
      return;
    }
    const attributes = keepAttributes(node, tag, marker(node));
    const start = '<' + tag + attributes + '>';
    const end = voidTags.has(tag) ? '' : '</' + tag + '>';
    const endCost = measure(end);
    if (measure(start) + endCost > state.remaining) return;
    state.styled ||= attributes.includes(' style="');
    if (tag === 'img') {
      const width = attr(node, 'width');
      const height = attr(node, 'height');
      if (dimension(width) && dimension(height)) state.mediaSizes.add(`${width}/${height}`);
      state.content = true;
    }
    push(start);
    if (!end) return;
    state.remaining -= endCost;
    for (const child of (tag === 'html' ? [body] : children(node))) {
      if (state.remaining < 24 || state.visited >= nodeLimit) break;
      write(child, depth + 1);
    }
    state.remaining += endCost;
    push(end);
  }
  write(html, 0);
  return { html: state.chunks.join(''), styled: state.styled, content: state.content, mediaSizes: state.mediaSizes };
}

function cssAddress(input, base) {
  if (typeof input !== 'string' || !input || input.length > 600 || /[\u0000-\u0020\\]/.test(input)) return null;
  const url = URL.parse(input, base);
  if (!url || url.protocol !== 'https:' || url.origin !== base.origin || url.username || url.password || url.port ||
      !/\.css$/i.test(url.pathname) || /(?:^|\/)(?:wp-admin|account|cart|checkout)(?:\/|$)/i.test(url.pathname)) return null;
  url.hash = '';
  return url;
}

function stylesheetPriority(url, node) {
  if (/\/(?:base|global|main|screen|site|style|styles|theme)(?:\.min)?\.css$/i.test(url.pathname)) return 0;
  for (let parent = node.parentNode; parent; parent = parent.parentNode) {
    if (parent.tagName === 'main' || attr(parent, 'role') === 'main') return 1;
  }
  return 2;
}

function* stylesheetEntries(root, base, allowStylesheet) {
  const pending = [root];
  for (let seen = 0; pending.length && seen < nodeLimit; seen++) {
    const node = pending.pop();
    const tag = node.tagName;
    if (tagIsHtml(node) && (tag === 'style' || tag === 'link')) {
      const type = attr(node, 'type')?.toLowerCase();
      const media = attr(node, 'media')?.trim();
      if ((type && type !== 'text/css') || attr(node, 'disabled') !== undefined ||
          (media && !/^[a-zA-Z0-9\s():,./><=+%-]{1,260}$/.test(media))) continue;
      if (tag === 'style') {
        yield { css: children(node).map(child => child.value ?? '').join(''), media };
      } else {
        const rel = attr(node, 'rel')?.trim().toLowerCase().split(/\s+/) ?? [];
        const url = rel.includes('stylesheet') && !rel.includes('alternate') && cssAddress(attr(node, 'href'), base);
        if (url && allowStylesheet(url) === true) yield { url, media, priority: stylesheetPriority(url, node) };
      }
    } else if (!noContent.has(tag) && (tagIsHtml(node) || node.nodeName === '#document')) {
      const descendants = children(node);
      for (let index = descendants.length - 1; index >= 0; index--) pending.push(descendants[index]);
    }
  }
}

async function readStylesheet(url, base, { fetchPage, signal, allowStylesheet }) {
  const allowed = next => Boolean(cssAddress(next.href, base) && allowStylesheet(next) === true);
  try {
    const response = await fetchPage(url.href, { signal, base: base.href, max: referenceSourceLimits.cssBytes,
      accept: 'text/css', allowUrl: allowed });
    if (signal.aborted || response.type !== 'text/css' || !(response.bytes instanceof Uint8Array) ||
        response.bytes.byteLength > referenceSourceLimits.cssBytes || !allowed(new URL(response.url))) return '';
    return Buffer.from(response.bytes).toString('utf8');
  } catch {
    return '';
  }
}

/** Prepare a viewport-sized sample of the original document. Fetch CSS only through the caller's guarded transport. */
export async function prepareReferenceSourceSnapshots(routes, { fetchPage, signal, rolesByPage, allowStylesheet = () => true,
  totalSnapshotBytes = Infinity } = {}) {
  const deadline = AbortSignal.timeout(httpTimeout);
  const work = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const cache = new Map();
  const snapshots = new Map();
  const sampled = routes.slice(0, 3);
  let requestRemaining = totalSnapshotBytes;
  for (const [routeIndex, route] of sampled.entries()) {
    signal?.throwIfAborted();
    const snapshotBudget = Math.floor(requestRemaining / (sampled.length - routeIndex));
    if (snapshotBudget <= emptySnapshotBytes) continue;
    if (!route || typeof route.id !== 'string' || !sectionId.test(route.id) ||
        typeof route.html !== 'string' || bytes(route.html) > 2_000_000) continue;
    const base = URL.parse(route.finalUrl || route.url || '');
    if (!base || base.protocol !== 'https:' || base.port || base.username || base.password) continue;
    const root = parse(route.html);
    const markers = sourceSectionIds(root, route.id, rolesByPage?.get(route.id));
    const marker = node => markers.get(node);
    let markup = sanitizeMarkup(root, marker);
    if (!markup?.content) continue;
    const entries = [...stylesheetEntries(root, base, allowStylesheet)].map((entry, index) => ({ ...entry, index }));
    const links = new Map();
    for (const entry of entries) {
      if (entry.url && (!links.has(entry.url.href) || links.get(entry.url.href).priority > entry.priority)) {
        links.set(entry.url.href, entry);
      }
    }
    const chosen = [...links.values()].sort((left, right) => left.priority - right.priority).slice(0, stylesheetLimit);
    const chosenUrls = new Set(chosen.map(entry => entry.url.href));
    for (let index = 0; fetchPage && !work.aborted && index < chosen.length; index += stylesheetConcurrency) {
      await Promise.all(chosen.slice(index, index + stylesheetConcurrency).map(({ url }) => {
        if (!cache.has(url.href) && cache.size < stylesheetLimit * 2) {
          cache.set(url.href, readStylesheet(url, base, { fetchPage, signal: work, allowStylesheet }));
        }
        return cache.get(url.href);
      }));
      signal?.throwIfAborted();
    }
    const styles = [];
    const keptStylesheets = new Set();
    const contentBudget = snapshotBudget - emptySnapshotBytes;
    const serializedMarkup = jsonStringContent(markup.html);
    // Keep at least a third of each page's share available for its markup, with the rest available for whole stylesheets.
    const reservedMarkup = Math.min(serializedMarkup, Math.floor(contentBudget / 3));
    let remaining = referenceSourceLimits.cssBytes;
    let remainingSerialized = contentBudget - reservedMarkup;
    let omittedInline = 0;
    const priorityOrder = entries.toSorted((left, right) => (left.priority ?? 1) - (right.priority ?? 1));
    for (const { url, css: inline, media, index } of priorityOrder) {
      const css = url ? chosenUrls.has(url.href) && await cache.get(url.href) : inline;
      if (typeof css !== 'string' || !cssHasBlock(css)) continue;
      const styled = media ? `@media ${media}{\n${css}\n}\n` : css + '\n';
      const rawBytes = bytes(styled);
      const serializedBytes = jsonStringContent(styled);
      if (rawBytes > remaining || serializedBytes > remainingSerialized) {
        if (!url) omittedInline++;
        continue;
      }
      remaining -= rawBytes;
      remainingSerialized -= serializedBytes;
      styles.push({ index, css: styled });
      if (url) keptStylesheets.add(url.href);
    }
    const css = styles.sort((left, right) => left.index - right.index).map(style => style.css).join('');
    const markupBudget = contentBudget - jsonStringContent(css);
    if (serializedMarkup > markupBudget) markup = sanitizeMarkup(root, marker, markupBudget);
    if (!markup.content || !(css || markup.styled)) continue;
    const replay = { html: markup.html, css };
    requestRemaining -= jsonBytes(replay);
    snapshots.set(route.id, { ...replay, omittedStylesheets: links.size - keptStylesheets.size + omittedInline });
  }
  return snapshots;
}

/** Revalidate the snapshot at the renderer boundary before installing it into an offline, JavaScript-disabled frame. */
export function referenceSourceDocument(snapshot, knownSections = new Set()) {
  if (typeof snapshot?.html !== 'string' || typeof snapshot.css !== 'string' ||
      bytes(snapshot.html) > referenceSourceLimits.htmlBytes || bytes(snapshot.css) > referenceSourceLimits.cssBytes) return null;
  const used = new Set();
  const markup = sanitizeMarkup(parse(snapshot.html), node => {
    const candidate = attr(node, 'data-section');
    if (candidate && knownSections.has(candidate) && !used.has(candidate) && sectionTag.test(node.tagName)) {
      used.add(candidate);
      return candidate;
    }
  });
  if (!markup?.content || !(markup.styled || cssHasBlock(snapshot.css)) || knownSections.size && used.size === 0) return null;
  const css = snapshot.css.replace(/<\/style/gi, '\\3c /style');
  const placeholders = [...markup.mediaSizes].slice(0, 160).map(size => {
    const [width, height] = size.split('/');
    return `:where(img[width="${width}"][height="${height}"]){aspect-ratio:${size}}`;
  }).join('');
  const policy = "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";
  const head = `<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">` +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<style>:where(img){background-color:#e3e6ee}${placeholders}</style><style>${css}</style></head>`;
  const htmlBreak = markup.html.indexOf('>') + 1;
  return '<!doctype html>' + markup.html.slice(0, htmlBreak) + head + markup.html.slice(htmlBreak);
}
