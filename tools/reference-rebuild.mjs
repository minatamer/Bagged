import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { parse } from 'parse5';
import { discoverReferenceSite, referenceSourceAllowsStylesheet, resumeReferenceDiscovery, takeReferenceDiscoveryContinuation } from './reference-import-discovery.mjs';
import { CaptureError, fetchPublicDocument, normalizePublicUrl } from './public-capture.mjs';
import { prepareReferenceRenderPages, referenceRenderTargets, referenceSourceSnapshotBudget } from './reference-import-renderer.mjs';
import { prepareReferenceSourceSnapshots } from './reference-source-snapshot.mjs';
import { prepareReferenceInspiration } from './reference-inspiration.mjs';
import { analyzeReferenceScreenshots } from './reference-import-vision.mjs';

const ignored = new Set(['script', 'style', 'template', 'noscript', 'svg', 'iframe', 'object', 'form', 'input', 'button']);
const imageTypes = 'image/jpeg,image/png,image/webp';
const maxAttachment = 224_000;
const maxMediaBytes = 5_120_000;
const mediaLimit = 32;
const localMediaLimit = 128;
const localMediaPlanningBytes = 64_000;
const mediaMilliseconds = 25_000;
const reviewCheckpointBytes = 8 * 1024 * 1024;
const rebuildCheckpoints = new WeakMap();
const maxMediaEdge = 4096;
const maxMediaPixels = 8_000_000;
const maxMediaChunks = 4_096;
const maxPreviewBytes = 90 * 1024;
const collectionProduct = /\/collections\/[^/]+(?=\/products\/)/i;
const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');
const jpegFrames = new Set([0xc0, 0xc1, 0xc2]);
const attributes = (node, name) => node?.attrs?.find(entry => entry.name === name)?.value ?? '';
const bounded = (value, max) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const roleTag = /^(?:h[1-4]|p|img|figure)$/;
const leafTag = /^(?:h[1-6]|p|address|blockquote|dd|img|a)$/;
const renderUnavailable = 'One or more rendered views were unavailable. The draft uses public page structure.';
const mediaBudgetReached = 'The import media budget was reached. Add a replacement in WordPress.';
const productStockLabel = /(?:^|\s+[·|–—-]\s+)(?:sold[\s_-]*out|(?:in|out[\s_-]+of)[\s_-]*stock|variant sold out or unavailable|(?:stock[\s_-]*)?unavailable|pre[\s_-]*order|back[\s_-]*order)[.!]?$/iu;
const sourceCollectionCount = /^\d[\d,.]*\s+products?$/i;

function* nodes(root, omit = ignored, skipChildren = new Set()) {
  const pending = root ? [root] : [];
  for (let visited = 0; pending.length && visited < 18_000; visited++) {
    const node = pending.pop();
    if (omit.has(node.tagName) || node.attrs?.some(item => item.name === 'hidden')) continue;
    yield node;
    if (skipChildren.has(node)) continue;
    const children = node.childNodes ?? [];
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
}

function plain(node, max) {
  let text = '';
  for (const item of nodes(node)) {
    if (item.nodeName === '#text') text += ' ' + item.value;
    if (text.length > max * 4) break;
  }
  return bounded(text, max);
}

function sourceUrl(value, base) {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\\]/.test(value)) return null;
  try { return normalizePublicUrl(new URL(value, base).href); }
  catch { return null; }
}

function readScripts(root, matches) {
  return [...nodes(root, new Set())].filter(node => node.tagName === 'script' && matches(node)).slice(0, 12).flatMap(node => {
    try { return [JSON.parse(node.childNodes.map(child => child.value ?? '').join('').slice(0, 110_000))]; }
    catch { return []; }
  });
}

function schema(root) {
  const result = [];
  const queue = readScripts(root, node => attributes(node, 'type') === 'application/ld+json');
  for (let index = 0; index < queue.length && index < 700; index++) {
    const value = queue[index];
    if (!value || typeof value !== 'object') continue;
    if (value['@type']) result.push(value);
    for (const child of Object.values(value).slice(0, 45)) {
      if (child && typeof child === 'object') queue.push(child);
    }
  }
  return result;
}

function staticPngDimensions(bytes) {
  if (bytes.length < 45 || !bytes.subarray(0, 8).equals(pngSignature) || bytes.readUInt32BE(8) !== 13 ||
    bytes.toString('latin1', 12, 16) !== 'IHDR') return [];
  let hasImageData = false;
  let offset = 8;
  for (let chunks = 0; chunks < maxMediaChunks && offset + 12 <= bytes.length; chunks++) {
    const size = bytes.readUInt32BE(offset);
    const end = offset + 12 + size;
    if (end > bytes.length || crc32(bytes.subarray(offset + 4, end - 4)) !== bytes.readUInt32BE(end - 4)) return [];
    const chunk = bytes.toString('latin1', offset + 4, offset + 8);
    if (['acTL', 'fcTL', 'fdAT'].includes(chunk) || (chunk === 'IHDR' && offset !== 8)) return [];
    if (chunk === 'IDAT' && size) hasImageData = true;
    if (chunk === 'IEND') return size === 0 && hasImageData && end === bytes.length
      ? [bytes.readUInt32BE(16), bytes.readUInt32BE(20)] : [];
    offset = end;
  }
  return [];
}

