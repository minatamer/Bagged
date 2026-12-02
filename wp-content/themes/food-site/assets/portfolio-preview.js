(() => {
  const scope = window.baggedPortfolioCapture;
  if (!scope || window.parent === window) return;
  const parent = window.parent;
  const maxHeight = 28_000;
  const widths = new Set([1440, 768, 394]);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
  const supportsWidth = width => matchMedia(`(width: ${width}px)`).matches || Math.abs(innerWidth - width) <= 1;

  function bounded(promise, ms, message) {
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  function animateNothing() {
    const style = document.createElement('style');
    style.textContent = `*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
      #bagged-cloth-breeze, #wpadminbar, .skip-link { display: none !important; }
      html { margin-top: 0 !important; scrollbar-width: none !important; }
      .bagged-menu-rail { position: relative !important; inset: auto !important; }
      .elementor-invisible { visibility: visible !important; }`;
    document.head.append(style);
  }

  function pageHeight() {
    return Math.ceil(Math.max(document.body.scrollHeight, document.documentElement.scrollHeight));
  }

  function externalContent() {
    const local = raw => {
      const url = new URL(raw, document.baseURI);
      return url.origin === location.origin || url.protocol === 'data:' || url.protocol === 'blob:';
    };
    for (const element of document.body.querySelectorAll('*')) {
      if (!element.getClientRects().length) continue;
      if (element.matches('iframe[src], video[src]') && !local(element.getAttribute('src'))) return true;
      const background = getComputedStyle(element).backgroundImage;
      for (const match of background.matchAll(/url\("([^"]+)"\)/g)) if (!local(match[1])) return true;
    }
    return false;
  }

  async function settle() {
    animateNothing();
    for (const image of document.images) image.loading = 'eager';
    // Some Elementor backgrounds are enabled by an intersection observer.
    for (let top = 0, step = Math.max(innerHeight - 100, 300); top < pageHeight(); top += step) {
      if (top >= maxHeight) throw new Error('This page is too tall to capture in one export.');
      scrollTo(0, top);
      await frame();
    }
    scrollTo(0, 0);
    await frame();
    await document.fonts?.ready;
    if (externalContent()) {
      throw new Error('This page uses an external background or embed. Use photos from your Media Library for the PDF.');
    }
  }

  async function freezePhoto(image, asset, fixtures) {
    const fixture = image.dataset.baggedPhotoFixture;
    const bundled = Object.hasOwn(fixtures, fixture) && fixtures[fixture];
    const candidates = [image.currentSrc, image.getAttribute('src'), image.dataset.baggedPhotoOriginal, bundled]
      .filter(source => source && URL.canParse(source, document.baseURI))
      .map(source => new URL(source, document.baseURI).href);
    for (const source of new Set(candidates)) {
      const url = new URL(source);
      if (url.origin !== location.origin && url.protocol !== 'data:') continue;
      try {
        const frozen = await asset(url.href, document.baseURI);
        const photo = new Image();
        photo.src = frozen;
        await photo.decode();
        return frozen;
      } catch (error) {
        if (error.code === 'media-limit') throw error;
      }
    }
    throw Object.assign(new Error('A photo didn’t load. Check the page’s photos in Media Library and try again.'), { code: 'photo' });
  }

  async function freezeCaptureAssets() {
    const assets = new Map();
    let totalBytes = 0;
    async function copyAsset(url) {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(3500) });
      if (!response.ok) throw new Error('The page’s styles or photos could not be copied. Try this view again.');
      const blob = await response.blob();
      totalBytes += blob.size;
      if (totalBytes > 40 * 1024 * 1024) {
        throw Object.assign(new Error('This page has too much media for one captured view.'), { code: 'media-limit' });
      }
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
    function asset(raw, base) {
      if (raw.startsWith('#')) return raw;
      const url = new URL(raw, base);
      if (url.origin !== location.origin) return url.href;
      if (!assets.has(url.href)) assets.set(url.href, copyAsset(url));
      return assets.get(url.href);
    }
    // A rasterizer clone does not reliably inherit the WordPress worker routing of its source document.
    // Copy the loaded CSS in document order and embed the selected responsive assets before cloning.
    const styles = [...document.styleSheets].filter(sheet => !sheet.disabled && sheet.ownerNode);
    const copyStyles = Promise.all(styles.map(async sheet => {
      const base = sheet.href || document.baseURI;
      const css = [...sheet.cssRules].map(rule => rule.cssText).join('\n');
      const urls = [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\s*\)/giu)];
      const unique = new Map();
      for (const [literal, double, single, bare] of urls) unique.set(literal, double ?? single ?? bare);
      const replacements = new Map(await Promise.all([...unique].map(async ([literal, raw]) => {
        try { return [literal, `url(${JSON.stringify(await asset(raw, base))})`]; }
        catch (error) {
          if (error.code === 'media-limit') throw error;
          return [literal, `url(${JSON.stringify(new URL(raw, base).href)})`];
        }
      })));
      const style = document.createElement('style');
      style.media = sheet.media.mediaText;
      style.textContent = css.replace(/url\(\s*(?:"[^"]*"|'[^']*'|[^)'"\s]+)\s*\)/giu, literal => replacements.get(literal));
      return [sheet.ownerNode, style];
    }));
    const fixtures = JSON.parse(document.querySelector('#bagged-fixture-photos')?.textContent || '{}');
    const copyPhotos = Promise.all([...document.images].filter(image => image.getClientRects().length &&
        (image.currentSrc || image.getAttribute('src') || image.getAttribute('srcset') || image.dataset.baggedPhotoOriginal))
      .map(async image => [image, await freezePhoto(image, asset, fixtures)]));
    const [frozen, photos] = await Promise.all([copyStyles, copyPhotos]);
    for (const [owner, style] of frozen) owner.replaceWith(style);
    for (const [image, source] of photos) {
      image.closest('picture')?.querySelectorAll('source').forEach(element => element.remove());
      image.removeAttribute('srcset');
      image.removeAttribute('sizes');
      image.src = source;
    }
    await Promise.all([document.fonts?.ready, ...photos.map(([image]) => image.decode())]);
  }

  function captureContent(width, height) {
    const text = [];
    const links = [];
    const range = document.createRange();
    const bounds = rect => {
      const x = Math.max(rect.left + scrollX, 0);
      const y = Math.max(rect.top + scrollY, 0);
      const w = Math.min(rect.right + scrollX, width) - x;
      const h = Math.min(rect.bottom + scrollY, height) - y;
      return w >= 1 && h >= 1 ? { x, y, width: w, height: h } : null;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(), visited = 0; node && visited++ < 12_000 && text.length < 5000; node = walker.nextNode()) {
      if (!node.data.trim() || node.parentElement.closest('script, style, noscript, template, svg')) continue;
      const style = getComputedStyle(node.parentElement);
      if (style.visibility !== 'visible' || style.opacity === '0') continue;
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      if (rects.length === 1 && node.data.length <= 2000) {
        const box = bounds(rects[0]);
        if (box) text.push({ ...box, value: node.data.trim().replace(/\s+/g, ' ') });
        continue;
      }
      if (!rects.length) continue;
      let line;
      for (const word of node.data.matchAll(/\S+/gu)) {
        if (text.length >= 5000) break;
        for (let start = word.index; start < word.index + word[0].length; start += 240) {
          const value = node.data.slice(start, Math.min(start + 240, word.index + word[0].length));
          range.setStart(node, start);
          range.setEnd(node, start + value.length);
          const box = bounds(range.getBoundingClientRect());
          if (!box) continue;
          if (line && Math.abs(line.y - box.y) < 1 && line.value.length + value.length < 2000) {
            const right = Math.max(line.x + line.width, box.x + box.width);
            line.x = Math.min(line.x, box.x);
            line.width = right - line.x;
            line.value += (start === word.index ? ' ' : '') + value;
          } else {
            line = { ...box, value };
            text.push(line);
          }
        }
      }
    }
    for (const anchor of Array.from(document.links).slice(0, 500)) {
      if (anchor.closest('svg') || getComputedStyle(anchor).visibility !== 'visible' || anchor.href.length > 2048) continue;
      const box = bounds(anchor.getBoundingClientRect());
      if (box) links.push({ ...box, href: anchor.href });
    }
    return { text, links };
  }

  function pageBreaks() {
    const headings = 'h1, h2, h3, h4, h5, h6, .elementor-heading-title';
    const breaks = new Set();
    const protectedRanges = [];
    for (const element of document.querySelectorAll(`#content > section, .bagged-menu-item, .special-card, .wp-block, ${headings}, figure, p, footer`)) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const bottom = Math.ceil(rect.bottom + scrollY);
      breaks.add(bottom);
      if (element.matches(headings)) {
        const top = Math.floor(rect.top + scrollY) - 3;
        const after = bottom + 3;
        protectedRanges.push({ top, bottom: after });
        breaks.add(top);
        breaks.add(after);
      }
    }
    const safe = point => !protectedRanges.some(range => range.top < point && point < range.bottom);
    return { points: [...breaks].filter(safe).sort((a, b) => b - a), protectedRanges };
  }

  function captureSections(total, tileHeight, { points, protectedRanges }) {
    const sections = [];
    for (let top = 0; top < total;) {
      const edge = Math.min(total, top + tileHeight);
      const insideHeading = protectedRanges.find(range => range.top < edge && edge < range.bottom);
      const earliest = insideHeading ? Math.min(edge - 94, insideHeading.top) : edge - 94;
      const natural = edge === total ? edge : points.find(point => point <= edge && point > top && point >= earliest);
      const height = (natural ?? edge) - top;
      sections.push({ top, height });
      top += height;
    }
    const last = sections.at(-1);
    const previous = sections.at(-2);
    if (previous && last.height < tileHeight / 2) {
      // Keep the footer with enough preceding content to make the last sheet readable.
      const middle = previous.top + Math.round((total - previous.top) / 2);
      const split = points.reduce((closest, point) => {
        if (point >= total - tileHeight && point <= previous.top + tileHeight &&
            Math.abs(point - middle) <= 94 && (closest === undefined || Math.abs(point - middle) < Math.abs(closest - middle))) {
          return point;
        }
        return closest;
      }, undefined);
      if (split === undefined && protectedRanges.some(range => range.top < middle && middle < range.bottom)) return sections;
      const boundary = split ?? middle;
      previous.height = boundary - previous.top;
      last.top = boundary;
      last.height = total - boundary;
    }
    return sections;
  }

  const modernColor = /(?<![\w-])(?:color|oklch|oklab|lch|lab)\([^()]*\)/gi;
  function prepareClone(clone) {
    const colorCanvas = clone.createElement('canvas');
    colorCanvas.width = colorCanvas.height = 1;
    const pixel = colorCanvas.getContext('2d', { willReadFrequently: true });
    const cache = new Map();
    const properties = ['color', 'background-color', 'background-image', 'box-shadow', 'text-shadow', 'outline-color',
      'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'text-decoration-color'];
    function toSrgb(color) {
      if (cache.has(color)) return cache.get(color);
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = 'transparent';
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      const result = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
      cache.set(color, result);
      return result;
    }
    for (const element of clone.querySelectorAll('html, body, body *')) {
      const computed = clone.defaultView.getComputedStyle(element);
      if (!element.style) continue;
      for (const property of properties) {
        const value = computed.getPropertyValue(property);
        const compatible = value.replace(modernColor, toSrgb);
        if (compatible !== value) element.style.setProperty(property, compatible, 'important');
      }
      if (computed.position === 'sticky') element.style.setProperty('position', 'relative', 'important');
      // The rasterizer places these flex labels in its block paint pass before the inline button background.
      if (computed.position === 'static' && computed.display === 'inline-flex' && element.matches('.elementor-button')) {
        element.style.setProperty('position', 'relative', 'important');
      }
    }
  }

  async function capture(request, port) {
    const { width, tileHeight } = request;
    if (!widths.has(width) || !Number.isInteger(tileHeight) || tileHeight < 400 || tileHeight > 1600) {
      throw new Error('The page capture request was invalid. Reopen Export and try again.');
    }
    if (typeof window.html2canvas !== 'function') {
      throw Object.assign(new Error('The page renderer didn’t load. Try this view again.'), { code: 'renderer' });
    }
    // A freshly attached frame can receive the capture message before its viewport finishes resizing.
    for (let attempt = 0; !supportsWidth(width) && attempt < 10; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 80));
    }
    if (!supportsWidth(width)) {
      throw Object.assign(new Error('The page preview couldn’t settle at this width. Try this view again.'), { code: 'viewport' });
    }
    await bounded(settle(), 11_000, 'The page’s photos or fonts took too long to load.');
    const expectedFont = getComputedStyle(document.body).fontFamily;
    const expectedBackground = getComputedStyle(document.body).backgroundColor;
    await bounded(freezeCaptureAssets(), 12_000, 'The page’s styles or photos took too long to copy.');
    port.postMessage({ type: 'rendering' });
    const total = pageHeight();
    if (total > maxHeight) throw new Error('This page is too tall to capture in one export.');
    const content = captureContent(width, total);
    const scale = 1.5;
    const sections = captureSections(total, tileHeight, pageBreaks());
    const batchHeight = Math.floor(7_800_000 / (width * scale ** 2));
    const tile = document.createElement('canvas');
    for (let first = 0; first < sections.length;) {
      const start = sections[first].top;
      let end = first + 1;
      while (end < sections.length && sections[end].top + sections[end].height - start <= batchHeight) end++;
      const last = sections[end - 1];
      const canvas = await bounded(html2canvas(document.body, {
        x: 0, y: start, width, height: last.top + last.height - start, scale, windowWidth: width, windowHeight: innerHeight,
        scrollX: 0, scrollY: 0, logging: false, imageTimeout: 6500, backgroundColor: '#ffffff',
        useCORS: false, allowTaint: false, removeContainer: true,
        onclone(clone) {
          const style = clone.defaultView.getComputedStyle(clone.body);
          if (style.fontFamily !== expectedFont || style.backgroundColor !== expectedBackground) {
            throw Object.assign(new Error('The page styles didn’t carry over to the PDF. Try this view again.'), { code: 'renderer' });
          }
          prepareClone(clone);
        },
      }), 35_000, 'This section took too long to capture.');
      const pixelWidth = canvas.width;
      for (const { top, height } of sections.slice(first, end)) {
        const pixelTop = Math.floor((top - start) * scale);
        const pixelHeight = Math.floor((top + height - start) * scale) - pixelTop;
        tile.width = pixelWidth;
        tile.height = pixelHeight;
        tile.getContext('2d', { alpha: false }).drawImage(canvas, 0, pixelTop, pixelWidth, pixelHeight, 0, 0, pixelWidth, pixelHeight);
        const blob = await new Promise(resolve => tile.toBlob(resolve, 'image/jpeg', 0.88));
        if (!blob) throw new Error('The page could not be captured.');
        const bytes = await blob.arrayBuffer();
        port.postMessage({ type: 'tile', top, height, pixelWidth, pixelHeight, bytes }, [bytes]);
      }
      canvas.width = canvas.height = 0;
      first = end;
    }
    port.postMessage({ type: 'complete', width, height: total, content });
  }

  function receive(event) {
    if (event.source !== parent || event.origin !== scope.origin || event.data?.type !== 'bagged:portfolio:capture'
      || event.data.token !== scope.token || event.data.route !== scope.route || !event.ports[0]) return;
    removeEventListener('message', receive);
    const port = event.ports[0];
    capture(event.data, port).catch(error => {
      const message = error.message || '';
      port.postMessage({ type: 'error', code: error.code, message: /^(?:The page|A photo|This (?:page|section))/.test(message)
        ? message : 'This view could not be rendered. Try again or export other views.' });
    }).finally(() => port.close());
  }

  addEventListener('message', receive);
  parent.postMessage({ type: 'bagged:portfolio:ready', token: scope.token, route: scope.route }, scope.origin);
})();
