import { parse } from 'parse5';
import { CaptureError, fetchPublicDocument, normalizePublicUrl } from './public-capture.mjs';

const omitted = new Set(['script', 'style', 'iframe', 'template', 'svg', 'math', 'object', 'embed', 'noscript', 'form', 'input', 'video', 'audio', 'picture']);
const drawn = new Set(['header', 'nav', 'main', 'footer', 'div', 'section', 'article', 'aside',
  'h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em', 'ul', 'ol', 'li', 'address', 'figure', 'figcaption', 'img']);
const plain = (value, count = 180) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, count) : '';
const attr = (node, name) => node?.attrs?.find(item => item.name === name)?.value ?? '';
const children = node => node?.childNodes ?? [];

function select(node, predicate, cap = 250) {
  const stack = [node];
  const result = [];
  for (let visited = 0; stack.length && visited < 9000 && result.length < cap; visited++) {
    const item = stack.pop();
    if (predicate(item)) result.push(item);
    if (!omitted.has(item.tagName)) {
      const nested = children(item);
      for (let i = nested.length - 1; i >= 0; i--) stack.push(nested[i]);
    }
  }
  return result;
}

function text(node) {
  if (!node) return '';
  return plain(select(node, item => item.nodeName === '#text', 140).map(item => item.value).join(' '), 450);
}

