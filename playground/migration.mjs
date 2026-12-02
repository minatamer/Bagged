import { workspaceErrorMessage } from './workspace.mjs';

const byId = id => document.getElementById(id);
const colors = /^#[a-f\d]{3}(?:[a-f\d]{3})?$/i;
const tags = new Set(['header', 'nav', 'main', 'footer', 'div', 'section', 'article', 'aside',
  'h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em', 'ul', 'ol', 'li', 'address', 'figure', 'figcaption', 'img']);
const sizes = { h1: '38px', h2: '29px', h3: '23px', h4: '19px' };

function mountSnapshot(node, images, accent, state, depth = 0) {
  if (state.left-- <= 0 || depth > 13) return null;
  if (typeof node === 'string') return document.createTextNode(node.slice(0, 400) + ' ');
  if (!node || !tags.has(node.tag)) return null;
  const element = document.createElement(node.tag);
  if (node.tag === 'img') {
    const source = images[node.photo];
    if (typeof source !== 'string' || source.length > 148_000 ||
        !/^data:image\/(?:png|jpeg);base64,[a-z0-9+/]+={0,2}$/i.test(source)) return null;
    element.src = source;
    element.alt = typeof node.alt === 'string' ? node.alt.slice(0, 100) : '';
    Object.assign(element.style, { display: 'block', width: 'min(100%, 850px)', height: 'auto', maxHeight: '320px', objectFit: 'cover' });
    return element;
  }
  if (sizes[node.tag]) Object.assign(element.style, {
    margin: '18px 0 8px', fontFamily: 'Georgia, serif', lineHeight: '1.1', fontSize: sizes[node.tag], color: accent,
  });
  if (node.tag === 'p') element.style.margin = '8px 0 11px';
  if (node.tag === 'nav') Object.assign(element.style, { borderBottom: '1px solid #ded1c1', color: accent, padding: '12px 0' });
  if (node.tag === 'section' || node.tag === 'article') element.style.marginBlockEnd = '17px';
  if (colors.test(node.ink || '')) element.style.color = node.ink;
  if (colors.test(node.background || '')) element.style.backgroundColor = node.background;
  for (const child of (Array.isArray(node.children) ? node.children : []).slice(0, 220)) {
    const added = mountSnapshot(child, images, accent, state, depth + 1);
    if (added) element.append(added);
  }
  return element.childNodes.length ? element : null;
}

async function makeSnapshot(data, signal) {
  const accent = colors.test(data?.color || '') ? data.color : '#282f43';
  const background = colors.test(data?.background || '') ? data.background : '#fff9ed';
  const render = mountSnapshot(data?.tree, Array.isArray(data?.images) ? data.images : [], accent, { left: 220 });
  if (!render) return '';
  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  Object.assign(stage.style, { position: 'absolute', left: '-12000px', top: '0', width: '920px', maxHeight: '1080px',
    overflow: 'hidden', padding: '28px 40px', background, color: '#24201c', font: '16px/1.45 Arial, sans-serif' });
  stage.append(render);
  document.body.append(stage);
  try {
    const { default: rasterize } = await import('./html2canvas.mjs');
    signal.throwIfAborted();
    const canvas = await rasterize(stage, {
      scale: 1, backgroundColor: background, imageTimeout: 1800, logging: false,
      useCORS: false, allowTaint: false, windowWidth: 960,
      ignoreElements: element => element !== stage && !stage.contains(element) && !element.contains(stage),
    });
    signal.throwIfAborted();
    return canvas.toDataURL('image/png');
  } finally {
    stage.remove();
  }
}

const captureErrors = {
  url: 'Use a public HTTPS page on the restaurant’s own website.',
  destination: 'That address does not resolve to a public website.',
  redirect: 'The page redirected away. Open the restaurant’s public page and copy its final HTTPS address.',
  format: 'That page did not return supported public HTML.',
  empty: 'I couldn’t find restaurant content in the public HTML. Try a menu or visit page.',
  limit: 'The capture limit for this workspace has been reached.',
  session: 'Reload Bagged to start a new capture session.',
  busy: 'A capture is already running. Try again shortly.',
};

