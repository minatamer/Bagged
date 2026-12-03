import { composePortfolio, portfolioDevices, portfolioPaper, portfolioTileHeight } from './portfolio-pdf.mjs';
import { playgroundOrigins } from './workspace.mjs';

const byteLimit = 48 * 1024 * 1024;
const maxPageHeight = 28_000;
const startTimeout = 16_000;
const tileTimeout = 38_000;
const bridge = '/bagged-layouts/workspace-portfolio.php';
const transientCaptureErrors = new Set(['connection', 'viewport', 'renderer', 'photo', 'capture-timeout']);

export class PortfolioError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

function scopedPage(value, scope) {
  if (typeof value !== 'string' || /[\\\u0000-\u0020]/u.test(value)) throw new PortfolioError('The page list could not be verified.');
  const url = new URL(value);
  if (url.origin !== scope.origin || url.username || url.password || url.hash ||
      !url.pathname.startsWith(scope.pathname) || /%(?:2f|5c)/i.test(url.pathname) ||
      url.pathname.slice(scope.pathname.length).split('/').some(segment => /^wp-(?:admin|includes|content|json|login|cron)/i.test(segment))) {
    throw new PortfolioError('The page list could not be verified.');
  }
  const params = [...url.searchParams];
  if (params.length && (params.length !== 1 ||
      !(params[0][0] === 'page_id' && /^[1-9]\d*$/.test(params[0][1]) ||
        params[0][0] === 'post_type' && params[0][1] === 'food_special' ||
        params[0][0] === 'food_special' && /^[\w%-]+$/.test(params[0][1])))) {
    throw new PortfolioError('A preview address could not be verified.');
  }
  return url.href;
}

export function normalizePortfolioManifest(data, origin) {
  const scope = new URL(origin);
  if (!playgroundOrigins.has(scope.origin) || !/^\/scope:[^/]+\/$/.test(scope.pathname) ||
      scope.username || scope.password || scope.search || scope.hash || !Array.isArray(data?.pages) ||
      data.pages.length > 122 || scopedPage(data.home, scope) !== scope.href) {
    throw new PortfolioError('The page list could not be verified.');
  }
  const keys = new Set();
  const urls = new Set();
  const pages = data.pages.map(page => {
    if (typeof page?.key !== 'string' || !/^(?:specials|post-[1-9]\d*)$/.test(page.key) || typeof page.label !== 'string') {
      throw new PortfolioError('An entry in the page list could not be verified.');
    }
    const url = scopedPage(page.url, scope);
    if (keys.has(page.key) || urls.has(url)) throw new PortfolioError('The page list includes a duplicate entry.');
    keys.add(page.key);
    urls.add(url);
    return { key: page.key, label: page.label.trim().slice(0, 140) || 'Untitled page', url };
  });
  return {
    name: typeof data.name === 'string' ? data.name.trim().slice(0, 140) : '',
    pages,
    limitExceeded: data.limitExceeded === true,
    watermark: data.watermark === true,
  };
}

export async function readPortfolioManifest(client, origin, signal, timed) {
  const response = await timed(client.run({ scriptPath: bridge, method: 'POST', usePrimaryPhp: true }), signal, 12_000);
  if (response.exitCode !== 0 || response.httpStatusCode !== 200) throw new PortfolioError('WordPress couldn’t list the published pages.');
  const payload = JSON.parse(new TextDecoder().decode(response.bytes));
  if (!payload.success) throw new PortfolioError('WordPress couldn’t list the published pages.');
  return normalizePortfolioManifest(payload.data, origin);
}

export function acceptPortfolioTile(tile, { width, expectedTop, maxTileHeight, availableBytes }) {
  const { top, height, pixelWidth, pixelHeight, bytes } = tile;
  if (top !== expectedTop || !Number.isSafeInteger(height) || height <= 0 || height > maxTileHeight ||
      top + height > maxPageHeight || !Number.isSafeInteger(pixelWidth) || !Number.isSafeInteger(pixelHeight) ||
      Math.abs(pixelWidth - width * 1.5) > 1 || Math.abs(pixelHeight - height * 1.5) > 1 ||
      !(bytes instanceof ArrayBuffer) || bytes.byteLength < 4) throw new PortfolioError('A preview section could not be read.');
  if (bytes.byteLength > availableBytes) throw new PortfolioError('This export reached its size limit. Select fewer pages or widths.');
  const jpeg = new Uint8Array(bytes);
  if (jpeg[0] !== 255 || jpeg[1] !== 216 || jpeg.at(-2) !== 255 || jpeg.at(-1) !== 217) {
    throw new PortfolioError('A preview section could not be read.');
  }
  return { top, height, pixelWidth, pixelHeight, bytes };
}

