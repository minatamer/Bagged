(() => {
  const scope = window.baggedPortfolioCapture;
  if (!scope || window.parent === window) return;
  const parent = window.parent;
  const maxHeight = 28_000;
  const widths = new Set([1440, 768, 394]);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));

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
    const images = [...document.images].filter(image =>
      (image.currentSrc || image.getAttribute('src')) && image.getBoundingClientRect().width > 0);
    await Promise.all([document.fonts?.ready, ...images.map(image => image.decode?.().catch(() => {}))]);
    if (images.some(image => !image.complete || !image.naturalWidth) || externalContent()) {
      throw new Error('Some photos could not be loaded for this view. Use uploaded photos or retry.');
    }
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
    if (!widths.has(width) || Math.abs(innerWidth - width) > 1 || !Number.isInteger(tileHeight)
      || tileHeight < 400 || tileHeight > 1600 || typeof window.html2canvas !== 'function') {
      throw new Error('The page could not open at the requested width.');
    }
    await bounded(settle(), 11_000, 'The page’s photos or fonts took too long to load.');
    const total = pageHeight();
    if (total > maxHeight) throw new Error('This page is too tall to capture in one export.');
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
        useCORS: false, allowTaint: false, removeContainer: true, onclone: prepareClone,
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
    port.postMessage({ type: 'complete', width, height: total });
  }

  function receive(event) {
    if (event.source !== parent || event.origin !== scope.origin || event.data?.type !== 'bagged:portfolio:capture'
      || event.data.token !== scope.token || event.data.route !== scope.route || !event.ports[0]) return;
    removeEventListener('message', receive);
    const port = event.ports[0];
    capture(event.data, port).catch(error => {
      const message = error.message || '';
      port.postMessage({ type: 'error', message: /^(?:The page|Some photos|This (?:page|section))/.test(message)
        ? message : 'This view could not be rendered. Try again or export other views.' });
    }).finally(() => port.close());
  }

  addEventListener('message', receive);
  parent.postMessage({ type: 'bagged:portfolio:ready', token: scope.token, route: scope.route }, scope.origin);
})();