function structure(node, depth, budget, pictures) {
  if (depth > 12 || budget.left-- <= 0 || omitted.has(node.tagName) || node.attrs?.some(item => item.name === 'hidden')) return null;
  if (node.nodeName === '#text') return plain(node.value, 400) || null;
  const tag = drawn.has(node.tagName) ? node.tagName : node.tagName === 'a' ? 'span' : 'div';
  if (tag === 'img') {
    const url = attr(node, 'src');
    if (!url || pictures.size >= 3) return null;
    if (!pictures.has(url)) pictures.set(url, pictures.size);
    return { tag, photo: pictures.get(url), alt: plain(attr(node, 'alt'), 100) };
  }
  const descendants = children(node).map(item => structure(item, depth + 1, budget, pictures)).filter(Boolean);
  if (!descendants.length) return null;
  const paint = attr(node, 'style');
  const ink = color(paint.match(/(?:^|;)\s*color\s*:\s*(#[a-f\d]{3,6})\s*(?:;|$)/i)?.[1] || '');
  const background = color(paint.match(/(?:^|;)\s*background(?:-color)?\s*:\s*(#[a-f\d]{3,6})\s*(?:;|$)/i)?.[1] || '');
  return { tag, children: descendants, ...(ink && { ink }), ...(background && { background }) };
}

function color(value) {
  return /^#[a-f\d]{3}(?:[a-f\d]{3})?$/i.test(value) ? value : '';
}

function schemaNodes(root) {
  const result = [];
  for (const script of select(root, node => node.tagName === 'script' && attr(node, 'type') === 'application/ld+json', 12)) {
    try {
      const data = JSON.parse(children(script).map(node => node.value || '').join('').slice(0, 125_000));
      const inspect = [data];
      for (let i = 0; i < inspect.length && i < 220; i++) {
        const candidate = inspect[i];
        if (!candidate || typeof candidate !== 'object') continue;
        if (candidate['@type']) result.push(candidate);
        for (const child of Object.values(candidate).slice(0, 60)) if (child && typeof child === 'object') inspect.push(child);
      }
    } catch { /* Text detection is still available. */ }
  }
  return result;
}

function hasType(item, type) {
  return (Array.isArray(item['@type']) ? item['@type'] : [item['@type']]).some(value =>
    typeof value === 'string' && value.split('/').at(-1) === type);
}

function addLine(lines, value) {
  const line = plain(value, 220);
  if (line && !lines.includes(line) && lines.length < 9) lines.push(line);
}

const weekdays = new Map([
  ['mo mon monday', 0], ['tu tue tues tuesday', 1], ['we wed weds wednesday', 2],
  ['th thu thur thurs thursday', 3], ['fr fri friday', 4], ['sa sat saturday', 5], ['su sun sunday', 6],
].flatMap(([names, index]) => names.split(' ').map(name => [name, index])));
const weekdayPattern = new RegExp(`\\b(?:${[...weekdays.keys()].join('|')})\\b`, 'gi');

function scheduleKey(value) {
  const times = [...value.matchAll(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?\s*m\b|\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/gi)];
  if (times.length >= 2) return times.map(([, hour, minutes, period, militaryHour, militaryMinutes]) => period
    ? (Number(hour) % 12 + (period.toLowerCase() === 'p' ? 12 : 0)) * 60 + Number(minutes || 0)
    : Number(militaryHour) * 60 + Number(militaryMinutes)).join(',');
  if (/\bclosed\b/i.test(value)) return 'closed';
  if (/\b24\s*hours?\b/i.test(value)) return '24 hours';
  return '';
}

function reviewHours(candidates) {
  const schedules = new Map();
  const hours = [];
  for (const line of candidates) {
    const mentions = [...line.matchAll(weekdayPattern)];
    const days = new Set();
    let found = false;
    let novel = false;
    for (const [index, match] of mentions.entries()) {
      const day = weekdays.get(match[0].toLowerCase());
      days.add(day);
      const next = mentions[index + 1];
      const detail = line.slice(match.index + match[0].length, next?.index);
      if (next && /^\s*(?:[-–—]|to|through)\s*$/i.test(detail)) {
        const end = weekdays.get(next[0].toLowerCase());
        for (let between = (day + 1) % 7; between !== end && between !== day; between = (between + 1) % 7) days.add(between);
      }
      const key = scheduleKey(detail);
      if (!key) continue;
      found = true;
      for (const date of days) {
        if (schedules.has(date) && schedules.get(date) !== key) return null;
        if (!schedules.has(date)) novel = true;
        schedules.set(date, key);
      }
      days.clear();
    }
    if (!found || novel) addLine(hours, line);
  }
  return hours;
}

function locationAddress(business) {
  const address = business.address;
  return address && typeof address === 'object'
    ? [address.streetAddress, address.addressLocality, address.addressRegion, address.postalCode].map(value => plain(value)).filter(Boolean).join(', ')
    : plain(address);
}

export function analyzeCapture(documents, initial) {
  const nodes = documents.map(document => ({ ...document, root: parse(document.html) }));
  const allSchemas = nodes.flatMap(item => schemaNodes(item.root));
  const businesses = allSchemas.filter(item => ['Restaurant', 'FoodEstablishment', 'Bakery', 'CafeOrCoffeeShop'].some(type => hasType(item, type)));
  const business = businesses[0] || {};
  const first = nodes[0]?.root;
  const body = select(first, node => node.tagName === 'body', 1)[0] || first;
  const main = select(body, node => node.tagName === 'main' || attr(node, 'role') === 'main', 1)[0] || body;
  const reading = select(main, node => ['h1', 'h2', 'p', 'address'].includes(node.tagName), 90);
  const heading = reading.find(item => ['h1', 'h2'].includes(item.tagName) &&
    !/^(?:home|about|welcome|menu|contact|visit)$/i.test(text(item)));
  const meta = name => attr(select(first, node => node.tagName === 'meta' &&
    (attr(node, 'property') === name || attr(node, 'name') === name), 1)[0], 'content');
  const descriptive = reading.slice(heading ? reading.indexOf(heading) + 1 : 0).find(item =>
    item.tagName === 'p' && text(item).length > 35 && !/cookie|privacy policy|all rights reserved|terms of service/i.test(text(item)));
  const description = plain(business.description, 350) || plain(meta('description'), 350) ||
    plain(meta('og:description'), 350) || (descriptive ? text(descriptive).slice(0, 350) : '');
  const pageTitle = text(select(first, item => item.tagName === 'title', 1)[0]).split(/\s+[–—|]\s+/)[0];
  const name = plain(business.name, 100) || plain(meta('og:site_name'), 100) ||
    pageTitle.slice(0, 100) || (heading ? text(heading).slice(0, 100) : '');
  const hourCandidates = new Set();
  const details = [];
  const menu = [];
  let uncertainPrices = 0;
  const collectHours = value => { const line = plain(value, 220); if (line) hourCandidates.add(line); };
  const locations = new Set(businesses.map(item => locationAddress(item).toLowerCase()).filter(Boolean));
  addLine(details, locationAddress(business));
  addLine(details, business.telephone);
  const domesticUsd = typeof business.address?.addressCountry === 'string' &&
    /^(?:US|USA|United States(?: of America)?)$/i.test(business.address.addressCountry);
  for (const hour of [business.openingHours].flat().slice(0, 10)) collectHours(hour);
  for (const entry of [business.openingHoursSpecification].flat().slice(0, 10)) {
    if (!entry || typeof entry.opens !== 'string' || typeof entry.closes !== 'string') continue;
    const day = [entry.dayOfWeek].flat().filter(value => typeof value === 'string').map(value => plain(value.split('/').at(-1), 30)).join(', ');
    if (day) collectHours(`${day} ${entry.opens}–${entry.closes}`);
  }
  function addMenu(rawName, rawPrice, currency, rawDetail = '') {
    const label = plain(rawName, 100);
    if (!label || menu.some(item => item.name.toLowerCase() === label.toLowerCase()) || menu.length >= 28) return;
    let price = '';
    const amount = typeof rawPrice === 'number' ? String(rawPrice) : plain(rawPrice, 24);
    if (currency === 'USD' && /^\d{1,5}(?:\.\d{1,2})?$/.test(amount)) price = `US$${Number(amount).toFixed(2)}`;
    else if (amount) uncertainPrices++;
    menu.push({ name: label, price, detail: plain(rawDetail, 180) });
  }
  for (const item of allSchemas.filter(item => hasType(item, 'MenuItem'))) {
    const offer = [item.offers].flat()[0] || {};
    addMenu(item.name, offer.price, offer.priceCurrency, item.description);
  }
  for (const page of nodes) {
    for (const item of select(page.root, node => ['p', 'li', 'tr', 'address', 'dd'].includes(node.tagName), 140)) {
      const line = text(item);
      if (item.tagName === 'address') addLine(details, line);
      if ([...line.matchAll(weekdayPattern)].some(match => scheduleKey(line.slice(match.index + match[0].length)))) collectHours(line);
      const priced = line.match(/^([^$€£\d][^$€£]{1,95}?)\s+(US\$|USD\s*|\$|€|£)\s*(\d{1,5}(?:\.\d{1,2})?)(?!\d)(?:\s*[–—:]\s*(.*))?$/i);
      if (priced) addMenu(priced[1].replace(/[·.\s]+$/, ''), priced[3], /^(?:us\$|usd)/i.test(priced[2]) ||
        (domesticUsd && priced[2] === '$') ? 'USD' : '', priced[4]);
    }
  }
  const pictures = new Map();
  const tree = structure(body, 0, { left: 220 }, pictures);
  const photoFirst = select(body, node => node.tagName === 'img', 4).length;
  const layout = photoFirst >= 3 ? 'market' : photoFirst ? 'counter' : 'editorial';
  const bodyStyle = attr(body, 'style');
  const background = color(bodyStyle.match(/(?:^|;)\s*background(?:-color)?\s*:\s*(#[a-f\d]{3,6})\s*(?:;|$)/i)?.[1] || '');
  const hours = reviewHours(hourCandidates);
  const visitNeedsReview = hours === null || locations.size > 1;
  return {
    source: initial.href, pages: documents.map(item => item.url.pathname), name,
    heading: heading ? text(heading) : '', description, details: visitNeedsReview ? [] : details,
    hours: visitNeedsReview ? [] : hours, visitNeedsReview, menu, uncertainPrices, layout,
    snapshot: { tree, color: color(meta('theme-color')), background },
    pictures,
  };
}

function rasterDimensions(bytes, type) {
  if (type === 'image/png' && bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
      bytes.toString('ascii', 12, 16) === 'IHDR') return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (type !== 'image/jpeg' || bytes[0] !== 255 || bytes[1] !== 216) return [];
  for (let offset = 2; offset + 9 <= bytes.length && bytes[offset] === 255;) {
    const marker = bytes[offset + 1];
    const length = bytes.readUInt16BE(offset + 2);
    if (length < 2 || offset + length + 2 > bytes.length) return [];
    if ([192, 193, 194].includes(marker)) return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
    offset += length + 2;
  }
  return [];
}

export async function capturePublicSite(source, signal, fetchPage = fetchPublicDocument) {
  const budget = AbortSignal.any([signal, AbortSignal.timeout(17_000)]);
  const initial = normalizePublicUrl(source);
  const landing = await fetchPage(initial.href, { signal: budget });
  const html = landing.bytes.toString('utf8');
  const related = new Map();
  for (const link of select(parse(html), node => node.tagName === 'a' && attr(node, 'href'), 160)) {
    const label = text(link).toLowerCase();
    try {
      const target = normalizePublicUrl(attr(link, 'href'), landing.url);
      const kind = /\bmenus?\b/.test(label) || /\/(?:menu|menus|food-menu)\/?$/i.test(target.pathname) ? 'menu'
        : /\b(?:visit|hours|locations?|contact)\b/.test(label) || /\/(?:visit|locations?|contact)\/?$/i.test(target.pathname) ? 'visit' : '';
      if (kind && !related.has(kind) && target.pathname !== landing.url.pathname && !target.search) related.set(kind, target.href);
    } catch { /* The capture stays on the submitted HTTPS host. */ }
  }
  const more = await Promise.allSettled([...related.values()].map(url => fetchPage(url, { signal: budget, base: landing.url })));
  budget.throwIfAborted();
  const sources = [{ url: landing.url, html }, ...more.filter(item => item.status === 'fulfilled')
    .map(item => ({ url: item.value.url, html: item.value.bytes.toString('utf8') }))];
  const { pictures, ...capture } = analyzeCapture(sources, landing.url);
  if (!capture.name && !capture.heading && !capture.menu.length) throw new CaptureError('empty');
  capture.snapshot.images = await Promise.all([...pictures.keys()].map(async url => {
    try {
      const picture = await fetchPage(url, { signal: budget, base: landing.url, accept: 'image/jpeg,image/png', max: 110_000 });
      const [width, height] = rasterDimensions(picture.bytes, picture.type);
      if (!width || !height || width > 1600 || height > 1600) return null;
      return `data:${picture.type};base64,${picture.bytes.toString('base64')}`;
    } catch { return null; }
  }));
  signal.throwIfAborted();
  return capture;
}