export function acceptPortfolioContent(content, width, height) {
  const validate = (items, limit, field, maxLength) => !Array.isArray(items) ? [] : items.slice(0, limit).filter(item => {
    if (!item) return false;
    const { x, y, width: w, height: h } = item;
    return [x, y, w, h].every(Number.isFinite) && x >= 0 && y >= 0 && w > 0 && h > 0 &&
      x + w <= width + .01 && y + h <= height + .01 && typeof item[field] === 'string' &&
      item[field].length > 0 && item[field].length <= maxLength;
  }).map(({ x, y, width, height, [field]: value }) => ({ x, y, width, height, [field]: value }));
  return { text: validate(content?.text, 5000, 'value', 2000), links: validate(content?.links, 500, 'href', 2048) };
}

function capturePage(page, device, signal, availableBytes, retryRenderer = false) {
  signal.throwIfAborted();
  const url = new URL(page.url);
  const token = crypto.randomUUID().replaceAll('-', '');
  url.searchParams.set('bagged_portfolio', token);
  url.searchParams.set('bagged_portfolio_route', page.key);
  if (retryRenderer) url.searchParams.set('bagged_portfolio_retry', '1');
  const frame = document.createElement('iframe');
  frame.className = 'portfolio-capture-frame';
  frame.style.width = device.width + 'px';
  frame.style.height = device.viewportHeight + 'px';
  frame.title = 'Preparing website PDF';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.referrerPolicy = 'no-referrer';
  frame.inert = true;
  const channel = new MessageChannel();
  const tiles = [];
  let launched = false;
  let rendering = false;
  let byteLength = 0;
  let expectedTop = 0;
  let timer;
  const maxTileHeight = portfolioTileHeight(device);
  return new Promise((resolve, reject) => {
    const dispose = () => {
      clearTimeout(timer);
      window.removeEventListener('message', ready);
      signal.removeEventListener('abort', abort);
      channel.port1.close();
      if (!launched) channel.port2.close();
      frame.remove();
    };
    const fail = error => { dispose(); reject(error); };
    const abort = () => fail(signal.reason);
    const wait = milliseconds => {
      clearTimeout(timer);
      timer = setTimeout(() => fail(launched
        ? new PortfolioError('A section took too long to capture. Try again.', 'capture-timeout')
        : new PortfolioError('The preview didn’t connect. Try the capture again.', 'connection')), milliseconds);
    };
    const ready = event => {
      if (launched || event.source !== frame.contentWindow || event.origin !== url.origin || event.data?.type !== 'bagged:portfolio:ready' ||
          event.data.token !== token || event.data.route !== page.key) return;
      launched = true;
      wait(tileTimeout);
      event.source.postMessage({ type: 'bagged:portfolio:capture', token, route: page.key,
        width: device.width, tileHeight: maxTileHeight }, url.origin, [channel.port2]);
    };
    channel.port1.onmessage = ({ data }) => {
      wait(tileTimeout);
      try {
        if (data?.type === 'rendering' && !rendering && !tiles.length) {
          rendering = true;
        } else if (data?.type === 'tile') {
          const tile = acceptPortfolioTile(data, { width: device.width, expectedTop, maxTileHeight, availableBytes: availableBytes - byteLength });
          expectedTop += tile.height;
          byteLength += tile.bytes.byteLength;
          tiles.push(tile);
        } else if (data?.type === 'complete' && data.width === device.width && expectedTop === data.height && tiles.length) {
          dispose();
          const content = acceptPortfolioContent(data.content, device.width, expectedTop);
          resolve({ page, device, width: device.width, height: expectedTop, byteLength, tiles, content });
        } else if (data?.type === 'error' && typeof data.message === 'string' && data.message.length <= 180) {
          // Earlier saved theme versions report these failures without a code.
          const code = data.code ?? ({
            'The page could not open at the requested width.': 'renderer',
            'Some photos could not be loaded for this view. Use uploaded photos or retry.': 'photo',
          })[data.message];
          throw new PortfolioError(data.message, code);
        } else {
          throw new PortfolioError('The capture did not include the entire page.');
        }
      } catch (error) { fail(error); }
    };
    signal.addEventListener('abort', abort, { once: true });
    window.addEventListener('message', ready);
    wait(startTimeout);
    frame.src = url.href;
    document.body.append(frame);
  });
}

