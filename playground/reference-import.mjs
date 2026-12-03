import { workspaceErrorMessage, WorkspaceMessage } from './workspace.mjs';
import { isReferenceImageReady, planReferencePages, selectReferenceContent } from './reference-replacement.mjs';

const steps = [
  ['discover', 'Finding pages'], ['capture', 'Reading layouts'], ['layout', 'Choosing editable sections'],
  ['media', 'Collecting images'], ['drafts', 'Building WordPress drafts'], ['save', 'Saving the new copy'],
];
const maximumResponseChars = 10_000_000;
const missingImageBatch = 24;

const messages = {
  url: 'Enter the public HTTPS address of the site you want to use.',
  purpose: 'Close Import and open it again to continue.',
  busy: 'An import is already running. Wait for it to finish or cancel it.',
  limit: 'This workspace has reached its import limit.',
  unavailable: 'Website import is currently unavailable.',
  'fixture-source': 'Use https://bagged-fixture.example.org/ or its /archive page in this private test workspace.',
  session: 'Reload Bagged to renew your verified workspace.',
  continuation: 'The extra capture is no longer available. You can use the pages already reviewed.',
  'continuation-unavailable': 'The extra capture is no longer available. You can use the pages already reviewed.',
};
const routeReasons = {
  'access-restricted': 'The source restricts access', 'not-found': 'The page no longer exists',
  'rate-limited': 'The source is receiving too many requests', 'robots-excluded': 'The source excludes this page from crawling',
  'robots-unavailable': 'The source’s crawl rules could not be read', 'page-limit': 'Reached the capture limit',
  'time-limit': 'Reached the capture time limit', 'non-content-query': 'Filter or other alternate view',
  'outside-import-scope': 'Account, shop tool, or non-page resource', 'redirect-outside-scope': 'Redirects outside this site',
  'format': 'Unsupported file format', 'size': 'Exceeded the file size limit', 'timeout': 'The source took too long to respond',
};
const crawlRuleErrors = {
  timeout: 'The site took too long to return its crawl rules. Try again in a moment.',
  network: 'Bagged couldn’t connect to the site to check its crawl rules. Try again in a moment.',
  'rate-limited': 'The site is limiting automated requests. Wait before trying again.',
  'access-restricted': 'The site blocked Bagged from reading its crawl rules.',
};
const photoFailureLabels = {
  count: 'beyond the photo limit',
  bytes: 'beyond the total file size limit',
  deadline: 'timed out',
  unsupported: 'unsupported format',
  oversize: 'too large',
  unavailable: 'unavailable from the source',
  restricted: 'blocked by the source',
  rateLimited: 'rate-limited by the source',
};

function serverError(code) {
  return new WorkspaceMessage(messages[code] || 'Bagged couldn’t read the public website. Check the address and try again.');
}

async function readReview(request, signal, report) {
  const response = await fetch('/demo/reference-import', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request), signal });
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
    const result = await response.json().catch(() => ({}));
    if (response.ok && result.review) return result.review;
    throw serverError(result.error);
  }
  const decoder = new TextDecoderStream();
  let pending = '';
  let review;
  for await (const chunk of response.body.pipeThrough(decoder)) {
    pending += chunk;
    if (pending.length > maximumResponseChars) throw new WorkspaceMessage('The result is too large to display.');
    while (pending.includes('\n')) {
      const end = pending.indexOf('\n');
      const line = pending.slice(0, end);
      pending = pending.slice(end + 1);
      if (!line) continue;
      const entry = JSON.parse(line);
      if (entry.type === 'progress') report(entry);
      if (entry.type === 'result') review = entry.review;
      if (entry.type === 'error') throw serverError(entry.error);
    }
  }
  signal.throwIfAborted();
  if (!review) throw serverError('network');
  return review;
}