function staticWebpDimensions(bytes) {
  if (bytes.length < 30 || bytes.toString('latin1', 0, 4) !== 'RIFF' ||
    bytes.readUInt32LE(4) !== bytes.length - 8 || bytes.toString('latin1', 8, 12) !== 'WEBP') return [];
  let canvas;
  let frame;
  let offset = 12;
  for (let chunks = 0; chunks < maxMediaChunks && offset + 8 <= bytes.length; chunks++) {
    const chunk = bytes.toString('latin1', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const data = offset + 8;
    const next = data + size + size % 2;
    if (next > bytes.length || chunk === 'ANIM' || chunk === 'ANMF') return [];
    if (chunk === 'VP8X') {
      if (offset !== 12 || size !== 10 || (bytes[data] & 0x02)) return [];
      canvas = [bytes.readUIntLE(data + 4, 3) + 1, bytes.readUIntLE(data + 7, 3) + 1];
    } else if (chunk === 'VP8L') {
      if (frame || size < 5 || bytes[data] !== 0x2f) return [];
      const packed = bytes.readUInt32LE(data + 1);
      frame = [(packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1];
    } else if (chunk === 'VP8 ') {
      if (frame || size < 10 || bytes.readUIntBE(data + 3, 3) !== 0x9d012a) return [];
      frame = [bytes.readUInt16LE(data + 6) & 0x3fff, bytes.readUInt16LE(data + 8) & 0x3fff];
    }
    offset = next;
  }
  if (offset !== bytes.length || !frame || (canvas && (canvas[0] !== frame[0] || canvas[1] !== frame[1]))) return [];
  return frame;
}

/** Check static raster structure and dimensions before the browser or WordPress receives the image. */
function mediaDimensions(bytes, mime) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 25) return [];
  if (mime === 'image/png') return staticPngDimensions(bytes);
  if (mime === 'image/webp') return staticWebpDimensions(bytes);
  if (mime === 'image/jpeg') {
    if (bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return [];
    for (let offset = 2; offset + 8 < bytes.length && bytes[offset] === 0xff;) {
      while (bytes[offset] === 0xff) offset++;
      if (offset + 8 >= bytes.length) break;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      const length = bytes.readUInt16BE(offset);
      if (length < 2 || offset + length > bytes.length) break;
      if (jpegFrames.has(marker) && length >= 8) return [bytes.readUInt16BE(offset + 5), bytes.readUInt16BE(offset + 3)];
      offset += length;
    }
    return [];
  }
  return [];
}

function money(offer, fallbackCurrency = '') {
  const code = String(offer?.priceCurrency ?? fallbackCurrency).toUpperCase();
  const currency = /^[A-Z]{3}$/.test(code) ? code : '';
  const price = String(offer?.price ?? offer?.lowPrice ?? '');
  return { currency, price: currency && /^\d{1,8}(?:\.\d{1,4})?$/.test(price) ? price : '' };
}

const schemaTypes = (entry, ...types) => [entry?.['@type']].flat().some(type => types.includes(String(type).split('/').at(-1)));
function variantId(offer, base) {
  const id = sourceUrl(offer?.url ?? offer?.['@id'], base)?.searchParams.get('variant') ?? '';
  return /^\d{1,24}$/.test(id) ? id : '';
}
const offersFor = value => [value?.offers].flat().filter(offer => offer && typeof offer === 'object');

function formatProductOption(label) {
  return label.split(/\s+\/\s+/).map(part => {
    if (/^(?:[sml]|x{1,4}[sl]|\d{1,2}x[sl])$/i.test(part)) return part.toUpperCase();
    return part.replace(/^(\d+(?:[.,]\d+)?)\s*(ml|cl|dl|l|kg|g|oz)$/i, (_, amount, unit) => `${amount} ${unit.toLowerCase()}`);
  }).join(' / ');
}

function productOptionName(value, productName) {
  const title = bounded(value, 140);
  const option = title.toLowerCase().startsWith(productName.toLowerCase() + ' - ')
    ? title.slice(productName.length + 3) : title;
  const label = bounded(option.replace(/\s+[-–—]\s+(?:sold out|unavailable|out of stock)$/i, ''), 120);
  return /^(?:default title|variant\s+\d+|\d{7,24}|sold out|unavailable|out of stock)$/i.test(label) ||
    label.toLowerCase() === productName.toLowerCase() ? '' : label;
}

function productFromSchema(root, route) {
  const entries = schema(root);
  const product = entries.find(entry => schemaTypes(entry, 'ProductGroup')) ?? entries.find(entry => schemaTypes(entry, 'Product'));
  const productName = bounded(product?.name, 140) || bounded(route.title, 140) || 'Product';
  const knownNames = new Map();
  for (const data of readScripts(root, node => attributes(node, 'type') === 'application/json' &&
    (['variant-radios', 'variant-selects'].includes(node.parentNode?.tagName) ||
      node.attrs.some(item => item.name === 'data-selected-variant') || /productjson|product-json/i.test(attributes(node, 'id'))))) {
    const records = Array.isArray(data) ? data : Array.isArray(data?.variants) ? data.variants : [data];
    for (const variant of records.slice(0, 32)) {
      const id = String(variant?.id);
      const label = productOptionName(variant?.public_title ?? variant?.title, productName);
      if (label && /^\d{1,24}$/.test(id) && !knownNames.has(id)) knownNames.set(id, label);
    }
  }
  for (const node of nodes(root, new Set(['script', 'style', 'template', 'noscript', 'svg', 'iframe', 'object']))) {
    const nativeOption = node.tagName === 'option' && attributes(node.parentNode, 'name') === 'id';
    const id = attributes(node, 'data-variant-id') || (nativeOption ? attributes(node, 'value') : '');
    if (!/^\d{1,24}$/.test(id) || knownNames.has(id)) continue;
    const label = productOptionName(attributes(node, 'data-variant-title') || attributes(node, 'aria-label') || plain(node, 140), productName);
    if (label) knownNames.set(id, label);
  }
  const offers = offersFor(product);
  const mainOffer = offers[0] || {};
  const nestedOffers = offers.flatMap(offer => schemaTypes(offer, 'AggregateOffer') ? offersFor(offer) : [offer]);
  const parentCurrency = money(mainOffer).currency;
  const explicitVariants = [product?.hasVariant].flat().filter(variant => variant && typeof variant === 'object');
  const candidates = explicitVariants.length ? explicitVariants.flatMap(variant => (offersFor(variant).length ? offersFor(variant) : [{}])
    .map(offer => ({ variant, offer })))
    : nestedOffers.filter(offer => variantId(offer, route.url) || offer?.itemOffered || offer?.name)
      .map(offer => ({ variant: offer.itemOffered, offer }));
  const variants = [];
  const variantKeys = new Set();
  let unnamedVariants = 0;
  for (const { variant, offer } of candidates.slice(0, 32)) {
    const id = variantId(offer, route.url) || variantId(variant, route.url);
    const name = formatProductOption(knownNames.get(id) || [variant?.size, variant?.color].map(value => bounded(value, 55)).filter(Boolean).join(' / ') ||
      productOptionName(variant?.name, productName) || productOptionName(offer.name, productName));
    if (!name) {
      if (candidates.length > 1) unnamedVariants++;
      continue;
    }
    const fields = money(offer, parentCurrency);
    const key = name.toLowerCase() + '\0' + fields.currency + '\0' + fields.price;
    if (variantKeys.has(key)) continue;
    variantKeys.add(key);
    variants.push({ name, ...fields });
  }
  const item = { name: productName, pageId: route.id, ...money(mainOffer), variants };
  const prices = (explicitVariants.length ? candidates.map(candidate => candidate.offer) : nestedOffers)
    .map(offer => money(offer, parentCurrency)).filter(offer => offer.price);
  if (prices.length && prices.every(offer => offer.currency === prices[0].currency)) {
    item.currency = prices[0].currency;
    const [minimum] = [...prices].sort((a, b) => Number(a.price) - Number(b.price));
    const range = prices.some(offer => Number(offer.price) !== Number(minimum.price));
    item.price = (range ? 'From ' : '') + minimum.price;
  } else if (prices.some(offer => offer.currency !== item.currency)) {
    item.price = '';
    item.currency = '';
  }
  if (schemaTypes(mainOffer, 'AggregateOffer') && mainOffer.lowPrice != null && item.price &&
    (mainOffer.highPrice == null || Number(mainOffer.highPrice) !== Number(mainOffer.lowPrice)) && !item.price.startsWith('From ')) {
    item.price = 'From ' + item.price;
  }
  if (typeof product?.description === 'string') {
    item.description = plain(parse(product.description.slice(0, 8_000)), 1_350);
  }
  const images = [product?.image].flat().map(value => typeof value === 'string' ? value : value?.contentUrl || value?.url).filter(Boolean);
  return { item, images, unnamedVariants, truncatedVariants: candidates.length > 32 };
}

function imageCandidates(img, targetWidth = 1000) {
  if (!img) return [];
  const picture = img.parentNode?.tagName === 'picture' ? img.parentNode.childNodes.filter(node => node.tagName === 'source') : [];
  const sizes = [img, ...picture].flatMap(node =>
    [attributes(node, 'srcset'), attributes(node, 'data-srcset')].flatMap(value => value ? value.split(',').flatMap(entry => {
      const match = /^(\S+)\s+(\d+(?:\.\d+)?)([wx])$/.exec(entry.trim());
      if (!match) return [];
      const width = Number(match[2]) * (match[3] === 'x' ? slotDimension(attributes(img, 'width'), 640) : 1);
      return width >= 16 && width <= maxMediaEdge ? [{ url: match[1], width }] : [];
    }) : []));
  const ranked = [...sizes].sort((a, b) => Math.abs(a.width - targetWidth) - Math.abs(b.width - targetWidth));
  const fallback = sizes.filter(size => size.width < targetWidth * 0.9).sort((a, b) => b.width - a.width);
  return [...new Set([ranked[0]?.url, ...fallback.slice(0, 3).map(size => size.url), attributes(img, 'data-src'),
    attributes(img, 'src'), ranked[1]?.url].filter(Boolean))];
}

function slotDimension(value, fallback) {
  return /^\d{1,5}$/.test(value) && Number(value) > 0 ? Math.min(2400, Number(value)) : fallback;
}

function siteIdentity(root, route, image) {
  const document = [...nodes(root)];
  const metadata = new Map();
  for (const node of document.filter(item => item.tagName === 'meta')) {
    const key = (attributes(node, 'property') || attributes(node, 'name')).toLowerCase();
    if (!metadata.has(key)) metadata.set(key, attributes(node, 'content'));
  }
  const schemaEntries = schema(root);
  const org = schemaEntries.find(item => schemaTypes(item, 'Organization', 'LocalBusiness', 'Restaurant', 'CafeOrCoffeeShop', 'Bakery'));
  const website = schemaEntries.find(item => schemaTypes(item, 'WebSite'));
  const header = document.find(node => node.tagName === 'header' || attributes(node, 'role') === 'banner');
  const brandPattern = /(?:^|[\s_-])(?:logo|wordmark|site-branding|header__heading)(?:$|[\s_-])/i;
  const headerNodes = [...nodes(header, new Set([...ignored].filter(tag => tag !== 'svg')))];
  const logo = headerNodes.find(node => ['img', 'svg'].includes(node.tagName) &&
    [node, node.parentNode, node.parentNode?.parentNode].some(ancestor =>
      brandPattern.test(`${attributes(ancestor, 'class')} ${attributes(ancestor, 'id')} ${attributes(ancestor, 'data-role')}`)));
  const logoAlt = attributes(logo, 'alt') || attributes(logo, 'aria-label');
  const brandLabel = headerNodes.find(node => /(?:^|\s)(?:site-title|site-name|site-branding__title)(?:\s|$)/i.test(attributes(node, 'class')));
  const title = [metadata.get('og:site_name'), website?.name, org?.name, metadata.get('application-name'),
    brandLabel && plain(brandLabel, 120), !/^(?:company|header|site|store)?\s*logo$/i.test(logoAlt) && logoAlt]
    .map(value => bounded(value, 120)).find(Boolean);
  const subtitle = headerNodes.find(node => /(?:^|\s)(?:site-description|site-tagline|tagline)(?:\s|$)/i.test(attributes(node, 'class')));
  const tagline = [metadata.get('tagline'), website?.slogan, org?.slogan, subtitle && plain(subtitle, 180)]
    .map(value => bounded(value, 180)).find(Boolean);
  const schemaLogo = org?.logo || website?.logo;
  const logoUrl = typeof schemaLogo === 'string' ? schemaLogo : schemaLogo?.contentUrl || schemaLogo?.url;
  const logoDimensions = (attributes(logo, 'viewBox') || attributes(logo, 'viewbox')).trim().split(/[\s,]+/);
  const width = slotDimension(attributes(logo, 'width') || String(schemaLogo?.width ?? logoDimensions[2] ?? ''), 240);
  const height = slotDimension(attributes(logo, 'height') || String(schemaLogo?.height ?? logoDimensions[3] ?? ''), 80);
  const preparedLogo = logo || logoUrl ? image([...imageCandidates(logo), logoUrl].filter(Boolean), title || bounded(logoAlt, 160) || 'Header logo',
    width, height, route.finalUrl || route.url) : undefined;
  return title || tagline || preparedLogo ? { ...(title && { title }), ...(tagline && { tagline }), ...(preparedLogo && { logo: preparedLogo }) } : undefined;
}

function layoutCue(node) {
  const markup = `${attributes(node, 'class')} ${attributes(node, 'data-layout')} ${attributes(node, 'data-section-type')}`;
  if (attributes(node, 'aria-roledescription') === 'slide' || /(?:^|\s)(?:slideshow__slide|hero|hero-banner|image-banner|banner)(?:\s|$)/i.test(markup)) return 'hero';
  if (/(?:^|\s)(?:image-with-text|split|split-section|media-with-text)(?:\s|$)/i.test(markup)) return 'split';
  if (/(?:^|\s)(?:gallery|image-gallery|media-gallery|photo-gallery)(?:\s|$)/i.test(markup)) return 'gallery';
  if (/(?:^|\s)(?:card-grid|multicolumn-list|feature-grid|features-grid|persona-grid)(?:\s|$)/i.test(markup) || attributes(node, 'data-layout') === 'grid') return 'grid';
  return '';
}

/** Resolve a small set of observable layout cues to IDs and enums. Raw classes and styles stay in the parser. */
function sourceLayout(main, pageId) {
  const descriptors = [];
  const sectionIds = new Map();
  const hints = new Map();
  const layouts = new Map();
  const regions = new Map();
  const cues = new Map();
  for (const node of nodes(main)) {
    if (roleTag.test(node.tagName) && descriptors.length < 20) {
      const id = `${pageId}-s${descriptors.length}`;
      sectionIds.set(node, id);
      const type = node.tagName;
      const media = type === 'img' || type === 'figure';
      descriptors.push({ id, role: media ? 'media' : type === 'h1' ? 'hero' : 'prose', ...(type === 'img' && {
        width: slotDimension(attributes(node, 'width'), 1200), height: slotDimension(attributes(node, 'height'), 800),
      }) });
    }
    if (!leafTag.test(node.tagName)) continue;
    for (let ancestor = node.parentNode, child = node, depth = 0; ancestor && depth < 9; child = ancestor, ancestor = ancestor.parentNode, depth++) {
      if (!cues.has(ancestor)) cues.set(ancestor, layoutCue(ancestor));
      const pattern = cues.get(ancestor);
      if (!pattern || pattern === 'gallery' && node.tagName !== 'img') continue;
      if (!regions.has(ancestor)) regions.set(ancestor, { id: `${pageId}-r${regions.size}`, pattern, entries: [], cards: new Map() });
      const region = regions.get(ancestor);
      if (pattern === 'grid' && !region.cards.has(child)) region.cards.set(child, `${region.id}-c${region.cards.size}`);
      region.entries.push({ node, cardId: region.cards.get(child) });
      break;
    }
  }
  for (const region of regions.values()) {
    const photos = region.entries.filter(({ node }) => node.tagName === 'img').length;
    let { pattern } = region;
    if (pattern === 'grid' && region.cards.size < 2 || pattern === 'gallery' && photos < 2) continue;
    if (pattern === 'hero' && photos === 1 && region.entries.length >= 2) pattern = 'split';
    if (pattern === 'split' && photos !== 1) continue;
    for (const { node, cardId } of region.entries) {
      const choice = { groupId: region.id, pattern, ...(cardId && { cardId }) };
      hints.set(node, choice);
      if (sectionIds.has(node)) layouts.set(sectionIds.get(node), choice);
      const figure = node.parentNode?.tagName === 'picture' ? node.parentNode.parentNode : node.parentNode;
      if (node.tagName === 'img' && figure?.tagName === 'figure' && sectionIds.has(figure)) layouts.set(sectionIds.get(figure), choice);
    }
  }
  return { descriptors, sectionIds, hints, layouts };
}

function documentPath(url) {
  const path = url.pathname.replace(collectionProduct, '').replace(/\/+$/, '') || '/';
  const query = new URLSearchParams([...url.searchParams].filter(([key]) => ['p', 'page', 'paged', 'page_id'].includes(key)));
  query.sort();
  return path + (query.size ? '?' + query : '');
}

function visiblePrice(card) {
  const priceNode = [...nodes(card)].find(node => /(?:^|\s)price--on-sale(?:\s|$)/.test(attributes(node, 'class')));
  const sale = priceNode && [...nodes(priceNode)].find(node => /(?:^|\s)price-item--sale(?:\s|$)/.test(attributes(node, 'class')));
  const regular = [...nodes(card)].find(node => /(?:^|\s)price-item--regular(?:\s|$)/.test(attributes(node, 'class')));
  const text = plain(sale || regular || card, 500);
  const match = /\b((?:From\s+)?(?:LE\s+)?\d[\d,.]*\s+([A-Z]{3}))\b/.exec(text);
  return match ? { price: match[1], currency: match[2] } : null;
}

function catalogContainer(anchor) {
  let card = anchor;
  for (let level = 0; level < 6 && card?.parentNode; level++) {
    if (/(?:^|\s)(?:card-wrapper|product-card|product-item|grid__item)(?:\s|$)/.test(attributes(card, 'class'))) return card;
    if (['ul', 'ol', 'main'].includes(card.parentNode.tagName)) break;
    card = card.parentNode;
  }
  return null;
}

function catalogCard(card, anchor, route, product, makeImage, reviewIssues, local) {
  const heading = [...nodes(card)].find(node => /^h[2-6]$/.test(node.tagName));
  const title = bounded((plain(heading, 160) || plain(anchor, 160) || attributes(anchor, 'aria-label') || attributes(anchor, 'title'))
    .replace(/\s+sold out$/i, ''), 140);
  const visible = visiblePrice(card);
  const item = { ...(product ?? { name: title || bounded(route?.title, 140) || 'Product', price: '', currency: '', variants: [] }) };
  if (visible) {
    const amount = price => Number(price.match(/[\d.,]+/)?.[0]?.replaceAll(',', ''));
    if (item.price && (item.currency !== visible.currency || amount(item.price) !== amount(visible.price))) {
      reviewIssues.push({ pageId: route?.id, reason: 'The public catalog and product detail display different prices.', visiblePrice: visible.price, structuredPrice: item.price });
    }
    Object.assign(item, visible);
  }
  for (const img of nodes(card)) {
    if (img.tagName !== 'img') continue;
    const photo = makeImage(imageCandidates(img, 720), bounded(attributes(img, 'alt'), 160) || item.name,
      slotDimension(attributes(img, 'width'), 800), slotDimension(attributes(img, 'height'), 800),
      local ? imageCandidates(img, 480) : undefined);
    if (photo.mediaId) {
      item.image = photo;
      break;
    }
    item.image ??= photo;
  }
  if (!item.image) item.image = makeImage([], item.name, 800, 800);
  return item;
}

function pageCatalog(main, route, sourceOrigin, byUrl, products, makeImage, reviewIssues, local) {
  const groups = new Map();
  const cardGroups = new Map();
  const linkedProducts = new Map();
  const collectionProducts = route.kind === 'collection' ? new Set() : null;
  if (route.kind === 'product') return { groups, cardGroups };
  for (const node of nodes(main)) {
    if (node.tagName !== 'a') continue;
    const target = sourceUrl(attributes(node, 'href'), route.finalUrl || route.url);
    if (target?.origin !== sourceOrigin || !/\/products?\//i.test(target.pathname)) continue;
    const card = catalogContainer(node);
    if (!card && route.kind !== 'collection') continue;
    const surrounding = card?.parentNode?.tagName === 'li' ? card.parentNode.parentNode : card?.parentNode;
    const group = surrounding ?? main;
    if (card) cardGroups.set(card, group);
    const path = documentPath(target);
    const destination = byUrl.get(path);
    const key = destination?.id ?? path;
    const seen = collectionProducts ?? linkedProducts.get(group) ?? new Set();
    if (seen.has(key)) continue;
    if (!groups.has(group)) {
      groups.set(group, []);
      linkedProducts.set(group, seen);
    }
    seen.add(key);
    const product = products.get(destination?.id);
    const item = catalogCard(card ?? node.parentNode, node, destination, product?.item, makeImage, reviewIssues, local);
    if (!destination || destination.status !== 'fetched') reviewIssues.push({
      pageId: route.id, label: item.name, reason: 'The catalog card was recovered from the page, but its product detail could not be read.',
    });
    groups.get(group).push(item);
  }
  return { groups, cardGroups };
}

function migrateNavigation(entries, routes, reviewIssues, remaining, depth = 0) {
  const firstCollection = [...routes.values()].find(route => route.kind === 'collection');
  const result = [];
  for (const entry of entries) {
    const name = bounded(entry.label, 120);
    if (!name) continue;
    if (depth > 3 || result.length >= 60 || remaining.value <= 0) {
      reviewIssues.push({ label: name, reason: 'This navigation entry exceeds the supported menu depth or size.' });
      continue;
    }
    remaining.value--;
    const children = entry.children?.length ? migrateNavigation(entry.children, routes, reviewIssues, remaining, depth + 1) : [];
    const item = routes.get(entry.routeId);
    if (item) result.push({ label: name, pageId: item.id, children });
    else if (children.length) result.push({ label: name, children });
    else if (firstCollection && /cart|account|wish.?list/i.test(`${entry.kind} ${name}`)) {
      if (!result.some(link => link.label === 'Browse catalog')) result.push({ label: 'Browse catalog', pageId: firstCollection.id });
      reviewIssues.push({ label: name, reason: 'This storefront control was adapted to an editable catalog link.' });
    } else {
      reviewIssues.push({ label: name, reason: 'Review this navigation destination before linking it in WordPress.' });
    }
  }
  return result;
}

function referenceMenuLabels(navigation, routes) {
  const labels = new Map();
  function collect(entries) {
    for (const entry of entries) {
      const id = routes.get(entry.routeId)?.id;
      if (id && entry.label && !labels.has(id)) labels.set(id, entry.label);
      collect(entry.children ?? []);
    }
  }
  collect(navigation.header);
  collect(navigation.footer);
  return labels;
}

function referenceDraftTitle(route, identity, menuLabel, productName) {
  const clean = value => bounded(value, 160).replace(/^[\u200b\u200e\u200f\u2060\ufeff]+/u, '').trim();
  const brand = clean(identity?.title);
  const label = clean(menuLabel);
  const raw = clean(productName || route.title);
  const separator = [...raw.matchAll(/\s+[|–—-]\s+/gu)].at(-1);
  const hasBrandSuffix = brand && separator && raw.slice(separator.index + separator[0].length).toLowerCase() === brand.toLowerCase();
  const title = (hasBrandSuffix ? raw.slice(0, separator.index) : raw).replace(/^collection:\s*/i, '').trim();
  if (route.kind === 'home' && brand) return brand;
  if (route.kind === 'collection' && label) return label;
  if (/^(?:news|blog|page|untitled)$/i.test(title) && /^(?:visit|locations|find us|stores)$/i.test(label)) {
    return label[0].toUpperCase() + label.slice(1).toLowerCase();
  }
  return title || label || 'Imported page';
}

function referenceFormPurpose(form) {
  const fields = [...nodes(form, new Set(['script', 'style', 'template', 'noscript']))].filter(node =>
    node.tagName === 'textarea' || node.tagName === 'input' && !/^(?:hidden|submit|reset|button)$/i.test(attributes(node, 'type')));
  if (!fields.length) return '';
  const label = ['id', 'class', 'action', 'aria-label'].map(name => attributes(form, name)).join(' ');
  if (fields.some(field => attributes(field, 'type') === 'file')) return 'application';
  if (/newsletter|subscribe|contactfooter/i.test(label)) return 'newsletter';
  if (fields.some(field => field.tagName === 'textarea') && (/contact|enquiry|inquiry/i.test(label) ||
      fields.some(field => attributes(field, 'type') === 'email'))) return 'contact';
  return '';
}

const referenceForms = {
  contact: { label: 'Contact form', text: 'Add a contact form in WordPress to receive messages from this page.' },
  application: { label: 'Application form', text: 'Add an application form in WordPress to receive applications from this page.' },
  newsletter: { label: 'Newsletter signup', text: 'Connect a newsletter signup in WordPress to collect email addresses.' },
};

function noteReferenceForms(root, main, pageId, reviewIssues) {
  const sections = [];
  const noted = new Set();
  for (const form of nodes(root, new Set(['script', 'style', 'template', 'noscript']))) {
    if (form.tagName !== 'form') continue;
    const kind = referenceFormPurpose(form);
    if (!kind) continue;
    let ancestor = form.parentNode;
    while (ancestor && ancestor !== main) ancestor = ancestor.parentNode;
    const inContent = ancestor === main;
    const key = `${kind}:${inContent}`;
    if (noted.has(key)) continue;
    noted.add(key);
    const { label, text } = referenceForms[kind];
    reviewIssues.push({ ...(inContent && { pageId }), label, reason: text });
    if (inContent) sections.push({ type: 'text', text });
  }
  return sections;
}

/** Annotate compatible adjacent leaf blocks without moving content or trusting model-supplied markup. */
export function applyReferenceLayout(sections, choices = []) {
  const suggestions = new Map(choices.filter(choice => choice.evidenceId).map(choice => [choice.sectionId, choice.pattern]));
  const result = [];
  for (let index = 0; index < sections.length;) {
    const section = sections[index];
    const captured = section.sourceLayout;
    if (captured) {
      const run = [];
      for (let next = index; sections[next]?.sourceLayout?.groupId === captured.groupId; next++) run.push(sections[next]);
      const grouped = sourceLayoutBlocks(run, captured);
      result.push(...grouped);
      index += run.length;
      continue;
    }
    const ahead = sections.slice(index, index + 5);
    const pattern = suggestions.get(section.sectionId) ??
      (section.type === 'image' && ahead[1]?.type === 'heading' ? suggestions.get(ahead[1].sectionId) : undefined);
    const nextSourceGroup = ahead.findIndex(item => item.sourceLayout);
    if (nextSourceGroup !== -1) ahead.length = nextSourceGroup;
    let count = 0;
    if (pattern === 'gallery' && section.type === 'image') {
      count = ahead.findIndex(item => item.type !== 'image');
      if (count === -1) count = ahead.length;
      if (count < 2) count = 0;
    } else if (pattern === 'split' && section.type === 'image' && ahead[1]?.type === 'heading') {
      count = 2;
      while (ahead[count]?.type === 'text') count++;
      if (ahead[count]?.type === 'link') count++;
    } else if (pattern === 'split' && ['heading', 'text'].includes(section.type)) {
      const photo = ahead.findIndex(item => item.type === 'image');
      if (photo > 0 && ahead.slice(1, photo).every((item, position) =>
        item.type === 'text' || (item.type === 'link' && position === photo - 2))) count = photo + 1;
    } else if (pattern === 'hero' && section.type === 'heading') {
      count = ahead[1]?.type === 'text' ? 2 : 1;
    }
    const end = index + Math.max(1, count);
    for (; index < end; index++) {
      result.push(referenceLeaf(sections[index], count ? { layout: pattern, layoutGroup: section.sectionId } : {}));
    }
  }
  return result;
}

function referenceLeaf({ sectionId, sourceLayout, ...leaf }, attributes = {}) {
  return { ...leaf, ...attributes };
}

function sourceLayoutBlocks(run, { pattern, groupId }) {
  if (pattern === 'grid') {
    const cards = new Map();
    for (const item of run) {
      const id = item.sourceLayout.cardId;
      if (!cards.has(id)) cards.set(id, []);
      cards.get(id).push(item);
    }
    if (cards.size < 2 || cards.size > 4 || [...cards.values()].some(items => items.length > 5 ||
      !items.some(item => item.type === 'image' || item.type === 'heading'))) return run.map(item => referenceLeaf(item));
    return run.map(item => referenceLeaf(item, { layout: pattern, layoutGroup: groupId, layoutCard: item.sourceLayout.cardId }));
  }
  if (pattern === 'gallery' && run.length >= 2) {
    return run.map((item, index) => {
      const row = Math.floor(index / 12);
      return referenceLeaf(item, { layout: pattern, layoutGroup: `${groupId}-${row}` });
    });
  }
  const photos = run.filter(item => item.type === 'image');
  const split = pattern === 'split' && run.length >= 2 && run.length <= 5 && photos.length === 1 &&
    [run[0], run.at(-1)].includes(photos[0]);
  const hero = pattern === 'hero' && run.length <= 5 && !photos.length && run[0].type === 'heading';
  return run.map(item => referenceLeaf(item, split || hero ? { layout: pattern, layoutGroup: groupId } : {}));
}

const discoveryProgress = report => progress => report({ stage: 'discover', completed: progress.completed, total: progress.discovered,
  detail: `${progress.discovered} discovered · ${progress.fetched} read · ${progress.failed} unavailable` });

function prioritizeLocalMedia(pages, identity, candidates) {
  const pending = new Map(candidates.map(asset => [asset.id, asset]));
  const ordered = [];
  const take = id => {
    const asset = pending.get(id);
    if (!asset) return;
    ordered.push(asset);
    pending.delete(id);
  };
  const coverage = pages.map(page => [...new Set([
    ...page.sections.flatMap(section => section.type === 'image' && section.mediaId ? [section.mediaId] : []),
    ...page.sections.flatMap(section => section.type === 'products' ? section.items.map(item => item.image?.mediaId).filter(Boolean) : []),
  ])]);
  take(identity?.logo?.mediaId);
  for (const [lead] of coverage) take(lead);
  const leadIds = new Set(ordered.map(asset => asset.id));
  const slots = Math.max(0, ...coverage.map(images => images.length));
  for (let index = 1; index < slots && pending.size; index++) {
    for (const images of coverage) take(images[index]);
  }
  return { ordered: [...ordered, ...pending.values()], leadIds };
}

export async function prepareReferenceRebuild(source, { purpose, signal = new AbortController().signal, report = () => {}, fetchPage = fetchPublicDocument,
  render, provider, env = process.env, local = false, onContinuation } = {}) {
  if (!['migration', 'inspiration'].includes(purpose)) throw new TypeError('intent');
  const inventory = await discoverReferenceSite(source, { signal, fetchPage, onProgress: discoveryProgress(report),
    continueAtPageLimit: typeof onContinuation === 'function' });
  const review = await buildReferenceReview(inventory, { purpose, signal, report, fetchPage, render, provider, env, local });
  if (inventory.continuation?.status === 'available') continueReview(inventory, review, onContinuation);
  return review;
}

function continueReview(inventory, review, onContinuation) {
  const capability = takeReferenceDiscoveryContinuation(inventory);
  const { expiresAt, remaining } = inventory.continuation;
  const inspirationTitles = review.purpose === 'inspiration' ? review.pages.map(({ id, title }) => [id, title]) : [];
  const prior = { purpose: review.purpose,
    layout: { source: review.layoutSource, reason: review.layoutReason, pages: structuredClone(review.layoutPlan ?? []) },
    totals: { ...review.evidenceSummary }, unavailable: review.reviewIssues.some(issue => issue.reason === renderUnavailable),
    assets: review.assets.map(asset => ({ ...asset })), inspirationTitles: new Map(inspirationTitles) };
  const bytes = review.assets.reduce((total, asset) => total + Buffer.byteLength(JSON.stringify(asset)),
    Buffer.byteLength(JSON.stringify(prior.layout)) + Buffer.byteLength(JSON.stringify(inspirationTitles)));
  if (!capability || Date.now() >= expiresAt || bytes > reviewCheckpointBytes) {
    review.continuation = { status: 'unavailable', remaining, reason: bytes > reviewCheckpointBytes ? 'review-checkpoint-limit' : 'checkpoint-expired' };
    return;
  }
  rebuildCheckpoints.set(capability, prior);
  const expiring = new WeakRef(capability);
  setTimeout(() => {
    const token = expiring.deref();
    if (token) rebuildCheckpoints.delete(token);
  }, Math.max(0, expiresAt - Date.now())).unref();
  onContinuation({ capability, expiresAt });
}

/** Only the in-process capability issued to the caller can continue the original review and spend its remaining budget. */
export async function resumeReferenceRebuild(capability, { signal = new AbortController().signal, report = () => {},
  fetchPage = fetchPublicDocument } = {}) {
  signal.throwIfAborted();
  const previous = rebuildCheckpoints.get(capability);
  if (!previous) throw new CaptureError('continuation-unavailable');
  rebuildCheckpoints.delete(capability);
  const inventory = await resumeReferenceDiscovery(capability, { signal, fetchPage, onProgress: discoveryProgress(report) });
  return buildReferenceReview(inventory, { purpose: previous.purpose, signal, report, fetchPage, previous });
}

async function captureLayouts({ inventory, fetched, cssRoles, layoutByPage, fetchPage, signal, report, render, provider, env, local }) {
  const screenshots = [];
  let unavailable = false;
  let requestedPages = 0;
  let sourcePagesWithOmittedStyles = 0;
  const sourceViews = new Set();
  report({ stage: 'capture', detail: render ? 'Preparing the public page layout for desktop and phone capture.'
    : 'Reading page structure from the public HTML.' });
  if (render) {
    const targets = referenceRenderTargets(fetched);
    const preparedPages = prepareReferenceRenderPages(targets, { rolesByPage: cssRoles, layoutByPage });
    const expectedPages = new Set(targets.map(route => route.id));
    requestedPages = expectedPages.size;
    let sourceSnapshots;
    try {
      sourceSnapshots = await prepareReferenceSourceSnapshots(targets, { fetchPage, signal, rolesByPage: cssRoles,
        totalSnapshotBytes: referenceSourceSnapshotBudget(preparedPages),
        allowStylesheet: url => referenceSourceAllowsStylesheet(inventory, url) });
      sourcePagesWithOmittedStyles = [...sourceSnapshots.values()].filter(snapshot => snapshot.omittedStylesheets > 0).length;
    } catch {
      signal.throwIfAborted();
    }
    const fullViews = new Set();
    const imageKeys = new Set();
    try {
      const images = await render(targets, signal, report, { rolesByPage: cssRoles, layoutByPage, preparedPages, sourceSnapshots });
      for (const shot of Array.isArray(images) ? images.slice(0, 12) : []) {
        if (!expectedPages.has(shot?.pageId) || !['desktop', 'phone'].includes(shot.viewport) || shot.mime !== 'image/jpeg' ||
            !(shot.bytes instanceof Uint8Array) || shot.bytes.byteLength > 1024 * 1024 ||
            shot.sectionId != null && !cssRoles.get(shot.pageId)?.some(role => role.id === shot.sectionId)) continue;
        const key = `${shot.pageId}:${shot.viewport}`;
        const imageKey = `${key}:${shot.sectionId ?? ''}`;
        const [width, height] = mediaDimensions(Buffer.from(shot.bytes), shot.mime);
        if (!width || !height || width > 2560 || height > 2560 || width * height > 3_000_000 || imageKeys.has(imageKey)) continue;
        imageKeys.add(imageKey);
        const source = shot.source === 'sanitized-source' && sourceSnapshots?.has(shot.pageId)
          ? shot.source : 'static-reconstruction';
        if (shot.sectionId == null) {
          fullViews.add(key);
          if (source === 'sanitized-source') sourceViews.add(key);
        }
        screenshots.push({ ...shot, source });
      }
      unavailable = fullViews.size < expectedPages.size * 2;
    } catch {
      signal.throwIfAborted();
      unavailable = true;
    }
  }
  const viewable = screenshots.filter(shot => shot.bytes.byteLength <= maxPreviewBytes);
  const preview = viewable.find(shot => shot.source === 'sanitized-source') ?? viewable[0];
  if (preview) report({ stage: 'capture', detail: preview.source === 'sanitized-source' ? 'A source layout is ready to inspect.'
    : 'A reconstructed view is ready to inspect.', preview: {
    title: bounded(fetched.find(route => route.id === preview.pageId)?.title, 120) || 'Source page',
    viewport: preview.viewport, source: preview.source, mime: preview.mime, data: Buffer.from(preview.bytes).toString('base64'),
  } });
  report({ stage: 'layout', detail: screenshots.length ? 'Mapping rendered sections to editable layouts.' : 'Using editable layouts based on page content.' });
  const visionPages = fetched.filter(route => screenshots.some(shot => shot.pageId === route.id)).slice(0, 15);
  const layout = await analyzeReferenceScreenshots({ provider, local, env, signal, screenshots,
    pages: (visionPages.length ? visionPages : fetched.slice(0, 15)).map(route => ({ id: route.id, sections: cssRoles.get(route.id) })) });
  const responsiveSourcePages = fetched.filter(route => sourceViews.has(`${route.id}:desktop`) && sourceViews.has(`${route.id}:phone`)).length;
  return { layout, unavailable, totals: { requestedPages, responsiveSourcePages, sourcePagesWithOmittedStyles, sourceFullViews: sourceViews.size,
    renderedPages: new Set(screenshots.map(shot => shot.pageId)).size, renderedViews: screenshots.length } };
}

async function buildReferenceReview(inventory, { purpose, signal, report, fetchPage, render, provider, env, local, previous }) {
  const fetched = inventory.routes.filter(route => route.status === 'fetched' && route.html);
  const mediaBudget = previous?.totals.mediaBudget ?? (local ? localMediaLimit : mediaLimit);
  const localMedia = mediaBudget > mediaLimit;
  const previewRoutes = inventory.routes.map(({ id, title, url, status, reason, kind, finalUrl, redirectedTo, retried }) =>
    ({ id, title, url, status, reason, kind, finalUrl, redirectedTo, ...(retried && { retried }) }));
  const routeCounts = Object.create(null);
  for (const route of previewRoutes) routeCounts[route.status] = (routeCounts[route.status] ?? 0) + 1;
  const evidenceSummary = { discovered: previewRoutes.length, routeCounts, renderedPages: 0, renderedViews: 0,
    requestedPages: 0, responsiveSourcePages: 0, sourcePagesWithOmittedStyles: 0, sourceFullViews: 0,
    mediaRecovered: 0, mediaAttempted: 0, mediaCandidates: 0, mediaBudget };
  const evidence = { source: inventory.source, routes: previewRoutes, sitemapStatus: inventory.sitemapStatus,
    ...(inventory.robotsFailure && { robotsFailure: inventory.robotsFailure }),
    purpose, ...(inventory.continuation && { continuation: inventory.continuation }),
    truncated: inventory.truncated, navigationEvidence: inventory.navigation, externalLinks: inventory.externalLinks, evidenceSummary };
  const reviewIssues = [];
  if (!fetched.length) return { ...evidence, pages: [], navigation: { header: [], footer: [] }, assets: [], reviewIssues };

  const roots = new Map(fetched.map(route => [route.id, parse(route.html)]));
  const mains = new Map(fetched.map(route => [route.id, [...nodes(roots.get(route.id))].find(node => node.tagName === 'main' ||
    attributes(node, 'role') === 'main') ?? roots.get(route.id)]));
  const structures = new Map(fetched.map(route => [route.id, sourceLayout(mains.get(route.id), route.id)]));
  const cssRoles = new Map([...structures].map(([id, structure]) => [id, structure.descriptors]));
  const layoutByPage = new Map([...structures].map(([id, structure]) => [id, structure.layouts]));
  if (previous) report({ stage: 'layout', detail: 'Using the reviewed layouts and arranging sections for the added pages.' });
  const visual = previous ?? await captureLayouts({ inventory, fetched, cssRoles, layoutByPage, fetchPage, signal, report, render, provider, env, local });
  const vision = visual.layout;
  evidenceSummary.renderedPages = visual.totals.renderedPages;
  evidenceSummary.renderedViews = visual.totals.renderedViews;
  evidenceSummary.requestedPages = visual.totals.requestedPages;
  evidenceSummary.responsiveSourcePages = visual.totals.responsiveSourcePages;
  evidenceSummary.sourcePagesWithOmittedStyles = visual.totals.sourcePagesWithOmittedStyles;
  evidenceSummary.sourceFullViews = visual.totals.sourceFullViews;
  if (visual.unavailable) reviewIssues.push({ reason: renderUnavailable });
  const choices = new Map(vision.pages.map(page => [page.pageId, page.sections]));
  const visionEvidence = { layoutSource: vision.source, layoutReason: vision.reason, layoutPlan: vision.pages };

  const sourceOrigin = new URL(inventory.source).origin;
  const routes = new Map(fetched.map(route => [route.id, route]));
  const byUrl = new Map();
  for (const route of inventory.routes) {
    const destination = routes.get(route.redirectedTo) ?? route;
    if (destination !== route) routes.set(route.id, destination);
    if (route.status !== 'skipped') byUrl.set(documentPath(new URL(route.url)), destination);
    if (route.finalUrl) byUrl.set(documentPath(new URL(route.finalUrl)), destination);
  }
  const resolveSiteLink = target => target?.origin === sourceOrigin ? byUrl.get(documentPath(target)) : undefined;
  if (purpose === 'inspiration') {
    const plan = prepareReferenceInspiration({
      fetched, routes: inventory.routes, navigation: inventory.navigation, mains, structures, choices, applyLayout: applyReferenceLayout,
      previousTitles: previous?.inspirationTitles,
      linkTarget(node, route) {
        const match = resolveSiteLink(sourceUrl(attributes(node, 'href'), route.finalUrl || route.url));
        return match?.status === 'fetched' && match.id !== route.id ? match.id : null;
      },
    });
    report({ stage: 'media', detail: 'Preparing image slots for your own photos.' });
    return { ...evidence, ...plan, assets: [], reviewIssues: [...reviewIssues, ...plan.reviewIssues].slice(0, 200), ...visionEvidence };
  }

  const allowedMedia = url => url.origin === sourceOrigin
    ? /\.(?:png|jpe?g|webp)$/i.test(url.pathname) || /^\/cdn\/shop\//.test(url.pathname)
    : url.origin === 'https://cdn.shopify.com' && /^\/s\/files\//.test(url.pathname);
  const assets = new Map();
  const retainedAssets = new Map(previous?.assets.map(asset => [asset.id, asset]));
  const image = (raw, alt, width, height, base, compact = []) => {
    const resolveCandidates = urls => [...new Set(urls.map(value => sourceUrl(value, base))
      .filter(url => url && allowedMedia(url)).map(url => url.href))];
    const candidates = resolveCandidates(raw);
    const details = { type: 'image', alt, width, height };
    if (!candidates.length) return { ...details, reason: 'Add an approved replacement photo.' };
    const identity = new URL(candidates[0]);
    if (identity.hostname === 'cdn.shopify.com' || /^\/cdn\/shop\//.test(identity.pathname)) {
      for (const key of ['width', 'height', 'crop']) identity.searchParams.delete(key);
    }
    const id = createHash('sha256').update(identity.href).digest('hex').slice(0, 24);
    const compactCandidate = resolveCandidates(compact)[0];
    const existing = assets.get(id);
    if (!existing) assets.set(id, { id, candidates, compactCandidate, width, height, alt, ...retainedAssets.get(id) });
    else {
      existing.candidates = [...new Set([...existing.candidates, ...candidates])].slice(0, 6);
      existing.compactCandidate ??= compactCandidate;
    }
    return { ...details, mediaId: id };
  };
  const products = new Map(fetched.filter(route => route.kind === 'product').map(route => [route.id, productFromSchema(roots.get(route.id), route)]));
  const productLeadImages = new Map();
  const home = fetched.find(route => route.kind === 'home') ?? fetched[0];
  const identity = siteIdentity(roots.get(home.id), home, image);
  const menuLabels = referenceMenuLabels(inventory.navigation, routes);
  const pages = fetched.map(route => {
    const main = mains.get(route.id);
    const structure = structures.get(route.id);
    const push = (node, section) => sections.push({ ...section, sectionId: structure.sectionIds.get(node), sourceLayout: structure.hints.get(node) });
    const base = route.finalUrl || route.url;
    const makeImage = (raw, alt, width, height, compact) => image(raw, alt, width, height, base, compact);
    const photo = (node, targetWidth, compactWidth) => {
      const candidate = makeImage(imageCandidates(node, targetWidth), bounded(attributes(node, 'alt'), 160) || 'Page photo',
        slotDimension(attributes(node, 'width'), 1200), slotDimension(attributes(node, 'height'), 800),
        compactWidth ? imageCandidates(node, compactWidth) : undefined);
      const figure = node.parentNode?.tagName === 'picture' ? node.parentNode.parentNode : node.parentNode;
      const caption = figure?.tagName === 'figure' && plain(figure.childNodes.find(child => child.tagName === 'figcaption'), 220);
      return caption ? { ...candidate, caption } : candidate;
    };
    const sections = [];
    const product = products.get(route.id);
    const collection = route.kind === 'collection';
    const title = referenceDraftTitle(route, identity, menuLabels.get(route.id), product?.item.name);
    const productPhotoNodes = product
      ? [...nodes(main)].filter(node => node.tagName === 'img' && imageCandidates(node).length).slice(0, 13)
      : [];
    const productPhotos = [];
    const productMediaIds = new Set();
    for (const node of productPhotoNodes.slice(0, 12)) {
      const lead = !productPhotos.length;
      const section = localMedia ? photo(node, lead ? 720 : 480, lead ? undefined : 360) : photo(node);
      if (section.mediaId && productMediaIds.has(section.mediaId)) continue;
      productMediaIds.add(section.mediaId);
      productPhotos.push(section);
    }
    const productGallery = productPhotos.length > 1 ? productPhotos.map(section => ({
      ...section, sourceLayout: { groupId: `${route.id}-product-gallery`, pattern: 'gallery' },
    })) : [];
    let galleryPlaced = false;
    const { groups, cardGroups } = pageCatalog(main, route, sourceOrigin, byUrl, products, makeImage, reviewIssues, localMedia);
    const emitCatalog = group => {
      const cards = groups.get(group) ?? [];
      for (let index = 0; index < cards.length; index += 50) {
        if (sections.length >= 78) {
          reviewIssues.push({ pageId: route.id, reason: 'The rest of this catalog exceeds the supported section count.' });
          break;
        }
        sections.push({ type: 'products', items: cards.slice(index, index + 50) });
      }
      groups.delete(group);
    };
    for (const node of nodes(main, ignored, cardGroups)) {
      if (sections.length >= 70) {
        reviewIssues.push({ pageId: route.id, reason: 'This draft reached the supported number of sections. Review the remaining source content.' });
        break;
      }
      if (cardGroups.has(node)) {
        emitCatalog(cardGroups.get(node));
        continue;
      }
      if (/^h[1-6]$/.test(node.tagName)) {
        const sourceText = plain(node, 220);
        if (collection && sourceCollectionCount.test(sourceText)) continue;
        const text = collection && node.tagName === 'h1' && /^collection:\s*/i.test(sourceText) ? title : sourceText;
        if (text) push(node, { type: 'heading', text, level: Number(node.tagName[1]) });
      } else if (/^(?:p|address|blockquote|dd)$/.test(node.tagName) || node.tagName === 'li' && !node.childNodes.some(child => ['a', 'p', 'ul', 'ol', 'article', 'div'].includes(child.tagName))) {
        const sourceText = plain(node, 1200);
        if (collection && sourceCollectionCount.test(sourceText)) continue;
        const text = product ? sourceText.replace(productStockLabel, '').trim() : sourceText;
        if (text) push(node, { type: 'text', text });
      } else if (node.tagName === 'img') {
        if (route.kind !== 'collection' && !product) push(node, photo(node));
        else if (node === productPhotoNodes[0] && productGallery.length) {
          sections.push(...productGallery);
          galleryPlaced = true;
        }
      } else if (node.tagName === 'a' && route.kind !== 'collection' && route.kind !== 'product') {
        const target = sourceUrl(attributes(node, 'href'), base);
        const match = resolveSiteLink(target);
        const text = plain(node, 90);
        if (text && match?.status === 'fetched' && match.id !== route.id) push(node, { type: 'link', text, pageId: match.id });
        else if (text && target && target.origin !== sourceOrigin) {
          target.search = '';
          reviewIssues.push({ pageId: route.id, label: text, url: target.href, reason: 'Review this external action before adding it to WordPress.' });
        }
      }
    }
    for (const group of groups.keys()) emitCatalog(group);
    if (product) {
      if (product.unnamedVariants || product.truncatedVariants) reviewIssues.push({
        pageId: route.id, reason: 'Review the unnamed or additional public product options before publishing.',
      });
      if (productPhotoNodes.length > 12) reviewIssues.push({ pageId: route.id,
        reason: 'Review additional product gallery photos beyond the supported twelve slots.' });
      if (!galleryPlaced) sections.push(...productGallery);
      let lead = productPhotos.find(photo => photo.mediaId);
      if (!lead && !productGallery.length) {
        const structured = makeImage(product.images, product.item.name, 800, 800);
        lead = structured.mediaId ? structured : productPhotos[0] ?? structured;
      }
      if (lead?.mediaId) productLeadImages.set(route.id, lead);
      const featured = productGallery.length ? undefined : lead;
      sections.push({ type: 'products', items: [{ ...product.item, ...(featured && { image: featured }) }] });
    }
    if (!collection && !product) sections.push(...noteReferenceForms(roots.get(route.id), main, route.id, reviewIssues));
    if (!sections.length) sections.push({ type: 'heading', text: title, level: 1 });
    return { id: route.id, title, sections: applyReferenceLayout(sections, choices.get(route.id)) };
  });
  for (const { sections } of pages) for (const section of sections) {
    if (section.type !== 'products') continue;
    for (const item of section.items) {
      const photo = productLeadImages.get(item.pageId);
      if (!item.image || item.image.mediaId || !photo) continue;
      const { alt, width, height, mediaId } = photo;
      item.image = { type: 'image', alt, width, height, mediaId };
    }
  }
  const candidates = [...assets.values()].filter(asset => !retainedAssets.has(asset.id));
  const priorMediaTime = previous?.totals.mediaMilliseconds ?? 0;
  const mediaStartedAt = performance.now();
  const remainingTime = Math.max(0, Math.floor(mediaMilliseconds - priorMediaTime));
  const work = AbortSignal.any([signal, AbortSignal.timeout(remainingTime)]);
  let completed = assets.size - candidates.length;
  let attempted = previous?.totals.mediaAttempted ?? 0;
  let mediaBytes = previous?.totals.mediaBytes ?? 0;
  const { ordered, leadIds } = localMedia ? prioritizeLocalMedia(pages, identity, candidates) : { ordered: candidates };
  const pendingMedia = remainingTime ? ordered.slice(0, Math.max(0, mediaBudget - attempted)) : [];
  const compactPlan = localMedia && pendingMedia.length * localMediaPlanningBytes > maxMediaBytes - mediaBytes;
  const reportMedia = () => report({ stage: 'media', completed, total: assets.size,
    detail: 'Collecting approved image candidates and retaining slots for unavailable images.' });
  reportMedia();
  let nextMedia = 0;
  async function collectMedia() {
    while (nextMedia < pendingMedia.length && !work.aborted && mediaBytes < maxMediaBytes) {
      const asset = pendingMedia[nextMedia++];
      attempted++;
      let exceededRemainingBytes = false;
      const compact = compactPlan && !leadIds.has(asset.id) && asset.compactCandidate;
      const alternatives = compact ? [...new Set([compact, ...asset.candidates])] : asset.candidates;
      for (const url of alternatives.slice(0, 5)) {
        if (work.aborted) break;
        try {
          const response = await fetchPage(url, { signal: work, base: new URL(url).origin,
            accept: imageTypes, max: maxAttachment, allowUrl: allowedMedia });
          const final = sourceUrl(String(response.url), url);
          if (!final || final.origin !== new URL(url).origin || !allowedMedia(final) ||
            response.bytes?.byteLength > maxAttachment || work.aborted) continue;
          const bytes = Buffer.from(response.bytes ?? []);
          const [width, height] = mediaDimensions(bytes, response.type);
          if (!width || !height || width > maxMediaEdge || height > maxMediaEdge || width * height > maxMediaPixels) continue;
          if (bytes.length > maxMediaBytes - mediaBytes) {
            exceededRemainingBytes = true;
            continue;
          }
          mediaBytes += bytes.length;
          Object.assign(asset, { mime: response.type, data: bytes.toString('base64'), width, height });
          break;
        } catch { signal.throwIfAborted(); }
      }
      if (!asset.data) {
        asset.reason = work.aborted || exceededRemainingBytes ? mediaBudgetReached :
          'The source image could not be recovered at a supported size. Replace it in WordPress.';
      }
      completed++;
      reportMedia();
    }
  }
  await Promise.all([collectMedia(), collectMedia(), collectMedia()]);
  signal.throwIfAborted();
  for (const asset of assets.values()) {
    if (asset.data || asset.reason) continue;
    asset.reason = mediaBudgetReached;
    completed++;
  }
  reportMedia();
  evidenceSummary.mediaCandidates = assets.size;
  evidenceSummary.mediaAttempted = attempted;
  evidenceSummary.mediaRecovered = [...assets.values()].filter(asset => asset.data).length;
  evidenceSummary.mediaBytes = mediaBytes;
  evidenceSummary.mediaMilliseconds = Math.min(mediaMilliseconds, priorMediaTime + performance.now() - mediaStartedAt);
  const menuLimit = { value: 100 };
  const navigation = { header: migrateNavigation(inventory.navigation.header, routes, reviewIssues, menuLimit),
    footer: migrateNavigation(inventory.navigation.footer, routes, reviewIssues, menuLimit) };
  const uniqueIssues = new Map(reviewIssues.map(issue => [JSON.stringify(issue), issue]));
  return { ...evidence, pages, navigation, ...(identity && { identity }), reviewIssues: [...uniqueIssues.values()].slice(0, 200),
    assets: [...assets.values()].map(({ candidates, compactCandidate, ...asset }) => asset),
    ...visionEvidence };
}