export async function capturePortfolioView(page, device, signal, availableBytes, capture = capturePage) {
  try {
    return await capture(page, device, signal, availableBytes);
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof PortfolioError) || !transientCaptureErrors.has(error.code)) throw error;
    return capture(page, device, signal, availableBytes, error.code === 'renderer');
  }
}

function canvasArtwork(canvas, width, height) {
  return new Promise(resolve => canvas.toBlob(async blob => {
    const bytes = blob && await blob.arrayBuffer();
    resolve(bytes && { width, height, pixelWidth: canvas.width, pixelHeight: canvas.height, bytes });
    canvas.width = canvas.height = 1;
  }, 'image/jpeg', .94));
}

async function portfolioStyle(signal) {
  const brandImage = new Image();
  brandImage.src = '/landing/bagged-mark.svg';
  const [, , image] = await Promise.allSettled([
    document.fonts.load('600 36px Fraunces'), document.fonts.load('550 18px Inter'), brandImage.decode(),
  ]);
  signal.throwIfAborted();
  let brand = null;
  const ink = '#1b2440';
  const makeCanvas = (width, height, paper = portfolioPaper) => {
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const context = canvas.getContext('2d', { alpha: false });
    context.scale(2, 2);
    context.fillStyle = paper;
    context.fillRect(0, 0, width, height);
    return { canvas, context };
  };
  if (image.status === 'fulfilled') {
    const { canvas, context } = makeCanvas(42, 42);
    context.drawImage(brandImage, 2, 2, 38, 38);
    brand = await canvasArtwork(canvas, 42, 42);
  }
  const measurement = document.createElement('canvas').getContext('2d');
  const fontStyle = size => `600 ${size}px Fraunces, Georgia, serif`;
  const measure = (text, size) => {
    measurement.font = fontStyle(size);
    return measurement.measureText(text).width;
  };
  const labelStyle = size => `550 ${size}px Inter, system-ui, sans-serif`;
  const measureLabel = (text, size) => {
    measurement.font = labelStyle(size);
    return measurement.measureText(text).width;
  };
  return { brand, typography: {
    measure, measureLabel,
    title(text, size) {
      const width = Math.min(752, Math.ceil(measure(text, size) + 6));
      const height = Math.ceil(size * 1.14);
      const { canvas, context } = makeCanvas(width, height);
      context.font = fontStyle(size);
      context.fillStyle = ink;
      context.fillText(text, 1, size * .87, width - 2);
      return canvasArtwork(canvas, width, height);
    },
    label(text, size, fill, maxWidth, paper) {
      if (maxWidth <= 0) return null;
      const width = Math.min(maxWidth, Math.ceil(measureLabel(text, size) + 1));
      const height = Math.ceil(size * 1.15);
      if (!width) return null;
      const { canvas, context } = makeCanvas(width, height, paper);
      context.font = labelStyle(size);
      context.fillStyle = fill;
      context.fillText(text, 0, size * .89, width);
      const jpeg = canvas.toDataURL('image/jpeg', .9).split(',')[1];
      const bytes = Uint8Array.from(atob(jpeg), character => character.charCodeAt(0)).buffer;
      return { width, height, pixelWidth: canvas.width, pixelHeight: canvas.height, bytes };
    },
  } };
}

const jobId = ({ page, device }) => `${page.key}:${device.key}`;