export function createReferenceImport({ access, begin, build, replace }) {
  const get = id => document.getElementById(id);
  const panel = get('migration-panel');
  const body = panel.querySelector('.migration-body');
  const source = get('reference-source');
  const url = get('reference-url');
  const progress = get('reference-progress');
  const progressTitle = get('reference-progress-title');
  const progressContext = get('reference-progress-context');
  const progressDetail = get('reference-progress-detail');
  const stageCount = get('reference-stage-count');
  const stageList = get('reference-stages');
  const reviewPanel = get('reference-review');
  const reviewSummary = get('reference-review-summary');
  const replacementNote = get('reference-build-note');
  const reviewSource = get('reference-review-source');
  const pageCount = get('reference-page-count');
  const photoCount = get('reference-photo-count');
  const recapGallery = get('reference-recap-gallery');
  const details = get('reference-details');
  const detailsSummary = get('reference-details-summary');
  const continueReview = get('reference-continue');
  const selectionLimit = get('reference-selection-limit');
  const routes = get('reference-routes');
  const visualImage = get('reference-visual-image');
  const visualLabel = get('reference-visual-label');
  const media = get('reference-media');
  const mediaList = get('reference-media-list');
  const navigation = get('reference-navigation');
  const navigationTrees = get('reference-navigation-trees');
  const identity = get('reference-identity');
  const identityFields = get('reference-identity-fields');
  const externalLinks = get('reference-external-links');
  const externalLinksList = get('reference-external-links-list');
  const close = get('reference-close');
  const find = get('reference-start');
  const makeDrafts = get('reference-build');
  const error = get('reference-error');
  let operation;
  let current;
  let scored;
  let draftPageIds = [];
  let activeStage = -1;

  const stageNodes = steps.map(([, title]) => {
    const item = document.createElement('li');
    item.textContent = title;
    stageList.append(item);
    return item;
  });
  const mediaStage = stageNodes[steps.findIndex(([key]) => key === 'media')];

  function show(state) {
    panel.dataset.screen = state;
    source.hidden = find.hidden = state !== 'source';
    progress.hidden = state !== 'progress';
    reviewPanel.hidden = makeDrafts.hidden = state !== 'review';
    close.disabled = false;
    close.textContent = state === 'progress' ? 'Cancel import' : 'Close';
    if (body) body.scrollTop = 0;
    if (state === 'source') url.focus();
    if (state === 'progress') progressTitle.focus();
    if (state === 'review') get('reference-review-title').focus();
  }

  function report({ stage, detail, completed, total, preview, committing }) {
    const index = steps.findIndex(([key]) => key === stage);
    if (index < activeStage || index < 0) return;
    if (activeStage !== index) {
      activeStage = index;
      progress.dataset.stage = stage;
      stageNodes.forEach((node, position) => {
        node.dataset.status = position < index ? 'complete' : position === index ? 'active' : 'waiting';
        if (position === index) node.setAttribute('aria-current', 'step');
        else node.removeAttribute('aria-current');
      });
      progressTitle.textContent = stageNodes[index].textContent;
    }
    if (detail !== progressDetail.textContent) progressDetail.textContent = detail ?? '';
    if (preview?.mime === 'image/jpeg' && typeof preview.data === 'string' && preview.data.length <= 123_000) {
      const previewKind = preview.source === 'sanitized-source' ? 'source layout' : 'reconstructed layout';
      visualImage.alt = `${preview.title} · ${preview.viewport} ${previewKind}`;
      visualLabel.textContent = visualImage.alt;
      visualImage.src = `data:image/jpeg;base64,${preview.data}`;
    }
    const hasCount = stage !== 'discover' && Number.isInteger(completed) && Number.isInteger(total) &&
      total > 0 && completed >= 0 && completed <= total && !/\b\d+ of \d+\b/.test(detail ?? '');
    const count = hasCount ? `${completed} of ${total}` : '';
    if (stageCount.textContent !== count) stageCount.textContent = count;
    stageCount.hidden = !hasCount;
    if (stage === 'save' && committing) close.disabled = true;
  }

  function clearPreview() {
    visualImage.hidden = visualLabel.hidden = true;
    visualImage.removeAttribute('src');
  }

  visualImage.addEventListener('load', () => {
    if (visualImage.naturalWidth > 0) visualImage.hidden = visualLabel.hidden = false;
  });
  visualImage.addEventListener('error', clearPreview);

  function describeProgress(address, starter) {
    const sourceUrl = URL.parse(address);
    const sourceName = sourceUrl?.protocol === 'https:' ? sourceUrl.origin + (sourceUrl.pathname === '/' ? '' : sourceUrl.pathname) : '';
    const savedCopy = starter === 'scratch' ? 'Saved Scratch copy' : starter === 'bakery' ? 'Saved Bakery copy' : 'Saved browser copy';
    progressContext.textContent = [sourceName, savedCopy].filter(Boolean).join(' · ');
    progressContext.hidden = false;
  }

  function missingPhotos(images, assets, ready) {
    const readyIds = new Set(ready.map(asset => asset.id));
    const assetsById = new Map(assets.map(asset => [asset.id, asset]));
    const missing = new Map();
    for (const image of images) {
      if (readyIds.has(image.mediaId)) continue;
      const candidate = assetsById.get(image.mediaId);
      const label = image.alt || 'Page image';
      const key = image.mediaId || [label, image.width, image.height, image.reason].join('|');
      if (!missing.has(key)) missing.set(key, { ...image, label, reason: candidate?.reason || image.reason, failure: candidate?.failure });
    }
    return [...missing.values()];
  }

  function sourcePhoto(asset, alt) {
    const photo = document.createElement('img');
    photo.alt = alt;
    photo.decoding = 'async';
    photo.src = `data:${asset.mime};base64,${asset.data}`;
    return photo;
  }

  function showRecapGallery(ready, logoId) {
    const photos = ready.filter(asset => asset.id !== logoId);
    recapGallery.replaceChildren(...(photos.length ? photos : ready).slice(0, 3).map(asset => {
      const item = document.createElement('figure');
      const logo = asset.id === logoId;
      item.className = logo ? 'reference-recap-photo reference-recap-logo' : 'reference-recap-photo';
      item.append(sourcePhoto(asset, logo ? 'Header logo' : asset.alt || 'Photo from the source site'));
      return item;
    }));
  }

  function showMedia(ready, missing, logoId) {
    const summary = get('reference-media-summary');
    const reasons = new Map();
    for (const { failure } of missing) {
      const label = Object.hasOwn(photoFailureLabels, failure) ? photoFailureLabels[failure] : 'without a usable source';
      reasons.set(label, (reasons.get(label) ?? 0) + 1);
    }
    summary.textContent = [...reasons].sort(([, first], [, second]) => second - first)
      .map(([label, count]) => `${count} ${label}`).join(' · ');
    summary.hidden = !reasons.size;
    const approved = ready.map(asset => {
      const item = document.createElement('li');
      item.className = 'reference-media-item';
      const photo = sourcePhoto(asset, '');
      photo.loading = 'lazy';
      const name = document.createElement('span');
      name.textContent = asset.id === logoId ? 'Header logo' : asset.alt || 'Source photo';
      if (asset.width && asset.height) {
        const dimensions = document.createElement('small');
        dimensions.textContent = `${asset.width} × ${asset.height} px`;
        name.append(dimensions);
      }
      item.append(photo, name);
      return item;
    });
    function missingRow(image) {
      const item = document.createElement('li');
      item.className = 'reference-missing-media';
      const name = document.createElement('strong');
      const detail = document.createElement('small');
      name.textContent = image.label;
      const dimensions = image.width && image.height ? `Suggested size ${image.width} × ${image.height} px.` : '';
      detail.textContent = [dimensions, image.reason || 'Choose a replacement in WordPress.'].filter(Boolean).join(' ');
      item.append(name, detail);
      return item;
    }
    const remaining = [...missing];
    const unresolved = [];
    const moreRow = document.createElement('li');
    const more = document.createElement('button');
    more.className = 'button secondary';
    more.type = 'button';
    moreRow.append(more);
    function showMissingBatch(focus = false) {
      const batch = remaining.splice(0, missingImageBatch).map(missingRow);
      unresolved.push(...batch);
      const next = Math.min(remaining.length, missingImageBatch);
      if (next) more.textContent = `Show ${next} more ${next === 1 ? 'replacement' : 'replacements'}`;
      mediaList.replaceChildren(...approved, ...unresolved, ...(next ? [moreRow] : []));
      if (focus && batch.length) {
        batch[0].tabIndex = -1;
        batch[0].focus();
      }
    }
    more.addEventListener('click', () => showMissingBatch(true));
    showMissingBatch();
    media.hidden = !approved.length && !missing.length;
  }

  function showIdentity(data, assets) {
    identityFields.replaceChildren();
    const logo = data?.logo;
    const ready = logo?.mediaId && assets.some(asset => asset.id === logo.mediaId && isReferenceImageReady(asset));
    const logoSize = logo?.width && logo?.height ? ` Suggested size ${logo.width} × ${logo.height} px.` : '';
    const logoDetails = logo && (ready ? 'Ready to import.' : `Add a logo in WordPress after importing.${logoSize}`);
    for (const [field, value] of [['Site title', data?.title], ['Tagline', data?.tagline], ['Header logo', logoDetails]]) {
      if (!value) continue;
      const label = document.createElement('dt');
      const content = document.createElement('dd');
      label.textContent = field;
      content.textContent = value;
      identityFields.append(label, content);
    }
    identity.hidden = !identityFields.children.length;
  }

  function linkList(entries) {
    const list = document.createElement('ul');
    for (const entry of entries) {
      const item = document.createElement('li');
      item.textContent = entry.label;
      if (entry.children?.length) item.append(linkList(entry.children));
      list.append(item);
    }
    return list;
  }

  function showNavigation(data) {
    navigationTrees.replaceChildren();
    for (const [key, name] of [['header', 'Header'], ['footer', 'Footer']]) {
      if (!data?.[key]?.length) continue;
      const title = document.createElement('p');
      title.textContent = name;
      navigationTrees.append(title, linkList(data[key]));
    }
    navigation.hidden = !navigationTrees.children.length;
  }

  function showReview(data, continuing = false) {
    if (!continuing && !data.pages.length && data.robotsFailure) {
      show('source');
      showError(new WorkspaceMessage(crawlRuleErrors[data.robotsFailure] || 'Bagged couldn’t read the site’s crawl rules. Check the address or try another site.'));
      return;
    }
    scored = data;
    draftPageIds = planReferencePages(data, continuing ? draftPageIds : []);
    const planned = new Set(draftPageIds);
    const inspiration = data.purpose === 'inspiration';
    const drafts = new Map(data.pages.map(page => [page.id, page]));
    const { incoming, images, identity: brand, navigation: menus } = selectReferenceContent(data, draftPageIds);
    const ready = draftPageIds.length ? incoming.filter(isReferenceImageReady) : [];
    const missing = inspiration ? [] : missingPhotos(images, incoming, ready);
    const logoId = brand?.logo?.mediaId;
    const count = data.routes.length;
    const parentRows = data.routes.slice(0, 400).map(route => {
      const draft = drafts.get(route.id);
      const item = document.createElement('li');
      if (!planned.has(route.id)) item.className = 'reference-route-not-included';
      const title = document.createElement('span');
      title.textContent = draft?.title || route.title || route.url;
      const path = document.createElement('small');
      path.textContent = URL.parse(route.url)?.pathname ?? '';
      if (inspiration && draft) {
        const photos = draft.sections.filter(section => section.type === 'image').length;
        if (photos) path.textContent += ` · ${photos} photo ${photos === 1 ? 'slot' : 'slots'}`;
      }
      if (!draft) {
        const labels = { skipped: 'Outside this import', failed: 'Could not read this page', redirected: 'Uses another destination' };
        const reason = routeReasons[route.reason];
        path.textContent += ` · ${labels[route.status] || 'Reference only'}${reason ? ` · ${reason}` : ''}`;
      } else if (!planned.has(route.id)) {
        path.textContent += ' · Beyond this copy’s draft limit';
      } else if (route.retried) {
        path.textContent += ' · Recovered after retry';
      }
      item.append(title, path);
      return item;
    });
    routes.replaceChildren(...parentRows);
    routes.scrollTop = mediaList.scrollTop = 0;
    makeDrafts.disabled = !draftPageIds.length;
    replacementNote.hidden = !draftPageIds.length;
    const hostname = URL.parse(data.source || data.routes[0]?.url || '')?.hostname;
    reviewSource.textContent = brand?.title?.trim() || hostname || '';
    reviewSource.hidden = !reviewSource.textContent;
    pageCount.textContent = String(draftPageIds.length);
    photoCount.textContent = String(ready.length);
    if (!draftPageIds.length) {
      reviewSummary.textContent = drafts.size ? 'This import is too large to build as one copy.' : 'No pages are ready to build.';
    } else {
      reviewSummary.textContent = inspiration ? 'These layouts leave room for your own photos.' : 'You can edit these drafts in WordPress after importing.';
    }
    const notices = [];
    if (draftPageIds.length && draftPageIds.length < drafts.size) {
      notices.push(`This copy fits ${draftPageIds.length} of the ${drafts.size} pages Bagged prepared.`);
    }
    if (missing.length) notices.push(`${missing.length} ${missing.length === 1 ? 'image replacement' : 'image replacements'} to review in WordPress.`);
    selectionLimit.textContent = notices.join(' ');
    selectionLimit.hidden = !notices.length;
    const { requestedPages = 0, responsiveSourcePages = 0, sourcePagesWithOmittedStyles = 0 } = data.evidenceSummary ?? {};
    const stylesheetText = sourcePagesWithOmittedStyles ? ' Some source styles could not be included.' : '';
    const layoutText = requestedPages ? responsiveSourcePages
      ? ` Desktop and phone source layouts were captured for ${responsiveSourcePages} of ${requestedPages} sampled pages.${stylesheetText}`
      : ' Editable layouts use the page content captured from the source.' : '';
    detailsSummary.textContent = `${count} ${count === 1 ? 'address found' : 'addresses found'}.${layoutText}${data.truncated ? ' The scan reached its limit.' : ''}`;
    if (!continuing) details.open = false;
    showIdentity(brand, incoming);
    showRecapGallery(ready, logoId);
    showMedia(ready, missing, logoId);
    showNavigation(menus);
    const links = (data.externalLinks ?? []).slice(0, 80).flatMap(link => {
      const address = URL.parse(link.url);
      if (!address || address.protocol !== 'https:') return [];
      const item = document.createElement('li');
      item.textContent = [link.label, address.hostname + (address.pathname === '/' ? '' : address.pathname)].filter(Boolean).join(' · ');
      return [item];
    });
    externalLinksList.replaceChildren(...links);
    externalLinks.hidden = !links.length;
    const findings = get('reference-findings');
    const labels = new Map(data.routes.map(route => [route.id, drafts.get(route.id)?.title || route.title]));
    const issueCounts = new Map();
    for (const issue of data.reviewIssues ?? []) {
      if (typeof issue.reason !== 'string') continue;
      const line = [issue.label || labels.get(issue.pageId), issue.reason].filter(Boolean).join(' · ');
      issueCounts.set(line, (issueCounts.get(line) ?? 0) + 1);
    }
    get('reference-findings-list').replaceChildren(...[...issueCounts].slice(0, 100).map(([line, occurrences]) => {
      const item = document.createElement('li');
      item.textContent = occurrences > 1 ? `${line} (${occurrences} occurrences)` : line;
      return item;
    }));
    findings.hidden = !issueCounts.size;
    continueReview.hidden = !data.continuation?.handle;
    show('review');
  }

  function showError(problem, fallback) {
    error.textContent = workspaceErrorMessage(problem, fallback);
    error.hidden = false;
  }

  async function work(action, next, restore, fallback) {
    if (operation) return;
    const controller = new AbortController();
    const pending = { controller, restore };
    operation = pending;
    error.hidden = true;
    try {
      const result = await action(controller.signal, entry => {
        if (operation === pending && !controller.signal.aborted) report(entry);
      });
      if (operation === pending && !controller.signal.aborted) next(result);
    } catch (problem) {
      if (operation !== pending) return;
      restore();
      if (!controller.signal.aborted) showError(problem, fallback);
    } finally {
      if (operation === pending) operation = undefined;
    }
  }

  function cancelWork() {
    const pending = operation;
    if (!pending || close.disabled) return;
    operation = undefined;
    pending.controller.abort();
    pending.restore();
  }

  source.addEventListener('submit', event => {
    event.preventDefault();
    const token = access();
    if (!token) return;
    const fields = new FormData(source);
    const address = fields.get('url');
    const purpose = fields.get('purpose');
    void work(async (signal, publishProgress) => {
      clearPreview();
      mediaStage.textContent = purpose === 'inspiration' ? 'Preparing photo slots' : 'Collecting images';
      activeStage = -1;
      describeProgress(address);
      publishProgress({ stage: 'discover', detail: 'Checking your saved copy before reading the source.' });
      show('progress');
      const baseline = await begin(signal);
      signal.throwIfAborted();
      current = baseline;
      describeProgress(address, current.launch?.starter);
      publishProgress({ stage: 'discover', detail: 'Checking the source and looking for public pages.' });
      return readReview({ url: address, purpose, token }, signal, publishProgress);
    }, showReview, () => show('source'), 'Couldn’t prepare the site. The saved copy is still available.');
  });

  continueReview.addEventListener('click', () => {
    const token = access();
    const continuation = scored?.continuation?.handle;
    if (!token || !continuation || operation) return;
    continueReview.hidden = true;
    void work((signal, publishProgress) => {
      activeStage = -1;
      publishProgress({ stage: 'discover', detail: 'Looking for more pages without reopening the pages already reviewed.' });
      show('progress');
      return readReview({ continuation, token }, signal, publishProgress);
    }, data => showReview(data, true), () => show('review'), 'Couldn’t find more pages. You can use the pages already reviewed.');
  });
  makeDrafts.addEventListener('click', () => {
    if (!draftPageIds.length) return;
    const baseline = current;
    void work(async (signal, publishProgress) => {
      activeStage = -1;
      publishProgress({ stage: 'drafts', detail: 'Opening a separate blank WordPress copy.' });
      show('progress');
      let prepared;
      try {
        prepared = await build(baseline, scored, draftPageIds, signal, publishProgress);
        signal.throwIfAborted();
        publishProgress({ stage: 'save', detail: 'Checking the saved copy before opening your drafts.' });
        await replace(baseline, prepared, signal, publishProgress);
      } finally {
        prepared?.dispose();
      }
    }, () => panel.close(), () => show('review'), 'Couldn’t finish the import. Your previous copy is still available.');
  });

  close.addEventListener('click', () => {
    if (operation) cancelWork();
    else panel.close();
  });
  panel.addEventListener('cancel', event => {
    if (!operation) return;
    event.preventDefault();
    cancelWork();
  });
  function reset() {
    const pending = operation;
    operation = undefined;
    pending?.controller.abort();
    current = scored = undefined;
    draftPageIds = [];
    error.hidden = true;
    clearPreview();
    progressContext.hidden = true;
    routes.replaceChildren();
    recapGallery.replaceChildren();
    mediaList.replaceChildren();
    navigationTrees.replaceChildren();
    identityFields.replaceChildren();
    externalLinksList.replaceChildren();
  }

  panel.addEventListener('close', () => { if (!panel.open) reset(); });
  return {
    open() {
      if (!access() || panel.open) return;
      reset();
      source.reset();
      panel.showModal();
      show('source');
    },
    reset() {
      reset();
      if (panel.open) panel.close();
    },
  };
}