export function createSiteMigration({ access, revision, apply, preview }) {
  const panel = byId('migration-panel');
  const form = byId('migration-form');
  const input = byId('migration-url');
  const start = byId('migration-start');
  const ready = byId('migration-review');
  const status = byId('migration-status');
  const cancel = byId('migration-stop');
  const snapshot = byId('migration-snapshot');
  const applyButton = byId('migration-apply');
  const source = byId('migration-source');
  const close = byId('migration-close');
  const view = byId('migration-preview');
  const complete = byId('migration-complete');
  const screenshotArea = byId('migration-image');
  const checkboxes = [...ready.querySelectorAll('input[type=checkbox]')];
  let job;
  let review;
  let writing = false;
  let importedPageId;

  function screen(state) {
    panel.dataset.screen = state;
    form.hidden = start.hidden = state !== 'entry';
    ready.hidden = applyButton.hidden = state !== 'review';
    complete.hidden = view.hidden = state !== 'complete';
    source.hidden = state !== 'review';
    panel.querySelector('.migration-body').scrollTop = 0;
  }

  function progress(text, pending = false) {
    status.textContent = text;
    status.hidden = !text;
    if (pending) status.dataset.state = 'pending';
    else delete status.dataset.state;
    cancel.hidden = !pending || writing;
    start.disabled = pending;
    close.disabled = writing;
    source.disabled = pending || writing;
  }

  function updateApply() {
    applyButton.disabled = !review || writing || !checkboxes.some(choice => choice.value !== 'layout' && !choice.disabled && choice.checked);
  }

  function display(capture, baseline) {
    review = { capture, baseline };
    screen('review');
    snapshot.hidden = true;
    snapshot.removeAttribute('src');
    byId('migration-review-label').textContent = capture.name || 'Captured restaurant';
    byId('migration-source-detail').textContent = `Captured ${capture.pages.length} public ${capture.pages.length === 1 ? 'page' : 'pages'} from ${new URL(capture.source).hostname}.`;
    byId('migration-home-detail').textContent = [capture.heading, capture.description].filter(Boolean).join(' · ');
    byId('migration-visit-detail').textContent = [...capture.hours, ...capture.details].join(' · ');
    byId('migration-visit-note').hidden = !capture.visitNeedsReview;
    const list = byId('migration-menu-detail');
    list.replaceChildren(...capture.menu.map(item => {
      const line = document.createElement('li');
      line.textContent = item.name + (item.price ? ' · ' + item.price : '');
      return line;
    }));
    byId('migration-currency').textContent = capture.uncertainPrices
      ? `${capture.uncertainPrices} price${capture.uncertainPrices === 1 ? '' : 's'} without confirmed USD will be left blank.`
      : '';
    byId('migration-layout-detail').textContent = capture.layout === 'counter' ? 'Counter' : capture.layout === 'market' ? 'Market' : 'Editorial';
    const available = { home: Boolean(capture.name || capture.heading || capture.description),
      visit: Boolean(capture.hours.length || capture.details.length), menu: Boolean(capture.menu.length), layout: true };
    for (const box of checkboxes) {
      box.disabled = !available[box.value];
      box.checked = available[box.value] && box.value !== 'layout';
      box.closest('label').hidden = !available[box.value];
    }
    updateApply();
  }

  byId('public-migration').addEventListener('click', () => { if (access() && !panel.open) panel.showModal(); });
  panel.addEventListener('cancel', event => { if (writing) event.preventDefault(); });
  panel.addEventListener('close', () => {
    if (!job) return;
    job.abort();
    job = null;
    review = null;
    screen('entry');
    progress('');
  });
  cancel.addEventListener('click', () => job?.abort());
  source.addEventListener('click', () => {
    review = null;
    screen('entry');
    input.focus();
  });
  view.addEventListener('click', () => {
    panel.close();
    preview(importedPageId);
  });
  ready.addEventListener('change', updateApply);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const token = access();
    if (job || writing || !token) return;
    const controller = new AbortController();
    job = controller;
    review = null;
    screen('entry');
    updateApply();
    progress('Reading the public page…', true);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(28_000)]);
      const response = await fetch('/demo/capture', { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, url: input.value.trim() }), signal });
      const result = await response.json();
      signal.throwIfAborted();
      if (!response.ok) {
        progress(captureErrors[result.error] || 'I couldn’t read this public page. Try its final HTTPS address.');
        return;
      }
      const baseline = await revision(signal);
      signal.throwIfAborted();
      display(result.capture, baseline);
      const hidden = byId('migration-snapshot-note');
      hidden.textContent = 'Building a static screenshot…';
      screenshotArea.hidden = false;
      screenshotArea.dataset.loading = '';
      progress('Preparing the screenshot…', true);
      let image = '';
      try { image = await makeSnapshot(result.capture.snapshot, signal); } catch { /* Draft review remains usable. */ }
      if (job !== controller) return;
      delete screenshotArea.dataset.loading;
      if (image) {
        snapshot.src = image;
        snapshot.hidden = false;
        hidden.textContent = 'Static screenshot reconstructed from the public page. Scripts, custom stylesheets and external assets may be missing.';
      } else {
        screenshotArea.hidden = true;
        hidden.textContent = 'A screenshot was unavailable. You can still review the captured content.';
      }
      progress('');
      byId('migration-review-label').focus({ preventScroll: true });
    } catch {
      if (job === controller) progress(controller.signal.aborted ? 'Capture stopped.' : 'The capture did not finish. Try again.');
    } finally {
      if (job === controller) job = null;
    }
  });
  applyButton.addEventListener('click', async () => {
    if (!review || writing || applyButton.disabled) return;
    const current = review;
    const capture = current.capture;
    const content = {};
    for (const choice of checkboxes) {
      if (!choice.checked || choice.disabled) continue;
      if (choice.value === 'home') content.home = { name: capture.name, heading: capture.heading.slice(0, 120), description: capture.description };
      if (choice.value === 'visit') content.visit = { hours: capture.hours, details: capture.details };
      if (choice.value === 'menu') content.menu = capture.menu;
      if (choice.value === 'layout') content.layout = capture.layout;
    }
    job?.abort();
    job = null;
    writing = true;
    updateApply();
    progress('Creating editable drafts…', true);
    try {
      const result = await apply(current.baseline, content);
      if (review !== current) return;
      const count = result.saved.filter(key => key !== 'layout').length;
      review = null;
      importedPageId = result.draftIds?.[0];
      const receipt = count ? `Created ${count} private ${count === 1 ? 'draft' : 'drafts'}. Open the Preview page list to see them.`
        : 'These sections already have drafts or need another review.';
      const detail = result.failed ? receipt + ' The import stopped before every draft could be created.'
        : receipt + (result.undo ? ' Use workspace Undo to revert this import.' : '');
      screen(count ? 'complete' : 'entry');
      byId('migration-receipt').textContent = count ? detail : '';
      progress(count ? '' : detail);
      if (count) byId('migration-complete-title').focus({ preventScroll: true });
    } catch (error) {
      if (review === current) {
        review = null;
        screen('entry');
        progress(workspaceErrorMessage(error, 'The import could not finish.'));
      }
    } finally {
      writing = false;
      close.disabled = false;
      source.disabled = false;
      updateApply();
    }
  });
  return {
    reset() {
      job?.abort();
      job = null;
      review = null;
      writing = false;
      importedPageId = undefined;
      input.value = '';
      screen('entry');
      progress('');
      updateApply();
      if (panel.open) panel.close();
    },
  };
}