export function createPortfolioExport({ context, revision, publish, closeDialog, inPreview, preview }) {
  const panel = document.getElementById('export-pdf');
  panel.innerHTML = `
    <div class="portfolio-body">
      <section class="portfolio-feedback" aria-label="Export progress" hidden>
        <div class="portfolio-feedback-copy" role="status" aria-atomic="true">
          <h3 tabindex="-1"></h3>
          <p></p>
        </div>
        <div class="portfolio-loading-art" aria-hidden="true" hidden>
          <div class="loading-window">
            <span class="loading-window-toolbar"></span>
            <span class="loading-window-body"></span>
          </div>
        </div>
        <div class="portfolio-loading-progress" hidden>
          <progress class="visually-hidden" aria-label="Website PDF export"></progress>
          <span class="portfolio-loading-track" aria-hidden="true"></span>
        </div>
        <ul class="portfolio-failures" hidden></ul>
      </section>
      <section class="portfolio-selection" hidden>
        <div class="export-overview">
          <h3>Published site preview</h3>
          <p class="portfolio-summary" aria-live="polite"></p>
          <div class="portfolio-scope" role="group" aria-label="Page selection" hidden>
            <button class="button secondary" type="button" data-scope="all" aria-pressed="true">All published pages</button>
            <button class="button secondary" type="button" data-scope="current" aria-pressed="false">Only the current page</button>
          </div>
        </div>
        <details class="export-options">
          <summary>Advanced options</summary>
          <div class="portfolio-options">
            <fieldset>
              <legend>Pages</legend>
              <div class="portfolio-pages"></div>
            </fieldset>
            <fieldset>
              <legend>Preview widths</legend>
              <div class="portfolio-widths"></div>
            </fieldset>
          </div>
        </details>
      </section>
    </div>
    <footer class="portfolio-footer">
      <button class="button secondary" type="button" data-action="close">Close</button>
      <button class="button secondary" type="button" data-action="partial" hidden>Download partial PDF</button>
      <button class="button primary" type="button" data-action="start" hidden>Download PDF</button>
      <a class="button primary portfolio-save" target="_blank" rel="noopener" hidden>Save PDF again</a>
    </footer>`;
  const feedback = panel.querySelector('.portfolio-feedback');
  const heading = feedback.querySelector('h3');
  const status = feedback.querySelector('p');
  const meter = feedback.querySelector('progress');
  const loadingArt = feedback.querySelector('.portfolio-loading-art');
  const progressRow = feedback.querySelector('.portfolio-loading-progress');
  const failures = feedback.querySelector('.portfolio-failures');
  const selection = panel.querySelector('.portfolio-selection');
  const summary = panel.querySelector('.portfolio-summary');
  const scope = panel.querySelector('.portfolio-scope');
  const allPages = scope.querySelector('[data-scope="all"]');
  const currentOnly = scope.querySelector('[data-scope="current"]');
  const advanced = selection.querySelector('details');
  const pageList = panel.querySelector('.portfolio-pages');
  const widthList = panel.querySelector('.portfolio-widths');
  const close = panel.querySelector('[data-action="close"]');
  const partial = panel.querySelector('[data-action="partial"]');
  const startButton = panel.querySelector('[data-action="start"]');
  const saveLink = panel.querySelector('.portfolio-save');
  let state = null;

  const checkedValues = list => [...list.querySelectorAll('input:checked')].map(input => input.value);
  const selectedWidths = () => portfolioDevices.filter(device => checkedValues(widthList).includes(device.key));

  const updateCaptureProgress = (done, total) => {
    meter.max = total;
    meter.value = done;
    progressRow.style.setProperty('--capture-fraction', done / total);
  };

  const show = (title, detail, progress = false) => {
    const loading = Boolean(progress);
    const capturing = typeof progress === 'object';
    feedback.hidden = false;
    feedback.toggleAttribute('data-loading', loading);
    heading.textContent = title;
    status.textContent = detail;
    loadingArt.hidden = !loading;
    progressRow.hidden = !loading;
    if (capturing) {
      meter.setAttribute('aria-valuetext', title);
      updateCaptureProgress(progress.done, progress.total);
    } else {
      meter.removeAttribute('value');
      meter.removeAttribute('aria-valuetext');
    }
  };

  const check = () => {
    const pages = checkedValues(pageList);
    const widths = selectedWidths();
    const widthNames = widths.map(device => device.name).join(', ');
    summary.textContent = `${pages.length} published ${pages.length === 1 ? 'page' : 'pages'} · ${widthNames || 'No widths selected'}`;
    allPages.setAttribute('aria-pressed', String(pages.length === state.pages.length));
    currentOnly.setAttribute('aria-pressed', String(pages.length === 1 && pages[0] === state.current));
    startButton.disabled = pages.length === 0 || widths.length === 0;
  };

  const controls = (action, label, closeLabel = 'Close', available = false) => {
    if (action) {
      startButton.dataset.action = action;
      startButton.textContent = label;
      startButton.disabled = false;
      startButton.classList.toggle('primary', action !== 'review');
      startButton.classList.toggle('secondary', action === 'review');
    }
    startButton.hidden = !action;
    close.textContent = closeLabel;
    partial.hidden = !available;
  };

  const clearDownload = () => {
    const url = saveLink.getAttribute('href');
    saveLink.hidden = true;
    saveLink.removeAttribute('href');
    saveLink.removeAttribute('download');
    if (url) URL.revokeObjectURL(url);
  };

  const reset = () => {
    const previous = state;
    state = null;
    previous?.work?.abort();
    clearDownload();
    advanced.open = false;
  };

  const choice = (value, title, detail) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = value;
    input.checked = true;
    const name = document.createElement('span');
    name.textContent = title;
    if (detail) {
      const sizes = document.createElement('small');
      sizes.textContent = detail;
      name.append(sizes);
    }
    label.append(input, name);
    return label;
  };

  function review(job, message = '', moveFocus = true) {
    clearDownload();
    job.captured.clear();
    job.omitted = [];
    failures.hidden = true;
    if (message) show(message, 'Your page and width selections are ready.');
    else feedback.hidden = true;
    selection.hidden = false;
    controls('capture', 'Download PDF');
    check();
    if (moveFocus) startButton.focus();
  }

  async function prepare(job, moveFocus = true) {
    selection.hidden = true;
    failures.hidden = true;
    if (!inPreview()) {
      show('Open Preview to export a PDF', 'The PDF includes the published pages in your site preview.');
      controls('preview', 'Open Preview');
      return;
    }
    const work = new AbortController();
    job.work = work;
    controls(null, '', 'Cancel');
    show('Finding published pages', 'Checking your active WordPress copy for pages ready to share.', true);
    if (moveFocus) heading.focus();
    try {
      const { manifest, savedRevision, current, signal } = await context(work.signal);
      if (state !== job || work.signal.aborted) return;
      Object.assign(job, manifest, { savedRevision, current, launchSignal: signal });
      if (manifest.limitExceeded) {
        show('This site has too many pages', 'This exporter supports up to 120 published pages and Specials in one copy.');
        controls(null);
      } else if (!manifest.pages.length) {
        show('Publish a page to export', 'Open an existing draft and publish it, or add your first page in WordPress.');
        controls('publish', 'Add a page');
      } else {
        pageList.replaceChildren(...manifest.pages.map(page => choice(page.key, page.label)));
        widthList.replaceChildren(...portfolioDevices.map(device => choice(device.key, device.name, `${device.width} px`)));
        scope.hidden = !current || manifest.pages.length < 2;
        review(job, '', moveFocus && document.activeElement === heading);
      }
    } catch (error) {
      if (state !== job || work.signal.aborted) return;
      show('PDF export needs attention', error instanceof PortfolioError ? error.message : 'WordPress couldn’t list your pages. Try again from Preview.');
      controls('prepare', 'Try again');
      if (moveFocus && panel.contains(document.activeElement)) heading.focus();
    } finally { if (job.work === work) job.work = null; }
  }

  async function run(job, action) {
    if (job.work) return;
    const work = new AbortController();
    job.work = work;
    const signal = AbortSignal.any([work.signal, job.launchSignal]);
    if (action === 'capture') {
      const pages = new Set(checkedValues(pageList));
      const widths = selectedWidths();
      job.plan = job.pages.filter(page => pages.has(page.key)).flatMap(page => widths.map(device => ({ page, device })));
    }
    selection.hidden = true;
    failures.hidden = true;
    controls(null, '', 'Cancel');
    let byteCount = [...job.captured.values()].reduce((total, capture) => total + capture.byteLength, 0);
    const total = job.plan.length;
    try {
      show('Preparing your PDF', 'Checking that Preview still shows the saved changes.', true);
      heading.focus();
      await revision(job.savedRevision, signal);
      if (action !== 'partial') {
        job.omitted = [];
        let currentPage;
        for (const entry of job.plan) {
          signal.throwIfAborted();
          if (job.captured.has(jobId(entry))) continue;
          const { page, device } = entry;
          if (page.key !== currentPage) {
            currentPage = page.key;
            show(`Exporting ${page.label}…`, 'Preparing this page for your PDF.', { done: job.captured.size, total });
          }
          try {
            const capture = await capturePortfolioView(page, device, signal, byteLimit - byteCount);
            job.captured.set(jobId(entry), capture);
            updateCaptureProgress(job.captured.size, total);
            byteCount += capture.byteLength;
          } catch (error) {
            signal.throwIfAborted();
            const message = error instanceof PortfolioError ? error.message : 'This view could not be captured.';
            job.omitted.push({ ...entry, message });
          }
        }
        await revision(job.savedRevision, signal);
        if (job.omitted.length) {
          show('Some page previews couldn’t be exported', job.captured.size
            ? 'Try those previews again, or download what’s ready.' : 'Check the details below and try again.');
          failures.replaceChildren(...job.omitted.map(({ page, device, message }) => {
            const item = document.createElement('li');
            item.textContent = `${page.label} · ${device.name}. ${message}`;
            return item;
          }));
          failures.hidden = false;
          controls('retry', 'Try again', 'Close', job.captured.size > 0);
          heading.focus();
          return;
        }
      }
      show('Putting your PDF together', action === 'partial' ? 'Adding the pages that are ready and listing what’s missing.' : 'Adding your pages and the portfolio cover.', true);
      const appearance = await portfolioStyle(signal);
      const captures = job.plan.flatMap(entry => job.captured.get(jobId(entry)) ?? []);
      const pdf = await composePortfolio({ name: job.name, captures, omitted: job.omitted, ...appearance, watermark: job.watermark,
        website: new URL('/', location.href).href, signal });
      await revision(job.savedRevision, signal);
      signal.throwIfAborted();
      if (state !== job) return;
      clearDownload();
      saveLink.href = URL.createObjectURL(pdf);
      const safe = job.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 80);
      saveLink.download = `${safe || 'bagged'}-website-portfolio.pdf`;
      saveLink.hidden = false;
      const missing = job.omitted.length;
      job.captured.clear();
      job.omitted = [];
      selection.hidden = true;
      show(missing ? 'Your partial PDF is ready' : 'Your PDF is ready', missing
        ? 'The PDF lists any previews that are missing.' : 'Use Save PDF again if your browser hasn’t saved it.');
      controls('review', 'Export another PDF');
      heading.focus();
      try { saveLink.click(); } catch { /* The link remains available if the browser declines the automatic download. */ }
    } catch (error) {
      if (state !== job || signal.aborted) return;
      selection.hidden = true;
      job.captured.clear();
      show('PDF export needs attention', error instanceof PortfolioError ? error.message : 'The PDF could not be assembled. Try again.');
      controls('prepare', 'Check pages again');
      heading.focus();
    } finally { if (job.work === work) job.work = null; }
  }

  const cancel = () => {
    if (!state?.work) return closeDialog();
    const job = state;
    job.work.abort();
    job.work = null;
    if (job.pages?.length) review(job, 'Export cancelled');
    else closeDialog();
  };

  const open = () => {
    state = { captured: new Map(), omitted: [] };
    void prepare(state, false);
  };
  close.addEventListener('click', cancel);
  partial.addEventListener('click', () => { if (state) void run(state, 'partial'); });
  startButton.addEventListener('click', () => {
    if (!state) return;
    const action = startButton.dataset.action;
    if (action === 'prepare') void prepare(state);
    else if (action === 'publish') { closeDialog(); publish(); }
    else if (action === 'preview') { closeDialog(); preview(); }
    else if (action === 'review') review(state);
    else void run(state, action);
  });
  selection.addEventListener('change', check);
  for (const button of [allPages, currentOnly]) button.addEventListener('click', () => {
    for (const input of pageList.querySelectorAll('input')) {
      input.checked = button === allPages || input.value === state.current;
    }
    check();
  });
  return { open, reset, cancel };
}
