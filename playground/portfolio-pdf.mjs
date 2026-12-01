export const portfolioDevices = Object.freeze([
  { key: 'full', name: 'Full', width: 1440, viewportHeight: 900, frameWidth: 758 },
  { key: 'tablet', name: 'Tablet', width: 768, viewportHeight: 1024, frameWidth: 526 },
  { key: 'phone', name: 'Phone', width: 394, viewportHeight: 852, frameWidth: 286 },
]);

const pageWidth = 842;
const pageHeight = 595;
const contentHeight = 426;
export const portfolioPaper = '#fff9ee';
const ink = '#1b2440';
const blue = '#263dad';
const muted = '#535d73';
const gold = '#f9cf70';
const edge = '#ddd4c4';
const panel = '#f4e9d9';
const mist = '#eceefe';
const enc = new TextEncoder();
const number = value => Number(value.toFixed(3));
const rgb = hex => hex.slice(1).match(/../g).map(channel => number(parseInt(channel, 16) / 255)).join(' ');
const ascii = value => String(value).normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/[\u2013\u2014]/g, '-')
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[^ -~]/g, '?');
const literal = value => '(' + ascii(value).replace(/[\\()]/g, '\\$&') + ')';
const unicode = value => '<FEFF' + Array.from({ length: value.length }, (_, i) => value.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>';
// Standard PDF Helvetica advances for the ASCII characters emitted by literal(), in 1/1000 em.
const helveticaWidths = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const helveticaWidth = (value, size) => Array.from(ascii(value), char => helveticaWidths[char.charCodeAt(0) - 32])
  .reduce((width, advance) => width + advance, 0) * size / 1000;

export function portfolioTileHeight(device) {
  return Math.floor(device.width * contentHeight / device.frameWidth);
}

class Pdf {
  #objects = [];
  #pageIds = [];
  #pictures = new WeakMap();
  #bookmarks = [];
  #pageLinks = [];

  constructor() {
    this.catalog = this.#object();
    this.pages = this.#object();
    this.sans = this.#object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    this.serif = this.#object('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
  }

  #object(value = '') {
    this.#objects.push([typeof value === 'string' ? enc.encode(value) : value]);
    return this.#objects.length;
  }

  #setObject(id, value) {
    this.#objects[id - 1] = [enc.encode(value)];
  }

  #stream(dictionary, bytes) {
    const id = this.#object();
    this.#objects[id - 1] = [enc.encode(`<< ${dictionary} /Length ${bytes.byteLength} >>\nstream\n`), bytes, enc.encode('\nendstream')];
    return id;
  }

  #picture(image) {
    let id = this.#pictures.get(image.bytes);
    if (!id) {
      id = this.#stream(`/Type /XObject /Subtype /Image /Width ${image.pixelWidth} /Height ${image.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, new Uint8Array(image.bytes));
      this.#pictures.set(image.bytes, id);
    }
    return id;
  }

  bookmark(title, siblings = this.#bookmarks) {
    const children = [];
    siblings.push({ title, page: this.#pageIds.length, children });
    return children;
  }

  get pageIndex() { return this.#pageIds.length; }

  #outline(items, parent) {
    const ids = items.map(() => this.#object());
    let count = ids.length;
    for (const [i, item] of items.entries()) {
      const children = item.children.length ? this.#outline(item.children, ids[i]) : null;
      count += children?.count ?? 0;
      const previous = i ? ` /Prev ${ids[i - 1]} 0 R` : '';
      const next = i + 1 < ids.length ? ` /Next ${ids[i + 1]} 0 R` : '';
      this.#setObject(ids[i], `<< /Title ${unicode(item.title)} /Parent ${parent} 0 R /Dest [${this.#pageIds[item.page]} 0 R /Fit]${previous}${next}${children?.links ?? ''} >>`);
    }
    return { count, links: ` /First ${ids[0]} 0 R /Last ${ids.at(-1)} 0 R /Count ${count}` };
  }

  sheet() {
    const commands = [];
    const pictures = new Set();
    const links = [];
    const append = command => commands.push(command);
    const box = (x, top, width, height) => `${number(x)} ${number(pageHeight - top - height)} ${number(width)} ${number(height)}`;
    return {
      rect(x, top, width, height, fill) { append(`${rgb(fill)} rg ${box(x, top, width, height)} re f`); },
      text(value, x, top, size, fill = ink, kind = 'sans', invisible = false, stretch = 100) {
        const letter = kind === 'serif' ? 'R' : 'S';
        append(`/Span << /ActualText ${unicode(value)} >> BDC ${rgb(fill)} rg BT /${letter} ${number(size)} Tf ${number(stretch)} Tz ${invisible ? 3 : 0} Tr 1 0 0 1 ${number(x)} ${number(pageHeight - top - size)} Tm ${literal(value)} Tj ET EMC`);
      },
      picture: (image, x, top, width, height, crop = height) => {
        const id = this.#picture(image);
        pictures.add(id);
        append(`q ${box(x, top, width, crop)} re W n ${number(width)} 0 0 ${number(height)} ${number(x)} ${number(pageHeight - top - height)} cm /I${id} Do Q`);
      },
      link(x, top, width, height, href) {
        links.push([x, pageHeight - top - height, x + width, pageHeight - top, href]);
      },
      finish: () => {
        const contents = this.#stream('', enc.encode(commands.join('\n')));
        const images = [...pictures].map(id => `/I${id} ${id} 0 R`).join(' ');
        const annotations = links.map(([x, bottom, right, top, target]) => {
          const link = `<< /Type /Annot /Subtype /Link /Rect [${x} ${bottom} ${right} ${top}] /Border [0 0 0]`;
          if (typeof target === 'string') return this.#object(`${link} /A << /S /URI /URI ${literal(target)} >> >>`);
          const id = this.#object();
          this.#pageLinks.push({ id, link, target });
          return id;
        });
        this.#pageIds.push(this.#object(`<< /Type /Page /Parent ${this.pages} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}]
          /Resources << /Font << /S ${this.sans} 0 R /R ${this.serif} 0 R >> /XObject << ${images} >> >> /Contents ${contents} 0 R
          /Annots [${annotations.map(id => `${id} 0 R`).join(' ')}] >>`));
      },
    };
  }

  complete(siteName) {
    for (const { id, link, target } of this.#pageLinks) {
      this.#setObject(id, `${link} /Dest [${this.#pageIds[target.page]} 0 R /Fit] >>`);
    }
    const outlines = this.#object();
    this.#setObject(outlines, `<< /Type /Outlines${this.#outline(this.#bookmarks, outlines).links} >>`);
    this.#setObject(this.catalog, `<< /Type /Catalog /Pages ${this.pages} 0 R /Outlines ${outlines} 0 R /Lang (en) >>`);
    this.#setObject(this.pages, `<< /Type /Pages /Count ${this.#pageIds.length} /Kids [${this.#pageIds.map(id => `${id} 0 R`).join(' ')}] >>`);
    const info = this.#object(`<< /Title ${unicode(siteName + ' - Website portfolio')} /Creator (Bagged) >>`);
    const chunks = [enc.encode('%PDF-1.7\n'), new Uint8Array([37, 226, 227, 207, 211, 10])];
    const starts = ['0000000000 65535 f \n'];
    let offset = chunks.reduce((sum, part) => sum + part.byteLength, 0);
    this.#objects.forEach((object, i) => {
      starts.push(`${String(offset).padStart(10, '0')} 00000 n \n`);
      const parts = [enc.encode(`${i + 1} 0 obj\n`), ...object, enc.encode('\nendobj\n')];
      chunks.push(...parts);
      offset += parts.reduce((sum, part) => sum + part.byteLength, 0);
    });
    chunks.push(enc.encode(`xref\n0 ${starts.length}\n${starts.join('')}trailer\n<< /Size ${starts.length} /Root ${this.catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${offset}\n%%EOF\n`));
    return new Blob(chunks, { type: 'application/pdf' });
  }
}

const safeText = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 180);
function lines(value, maxWidth, size, measure) {
  const laidOut = [];
  let current = '';
  for (const word of value.split(' ')) {
    const withWord = current ? `${current} ${word}` : word;
    if (measure(withWord, size) <= maxWidth) {
      current = withWord;
      continue;
    }
    if (current) laidOut.push(current);
    current = '';
    for (const character of Array.from(word)) {
      if (current && measure(current + character, size) > maxWidth) {
        laidOut.push(current);
        current = '';
      }
      current += character;
    }
  }
  if (current) laidOut.push(current);
  return laidOut;
}

function fitLines(value, width, size, minSize, preferredLines, measure) {
  let wrapped = lines(value, width, size, measure);
  while (wrapped.length > preferredLines && size > minSize) {
    size--;
    wrapped = lines(value, width, size, measure);
  }
  return { size, wrapped };
}

function frame(sheet, tile, capture, x, y, width, destinationFor) {
  const height = tile.height * width / capture.width;
  sheet.rect(x + 3, y + 3, width, height, panel);
  sheet.rect(x - 1, y - 1, width + 2, height + 2, edge);
  sheet.picture(tile, x, y, width, height);
  if (!capture.content) return;
  const scale = width / capture.width;
  const bottom = tile.top + tile.height;
  for (const box of capture.content.text) {
    const midpoint = box.y + box.height / 2;
    if (midpoint < tile.top || midpoint >= bottom) continue;
    const size = Math.min(box.height, bottom - Math.max(box.y, tile.top)) * scale * .85;
    const span = helveticaWidth(box.value, size);
    if (span > 0) sheet.underlayText(box.value, x + box.x * scale, y + Math.max(0, box.y - tile.top) * scale, size,
      ink, 'sans', true, box.width * scale / span * 100);
  }
  for (const box of capture.content.links) {
    const top = Math.max(tile.top, box.y);
    const stop = Math.min(bottom, box.y + box.height);
    if (stop <= top) continue;
    const target = destinationFor(box.href);
    if (target) sheet.link(x + box.x * scale, y + (top - tile.top) * scale, box.width * scale, (stop - top) * scale, target);
  }
}

function linkTarget(href, destinationsByUrl, privateOrigin) {
  const url = URL.parse(href);
  if (!url || url.username || url.password) return null;
  if (url.origin === privateOrigin || /^\/scope:[^/]+\//.test(url.pathname)) {
    return destinationsByUrl.get(url.href) ?? null;
  }
  return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
}

function openingHeight(capture, width, limit) {
  const last = capture.tiles.at(-1);
  return Math.min(limit, (last.top + last.height) * width / capture.width);
}

function openingFrames(sheet, capture, x, y, width, shownHeight) {
  sheet.rect(x - 1, y - 1, width + 2, shownHeight + 2, edge);
  for (const tile of capture.tiles) {
    const offset = tile.top * width / capture.width;
    if (offset >= shownHeight) break;
    const height = tile.height * width / capture.width;
    sheet.picture(tile, x, y + offset, width, height, Math.min(height, shownHeight - offset));
  }
}

export async function composePortfolio({ name, captures, omitted = [], brand = null, typography = null, watermark = false, website, signal }) {
  const title = safeText(name) || 'Restaurant website';
  const pdf = new Pdf();
  const measure = typography?.measure || ((value, size) => Array.from(value).length * size * 0.53);
  const labelWidth = (value, size) => Math.max(helveticaWidth(value, size), typography?.measureLabel?.(value, size) ?? 0);
  const drawTitle = async (sheet, text, x, top, size) => {
    const artwork = await typography?.title(text, size);
    signal?.throwIfAborted();
    if (artwork) {
      sheet.picture(artwork, x, top, artwork.width, artwork.height);
      sheet.text(text, x, top, size, ink, 'serif', true);
    } else sheet.text(text, x, top, size, ink, 'serif');
  };
  const drawHeading = async (sheet, text, x, top, width, size, minSize, preferredLines) => {
    const heading = fitLines(text, width, size, minSize, preferredLines, measure);
    const lineHeight = Math.ceil(heading.size * 1.15);
    for (const [i, line] of heading.wrapped.entries()) await drawTitle(sheet, line, x, top + i * lineHeight, heading.size);
    return top + heading.wrapped.length * lineHeight;
  };
  let page = 0;
  const sheetWithFooter = () => {
    const sheet = pdf.sheet();
    sheet.rect(0, 0, pageWidth, pageHeight, portfolioPaper);
    const nativeText = sheet.underlayText = sheet.text;
    sheet.text = (value, x, top, size, fill = ink, kind = 'sans', invisible = false, maxWidth = 750, paper = portfolioPaper) => {
      const artwork = kind === 'sans' && !invisible && typography?.label?.(value, size, fill, Math.min(maxWidth, pageWidth - x - 32), paper);
      if (artwork) sheet.picture(artwork, x, top, artwork.width, artwork.height);
      nativeText(value, x, top, size, fill, kind, invisible || Boolean(artwork));
    };
    sheet.rect(34, 548, 774, .75, edge);
    sheet.rect(34, 548, 24, 1.5, gold);
    sheet.text('Designed with Bagged', 34, 559, 9, blue);
    if (website) sheet.link(30, 556, 115, 18, website);
    sheet.text(String(++page).padStart(2, '0'), 792, 559, 9, muted);
    if (watermark) {
      const finish = sheet.finish;
      sheet.finish = () => {
        sheet.rect(698, 522, 110, 21, portfolioPaper);
        sheet.text('Built with Bagged', 710, 528, 9, blue);
        finish();
      };
    }
    return sheet;
  };

  signal?.throwIfAborted();
  pdf.bookmark('Cover');
  const cover = sheetWithFooter();
  if (brand) cover.picture(brand, 40, 33, 32, 32);
  cover.text('Bagged', brand ? 81 : 40, 39, 17, blue);
  cover.text('WEBSITE PORTFOLIO', 665, 46, 10, blue);
  cover.rect(40, 82, 760, 1, edge);
  cover.rect(40, 82, 45, 2, gold);
  const titleBottom = await drawHeading(cover, title, 40, 143, 282, 51, 18, 6);
  const count = new Set(captures.map(capture => capture.page.key)).size;
  const widths = [...new Set(captures.map(capture => capture.device.name))];
  cover.rect(40, titleBottom + 21, 37, 1.5, gold);
  cover.text(`${count} ${count === 1 ? 'published page' : 'published pages'}`, 40, titleBottom + 35, 13, ink);
  cover.text(widths.join(' / '), 40, titleBottom + 57, 10, muted);
  if (omitted.length) cover.text(`${omitted.length} ${omitted.length === 1 ? 'view' : 'views'} omitted`, 40, titleBottom + 79, 10, blue);
  const opening = captures.find(capture => capture.device.key === 'full') || captures[0];
  const phone = captures.find(capture => capture.page.key === opening?.page.key && capture.device.key === 'phone');
  if (opening) {
    const paired = phone && phone !== opening;
    const width = paired ? 329 : opening.device.key === 'phone' ? 195 : 430;
    const x = opening.device.key === 'phone' ? 343 + (457 - width) / 2 : 356;
    const wideHeight = openingHeight(opening, width, 336);
    const phoneHeight = paired ? openingHeight(phone, 90, 336) : 0;
    cover.rect(343, 120, 457, Math.max(wideHeight, phoneHeight) + 48, panel);
    cover.text(`${opening.device.name} | ${opening.width} px`, x, 134, 10, blue, 'sans', false, width, panel);
    openingFrames(cover, opening, x, 153, width, wideHeight);
    if (paired) {
      cover.text('Phone | 394 px', 697, 134, 9, blue, 'sans', false, 90, panel);
      openingFrames(cover, phone, 697, 153, 90, phoneHeight);
    }
  }
  cover.finish();

  const groups = new Map();
  for (const capture of captures) {
    if (!groups.has(capture.page.key)) groups.set(capture.page.key, []);
    groups.get(capture.page.key).push(capture);
  }
  const sourcePages = [...groups.values()];
  const destinations = new Map(sourcePages.map(([capture]) => [capture.page.key, {}]));
  const destinationsByUrl = new Map(sourcePages.filter(([capture]) => capture.page.url)
    .map(([capture]) => [capture.page.url, destinations.get(capture.page.key)]));
  const privateOrigin = URL.parse(captures[0]?.page.url)?.origin;
  const destinationFor = href => linkTarget(href, destinationsByUrl, privateOrigin);
  const rows = [...sourcePages.map(row => [safeText(row[0].page.label), row.map(capture => capture.device.name).join(' / '), destinations.get(row[0].page.key)]),
    ...omitted.map(entry => [safeText(entry.page.label), `${entry.device.name} omitted`])];
  if (sourcePages.length >= 4 || omitted.length) {
    pdf.bookmark('Pages in this portfolio');
    const titleWidth = 510;
    const detailWidth = 226;
    const newIndexSheet = async () => {
      const next = sheetWithFooter();
      await drawTitle(next, 'Pages in this portfolio', 40, 29, 31);
      next.rect(40, 71, 760, 1.6, blue);
      next.rect(40, 74, 760, 18, mist);
      next.text('Website page', 43, 78, 9, blue, 'sans', false, 510, mist);
      next.text('Captured widths', 574, 78, 9, blue, 'sans', false, 226, mist);
      return next;
    };
    let sheet = await newIndexSheet();
    let top = 107;
    for (const [label, views, destination] of rows) {
      signal?.throwIfAborted();
      const titles = lines(label, titleWidth - 2, 12, labelWidth);
      const details = lines(views, detailWidth - 2, 10, labelWidth);
      const height = Math.max(titles.length, details.length, 1) * 15 + 10;
      if (top + height > 515) {
        sheet.finish();
        sheet = await newIndexSheet();
        top = 107;
      }
      sheet.rect(42, top - 3, 758, 0.5, edge);
      titles.forEach((line, i) => sheet.text(line, 43, top + i * 15, 12, ink, 'sans', false, titleWidth));
      details.forEach((line, i) => sheet.text(line, 574, top + 1 + i * 15, 10, muted, 'sans', false, detailWidth));
      if (destination) {
        sheet.rect(558, top + 5, 6, 2.5, gold);
        sheet.link(42, top - 3, 758, height, destination);
      }
      top += height;
    }
    sheet.finish();
  }

  const phones = [];
  for (const entries of sourcePages) {
    const label = safeText(entries[0].page.label);
    const hasOverview = entries.length === portfolioDevices.length;
    const route = hasOverview || entries.some(capture => capture.device.key !== 'phone') ? pdf.bookmark(label) : null;
    if (route) destinations.get(entries[0].page.key).page = pdf.pageIndex;
    if (hasOverview) {
      const sheet = sheetWithFooter();
      const bottom = await drawHeading(sheet, label, 42, 28, 750, 31, 18, 2);
      const figures = Math.max(bottom + 43, 119);
      sheet.text('Opening views', 44, bottom + 4, 10, blue);
      sheet.rect(42, figures - 25, 756, 1, edge);
      const layout = { full: [42, 399], tablet: [454, 219], phone: [686, 112] };
      for (const capture of entries) {
        const [x, width] = layout[capture.device.key];
        sheet.text(`${capture.device.name} | ${capture.width} px`, x, figures - 17, 10, blue);
        openingFrames(sheet, capture, x, figures, width, openingHeight(capture, width, 507 - figures));
      }
      sheet.finish();
    }
    for (const capture of entries) {
      if (capture.device.key === 'phone') { phones.push(capture); continue; }
      pdf.bookmark(`${capture.device.name} complete view`, route);
      for (const [i, tile] of capture.tiles.entries()) {
        signal?.throwIfAborted();
        const sheet = sheetWithFooter();
        const bottom = await drawHeading(sheet, label, 42, 24, 750, 28, 16, 2);
        const figureTop = Math.max(bottom + 23, 86);
        sheet.text(`${capture.device.name} | ${capture.width} px | ${i + 1} of ${capture.tiles.length}`, 44, figureTop - 17, 10, blue);
        const width = Math.min(capture.device.frameWidth, (541 - figureTop) * capture.width / tile.height);
        frame(sheet, tile, capture, (pageWidth - width) / 2, figureTop, width, destinationFor);
        sheet.finish();
      }
    }
  }
  const phoneSection = phones.length ? pdf.bookmark('Phone views') : null;
  for (let first = 0; first < phones.length; first += 2) {
    const [left, right] = phones.slice(first, first + 2);
    const pairedCount = Math.min(left.tiles.length, right?.tiles.length ?? 0);
    const longer = right && right.tiles.length > left.tiles.length ? right : left;
    for (let i = 0; i < longer.tiles.length;) {
      signal?.throwIfAborted();
      const paired = i < pairedCount;
      const slots = paired ? [{ capture: left, index: i }, { capture: right, index: i }]
        : longer.tiles.slice(i, i + 2).map((_, offset) => ({ capture: longer, index: i + offset }));
      const sheet = sheetWithFooter();
      await drawTitle(sheet, 'Phone views', 42, 24, 28);
      sheet.text('394 px', 757, 37, 10, blue);
      sheet.rect(42, 62, 756, .75, edge);
      const columns = slots.map(({ capture, index }) => {
        const label = safeText(capture.page.label);
        const { size, wrapped } = fitLines(`${label} | ${index + 1} of ${capture.tiles.length}`, capture.device.frameWidth - 2, 10, 8, 3, labelWidth);
        return { capture, index, label, size, wrapped };
      });
      const figureTop = 84 + Math.max(...columns.map(({ wrapped }) => wrapped.length - 1)) * 12;
      const figureScale = Math.min(1, (541 - figureTop) / contentHeight);
      for (const [column, { capture, index, label, size, wrapped }] of columns.entries()) {
        const tile = capture.tiles[index];
        const width = capture.device.frameWidth * figureScale;
        const labelX = slots.length === 1 ? (pageWidth - capture.device.frameWidth) / 2 : column ? 481 : 74;
        if (index === 0) {
          pdf.bookmark(label, phoneSection);
          destinations.get(capture.page.key).page ??= pdf.pageIndex;
        }
        wrapped.forEach((line, row) => sheet.text(line, labelX, figureTop - 16 - (wrapped.length - 1 - row) * 12, size, blue));
        frame(sheet, tile, capture, labelX + (capture.device.frameWidth - width) / 2, figureTop, width, destinationFor);
      }
      sheet.finish();
      i += paired ? 1 : 2;
    }
  }
  return pdf.complete(title);
}
