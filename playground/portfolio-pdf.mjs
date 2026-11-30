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
      text(value, x, top, size, fill = ink, kind = 'sans', invisible = false) {
        const letter = kind === 'serif' ? 'R' : 'S';
        append(`/Span << /ActualText ${unicode(value)} >> BDC ${rgb(fill)} rg BT /${letter} ${size} Tf ${invisible ? 3 : 0} Tr 1 0 0 1 ${number(x)} ${number(pageHeight - top - size)} Tm ${literal(value)} Tj ET EMC`);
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
        const annotations = links.map(([x, bottom, right, top, href]) => this.#object(
          `<< /Type /Annot /Subtype /Link /Rect [${x} ${bottom} ${right} ${top}] /Border [0 0 0] /A << /S /URI /URI ${literal(href)} >> >>`));
        this.#pageIds.push(this.#object(`<< /Type /Page /Parent ${this.pages} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}]
          /Resources << /Font << /S ${this.sans} 0 R /R ${this.serif} 0 R >> /XObject << ${images} >> >> /Contents ${contents} 0 R
          /Annots [${annotations.map(id => `${id} 0 R`).join(' ')}] >>`));
      },
    };
  }

  complete(siteName) {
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

function frame(sheet, tile, capture, x, y, width) {
  const height = tile.height * width / capture.width;
  sheet.rect(x - 1, y - 1, width + 2, height + 2, edge);
  sheet.picture(tile, x, y, width, height);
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
  const drawTitle = async (sheet, text, x, top, size) => {
    const artwork = await typography?.title(text, size);
    signal?.throwIfAborted();
    if (artwork) {
      sheet.picture(artwork, x, top, artwork.width, artwork.height);
      sheet.text(text, x, top, size, ink, 'serif', true);
    } else sheet.text(text, x, top, size, ink, 'serif');
  };
  let page = 0;
  const sheetWithFooter = () => {
    const sheet = pdf.sheet();
    sheet.rect(0, 0, pageWidth, pageHeight, portfolioPaper);
    const nativeText = sheet.text;
    sheet.text = (value, x, top, size, fill = ink, kind = 'sans', invisible = false, maxWidth = 750) => {
      const artwork = kind === 'sans' && !invisible && typography?.label?.(value, size, fill, Math.min(maxWidth, pageWidth - x - 32));
      if (artwork) sheet.picture(artwork, x, top, artwork.width, artwork.height);
      nativeText(value, x, top, size, fill, kind, invisible || Boolean(artwork));
    };
    sheet.rect(34, 548, 774, 0.8, edge);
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
  cover.rect(40, 46, 54, 4, gold);
  if (brand) cover.picture(brand, 40, 67, 33, 33);
  cover.text('Bagged', brand ? 84 : 40, 74, 18, blue);
  cover.text('WEBSITE PORTFOLIO', 40, 158, 10, blue);
  const nameLines = lines(title, 304, 46, measure);
  for (const [i, line] of nameLines.slice(0, 5).entries()) await drawTitle(cover, line, 40, 185 + i * 52, 46);
  const count = new Set(captures.map(capture => capture.page.key)).size;
  const widths = [...new Set(captures.map(capture => capture.device.name))];
  cover.text(`${count} ${count === 1 ? 'page' : 'pages'} | ${widths.join(' / ')}`, 40, 476, 11, muted);
  const opening = captures.find(capture => capture.device.key === 'full') || captures[0];
  const phone = captures.find(capture => capture.page.key === opening?.page.key && capture.device.key === 'phone');
  if (opening) {
    const wide = phone && phone !== opening;
    const width = wide ? 306 : 412;
    const wideHeight = openingHeight(opening, width, 370);
    const phoneHeight = wide ? openingHeight(phone, 95, 328) : 0;
    cover.rect(361, 62, 440, Math.max(wideHeight, phoneHeight + 39) + 63, '#f4e9d9');
    cover.text(`${opening.device.name} | Opening view`, 375, 88, 10, blue, 'cover');
    openingFrames(cover, opening, 375, 111, width, wideHeight);
    if (wide) {
      cover.text('Phone', 692, 130, 9, blue, 'cover');
      openingFrames(cover, phone, 692, 150, 95, phoneHeight);
    }
  }
  cover.finish();

  const groups = new Map();
  for (const capture of captures) {
    if (!groups.has(capture.page.key)) groups.set(capture.page.key, []);
    groups.get(capture.page.key).push(capture);
  }
  const sourcePages = [...groups.values()];
  const rows = [...sourcePages.map(row => [safeText(row[0].page.label), row.map(capture => capture.device.name).join(' / ')]),
    ...omitted.map(entry => [safeText(entry.page.label), `${entry.device.name} omitted`])];
  if (sourcePages.length >= 4 || omitted.length) {
    pdf.bookmark('Pages in this portfolio');
    const titleWidth = 510;
    const detailWidth = 226;
    const labelWidth = (value, size) => Math.max(helveticaWidth(value, size), typography?.measureLabel?.(value, size) ?? 0);
    const newIndexSheet = async () => {
      const next = sheetWithFooter();
      await drawTitle(next, 'Pages in this portfolio', 40, 34, 31);
      return next;
    };
    let sheet = await newIndexSheet();
    let top = 95;
    for (const [label, views] of rows) {
      signal?.throwIfAborted();
      const titles = lines(label, titleWidth - 2, 12, labelWidth);
      const details = lines(views, detailWidth - 2, 10, labelWidth);
      const height = Math.max(titles.length, details.length, 1) * 15 + 6;
      if (top + height > 515) {
        sheet.finish();
        sheet = await newIndexSheet();
        top = 95;
      }
      sheet.rect(42, top - 3, 758, 0.5, edge);
      titles.forEach((line, i) => sheet.text(line, 43, top + i * 15, 12, ink, 'sans', false, titleWidth));
      details.forEach((line, i) => sheet.text(line, 574, top + 1 + i * 15, 10, muted, 'sans', false, detailWidth));
      top += height;
    }
    sheet.finish();
  }

  const phones = [];
  for (const entries of sourcePages) {
    const label = safeText(entries[0].page.label);
    const hasOverview = entries.length === portfolioDevices.length;
    const route = hasOverview || entries.some(capture => capture.device.key !== 'phone') ? pdf.bookmark(label) : null;
    if (hasOverview) {
      const sheet = sheetWithFooter();
      await drawTitle(sheet, label, 42, 29, 28);
      sheet.text('Opening views', 44, 65, 10, blue);
      const layout = { full: [42, 399], tablet: [454, 219], phone: [686, 112] };
      for (const capture of entries) {
        const [x, width] = layout[capture.device.key];
        sheet.text(`${capture.device.name} | ${capture.width} px`, x, 105, 10, blue);
        openingFrames(sheet, capture, x, 122, width, openingHeight(capture, width, 385));
      }
      sheet.finish();
    }
    for (const capture of entries) {
      if (capture.device.key === 'phone') { phones.push(capture); continue; }
      pdf.bookmark(`${capture.device.name} complete view`, route);
      for (const [i, tile] of capture.tiles.entries()) {
        signal?.throwIfAborted();
        const sheet = sheetWithFooter();
        await drawTitle(sheet, label.slice(0, 80), 42, 29, 28);
        sheet.text(`${capture.device.name} | ${capture.width} px | ${i + 1} of ${capture.tiles.length}`, 44, 65, 10, blue);
        const width = capture.device.frameWidth;
        frame(sheet, tile, capture, (pageWidth - width) / 2, 87, width);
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
      await drawTitle(sheet, 'Phone views', 42, 28, 28);
      for (const [column, { capture, index }] of slots.entries()) {
        const tile = capture.tiles[index];
        const width = capture.device.frameWidth;
        const x = slots.length === 1 ? (pageWidth - width) / 2 : column ? 481 : 74;
        const label = safeText(capture.page.label);
        if (index === 0) pdf.bookmark(label, phoneSection);
        sheet.text(`${label.slice(0, 43)} | ${index + 1} of ${capture.tiles.length}`, x, 63, 10, blue);
        frame(sheet, tile, capture, x, 86, width);
      }
      sheet.finish();
      i += paired ? 1 : 2;
    }
  }
  return pdf.complete(title);
}
