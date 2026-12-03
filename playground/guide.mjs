import { clearCopy, CONTENT_ARCHIVE_FORMAT, copyRevision, ExpiredSavedCopy, InvalidSavedCopy, loadCopy, readCopyRevision, restorePreviousCopy, saveCopy, SavedCopyConflict, SESSION_LIFETIME_MS, workspaceStorageName } from './storage.mjs';
import { askWordPress, completedTemplateAddition, currentPreviewPath, currentWordPressView, exportWordPressContent, exportWordPressCopy, isWordPressDashboard, nativeSaveSurface, nativeScreen, playgroundOrigins, prepareWordPressDownload, restoreWordPressDatabase, undoEditorView, WorkspaceArchiveLimit, WorkspaceMessage, workspaceErrorMessage } from './workspace.mjs';
import { createWorkspaceTour } from './workspace-tour.mjs';
import { setWordPressReference } from './wordpress-reference.mjs';
import { observeSessionChanges } from './session-changes.mjs';
import { createEditingAssistant } from './assistant.mjs';
import { uploadAssistantImage } from './assistant-media.mjs';
import { checkStorefront } from './launch-check.mjs';
import { createReferenceImport } from './reference-import.mjs';
import { stageReferenceCopy, commitReferenceCopy } from './reference-replacement.mjs';
import { materializeHostedBlueprintResources } from './hosted-reference-resources.mjs';
import { createPortfolioExport, PortfolioError, readPortfolioManifest } from './portfolio-export.mjs';

const byId = id => document.getElementById(id);
const startButton = byId('start');
const cancelButton = byId('cancel');
const freshButton = byId('fresh');
const scratchButton = byId('scratch');
const clearButton = byId('clear-copy');
const starterOptions = byId('starter-options');
const runtime = byId('runtime');
const workspace = byId('workspace');
const replayGuidance = byId('replay-editor-guidance');
const previewPanel = byId('preview-panel');
const previewLoading = byId('preview-loading');
const previewLoadingTitle = byId('preview-loading-title');
const compactLayout = matchMedia('(max-width: 1024px)');
const navigation = byId('workspace-nav');
const navigationToggle = byId('toggle-navigation');
const workspaceViewToggle = byId('workspace-view-toggle');
const progressRow = byId('progress-row');
const progress = byId('progress');
const progressCount = byId('progress-count');
const startupScene = byId('startup-scene');
const fallback = byId('fallback');
const verificationDialog = byId('verification-dialog');
const verificationTitle = byId('verification-title');
const verificationDetail = byId('verification-detail');
const verificationRetry = byId('verification-retry');
const challengeWidget = byId('challenge');
const dialog = byId('confirm-reset');
let resetTarget = null;
const saveDialog = byId('confirm-save');
const undoDialog = byId('confirm-undo');
const skipUndoConfirmation = byId('skip-undo-confirmation');
const handoff = byId('handoff-panel');
const notice = byId('editor-notice');
const copyStatus = byId('copy-status');
const saveCopyButton = byId('save-copy');
const undoButton = byId('undo-copy');
const saveToast = byId('save-toast');
const saveToastTitle = byId('save-toast-title');
const saveToastDetail = byId('save-toast-detail');
const saveToastStatus = byId('save-toast-status');
const saveToastDismiss = byId('save-toast-dismiss');
const launchPanel = byId('stage-message');
const pageSelect = byId('preview-page');
const previewSizes = byId('preview-sizes');
const sizeButtons = [...document.querySelectorAll('button[data-size]')];
const previewModeButtons = [...document.querySelectorAll('button[data-preview-mode]')];
const inspectHint = byId('inspect-hint');
const inspectDesign = byId('inspect-design');
const nativeButtons = [...document.querySelectorAll('[data-native]')];
const liveControls = [...workspace.querySelectorAll('button, select')];
const turnstileFixture = document.body.dataset.turnstileFixture === 'yes';
const hostedReferenceCandidate = document.body.dataset.hostedReferenceCandidate === 'yes';
const sitekey = document.body.dataset.sitekey;
const launchButtons = [startButton, freshButton, scratchButton, clearButton];
const bakeryControls = [...document.querySelectorAll('[data-bakery-only]')];
let active = null;
let replacement = null;
let turnstileScript = null;
let saved = null;
let savedInvalid = false;
let unreadableRevision;
let hasStorage = false;
let offeredSaved = true;
const copyUpdates = typeof BroadcastChannel === 'function' ? new BroadcastChannel(`${workspaceStorageName}-copy`) : null;
let resetting = false;
let checkingStorage = true;
let lastChoice;
let saveToastTimer;
const tour = createWorkspaceTour({
  onPanel: panel => setNavigation(panel === 'navigation'),
  onComplete: starter => {
    if (active?.starter !== starter || !assistant.startGuide(starter)) return false;
    setNavigation(false);
    return true;
  },
});
const viewKey = 'bagged-workspace-view';
const skipUndoKey = 'bagged-skip-undo-confirmation';
const guidanceKey = 'bagged-editor-guidance-v2';
const assistant = createEditingAssistant({
  context: () => active?.client && !workspace.hidden ? {
    identity: active.client, starter: active.starter, createdAt: active.createdAt, access: active.assistant, admin: active.mode === 'admin',
    checkpoint: copyRevision(active.savedCopy), content: active.content,
  } : null,
  read: (signal, query) => timed(askWordPress(active.client, 'assistant-fields', { query }), signal, 12_000),
  check: async signal => {
    const launch = active;
    const { previewPages, siteOrigin, starter } = await timed(askWordPress(launch.client, 'state'), signal, 12_000);
    return checkStorefront({
      pages: previewPages.filter(page => !(starter === 'scratch' && page.path === '/' && !page.id)),
      origin: siteOrigin, signal,
      request: async (path, scanSignal) => {
        const query = new URLSearchParams({ bagged_inspect: crypto.randomUUID().replaceAll('-', ''), bagged_parent: location.origin });
        const response = await timed(launch.client.request({ url: path + (path.includes('?') ? '&' : '?') + query }), scanSignal, 8000);
        if (response.httpStatusCode === 200) return response;
        if (path === '/') {
          // Playground can turn the scoped root into a directory redirect. Render that same front page locally.
          const home = new URL(siteOrigin);
          const uri = home.pathname + '?' + query;
          return timed(launch.client.run({
            code: `<?php
              define('WP_USE_THEMES', true);
              // Skip Playground's auto-login redirect for this anonymous public-page render.
              $_COOKIE['playground_auto_login_already_happened'] = '1';
              require '/wordpress/wp-load.php';
              remove_action('template_redirect', 'redirect_canonical');
              require '/wordpress/wp-blog-header.php';`,
            relativeUri: uri, protocol: home.protocol.slice(0, -1),
            $_SERVER: { HTTP_HOST: home.host, REQUEST_URI: uri, SERVER_NAME: home.hostname, REQUEST_METHOD: 'GET',
              SCRIPT_NAME: home.pathname + 'index.php', PHP_SELF: home.pathname + 'index.php' },
            usePrimaryPhp: true,
          }), scanSignal, 8000);
        }
        // Retry only the same trusted path without the inspect arguments.
        return timed(launch.client.request({ url: path }), scanSignal, 8000);
      },
    });
  },
  openFinding: (target, screen) => target ? openInspectedTarget(target) : openAssistantControl(screen),
  apply: (revision, edits) => applyWorkspaceChange(revision, 'assistant-apply', { edits }),
  revision: signal => wordpressChangeId(active.client, signal),
  upload: (revision, file) => applyWorkspaceChange(revision, 'assistant-upload', { file }),
  open: openAssistantControl,
  openShortcut: key => openNative(key, { guidance: true, force: true }),
  openWorkspaceAction(key, beforeOpen) {
    if (key === 'homepage' || key === 'preview') {
      if (!active?.content || active.busy) return false;
      beforeOpen();
      setNavigation(false);
      openCustomerPreview('preview', key === 'homepage' ? '/' : undefined);
      return true;
    }
    if (key === 'inspect') {
      if (!active?.content || active.busy) return false;
      beforeOpen();
      setNavigation(false);
      if (active.mode === 'admin') openCustomerPreview('inspect');
      else changePreviewMode('inspect');
      return true;
    }
    const id = { import: 'public-migration', export: 'portfolio-export', save: 'save-copy', undo: 'undo-copy', reset: 'reset' }[key];
    const button = id && byId(id);
    if (!button || !active?.content || active.busy || button.disabled) return false;
    beforeOpen();
    setNavigation(false);
    if (key === 'export') openExport('wordpress');
    else button.click();
    return true;
  },
  preview: () => byId('view-site').click(),
  undo: () => undoButton.click(),
});
const migration = createReferenceImport({
  access: () => active?.assistant?.captureToken,
  begin: captureReferenceBaseline,
  build: buildReferenceCopy,
  replace: replaceReferenceCopy,
});
byId('public-migration').addEventListener('click', () => migration.open());
const portfolio = createPortfolioExport({
  inPreview: () => active?.mode === 'customer',
  preview: () => openCustomerPreview(),
  closeDialog: closeExport,
  async context(signal) {
    const launch = active;
    if (!launch?.content || launch.mode !== 'customer' || launch.nativePending || launch.busy) {
      throw new PortfolioError('Return to Preview my site to apply your latest WordPress changes, then retry.');
    }
    const scoped = AbortSignal.any([signal, launch.abort.signal]);
    const savedRevision = await wordpressChangeId(launch.client, scoped);
    const { siteOrigin, previewPages } = launch.content;
    const manifest = await readPortfolioManifest(launch.client, siteOrigin, scoped, timed);
    const route = previewPages.find(page => page.path === launch.previewPath && !page.draft);
    const current = manifest.pages.find(page => page.key === (route?.id ? 'post-' + route.id : route?.path === '/specials/' ? 'specials' : ''))?.key;
    return { manifest, savedRevision, current, signal: launch.abort.signal };
  },
  async revision(savedRevision, signal) {
    if (!active || active.mode !== 'customer' || active.nativePending ||
        await wordpressChangeId(active.client, signal) !== savedRevision) {
      throw new PortfolioError('The WordPress copy changed. Check the published pages again to export its latest version.');
    }
  },
  publish: () => openNative('new-page', { guidance: true }),
});

function requestedStarter() {
  const starter = new URLSearchParams(location.search).get('starter');
  return starter === 'bakery' || starter === 'scratch' ? starter : null;
}

function replaceStarterHint(starter) {
  const url = new URL(location.href);
  if (starter) url.searchParams.set('starter', starter);
  else if (url.searchParams.has('starter')) url.searchParams.delete('starter');
  url.searchParams.delete('new');
  if (url.hash === '#fresh' || url.hash === '#scratch') url.hash = '';
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

if (location.hash === '#fresh' || location.hash === '#scratch') {
  const url = new URL(location.href);
  url.searchParams.set('starter', requestedStarter() ?? (location.hash === '#scratch' ? 'scratch' : 'bakery'));
  url.searchParams.set('new', '1');
  url.hash = '';
  history.replaceState(history.state, '', url);
}

function timed(operation, signal, milliseconds) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(milliseconds)]);
  return new Promise((resolve, reject) => {
    const abort = () => reject(deadline.reason);
    if (deadline.aborted) return abort();
    deadline.addEventListener('abort', abort, { once: true });
    Promise.resolve(operation).then(resolve, reject)
      .finally(() => deadline.removeEventListener('abort', abort));
  });
}

function setStage(title, detail, options = {}) {
  const pending = Boolean(options.pending);
  launchPanel.dataset.state = pending ? 'busy' : options.retry ? 'error' : 'idle';
  launchPanel.dataset.choice = options.choice || (pending ? lastChoice : '') || '';
  byId('status').textContent = title;
  byId('status-detail').textContent = detail;
  progressRow.hidden = !pending;
  progressRow.style.removeProperty('--setup-fraction');
  progressCount.hidden = true;
  startupScene.hidden = !pending;
  progress.removeAttribute('value');
  progress.removeAttribute('max');
  progress.removeAttribute('aria-valuetext');
  startButton.hidden = pending || !(options.retry || options.resume);
  startButton.textContent = options.retry ? 'Try again' : 'Resume saved copy';
  cancelButton.hidden = !pending;
  starterOptions.hidden = pending;
  for (const button of launchButtons) button.disabled = pending || checkingStorage || resetting;
  clearButton.hidden = pending || !(saved || savedInvalid);
  fallback.hidden = !options.fallback;
  if (options.fallback) fallback.href = options.fallback;
}

function retire() {
  const previous = active;
  resetTarget = null;
  if (dialog.open) dialog.close();
  closeEditorGuidance(previous);
  workspace.removeAttribute('data-editor-dialog');
  active = null;
  assistant.reset();
  migration.reset();
  closeExport();
  replacement = null;
  if (saveDialog.open) saveDialog.close();
  if (undoDialog.open) undoDialog.close();
  if (verificationDialog.open) verificationDialog.close();
  if (previous) {
    previous.abort.abort();
    clearTimeout(previous.checkpointTimer);
    clearTimeout(previous.expiryTimer);
    clearInterval(previous.checkpointPoll);
    if (previous.stopObserving) void Promise.resolve(previous.stopObserving()).catch(() => {});
  }
  tour.reset();
  runtime.replaceChildren();
  previewLoading.hidden = true;
  runtime.dataset.size = 'full';
  previewSizes.hidden = true;
  setWordPressReference(workspaceViewToggle, 'WordPress');
  for (const button of sizeButtons) button.setAttribute('aria-pressed', String(button.dataset.size === 'full'));
  markNativeScreen();
  byId('copy-tools').hidden = true;
  copyStatus.textContent = '';
  undoButton.disabled = true;
  workspace.hidden = true;
  setNavigation(false);
  launchPanel.hidden = false;
  notice.hidden = true;
  hideSaveToast();
}

function welcome(focus = false, message = '', choice = '') {
  const resume = Boolean(saved && offeredSaved);
  setStage('Choose a starting point.', 'Open a private workspace and make the site yours.', { resume });
  byId('storage-notice').textContent = [message, saved ? 'Starting a new copy replaces the saved copy in this browser.' : ''].filter(Boolean).join(' ');
  if (focus) (choice === 'scratch' ? scratchButton : resume && choice !== 'bakery' ? startButton : freshButton)
    .focus({ preventScroll: true });
}

function launchError(label, detail, fallbackUrl) {
  retire();
  setStage(label, detail, { retry: true, choice: lastChoice, fallback: fallbackUrl });
  byId('storage-notice').textContent = '';
  startButton.focus({ preventScroll: true });
}

function showEditorMessage(text, kind = 'pending') {
  notice.dataset.kind = kind;
  notice.textContent = text;
  notice.hidden = false;
}

function setCopyStatus(state, message) {
  if (!active) return;
  active.copyState = state;
  active.copyMessage = message;
  refreshSave(active);
}

function refreshSave(launch) {
  const pending = launch.mode === 'admin' && launch.nativePending;
  const { copyState, copyMessage } = launch;
  const ready = pending && copyState === 'saved';
  const editorAttention = ['visibility', 'retry'].includes(launch.editorStatus);
  copyStatus.dataset.state = ready ? editorAttention ? 'attention' : 'pending' : copyState || 'pending';
  const message = ready ? pendingEditorLabels[launch.editorStatus] || launch.settingsStatus || 'Editor changes pending' : copyMessage || '';
  if (copyStatus.textContent !== message) copyStatus.textContent = message;
  saveCopyButton.disabled = launch.busy || !hasStorage || !(pending || copyState === 'attention');
}

const saveToastTitles = {
  pending: 'Saving your copy…',
  success: 'Saved to this browser',
  error: 'Couldn’t save your copy',
};
const editorNavigationPrompts = {
  elementor: { error: 'Elementor changes are still open', instruction: 'Wait for autosave or use Bagged Save' },
  block: { error: 'Save your changes first', instruction: 'Wait for autosave or use Bagged Save' },
  settings: { error: 'Save your settings first', instruction: 'Use the Bagged Save button or finish saving in WordPress' },
};

const pendingSettingsLabels = {
  dirty: 'Settings changes pending',
  saving: 'Saving WordPress settings…',
  manual: 'Confirm this change in WordPress',
  incomplete: 'Finish the settings change',
  retry: 'WordPress settings save interrupted',
};
const pendingEditorLabels = {
  saving: 'Saving editor changes…',
  visibility: 'Confirm visibility in the editor',
  retry: 'Autosave paused. Use Save to retry.',
};

function hideSaveToast() {
  clearTimeout(saveToastTimer);
  delete saveToast.dataset.kind;
  saveToastStatus.textContent = '';
  saveToastDismiss.hidden = true;
}

function showSaveToast(detail, kind = 'pending', titles = saveToastTitles) {
  clearTimeout(saveToastTimer);
  const title = titles[kind];
  saveToastTitle.textContent = title;
  saveToastDetail.textContent = detail;
  saveToastStatus.textContent = `${title} ${detail}`;
  saveToastDismiss.hidden = kind !== 'error';
  saveToast.dataset.kind = kind;
  if (kind === 'success') saveToastTimer = setTimeout(hideSaveToast, 5000);
}

function loadTurnstile(signal) {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile);
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const clear = () => {
        clearTimeout(timeout);
        script.removeEventListener('load', loaded);
        script.removeEventListener('error', failed);
      };
      const failed = (reason = 'widget_unavailable') => {
        clear();
        script.remove();
        turnstileScript = null;
        reject(new Error(reason === 'widget_timeout' ? reason : 'widget_unavailable'));
      };
      const loaded = () => {
        if (!window.turnstile?.render) return failed();
        clear();
        resolve(window.turnstile);
      };
      const timeout = setTimeout(() => failed('widget_timeout'), 15_000);
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.addEventListener('load', loaded, { once: true });
      script.addEventListener('error', failed, { once: true });
      document.head.append(script);
    });
  }
  return timed(turnstileScript, signal, 18_000);
}

function showVerification(problem = '') {
  verificationTitle.textContent = problem ? 'Couldn’t finish the check' : 'One quick check';
  const message = problem || 'Complete the check to open your workspace.';
  verificationDetail.textContent = saved ? `${message} Your saved copy stays in this browser.` : message;
  verificationRetry.hidden = !problem;
  if (!verificationDialog.open) verificationDialog.showModal();
  (problem ? verificationRetry : verificationTitle).focus({ preventScroll: true });
}

async function proof(signal) {
  if (turnstileFixture) return 'bagged-local-test';
  if (!sitekey) throw new Error('verification_config');
  const turnstile = await loadTurnstile(signal);
  signal.throwIfAborted();
  let widget;
  let pending = true;
  try {
    const token = new Promise((resolve, reject) => {
      const failure = () => reject(new Error('widget_unavailable'));
      const expired = () => reject(new Error('widget_timeout'));
      const widgetError = code => {
        switch (String(code)) {
          case '110200': reject(new Error('widget_hostname')); break;
          case '110100':
          case '110110': reject(new Error('verification_config')); break;
          case '110600':
          case '110620': expired(); break;
          default: failure();
        }
        return true;
      };
      widget = turnstile.render(challengeWidget, {
        sitekey, action: 'editor_start', appearance: 'interaction-only', theme: 'light',
        size: matchMedia('(max-width: 370px)').matches ? 'compact' : 'normal',
        retry: 'never', 'refresh-expired': 'never', 'refresh-timeout': 'never', 'response-field': false,
        'before-interactive-callback': () => {
          if (pending && !signal.aborted && !verificationDialog.open) showVerification();
        },
        callback: resolve, 'error-callback': widgetError, 'unsupported-callback': failure,
        'expired-callback': expired, 'timeout-callback': expired,
      });
    });
    return await timed(token, signal, 90_000);
  } finally {
    pending = false;
    if (widget !== undefined) {
      try { turnstile.remove(widget); } catch { /* The vendor widget may have already detached. */ }
    }
    challengeWidget.replaceChildren();
    if (verificationDialog.open) verificationDialog.close();
  }
}

function waitForVerificationRetry(signal, error) {
  const messages = {
    verification_config: 'Verification is unavailable for this demo right now.',
    widget_hostname: ['localhost', '127.0.0.1'].includes(location.hostname)
      ? `Allow ${location.hostname} in the local Turnstile widget’s Hostname Management, then try again.`
      : 'Verification is unavailable at this address. Open the demo from the Bagged home page.',
    widget_unavailable: 'The verification widget could not load. Try again.',
    widget_timeout: 'Verification took too long. Try again to continue.',
    origin: 'Open the demo at its configured address, then start again.',
  };
  showVerification(messages[error.name === 'TimeoutError' ? 'widget_timeout' : error.message]
    || 'Try the check again to continue.');
  return new Promise((resolve, reject) => {
    const cancel = () => reject(signal.reason);
    signal.addEventListener('abort', cancel, { once: true });
    verificationRetry.addEventListener('click', () => {
      signal.removeEventListener('abort', cancel);
      verificationDialog.close();
      resolve();
    }, { once: true, signal });
  });
}

async function admittedStart(starter, signal) {
  const request = token => fetch('/demo/start', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ starter, token }), signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });
  while (!signal.aborted) {
    try {
      let response = await request();
      if (response.status === 428) response = await request(await proof(signal));
      if (!response.ok) throw new Error((await response.json()).error);
      return await response.json();
    } catch (error) {
      signal.throwIfAborted();
      await waitForVerificationRetry(signal, error);
    }
  }
  signal.throwIfAborted();
}

function setBusy(launch, busy) {
  launch.busy = busy;
  runtime.inert = busy;
  runtime.setAttribute('aria-busy', String(busy));
  for (const control of liveControls) {
    if (control !== navigationToggle && control !== saveCopyButton) control.disabled = busy;
  }
  refreshSave(launch);
  if (!busy) {
    refreshUndo(launch);
    scheduleCheckpoint(launch);
  }
}

function refreshUndo(launch) {
  undoButton.disabled = launch.busy || launch.autosaveBlocked || !launch.savedCopy?.history?.length;
  undoButton.title = launch.savedCopy?.history?.length && !launch.autosaveBlocked
    ? 'Undo the last saved change' : 'Undo becomes available after a change is saved';
}

function refreshControls(launch) {
  byId('public-migration').hidden = !launch.assistant?.captureToken;
  for (const control of bakeryControls) {
    const key = control.querySelector('[data-native]')?.dataset.native;
    control.hidden = launch.starter === 'scratch' || !launch.content.pages[key];
  }
  byId('bakery-tools').hidden = bakeryControls.every(control => control.hidden);
  const pages = launch.content.previewPages;
  const previous = pages.find(page => page.path === launch.previewPath) ||
    (launch.previewId && pages.find(page => page.id === launch.previewId));
  pageSelect.replaceChildren();
  const placeholder = launch.starter === 'scratch' ? pages.find(page => page.path === '/' && !page.id) : null;
  if (placeholder) pageSelect.append(new Option('Site root (homepage not set)', placeholder.path));
  for (const [label, draft] of [['Published pages', false], ['Draft pages', true]]) {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const page of pages) {
      if (page === placeholder || Boolean(page.draft) !== draft) continue;
      group.append(new Option(page.label, page.path));
    }
    if (group.children.length) pageSelect.append(group);
  }
  setPreviewPage(launch, previous?.path || '/');
}

function setPreviewPage(launch, path) {
  const page = launch.content.previewPages.find(item => item.path === path);
  launch.previewPath = path;
  launch.previewId = page?.id;
  pageSelect.value = path;
}

function watchWorkspaceNavigation(launch) {
  const client = launch.client;
  if (typeof client.onNavigation !== 'function') return;
  void client.onNavigation(current => {
    if (active !== launch || launch.client !== client || launch.busy) return;
    if (launch.mode === 'admin') {
      const view = currentWordPressView(current);
      if (launch.editorGuidance?.path && view?.path !== launch.editorGuidance.path) closeEditorGuidance(launch);
      if (view) launch.adminPath = view.path;
      if (completedTemplateAddition(current)) {
        launch.dirty = true;
        if (hasStorage && !launch.autosaveBlocked) setCopyStatus('pending', 'Saving to this browser…');
        scheduleCheckpoint(launch);
      }
      if (!nativeSaveSurface(current) && launch.nativePending) {
        launch.nativePending = false;
        launch.settingsStatus = undefined;
        launch.editorStatus = undefined;
        refreshSave(launch);
      }
      saveView(launch);
      return;
    }
    if (launch.previewMode !== 'preview') return;
    const path = currentPreviewPath(current)?.split('#', 1)[0];
    if (path === launch.previewPath || !launch.content.previewPages.some(page => page.path === path)) return;
    setPreviewPage(launch, path);
    showMode(launch, 'customer');
  }).catch(() => {});
}

function showMode(launch, mode) {
  launch.mode = mode;
  if (mode === 'customer') {
    workspace.removeAttribute('data-editor-dialog');
    launch.nativePending = false;
    launch.settingsStatus = undefined;
    launch.editorStatus = undefined;
  } else if (URL.canParse(launch.content.siteOrigin)) {
    const origin = new URL(launch.content.siteOrigin).origin;
    if (playgroundOrigins.has(origin)) {
      byId('wordpress-copy')?.contentWindow?.frames[0]?.postMessage('bagged:editor-dialog:read', origin);
    }
  }
  refreshSave(launch);
  setWordPressReference(workspaceViewToggle, mode === 'admin' ? 'Preview site' : 'WordPress');
  byId('workspace-switcher').dataset.mode = mode;
  byId('preview-title').textContent = mode === 'customer' ? 'Customer preview' : 'WordPress editor';
  byId('view-site').setAttribute('aria-pressed', String(mode === 'customer'));
  byId('dashboard').setAttribute('aria-pressed', String(mode === 'admin'));
  byId('preview-tools').hidden = mode === 'admin';
  const currentPage = mode === 'customer' && launch.content.previewPages.find(page => page.path === launch.previewPath);
  byId('preview-draft').hidden = !currentPage?.draft;
  byId('preview-edit-draft').hidden = !currentPage?.draft || !Number.isInteger(currentPage.id) || currentPage.id <= 0;
  inspectHint.hidden = mode === 'admin' || launch.previewMode !== 'inspect';
  if (inspectHint.hidden) inspectDesign.open = false;
  for (const button of previewModeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.previewMode === launch.previewMode));
  }
  syncPreviewSize(launch);
  saveView(launch);
}

function syncPreviewSize(launch) {
  const available = runtime.clientWidth;
  if (!available) return;
  const limits = getComputedStyle(runtime);
  let selected = 'full';
  for (const button of sizeButtons) {
    const size = button.dataset.size;
    button.hidden = size !== 'full' && available <= Number.parseFloat(limits.getPropertyValue(`--preview-${size}-width`));
    if (!button.hidden && launch.size === size) selected = size;
  }
  previewSizes.hidden = !sizeButtons.some(button => button.dataset.size !== 'full' && !button.hidden);
  for (const button of sizeButtons) button.setAttribute('aria-pressed', String(button.dataset.size === selected));
  runtime.dataset.size = launch.mode === 'admin' ? 'full' : selected;
}

new ResizeObserver(() => {
  if (active?.content) syncPreviewSize(active);
}).observe(runtime);

function saveView(launch) {
  try {
    sessionStorage.setItem(viewKey, JSON.stringify({
      createdAt: launch.createdAt, mode: launch.mode, size: launch.size, path: launch.previewPath,
      adminPath: launch.adminPath, adminShortcut: launch.adminShortcut,
    }));
  } catch { /* The editor can still work with tab storage disabled. */ }
}

function restoredView(launch) {
  try {
    const view = JSON.parse(sessionStorage.getItem(viewKey));
    return view?.createdAt === launch.createdAt ? view : {};
  } catch {
    return {};
  }
}

async function requestNativeEditor(launch, signal, command, budget) {
  const current = await timed(launch.client.getCurrentURL(), signal, 1500).catch(() => null);
  signal.throwIfAborted();
  const kind = nativeSaveSurface(current);
  if (!kind || !URL.canParse(launch.content.siteOrigin)) return null;
  const origin = new URL(launch.content.siteOrigin).origin;
  const editor = byId('wordpress-copy')?.contentWindow?.frames[0];
  if (!editor || !playgroundOrigins.has(origin)) return null;

  const { port1, port2 } = new MessageChannel();
  try {
    let acknowledge;
    const ready = new Promise(resolve => { acknowledge = resolve; });
    const result = new Promise(resolve => {
      port1.onmessage = event => {
        acknowledge();
        if (event.data !== 'accepted') resolve(event.data);
      };
    });
    editor.postMessage(command, origin, [port2]);
    await timed(ready, signal, Math.min(1200, budget));
    return { kind, result: await timed(result, signal, budget) };
  } catch {
    signal.throwIfAborted();
    return { kind };
  } finally {
    port1.close();
  }
}

async function pendingNativeEditor(launch, signal) {
  const response = await requestNativeEditor(launch, signal, 'bagged:editor:pending-changes', 600);
  return response?.result === true ? response.kind : null;
}

function setEditorGuidanceLock(open) {
  workspace.toggleAttribute('data-editor-guidance', open);
  setNavigation(false);
  for (const surface of document.querySelectorAll('.workspace-toolbar, .skip, #workspace-action-dock, #save-toast')) {
    surface.inert = open;
  }
}

function closeEditorGuidance(launch) {
  const visit = launch?.editorGuidance;
  if (!visit) return;
  launch.editorGuidance = null;
  replayGuidance.hidden = true;
  visit.controller.abort();
  if (workspace.hasAttribute('data-editor-guidance')) setEditorGuidanceLock(false);
  visit.editor?.postMessage({ type: 'bagged:editor-tour:close', visitId: visit.id }, visit.origin);
}

replayGuidance.addEventListener('click', () => {
  const visit = active?.editorGuidance;
  if (replayGuidance.hidden || !visit?.editor || active.busy || active.mode !== 'admin') return;
  visit.returnToReplay = true;
  visit.editor.postMessage({ type: 'bagged:editor-tour:replay', visitId: visit.id }, visit.origin);
});

async function openEditorGuidance(launch, shortcut, { auto = true, force = false } = {}) {
  if (active !== launch || launch.mode !== 'admin' || !URL.canParse(launch.content.siteOrigin)) return;
  const origin = new URL(launch.content.siteOrigin).origin;
  if (!playgroundOrigins.has(origin)) return;
  closeEditorGuidance(launch);
  const visit = { id: crypto.randomUUID(), controller: new AbortController(), origin };
  launch.editorGuidance = visit;
  const signal = AbortSignal.any([visit.controller.signal, launch.abort.signal]);
  const { port1, port2 } = new MessageChannel();
  try {
    const current = await timed(launch.client.getCurrentURL(), signal, 2200);
    const path = currentWordPressView(current)?.path;
    if (!path || active !== launch || launch.editorGuidance !== visit || launch.mode !== 'admin') return;
    visit.editor = byId('wordpress-copy')?.contentWindow?.frames[0];
    if (!visit.editor) return;
    visit.path = path;
    const route = new URL(path, location.origin);
    const branch = route.searchParams.get('bagged_focus') || route.searchParams.get('action') || '';
    const key = [launch.starter, launch.createdAt, shortcut, branch].join(':');
    let seen;
    try { seen = JSON.parse(sessionStorage.getItem(guidanceKey)); } catch {}
    if (seen?.createdAt !== launch.createdAt || !Array.isArray(seen.entries)) {
      seen = { createdAt: launch.createdAt, entries: [] };
    }
    const result = new Promise(resolve => {
      port1.onmessage = event => {
        if (['shown', 'available', 'unavailable'].includes(event.data)) resolve(event.data);
      };
    });
    visit.editor.postMessage({ type: 'bagged:editor-tour:open', shortcut, path,
      visitId: visit.id, auto: auto && (force || !seen.entries.includes(key)) }, origin, [port2]);
    if (await timed(result, signal, shortcut === 'new-page' || shortcut === 'about' ? 90_000 : 15_000) === 'shown' && !seen.entries.includes(key)) {
      seen.entries.push(key);
      try { sessionStorage.setItem(guidanceKey, JSON.stringify(seen)); } catch {}
    }
  } catch { /* Native editing stays available when optional guidance cannot be reached. */ }
  finally { port1.close(); }
}

async function applyNativeEdits(launch, signal) {
  if (launch.mode !== 'admin') return null;
  const response = await requestNativeEditor(launch, signal, 'bagged:editor:save', 22_000);
  if (!response) return null;
  const { outcome, id } = response.result ?? {};
  const settings = response.kind === 'settings';
  if ((outcome === 'saved' || outcome === 'clean') && (settings || Number.isSafeInteger(id) && id > 0)) {
    launch.nativePending = false;
    if (outcome === 'saved') launch.dirty = true;
    if (response.kind === 'block' && launch.adminPath?.split('?')[0] === '/wp-admin/post-new.php') {
      // The block editor may keep its new-page URL after saving the real draft.
      launch.adminPath = `/wp-admin/post.php?post=${id}&action=edit`;
      saveView(launch);
    }
    launch.settingsStatus = undefined;
    launch.editorStatus = undefined;
    refreshSave(launch);
    return settings ? null : id;
  }
  if (!outcome && response.kind === 'block' && !launch.nativePending) return null;
  if (settings && outcome === 'manual') throw new WorkspaceMessage('Confirm this change with WordPress’s save or publish button, then try again.');
  if (settings && outcome === 'incomplete') throw new WorkspaceMessage('Finish the settings change in WordPress, then try again.');
  if (settings) throw new WorkspaceMessage('WordPress couldn’t save these settings. Your edits are still open. Try saving again.');
  throw new WorkspaceMessage(outcome === 'visibility'
    ? 'Confirm the visibility or schedule in the editor first, then try again.'
    : 'Your changes are still open in the editor. Try again after it finishes saving.');
}

async function keepPendingEditorOpen(launch, signal, nextStep) {
  if (launch.mode !== 'admin') return false;
  const prompt = editorNavigationPrompts[await pendingNativeEditor(launch, signal)];
  if (!prompt) return false;
  notice.hidden = true;
  showSaveToast(`${prompt.instruction}, then ${nextStep}.`, 'error', prompt);
  return true;
}

function clearEditorNavigationPrompt() {
  if (Object.values(editorNavigationPrompts).some(prompt => prompt.error === saveToastTitle.textContent)) hideSaveToast();
}

async function navigateFrame(launch, client, frame, path, mode, previewMode, signal) {
  let inspection;
  try {
    let destination = path;
    let inspectorReady;
    const referenceView = mode === 'customer' && Boolean(launch.content?.setupScreens?.referenceHeaderMenu);
    if (mode === 'customer' && (previewMode === 'inspect' || referenceView)) {
      const url = new URL(path, window.location.origin);
      if (referenceView) url.searchParams.set('bagged_reference_preview', '1');
      if (previewMode === 'inspect') {
        const token = crypto.randomUUID().replaceAll('-', '');
        inspectorReady = new Promise(resolve => { inspection = { token, resolve, frame }; });
        launch.pendingInspection = inspection;
        url.searchParams.set('bagged_inspect', token);
        url.searchParams.set('bagged_parent', window.location.origin);
      }
      destination = url.pathname + url.search + url.hash;
    }
    const elementor = mode === 'admin' && new URL(destination, window.location.origin).searchParams.get('action') === 'elementor';
    await timed(Promise.all([client.goTo(destination), inspectorReady]), signal, elementor ? 45_000 : 22_000);
    return inspection?.token;
  } finally {
    if (inspection && launch.pendingInspection === inspection) launch.pendingInspection = null;
  }
}

async function goTo(launch, path, mode, signal = launch.abort.signal, previewMode = launch.previewMode) {
  closeEditorGuidance(launch);
  if (!workspace.hidden) {
    previewLoadingTitle.textContent = mode === 'admin' ? 'Opening the editor…' : 'Opening your preview…';
    previewLoading.hidden = false;
  }
  try {
    const token = await navigateFrame(launch, launch.client, byId('wordpress-copy'), path, mode, previewMode, signal);
    if (active !== launch) return;
    if (launch.mode === 'admin') launch.dirty = true;
    if (mode === 'customer') {
      launch.previewMode = previewMode;
      launch.inspectToken = token;
      setPreviewPage(launch, path);
    } else {
      launch.adminPath = undoEditorView(path).path;
    }
    showMode(launch, mode);
  } finally {
    if (active === launch) previewLoading.hidden = true;
  }
}

function restoredRecipe(starterRecipe, savedCopy, release, archive) {
  const contents = new Uint8Array(archive);
  const compact = savedCopy.format === CONTENT_ARCHIVE_FORMAT;
  // Install the saved database before Playground issues its first WordPress auth cookie.
  return {
    ...starterRecipe,
    steps: [
      ...starterRecipe.steps.filter(step => step.step === 'unzip'),
      { step: 'importWordPressFiles', wordPressFilesZip: { resource: 'literal', name: 'bagged.zip', contents } },
      { step: 'defineWpConfigConsts', consts: starterRecipe.constants },
      ...starterRecipe.steps.filter(step => (compact || savedCopy.release !== release) &&
        (step.step === 'installTheme' || (step.step === 'installPlugin' && (compact || step.pluginData?.url?.endsWith('/food-site-core.zip')))))
        .map(step => ({ ...step, ifAlreadyInstalled: 'overwrite', options: { ...step.options, activate: false } })),
      { step: 'login' },
    ],
  };
}

async function withWorkspaceFrame(replacement, open) {
  const frame = document.createElement('iframe');
  frame.title = 'Your live WordPress site';
  if (replacement) frame.hidden = true;
  else frame.id = 'wordpress-copy';
  runtime.append(frame);
  try {
    return { frame, ...await open(frame) };
  } catch (error) {
    frame.remove();
    throw error;
  }
}

async function bootPlayground(sdk, iframe, blueprint, signal, { bundled, replacement, blueprintUrl, onArchivePrepared, ...callbacks }) {
  const budget = bundled ? 38_000 : 130_000;
  const bootSignal = hostedReferenceCandidate ? AbortSignal.any([signal, AbortSignal.timeout(budget)]) : signal;
  const start = async () => {
    const recipe = hostedReferenceCandidate
      ? await materializeHostedBlueprintResources(blueprint, { blueprintUrl, signal: bootSignal, onProgress: onArchivePrepared })
      : blueprint;
    return sdk.startPlaygroundWeb({
      iframe, blueprint: recipe, remoteUrl: 'https://playground.wordpress.net/remote.html',
      workerMode: 'dedicated', disableProgressBar: true, ...callbacks,
      ...(bundled && { wordpressInstallMode: 'do-not-attempt-installing' }),
    });
  };
  const client = await timed(start(), bootSignal, budget);
  await timed(client.isReady(), signal, replacement ? 15_000 : 12_000);
  return client;
}

async function checkReferenceBaseline({ launch, revision }, signal) {
  signal.throwIfAborted();
  if (active !== launch || isExpired(launch) || await readCopyRevision(signal) !== revision || active !== launch) {
    throw new WorkspaceMessage('Your browser copy changed. Close this import and start again with the current copy.');
  }
}

async function captureReferenceBaseline(signal) {
  const launch = active;
  if (!hasStorage || !launch?.client || launch.busy) {
    throw new WorkspaceMessage('Browser saving must be available before replacing your copy.');
  }
  const scoped = AbortSignal.any([signal, launch.abort.signal]);
  if (launch.mode === 'admin' && (launch.nativePending || await pendingNativeEditor(launch, scoped))) {
    throw new WorkspaceMessage('Save or discard the pending WordPress edit before starting the import.');
  }
  if (launch.snapshot) await timed(launch.snapshot, scoped, 55_000);
  const baseline = { launch, revision: copyRevision(launch.savedCopy) };
  await checkReferenceBaseline(baseline, scoped);
  return baseline;
}

async function buildReferenceCopy(baseline, review, pageIds, signal, report) {
  const { launch } = baseline;
  const scoped = AbortSignal.any([signal, launch.abort.signal, AbortSignal.timeout(240_000)]);
  await checkReferenceBaseline(baseline, scoped);
  const configuration = await admittedStart('scratch', scoped);
  const release = /^\/demo\/releases\/([a-f0-9]{16})\/scratch-blueprint\.json$/.exec(configuration.blueprint)?.[1];
  if (release !== launch.release || !release) throw new WorkspaceMessage('Bagged was updated. Reload the workspace and try again.');
  const response = await fetch(configuration.blueprint, { signal: scoped });
  if (!response.ok) throw new WorkspaceMessage('The blank WordPress site could not open. Try again.');
  const blueprint = await response.json();
  const { frame, client, receipt, media, firstDraft } = await withWorkspaceFrame(true, async frame => {
    const client = await bootPlayground(launch.sdk, frame, {
      ...blueprint, constants: { ...blueprint.constants, BAGGED_WORKSPACE_ORIGIN: location.origin }, landingPage: '/wp-admin/',
    }, scoped, { replacement: true, blueprintUrl: new URL(configuration.blueprint, location.origin),
      onArchivePrepared: ({ completed, total }) => report({ stage: 'drafts', completed, total, detail: 'Preparing files for the new WordPress copy.' }),
    });
    const staged = await timed(stageReferenceCopy(client, review, pageIds, scoped, report), scoped, 110_000);
    const { previewPages } = await timed(askWordPress(client, 'state'), scoped, 15_000);
    const available = new Map(previewPages.filter(page => page.draft).map(page => [page.id, page.path]));
    if (staged.receipt.draftIds.some(id => !available.has(id))) {
      throw new WorkspaceMessage('WordPress could not reopen the prepared drafts. Your current copy is still available.');
    }
    await checkReferenceBaseline(baseline, scoped);
    return { client, ...staged, firstDraft: available.get(staged.receipt.draftIds[0]) };
  });
  return { client, release, count: receipt.draftIds.length, identity: receipt.identity, media, firstDraft, dispose: () => frame.remove() };
}

async function replaceReferenceCopy(baseline, prepared, signal, report) {
  const { launch, revision } = baseline;
  const scoped = AbortSignal.any([signal, launch.abort.signal, AbortSignal.timeout(70_000)]);
  await checkReferenceBaseline(baseline, scoped);
  if (launch.busy) throw new WorkspaceMessage('Wait for WordPress to finish its current change, then try again.');
  setBusy(launch, true);
  let committed = false;
  try {
    const createdAt = Math.max(Date.now(), launch.createdAt + 1);
    const record = await commitReferenceCopy(prepared.client, {
      release: prepared.release, expectedRevision: revision, createdAt, signal: scoped, report,
      wait: timed,
    });
    committed = true;
    saved = record;
    assistant.forgetHistory(launch);
    saveView({ createdAt, mode: 'customer', size: launch.size, previewPath: prepared.firstDraft });
    copyUpdates?.postMessage('copy-changed');
    replaceStarterHint('scratch');
    location.reload();
  } catch (error) {
    if (error instanceof SavedCopyConflict) {
      throw new WorkspaceMessage('The saved copy changed before replacement. Close this import and start again.');
    }
    throw error;
  } finally {
    if (!committed && active === launch) setBusy(launch, false);
  }
}

function bundledRestoreRecipe(recipe, blueprintUrl) {
  const setup = [
    { step: 'unzip', zipFile: { resource: 'url', url: new URL('restore-runtime.zip', blueprintUrl).href },
      extractToPath: '/', progress: { caption: 'Loading the pinned WordPress files' } },
    { step: 'runPHP', code: "<?php require '/bagged-layouts/workspace-restore-config.php';" },
  ];
  const first = recipe.steps.findIndex(step => step.step === 'importWordPressFiles');
  return { ...recipe, steps: [...recipe.steps.slice(0, first), ...setup, ...recipe.steps.slice(first)] };
}

async function openWithRestoreBundle(launch, recipe, signal, compact, open, showFallback) {
  if (compact && launch.blueprintUrl && !launch.restoreBundleFailed) {
    try {
      return await open(bundledRestoreRecipe(recipe, launch.blueprintUrl), true);
    } catch {
      signal.throwIfAborted();
      launch.restoreBundleFailed = true;
      showFallback();
    }
  }
  return open(recipe, false);
}

async function mount(launch, configuration, savedCopy) {
  const signal = launch.abort.signal;
  const view = savedCopy ? restoredView(launch) : {};
  const mode = view.mode === 'admin' || (launch.starter === 'scratch' && !savedCopy) ? 'admin' : 'customer';
  const requestedEditor = mode === 'admin' ? undoEditorView(view.adminPath) : null;
  launch.adminPath = currentWordPressView(view.adminPath)?.path;
  launch.adminShortcut = nativeButtons.some(button => button.dataset.native === view.adminShortcut) ? view.adminShortcut : '';
  const initialPage = requestedEditor && !requestedEditor.post ? requestedEditor.path : mode === 'admin' ? '/wp-admin/' : '/';
  if (savedCopy) {
    setStage('Restoring your copy', 'Opening the pages and photos saved in this browser.', { pending: true });
    launch.restoring = true;
  }
  const [sdk, blueprint, archive] = await Promise.all([
    import(configuration.client),
    fetch(configuration.blueprint, { signal }).then(response => {
      if (!response.ok) throw new Error('Could not load starting content');
      return response.json();
    }),
    savedCopy?.archive.arrayBuffer(),
  ]);
  if (active !== launch) return;
  const starterRecipe = { ...blueprint, constants: {
    ...blueprint.constants, BAGGED_WORKSPACE_ORIGIN: location.origin,
    ...(launch.starter === 'bakery' ? { BAGGED_BAKERY_MONTH: new Date(launch.createdAt).getMonth() + 1 } : {}),
  } };
  launch.blueprintUrl = new URL(configuration.blueprint, location.origin);
  const recipe = {
    ...(savedCopy ? restoredRecipe(starterRecipe, savedCopy, launch.release, archive) : starterRecipe),
    landingPage: initialPage,
  };
  const openFrame = (blueprint, bundled) => withWorkspaceFrame(false, async frame => {
    const remaining = blueprint.steps.map(step => step.step);
    const count = remaining.length;
    let opening = false;
    const connected = () => active === launch && frame.isConnected;
    function showOpeningWorkspace() {
      if (!connected() || opening) return;
      opening = true;
      setStage('Opening your workspace', 'Connecting the editor and preparing your customer preview.', { pending: true });
    }
    const client = await bootPlayground(sdk, frame, blueprint, signal, {
      bundled, blueprintUrl: launch.blueprintUrl,
      onArchivePrepared({ completed, total }) {
        if (connected()) byId('status-detail').textContent = `Loaded ${completed} of ${total} private workspace files.`;
      },
      onClientConnected() {
        if (connected() && !opening) byId('status-detail').textContent = savedCopy
          ? 'Editor connected. Applying your saved copy.'
          : launch.starter === 'scratch' ? 'Editor connected. Preparing your blank site.'
            : 'Editor connected. Loading the Bakery starter.';
      },
      onBlueprintStepCompleted(_result, step) {
        if (!connected() || opening) return;
        const index = remaining.indexOf(step?.step);
        if (index === -1) return;
        remaining.splice(index, 1);
        if (!remaining.length) return showOpeningWorkspace();
        const completed = count - remaining.length;
        progress.max = count;
        progress.value = completed;
        progressRow.style.setProperty('--setup-fraction', completed / count);
        progress.setAttribute('aria-valuetext', `${completed} of ${count} setup steps complete`);
        progressCount.textContent = `${completed} / ${count} steps`;
        progressCount.hidden = false;
      },
    });
    showOpeningWorkspace();
    const [content, current] = await Promise.all([
      timed(askWordPress(client, 'state', savedCopy ? {
        includeChangeId: true, reopenPost: requestedEditor?.post,
      } : undefined), signal, 15_000),
      timed(client.getCurrentURL(), signal, 2500).catch(() => null),
    ]);
    signal.throwIfAborted();
    if (savedCopy && content.starter !== launch.starter) throw new Error('The saved starter did not match.');
    return { client, content, current };
  });
  const { client, content, current } = await openWithRestoreBundle(launch, recipe, signal,
    savedCopy?.format === CONTENT_ARCHIVE_FORMAT, openFrame,
    () => setStage('Restoring your copy', 'Opening your archive with the standard WordPress setup.', { pending: true }));
  if (active !== launch) return;
  launch.sdk = sdk;
  launch.starterRecipe = starterRecipe;
  launch.client = client;
  launch.content = content;
  if (savedCopy && savedCopy.release !== launch.release) launch.dirty = true;
  launch.starter = content.starter;
  launch.previewPath = content.previewPages.some(page => page.path === view.path) ? view.path : '/';
  launch.size = ['full', 'tablet', 'phone'].includes(view.size) ? view.size : 'full';
  const removedEditor = requestedEditor?.post && !content.canReopenPost;
  if (removedEditor) launch.adminShortcut = 'pages';
  const path = mode === 'admin' ? removedEditor ? nativeScreen(content, 'pages') : requestedEditor.path : launch.previewPath;
  if (mode === 'admin') launch.adminPath = path;
  const alreadyOpen = mode === 'admin' ? current && (path === '/wp-admin/'
    ? isWordPressDashboard(current) : undoEditorView(current).path === path)
    : currentPreviewPath(current) === path && !content.setupScreens?.referenceHeaderMenu;
  if (alreadyOpen) showMode(launch, mode);
  else await goTo(launch, path, mode);
  if (mode === 'admin') markNativeScreen(launch.adminShortcut);
  if (savedCopy && active === launch) {
    // Playground rebases the site's own URLs when loading an archived database.
    launch.savedChangeId = alreadyOpen && validChangeId(content.changeId)
      ? content.changeId : await wordpressChangeId(client, signal);
  }
}

async function start(choice, freshCopy = null) {
  if (active || resetting || checkingStorage) return;
  let savedCopy = choice === 'resume' && offeredSaved ? saved : null;
  const outgoing = saved;
  if (choice === 'resume' && !savedCopy) return;
  lastChoice = choice;
  const starter = savedCopy ? savedCopy.starter || 'bakery' : choice;
  const starterHint = requestedStarter();
  if (starterHint && starterHint !== starter) replaceStarterHint(starter);
  const launch = {
    abort: new AbortController(), size: 'full', previewMode: 'preview', busy: false, starter, savedCopy,
    createdAt: savedCopy?.createdAt ?? Math.max(Date.now(), (outgoing?.createdAt ?? 0) + 1), dirty: !savedCopy,
  };
  active = launch;
  const signal = launch.abort.signal;
  byId('storage-notice').textContent = '';
  setStage(savedCopy ? 'Restoring your copy' : 'Opening your workspace', savedCopy
    ? 'Opening the pages and photos saved in this browser.'
    : 'Getting your private copy ready.', { pending: true });
  cancelButton.focus();
  try {
    if (savedCopy && savedCopy !== freshCopy) {
      const latest = await loadCopy();
      if (active !== launch) return;
      if (latest?.createdAt !== savedCopy.createdAt || (latest?.starter || 'bakery') !== starter) {
        retire();
        saved = latest;
        replaceStarterHint(null);
        welcome(true, latest ? 'A different copy is saved in this browser.'
          : 'The saved copy is no longer available. Choose a starting point.');
        return;
      }
      saved = savedCopy = launch.savedCopy = latest;
    }
    const configuration = await admittedStart(starter, signal);
    if (active !== launch) return;
    launch.fallback = configuration.fallback;
    launch.assistant = configuration.assistant;
    launch.release = /^\/demo\/releases\/([a-f0-9]{16})\/(?:scratch-)?blueprint\.json$/.exec(configuration.blueprint)?.[1];
    if (!savedCopy) {
      setStage('Preparing your site', starter === 'scratch' ? 'Setting up a blank site.'
        : 'Loading the Bakery starter.', { pending: true });
    }
    await timed(mount(launch, configuration, savedCopy), signal, 180_000);
    if (active !== launch) return;
    if (hasStorage && !savedCopy) {
      await claimFreshCopy(launch, outgoing);
      if (active !== launch) return;
    } else if (hasStorage && (!savedCopy?.changeId || savedCopy.format !== CONTENT_ARCHIVE_FORMAT)) {
      launch.dirty = true;
    }
    if (isExpired(launch)) return expireSession(launch);
    replaceStarterHint(launch.savedCopy ? launch.starter : null);
    refreshControls(launch);
    launchPanel.hidden = true;
    byId('copy-tools').hidden = false;
    workspace.hidden = false;
    setBusy(launch, false);
    watchWorkspaceNavigation(launch);
    startRecovery(launch);
    assistant.activate();
    if (!savedCopy) tour.open(launch.starter);
    else {
      byId('preview-title').focus({ preventScroll: true });
      if (launch.mode === 'admin' && launch.adminShortcut) {
        void openEditorGuidance(launch, launch.adminShortcut, { auto: false });
      }
    }
  } catch (error) {
    if (active !== launch) return;
    if (error instanceof SavedCopyConflict) {
      await finishReplacedCopy(launch);
      return;
    }
    if (launch.restoring) {
      launchError('Could not restore your copy', 'Your saved copy is still here. Try opening it again or choose a new starting point.', launch.fallback);
      return;
    }
    if (outgoing) replaceStarterHint(null);
    launchError(launch.fallback ? 'The editor could not open' : 'Could not start your copy',
      outgoing ? 'Your saved copy is still here. Try again or return to Bagged to resume it.'
        : launch.fallback ? 'Try again here or use the backup editor below.' : 'Try again to open your workspace.',
      launch.fallback);
  }
}

async function update(label, operation, failure, { feedback = showEditorMessage, budget = 50_000, keepOpen = false } = {}) {
  const launch = active;
  if (!launch?.client || launch.busy || !launch.content) return;
  const focused = document.activeElement;
  const job = new AbortController();
  const signal = AbortSignal.any([job.signal, launch.abort.signal]);
  setBusy(launch, true);
  feedback(label);
  try {
    await timed(operation(launch, signal), signal, budget);
  } catch (error) {
    job.abort(error);
    if (active !== launch) return;
    if (error.name === 'TimeoutError' && !keepOpen) {
      launchError('The editor stopped responding', 'Try again to reconnect. Any previously saved copy stays available.', launch.fallback);
    } else {
      feedback(workspaceErrorMessage(error, failure), 'error');
    }
  } finally {
    if (active === launch) {
      setBusy(launch, false);
      if (document.activeElement === document.body && liveControls.includes(focused) && !focused.disabled) {
        focused.focus({ preventScroll: true });
      }
    }
  }
}

function setNavigation(open, focus = false) {
  const guided = workspace.hasAttribute('data-editor-guidance');
  open = compactLayout.matches && open && !guided;
  workspace.dataset.navigation = open ? 'open' : 'closed';
  navigationToggle.setAttribute('aria-expanded', String(open));
  navigation.inert = guided || compactLayout.matches && !open;
  previewPanel.inert = open;
  if (focus) (open ? byId('edit-title') : navigationToggle).focus({ preventScroll: true });
}

navigationToggle.addEventListener('click', () => setNavigation(workspace.dataset.navigation !== 'open', true));
byId('workspace-scrim').addEventListener('click', () => setNavigation(false, true));
workspace.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (workspace.dataset.navigation === 'open') {
    event.preventDefault();
    setNavigation(false, true);
  } else if (inspectDesign.open) {
    event.preventDefault();
    inspectDesign.open = false;
    inspectDesign.querySelector('summary').focus();
  } else if (active?.mode === 'customer' && active.previewMode === 'inspect') {
    event.preventDefault();
    changePreviewMode('preview');
  }
});
compactLayout.addEventListener('change', () => setNavigation(false));
setNavigation(false);

startButton.addEventListener('click', () => start(launchPanel.dataset.state === 'error' ? lastChoice : 'resume'));
freshButton.addEventListener('click', () => start('bakery'));
scratchButton.addEventListener('click', () => start('scratch'));
function cancelStart() {
  replaceStarterHint(null);
  retire();
  welcome(true, 'Setup canceled. Both starting points are ready.', lastChoice);
}
cancelButton.addEventListener('click', cancelStart);
byId('verification-cancel').addEventListener('click', cancelStart);
verificationDialog.addEventListener('cancel', event => {
  event.preventDefault();
  cancelStart();
});
byId('replay-tour').addEventListener('click', () => {
  if (active?.content && !active.busy) {
    assistant.close();
    tour.open(active.starter);
  }
});
function markNativeScreen(key = '') {
  for (const button of nativeButtons) {
    if (button.dataset.native === key) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

async function openNative(key = '', { guidance = false, force = false } = {}) {
  if (!key && active?.mode === 'admin') return;
  let opened;
  await update('Opening the editor…', async (launch, signal) => {
    setNavigation(false, workspace.dataset.navigation === 'open');
    if (launch.mode === 'admin' && nativeSaveSurface(launch.adminPath) === 'settings') {
      await applyNativeEdits(launch, signal);
    } else if (await keepPendingEditorOpen(launch, signal, 'try the shortcut again')) return;
    const remembered = !key && currentWordPressView(launch.adminPath);
    const bakeryPage = launch.starter === 'bakery' && ['home', 'menu', 'about', 'visit'].includes(key);
    if (key === 'reading' || key === 'navigation' || bakeryPage) {
      const content = await askWordPress(launch.client, 'state');
      signal.throwIfAborted();
      launch.content = content;
      refreshControls(launch);
    }
    const missingPage = bakeryPage && !launch.content.pages[key];
    const selected = missingPage ? 'pages' : key;
    let destination = remembered ? remembered.path : nativeScreen(launch.content, selected || 'dashboard');
    let shortcut = selected || launch.adminShortcut;
    if (remembered?.post) {
      const state = await askWordPress(launch.client, 'state', { reopenPost: remembered.post });
      signal.throwIfAborted();
      if (!state.canReopenPost) {
        destination = nativeScreen(launch.content, 'pages');
        shortcut = 'pages';
      }
    }
    await goTo(launch, destination, 'admin', signal);
    if (active !== launch) return;
    launch.adminShortcut = shortcut;
    saveView(launch);
    markNativeScreen(shortcut);
    if (!destination.includes('bagged_focus=')) byId('preview-title').focus({ preventScroll: true });
    if (missingPage) showEditorMessage('That Bakery page is unavailable. In Pages, check Trash or add a replacement.', 'error');
    else notice.hidden = true;
    clearEditorNavigationPrompt();
    opened = launch;
  }, 'This editor screen could not open. Try again.', { keepOpen: true });
  if (opened?.adminShortcut && (guidance || !key)) {
    void openEditorGuidance(opened, opened.adminShortcut, { auto: guidance, force });
  }
}

byId('dashboard').addEventListener('click', () => openNative());
const exportFormats = byId('export-formats');

function selectExportFormat(format) {
  portfolio.reset();
  resetHandoff();
  byId('export-pdf').hidden = format !== 'pdf';
  byId('export-wordpress').hidden = format !== 'wordpress';
  exportFormats.querySelector(`input[value="${format}"]`).checked = true;
  if (format === 'pdf') portfolio.open();
}

function openExport(format) {
  if (!active?.client || handoff.open) return;
  selectExportFormat(format);
  handoff.showModal();
  exportFormats.querySelector('input:checked').focus();
}

function closeExport() {
  portfolio.reset();
  resetHandoff();
  if (handoff.open) handoff.close();
}

byId('portfolio-export').addEventListener('click', () => openExport('pdf'));
byId('handoff-close').addEventListener('click', closeExport);
exportFormats.addEventListener('change', event => selectExportFormat(event.target.value));
handoff.addEventListener('cancel', event => {
  event.preventDefault();
  if (byId('export-pdf').hidden) closeExport();
  else portfolio.cancel();
});
const handoffDownloads = [byId('handoff-download-project'), byId('handoff-download')];
const handoffLabels = handoffDownloads.map(button => button.textContent);
const handoffDrafts = byId('handoff-include-drafts');
const handoffStatus = byId('handoff-status');
const handoffRetry = byId('handoff-retry');
let handoffRequest = null;

function setHandoffPreparing(button = null) {
  handoffDrafts.disabled = Boolean(button);
  handoffDownloads.forEach((control, index) => {
    control.disabled = Boolean(button);
    control.textContent = control === button ? 'Preparing ZIP…' : handoffLabels[index];
  });
}

function clearHandoffDownload() {
  const url = handoffRetry.getAttribute('href');
  if (url) URL.revokeObjectURL(url);
  handoffRetry.hidden = true;
  handoffRetry.removeAttribute('href');
  handoffRetry.removeAttribute('download');
}

function resetHandoff() {
  handoffRequest?.abort();
  handoffRequest = null;
  clearHandoffDownload();
  handoffDrafts.checked = false;
  handoffStatus.hidden = true;
  handoffStatus.textContent = '';
  delete handoffStatus.dataset.state;
  byId('handoff-advanced').open = false;
  setHandoffPreparing();
}

async function downloadHandoff(event) {
  const button = event.currentTarget;
  const live = active;
  if (!live?.client || !handoff.open || handoffRequest) return;
  const project = button.id === 'handoff-download-project';
  const includeDrafts = project && handoffDrafts.checked;
  const request = new AbortController();
  handoffRequest = request;
  const signal = AbortSignal.any([live.abort.signal, request.signal]);
  const isCurrent = () => active === live && handoff.open && handoffRequest === request;
  clearHandoffDownload();
  setHandoffPreparing(button);
  handoffStatus.hidden = false;
  handoffStatus.dataset.state = 'pending';
  handoffStatus.textContent = project ? 'Saving your latest edits…' : 'Packing your pages and media…';
  try {
    if (project) {
      await applyNativeEdits(live, signal);
      signal.throwIfAborted();
      if (!isCurrent()) return;
      handoffStatus.textContent = 'Packing your editable WordPress project…';
    }
    const bytes = await timed(exportWordPressContent(live.client, { project, includeDrafts }), signal, 40_000);
    if (isCurrent()) {
      const download = prepareWordPressDownload(bytes, project);
      handoffRetry.href = download.url;
      handoffRetry.download = download.filename;
      handoffRetry.hidden = false;
      handoffStatus.dataset.state = 'success';
      handoffStatus.textContent = project
        ? 'Project ZIP ready. See README.txt to restore it.'
        : 'Your content ZIP is ready.';
      handoffRetry.click();
    }
  } catch (error) {
    if (isCurrent()) {
      handoffStatus.dataset.state = 'error';
      handoffStatus.textContent = workspaceErrorMessage(error, 'The export could not finish. Try again.');
    }
  } finally {
    if (handoffRequest === request) {
      handoffRequest = null;
      setHandoffPreparing();
    }
  }
}
for (const button of handoffDownloads) button.addEventListener('click', downloadHandoff);
for (const button of nativeButtons) {
  button.addEventListener('click', () => openNative(button.dataset.native, { guidance: true }));
}
function openCustomerPreview(mode = active?.previewMode, path, draftId) {
  const titles = { pending: 'Applying editor changes…', error: 'Couldn’t open your preview' };
  update('Saving the latest edits so they appear in Preview.', async (launch, signal) => {
    setNavigation(false, workspace.dataset.navigation === 'open');
    notice.hidden = true;
    clearEditorNavigationPrompt();
    const editedPage = await applyNativeEdits(launch, signal);
    if (launch.mode === 'admin') {
      const current = await timed(launch.client.getCurrentURL(), signal, 1500).catch(() => null);
      signal.throwIfAborted();
      const view = currentWordPressView(current);
      if (view) launch.adminPath = editedPage && view.path.startsWith('/wp-admin/post-new.php')
        ? `/wp-admin/post.php?post=${editedPage}&action=edit` : view.path;
      if (completedTemplateAddition(current)) launch.dirty = true;
    }
    if (saveToastTitle.textContent === titles.pending) hideSaveToast();
    if (!launch.stopObserving && launch.mode === 'admin') launch.dirty = true;
    const content = await askWordPress(launch.client, 'state');
    signal.throwIfAborted();
    if (active !== launch) return;
    launch.content = content;
    refreshControls(launch);
    const preferredId = draftId || editedPage;
    const destination = preferredId && content.previewPages.find(page => page.id === preferredId && (!draftId || page.draft));
    await goTo(launch, path ?? destination?.path ?? launch.previewPath, 'customer', signal, mode);
    if (active !== launch) return;
    markNativeScreen();
    byId('preview-title').focus({ preventScroll: true });
  }, 'This customer page could not open. Try again.', {
    keepOpen: true,
    feedback(detail, kind = 'pending') {
      if (kind === 'error' || active?.nativePending) showSaveToast(detail, kind, titles);
    },
  });
}

byId('view-site').addEventListener('click', () => openCustomerPreview());
byId('preview-edit-draft').addEventListener('click', () => {
  if (active?.mode !== 'customer') return;
  const page = active.content.previewPages.find(item => item.path === active.previewPath && item.draft);
  if (Number.isInteger(page?.id) && page.id > 0) openAssistantControl(`/wp-admin/post.php?post=${page.id}&action=edit`);
});
workspaceViewToggle.addEventListener('click', () => {
  if (active?.mode === 'admin') openCustomerPreview();
  else openNative();
});
pageSelect.addEventListener('change', () => {
  const path = pageSelect.value;
  update('Opening this page in your copy…', async (launch, signal) => {
    try {
      await goTo(launch, path, 'customer', signal);
    } catch (error) {
      if (active === launch) pageSelect.value = launch.previewPath;
      throw error;
    }
    if (active === launch) notice.hidden = true;
  }, 'This customer page could not open. Choose a page to try again.', { keepOpen: true });
});
for (const button of sizeButtons) {
  button.addEventListener('click', () => {
    if (!active?.client || active.mode !== 'customer') return;
    active.size = button.dataset.size;
    syncPreviewSize(active);
    saveView(active);
  });
}

function changePreviewMode(mode) {
  if (active?.mode !== 'customer' || active.previewMode === mode) return;
  update(mode === 'inspect' ? 'Opening Inspect…' : 'Opening the customer site…', async (launch, signal) => {
    const current = await timed(launch.client.getCurrentURL(), signal, 1500).catch(() => null);
    signal.throwIfAborted();
    if (active !== launch) return;
    await goTo(launch, currentPreviewPath(current) ?? launch.previewPath, 'customer', signal, mode);
    if (active === launch) notice.hidden = true;
  }, 'This preview mode could not open. Try again.', { keepOpen: true });
}

function openWordPressControl(resolveScreen) {
  return update('Finding the editor control…', async (launch, signal) => {
    const screen = await resolveScreen(launch);
    signal.throwIfAborted();
    if (active !== launch) return;
    if (typeof screen !== 'string' || !screen.startsWith('/wp-admin/')) {
      throw new WorkspaceMessage('This area could not be matched to an editor control.');
    }
    await goTo(launch, screen, 'admin', signal);
    if (active !== launch) return;
    launch.adminShortcut = '';
    saveView(launch);
    markNativeScreen();
    notice.hidden = true;
  }, 'This editor control could not open. Try the area again.', { keepOpen: true });
}

function openInspectedTarget(target) {
  return openWordPressControl(async launch => (await askWordPress(launch.client, 'inspect', target)).screen);
}

function openAssistantControl(screen) {
  if (typeof screen !== 'string' || !screen.startsWith('/wp-admin/')) return;
  return openWordPressControl(() => screen);
}

async function applyWorkspaceChange(revision, action, target) {
  const launch = active;
  if (!launch?.client || launch.busy || isExpired(launch)) throw new WorkspaceMessage('The editor isn’t ready. Try the review again.');
  const signal = launch.abort.signal;
  setBusy(launch, true);

  async function saveCheckpoint() {
    try {
      await captureCopy(launch, signal, copyRevision(launch.savedCopy), true);
      return !launch.tooLarge;
    } catch (error) {
      if (error instanceof SavedCopyConflict) {
        launch.autosaveBlocked = true;
        setCopyStatus('attention', 'The saved copy changed in another tab');
      }
      return false;
    }
  }

  try {
    if (launch.snapshot) await launch.snapshot.catch(() => {});
    signal.throwIfAborted();
    if (launch.mode === 'admin' && (await pendingNativeEditor(launch, signal) || launch.nativePending)) {
      throw new WorkspaceMessage('Save your open WordPress edits first, then ask me to review this change again.');
    }
    if (await wordpressChangeId(launch.client, signal) !== revision) {
      throw new WorkspaceMessage('The site has newer changes. Let me review the request again first.');
    }
    const canCheckpoint = hasStorage && !launch.autosaveBlocked;
    const before = canCheckpoint && await saveCheckpoint();
    signal.throwIfAborted();
    let result;
    try {
      const operation = action === 'assistant-upload'
        ? uploadAssistantImage(launch.client, { revision, file: target.file }, signal)
        : askWordPress(launch.client, action, { revision, ...target });
      result = await timed(operation, signal, 55_000);
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
      launch.dirty = true;
      throw new WorkspaceMessage('The edit wasn’t confirmed. Check your preview before sending it again.');
    }
    signal.throwIfAborted();
    let undo = false;
    let preview = false;
    if (result.saved.length || result.failed) {
      launch.dirty = true;
      if (canCheckpoint && !launch.autosaveBlocked) undo = await saveCheckpoint() && before;
      signal.throwIfAborted();
      try {
        launch.content = await timed(askWordPress(launch.client, 'state'), signal, 15_000);
        signal.throwIfAborted();
        refreshControls(launch);
        await goTo(launch, launch.previewPath, 'customer', signal, 'preview');
        markNativeScreen();
        preview = true;
      } catch { /* The write receipt is still valid if the preview could not reload. */ }
    }
    return { ...result, preview, undo: undo && launch.savedCopy?.history?.length ? copyRevision(launch.savedCopy) : null };
  } finally {
    if (active === launch) setBusy(launch, false);
  }
}

for (const button of previewModeButtons) {
  button.addEventListener('click', () => changePreviewMode(button.dataset.previewMode));
}
for (const button of inspectDesign.querySelectorAll('button[data-inspect-kind]')) {
  button.addEventListener('click', () => {
    inspectDesign.open = false;
    inspectDesign.querySelector('summary').focus();
    openInspectedTarget({ kind: button.dataset.inspectKind, field: button.dataset.inspectField });
  });
}

window.addEventListener('message', event => {
  const launch = active;
  if (!launch || !playgroundOrigins.has(event.origin)) return;
  const { type, token, target, pending: nativePending } = event.data ?? {};
  if (type === 'bagged:inspect:ready') {
    const pending = launch.pendingInspection;
    const pendingFrame = pending?.frame?.contentWindow;
    if (pending?.token === token && pendingFrame && event.source &&
        (event.source === pendingFrame || event.source.parent === pendingFrame)) pending.resolve();
    return;
  }
  const frame = byId('wordpress-copy')?.contentWindow;
  if (!frame || !event.source || (event.source !== frame && event.source.parent !== frame)) return;
  if (type === 'bagged:editor-dialog:state') {
    if (launch.mode === 'admin' && event.source === frame.frames[0] &&
        URL.canParse(launch.content?.siteOrigin) && event.origin === new URL(launch.content.siteOrigin).origin &&
        typeof event.data.open === 'boolean') {
      workspace.toggleAttribute('data-editor-dialog', event.data.open);
    }
    return;
  }
  if (type === 'bagged:editor-tour:state') {
    const visit = launch.editorGuidance;
    const { visitId, open, replayAvailable } = event.data;
    if (visit?.id === visitId && event.source === visit.editor && event.source === frame.frames[0] &&
        event.origin === visit.origin && launch.mode === 'admin' &&
        typeof open === 'boolean' && typeof replayAvailable === 'boolean') {
      setEditorGuidanceLock(open);
      replayGuidance.hidden = open || !replayAvailable;
      if (!open) {
        if (replayAvailable && visit.returnToReplay) replayGuidance.focus({ preventScroll: true });
        visit.returnToReplay = false;
      }
    }
    return;
  }
  if (type === 'bagged:editor:state') {
    if (event.source !== frame.frames[0] || !URL.canParse(launch.content?.siteOrigin) ||
        event.origin !== new URL(launch.content.siteOrigin).origin || typeof nativePending !== 'boolean') return;
    if (event.data.saved === true || launch.nativePending && !nativePending) {
      launch.dirty = true;
      if (event.data.saved === true && hasStorage && !launch.autosaveBlocked) {
        setCopyStatus('pending', 'Saving to this browser…');
      }
      scheduleCheckpoint(launch);
    }
    launch.nativePending = nativePending;
    launch.settingsStatus = Object.hasOwn(pendingSettingsLabels, event.data.settings)
      ? pendingSettingsLabels[event.data.settings] : undefined;
    launch.editorStatus = Object.hasOwn(pendingEditorLabels, event.data.editor) ? event.data.editor : undefined;
    refreshSave(launch);
    return;
  }
  if (launch.mode !== 'customer' || launch.previewMode !== 'inspect' || launch.busy || token !== launch.inspectToken) return;
  if (type === 'bagged:inspect:exit') changePreviewMode('preview');
  if (type === 'bagged:inspect' && target && typeof target === 'object' && typeof target.kind === 'string') {
    openInspectedTarget(target);
  }
});

function confirmReplacement(launch, revision) {
  replacement = { launch, revision };
  notice.hidden = true;
  hideSaveToast();
  saveDialog.returnValue = '';
  saveDialog.showModal();
}

const isExpired = launch => Date.now() >= launch.createdAt + SESSION_LIFETIME_MS;

function clearView() {
  try { sessionStorage.removeItem(viewKey); } catch { /* Tab storage may be disabled. */ }
}

async function expireSession(launch) {
  if (active !== launch || !isExpired(launch)) return;
  const revision = copyRevision(launch.savedCopy);
  assistant.forgetHistory(launch);
  retire();
  clearView();
  saved = null;
  welcome(false, 'Your two-hour session ended. Choose a starting point to open a new copy.');
  try {
    if (revision !== null) await clearCopy(revision);
    const available = await loadCopy();
    if (!active && !resetting && available) {
      saved = available;
      welcome();
    }
  } catch { /* The expired copy is no longer offered. */ }
}

function startRecovery(launch) {
  launch.expiryTimer = setTimeout(() => void expireSession(launch),
    Math.max(0, launch.createdAt + SESSION_LIFETIME_MS - Date.now()));
  if (!copyStatus.textContent) {
    if (launch.savedCopy) setCopyStatus('saved', 'Saved to this browser');
    else if (!hasStorage) setCopyStatus('attention', 'Auto-save unavailable');
    else setCopyStatus('pending', 'Preparing browser recovery…');
  }
  refreshUndo(launch);
  watchChanges(launch);
}

function sameWorkspace(first, second) {
  return Boolean(first && second && first.createdAt === second.createdAt &&
    (first.starter || 'bakery') === (second.starter || 'bakery'));
}

async function claimFreshCopy(launch, outgoing) {
  const signal = launch.abort.signal;
  let latest;
  let revision;
  try {
    latest = await loadCopy();
    revision = copyRevision(latest);
  } catch (error) {
    if (!savedInvalid || !(error instanceof InvalidSavedCopy) || error.revision !== unreadableRevision) throw error;
    revision = error.revision;
  }
  if (latest && !sameWorkspace(latest, outgoing)) throw new SavedCopyConflict(revision);
  if (!revision) {
    await checkpoint(launch);
    if (launch.autosaveBlocked) throw new SavedCopyConflict(null);
  } else {
    launch.dirty = false;
    try {
      await captureCopy(launch, signal, revision);
    } catch (error) {
      if (!(error instanceof SavedCopyConflict) || !outgoing) throw error;
      const current = await loadCopy();
      if (current && !sameWorkspace(current, outgoing)) throw error;
      await captureCopy(launch, signal, copyRevision(current));
    }
  }
  if (active === launch && launch.savedCopy) {
    if (outgoing) assistant.forgetHistory(outgoing);
    copyUpdates?.postMessage('copy-changed');
  }
}

function openCurrentCopy(launch, latest) {
  if (active !== launch) return;
  assistant.forgetHistory(launch);
  retire();
  clearView();
  replaceStarterHint(null);
  saved = latest;
  welcome(true, latest ? 'A new copy was started in another tab. Resume it here.'
    : 'The saved copy was cleared in another tab. Choose a starting point.');
}

async function finishReplacedCopy(launch) {
  let latest;
  try { latest = await loadCopy(); } catch {
    if (active === launch) launchError('The saved copy changed', 'Reopen Bagged to load the current copy.');
    return;
  }
  openCurrentCopy(launch, latest);
}

async function checkOpenCopy(launch) {
  if (!launch?.savedCopy) return;
  try {
    const latest = await loadCopy();
    if (!sameWorkspace(latest, launch.savedCopy)) openCurrentCopy(launch, latest);
  } catch { /* Save still checks the stored revision if storage is unavailable. */ }
}

copyUpdates?.addEventListener('message', () => void checkOpenCopy(active));

function watchChanges(launch) {
  const client = launch.client;
  void observeSessionChanges(launch.client, () => {
    if (active !== launch || launch.client !== client) return;
    launch.dirty = true;
    scheduleCheckpoint(launch);
  }).then(stop => {
    if (active !== launch || launch.client !== client) {
      if (stop) void Promise.resolve(stop()).catch(() => {});
      return;
    }
    launch.stopObserving = stop;
  });
  clearInterval(launch.checkpointPoll);
  launch.checkpointPoll = setInterval(() => {
    if (active === launch && launch.mode === 'admin' && !document.hidden) {
      launch.dirty = true;
      scheduleCheckpoint(launch);
    }
  }, 3000);
  scheduleCheckpoint(launch);
}

function scheduleCheckpoint(launch) {
  if (active !== launch || !launch.dirty || launch.busy || launch.snapshot || launch.checkpointTimer ||
      launch.autosaveBlocked || !hasStorage) return;
  launch.checkpointTimer = setTimeout(() => {
    launch.checkpointTimer = null;
    void checkpoint(launch);
  }, launch.checkpointRetries ? 1200 * launch.checkpointRetries : 800);
}

const validChangeId = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

async function wordpressVersion(client, signal, includeUndo = false) {
  const version = await timed(askWordPress(client, 'change-id', includeUndo ? { includeUndo } : undefined), signal, 12_000);
  if (!validChangeId(version.changeId)) throw new Error('WordPress returned an invalid saved version.');
  return version;
}

async function wordpressChangeId(client, signal) {
  return (await wordpressVersion(client, signal)).changeId;
}

function captureCopy(launch, signal, revision, onlyIfChanged = false, explicit = false) {
  const abort = new AbortController();
  const saveSignal = AbortSignal.any([signal, abort.signal]);
  launch.snapshotAbort = abort;
  const operation = (async () => {
    const currentRevision = await readCopyRevision(saveSignal);
    if (currentRevision !== revision) throw new SavedCopyConflict(currentRevision);
    let changeId = await wordpressChangeId(launch.client, saveSignal);
    if (onlyIfChanged && changeId === launch.tooLarge) return;
    if (onlyIfChanged && changeId === launch.savedChangeId && launch.release === launch.savedCopy?.release &&
        launch.savedCopy.format === CONTENT_ARCHIVE_FORMAT) {
      launch.checkpointRetries = 0;
      setCopyStatus('saved', 'Saved to this browser');
      return;
    }
    setCopyStatus('pending', 'Saving to this browser…');
    for (let attempt = 0; attempt < 2; attempt++) {
      let bytes;
      try {
        bytes = await timed(exportWordPressCopy(launch.client), saveSignal, 50_000);
      } catch (error) {
        if (error instanceof WorkspaceArchiveLimit) launch.tooLarge = changeId;
        throw error;
      }
      const { changeId: after, undoState } = await wordpressVersion(launch.client, saveSignal, true);
      if (changeId !== after) {
        changeId = after;
        continue;
      }
      saveSignal.throwIfAborted();
      try {
        const record = await saveCopy(launch.release, bytes, saveSignal, launch.starter, revision, launch.createdAt,
          changeId, CONTENT_ARCHIVE_FORMAT, changeId !== launch.savedChangeId, { undoState, explicit });
        if (active !== launch) return;
        saved = launch.savedCopy = record;
        launch.savedChangeId = changeId;
        savedInvalid = false;
        hasStorage = offeredSaved = true;
        launch.autosaveBlocked = false;
        launch.tooLarge = null;
        launch.checkpointRetries = 0;
        setCopyStatus('saved', 'Saved to this browser');
        refreshUndo(launch);
        return;
      } catch (error) {
        if (error instanceof WorkspaceArchiveLimit) launch.tooLarge = changeId;
        throw error;
      }
    }
    throw new WorkspaceMessage('The editor is still saving changes. Try again in a moment.');
  })().finally(() => {
    if (launch.snapshot !== operation) return;
    launch.snapshot = null;
    launch.snapshotAbort = null;
  });
  launch.snapshot = operation;
  return operation;
}

async function checkpoint(launch) {
  if (active !== launch || !launch.dirty || launch.busy || launch.snapshot || launch.autosaveBlocked) return;
  if (isExpired(launch)) return expireSession(launch);
  launch.dirty = false;
  try {
    await captureCopy(launch, launch.abort.signal, copyRevision(launch.savedCopy), true);
  } catch (error) {
    if (active !== launch || resetting) return;
    if (error instanceof ExpiredSavedCopy) return expireSession(launch);
    launch.autosaveBlocked = error instanceof SavedCopyConflict;
    if (launch.autosaveBlocked && launch.savedCopy) {
      await checkOpenCopy(launch);
      if (active !== launch) return;
    }
    refreshUndo(launch);
    const attempts = launch.checkpointRetries ?? 0;
    if (!launch.autosaveBlocked && !(error instanceof WorkspaceArchiveLimit) &&
        !launch.abort.signal.aborted && attempts < 2) {
      launch.checkpointRetries = attempts + 1;
      launch.dirty = true;
      setCopyStatus('pending', 'Retrying browser save…');
      return;
    }
    setCopyStatus('attention', error instanceof SavedCopyConflict
      ? 'The saved copy changed in another tab'
      : error instanceof WorkspaceArchiveLimit ? 'Copy is too large to save' : 'Auto-save interrupted');
  } finally {
    scheduleCheckpoint(launch);
  }
}

function saveCurrentCopy(confirmation) {
  const failure = 'Your session is still open. Try saving again.';
  update('Saving your changes to this browser.', async (launch, signal) => {
    if (workspace.dataset.navigation === 'open') setNavigation(false, true);
    try {
      if (launch.snapshot) await launch.snapshot.catch(() => {});
      const record = await loadCopy();
      if ((record || launch.savedCopy) && !sameWorkspace(record, launch.savedCopy)) {
        openCurrentCopy(launch, record);
        return;
      }
      const latest = copyRevision(record);
      signal.throwIfAborted();
      const approved = confirmation ? confirmation.revision : copyRevision(launch.savedCopy);
      if (latest !== approved) {
        confirmReplacement(launch, latest);
        return;
      }
      clearEditorNavigationPrompt();
      await applyNativeEdits(launch, signal);
      launch.dirty = false;
      launch.tooLarge = null;
      await captureCopy(launch, signal, approved, approved === copyRevision(launch.savedCopy));
      if (active === launch) showSaveToast('Reopen your copy during this two-hour session.', 'success');
    } catch (error) {
      if (error instanceof ExpiredSavedCopy) return expireSession(launch);
      if (error instanceof SavedCopyConflict && active === launch && !signal.aborted) {
        if (launch.savedCopy) await checkOpenCopy(launch);
        else await finishReplacedCopy(launch);
        if (active === launch) confirmReplacement(launch, error.revision);
        return;
      }
      if (active === launch && launch.copyState === 'pending') {
        setCopyStatus('attention', error instanceof WorkspaceArchiveLimit ? 'Copy is too large to save' : 'Browser save interrupted');
      }
      throw error instanceof WorkspaceMessage ? error : new WorkspaceMessage(failure);
    }
  }, failure, { feedback: showSaveToast, budget: 90_000, keepOpen: true });
}
saveCopyButton.addEventListener('click', () => saveCurrentCopy());
saveToastDismiss.addEventListener('click', () => {
  hideSaveToast();
  const control = active?.mode === 'admin' ? byId('dashboard') : byId('view-site');
  (compactLayout.matches && workspace.dataset.navigation !== 'open' ? navigationToggle
    : saveCopyButton.disabled ? control : saveCopyButton).focus({ preventScroll: true });
});
saveDialog.addEventListener('close', () => {
  const confirmation = replacement;
  replacement = null;
  if (saveDialog.returnValue === 'replace' && confirmation?.launch === active) saveCurrentCopy(confirmation);
});

const undoToastTitles = {
  pending: 'Undoing your last change…',
  success: 'Change undone',
  error: 'Couldn’t undo the change',
};

async function bootPreviousFrame(launch, recipe, signal, compact) {
  const start = (blueprint, bundled) => withWorkspaceFrame(true, async frame => ({
    client: await bootPlayground(launch.sdk, frame, blueprint, signal, { bundled, replacement: true, blueprintUrl: launch.blueprintUrl }),
  }));
  async function open(blueprint, bundled) {
    try {
      return await start(blueprint, bundled);
    } catch (error) {
      signal.throwIfAborted();
      if (bundled || error?.name !== 'TypeError' || error.message !== 'Failed to fetch') throw error;
      showSaveToast('Reconnecting to the saved version. You can keep this screen open.', 'pending', undoToastTitles);
      return start(blueprint, false);
    }
  }
  return openWithRestoreBundle(launch, recipe, signal, compact, open,
    () => showSaveToast('Opening the saved copy with the standard WordPress setup.', 'pending', undoToastTitles));
}

async function openPreviousVersion(launch, signal) {
  if (workspace.dataset.navigation === 'open') setNavigation(false, true);
  if (await keepPendingEditorOpen(launch, signal, 'try Undo again')) return;
  if (launch.snapshot) await launch.snapshot.catch(() => {});
  signal.throwIfAborted();
  const revision = copyRevision(launch.savedCopy);
  if (launch.dirty) {
    // If WordPress saved while the confirmation was open, Undo must start at that version.
    launch.dirty = false;
    await captureCopy(launch, signal, revision, true);
  } else {
    const latest = await readCopyRevision(signal);
    if (latest !== revision) throw new SavedCopyConflict(latest);
    // Both restore paths verify the live WordPress fingerprint before committing.
  }
  if (launch.tooLarge) throw new WorkspaceMessage('The current changes are too large to save. Remove unused photos and try again.');
  const current = launch.savedCopy;
  const previous = current?.history?.[0];
  if (!previous) throw new WorkspaceMessage('There is no earlier saved version of this copy.');

  const mode = launch.mode;
  const previewMode = launch.previewMode;
  const currentView = mode === 'admin' ? undoEditorView(
    await timed(launch.client.getCurrentURL(), signal, 2000).catch(() => null)) : null;
  const nativeShortcut = workspace.querySelector('[data-native][aria-current="true"]')?.dataset.native;
  const liveFrame = byId('wordpress-copy');
  const liveClient = launch.client;
  let frame;
  let reusedRuntime = false;
  let restoreUnconfirmed = false;
  let committed = false;
  try {
    let client = liveClient;
    let content;
    if (previous.release === launch.release && previous.format === CONTENT_ARCHIVE_FORMAT) {
      restoreUnconfirmed = true;
      const restored = await restoreWordPressDatabase(liveClient, launch.savedChangeId, previous, signal,
        { reopenPost: currentView?.post });
      restoreUnconfirmed = false;
      reusedRuntime = restored.restored === true;
      content = restored.state;
      if (restored.changed) {
        launch.dirty = true;
        throw new WorkspaceMessage('The editor saved another change while Undo was opening. Try again.');
      }
    }
    if (!reusedRuntime) {
      showSaveToast('Opening the saved version in the background.', 'pending', undoToastTitles);
      const recipe = {
        ...restoredRecipe(launch.starterRecipe, previous, launch.release, await previous.archive.arrayBuffer()),
        landingPage: mode === 'customer' && previewMode !== 'inspect' ? launch.previewPath : '/',
      };
      signal.throwIfAborted();
      const prepared = await bootPreviousFrame(launch, recipe, signal, previous.format === CONTENT_ARCHIVE_FORMAT);
      frame = prepared.frame;
      client = prepared.client;
    }
    content ??= await timed(askWordPress(client, 'state', {
      includeChangeId: true, reopenPost: currentView?.post,
    }), signal, 15_000);
    if (content?.starter !== launch.starter) {
      throw new WorkspaceMessage('The previous version could not be verified. Your current copy is still open.');
    }
    const restoredChangeId = content.changeId;
    if (!validChangeId(restoredChangeId) || (reusedRuntime && restoredChangeId !== previous.changeId)) {
      throw new WorkspaceMessage('The previous version could not be verified. Try Undo again.');
    }
    const page = content.previewPages.find(item => item.path === launch.previewPath) ||
      (launch.previewId && content.previewPages.find(item => item.id === launch.previewId));
    const path = page?.path || '/';
    const nativePostRemoved = Boolean(currentView?.post && !content.canReopenPost);
    const destination = mode === 'customer' ? path :
      nativePostRemoved ? nativeScreen(content, 'pages') : currentView.path;
    let inspectToken;
    if (frame) {
      const atDestination = page && mode === 'customer' && previewMode !== 'inspect' &&
        currentPreviewPath(await timed(client.getCurrentURL(), signal, 2500).catch(() => null)) === destination;
      if (!atDestination) inspectToken = await navigateFrame(launch, client, frame, destination, mode, previewMode, signal);
    }
    if (frame && await wordpressChangeId(liveClient, signal) !== launch.savedChangeId) {
      launch.dirty = true;
      throw new WorkspaceMessage('The editor saved another change while Undo was opening. Try again.');
    }
    signal.throwIfAborted();
    const record = await restorePreviousCopy(copyRevision(current), signal);
    committed = true;
    if (active !== launch) return;

    if (frame) {
      if (launch.stopObserving) void Promise.resolve(launch.stopObserving()).catch(() => {});
      liveFrame.remove();
      frame.id = 'wordpress-copy';
      frame.hidden = false;
      launch.client = client;
      watchWorkspaceNavigation(launch);
      watchChanges(launch);
    }
    assistant.invalidate();
    launch.content = content;
    launch.savedCopy = saved = record;
    launch.savedChangeId = restoredChangeId;
    launch.tooLarge = null;
    launch.previewPath = path;
    launch.previewId = page?.id;
    launch.dirty = record.release !== launch.release;
    refreshControls(launch);
    let refreshFailed = false;
    if (reusedRuntime) {
      try {
        inspectToken = await navigateFrame(launch, client, liveFrame, destination, mode, previewMode, signal);
      } catch {
        if (active !== launch) return;
        refreshFailed = true;
      }
    }
    if (active !== launch) return;
    launch.previewMode = mode === 'customer' && !inspectToken ? 'preview' : previewMode;
    launch.inspectToken = inspectToken;
    if (mode === 'admin') {
      launch.adminPath = destination;
      launch.adminShortcut = nativePostRemoved ? 'pages' : nativeShortcut;
    }
    markNativeScreen(mode === 'admin' ? launch.adminShortcut : undefined);
    showMode(launch, mode);
    if (!refreshFailed && mode === 'admin' && launch.adminShortcut) {
      void openEditorGuidance(launch, launch.adminShortcut, { auto: false });
    }
    setCopyStatus('saved', 'Saved to this browser');
    if (refreshFailed) {
      showSaveToast('The change was undone. Switch views to refresh this screen.', 'success', undoToastTitles);
    } else {
      showSaveToast(nativePostRemoved ? 'That entry was removed. You’re back in Pages.' : 'Your previous version is active.', 'success', undoToastTitles);
    }
  } catch (error) {
    if ((reusedRuntime || restoreUnconfirmed) && !committed && active === launch) {
      let verified = restoreUnconfirmed
        ? await wordpressChangeId(liveClient, launch.abort.signal).catch(() => null) : previous.changeId;
      if (verified === previous.changeId) {
        const rollback = await restoreWordPressDatabase(liveClient, previous.changeId, current, launch.abort.signal)
          .catch(() => null);
        verified = rollback?.restored ? launch.savedChangeId : null;
      }
      if (verified !== launch.savedChangeId) {
        if (active !== launch) return;
        launch.autosaveBlocked = true;
        setCopyStatus('attention', 'Reopen your saved copy');
        throw new WorkspaceMessage('Undo could not recover this open copy. Reopen the saved copy before editing again.');
      }
    }
    throw error;
  } finally {
    if (frame?.hidden) frame.remove();
  }
}

function undoLastChange() {
  update('Restoring your last saved change.', async (launch, signal) => {
    try {
      await openPreviousVersion(launch, signal);
    } catch (error) {
      if (error instanceof ExpiredSavedCopy) return expireSession(launch);
      if (error instanceof SavedCopyConflict) {
        launch.autosaveBlocked = true;
        setCopyStatus('attention', 'The saved copy changed in another tab');
        throw new WorkspaceMessage('Open the current saved copy before trying Undo again.');
      }
      if (active === launch && launch.savedCopy && !launch.autosaveBlocked) {
        if (error instanceof WorkspaceArchiveLimit || launch.tooLarge) setCopyStatus('attention', 'Copy is too large to save');
        else if (launch.dirty) setCopyStatus('pending', 'Saving to this browser…');
        else setCopyStatus('saved', 'Saved to this browser');
      }
      throw error;
    }
  }, 'Your current copy is still open. Try again.', {
    budget: 230_000,
    keepOpen: true,
    feedback: (text, kind) => showSaveToast(text, kind, undoToastTitles),
  });
}

undoButton.addEventListener('click', () => {
  if (!active || undoButton.disabled || undoDialog.open) return;
  let skip = false;
  try { skip = localStorage.getItem(skipUndoKey) === 'yes'; } catch { /* Keep the confirmation if storage is unavailable. */ }
  if (skip) return undoLastChange();
  skipUndoConfirmation.checked = false;
  undoDialog.returnValue = '';
  undoDialog.showModal();
});
undoDialog.addEventListener('close', () => {
  if (!active || undoButton.disabled || undoDialog.returnValue !== 'undo') return;
  if (skipUndoConfirmation.checked) {
    try { localStorage.setItem(skipUndoKey, 'yes'); } catch { /* Don't block Undo when storage is unavailable. */ }
  }
  undoLastChange();
});

const askReset = () => {
  if (active?.busy || resetting || dialog.open) return;
  resetTarget = {
    launch: active, copy: active?.savedCopy ?? saved,
    invalid: !active && savedInvalid, unreadableRevision,
  };
  dialog.returnValue = '';
  dialog.showModal();
};
byId('reset').addEventListener('click', askReset);
clearButton.addEventListener('click', askReset);
dialog.addEventListener('close', async () => {
  const target = resetTarget;
  resetTarget = null;
  if (dialog.returnValue !== 'reset' || !target || active !== target.launch || active?.busy || resetting) return;
  resetting = true;
  const { launch } = target;
  if (launch) {
    setBusy(launch, true);
    launch.snapshotAbort?.abort();
    showEditorMessage('Clearing this copy…');
  } else {
    byId('storage-notice').textContent = 'Clearing this copy…';
  }
  for (const button of launchButtons) button.disabled = true;
  try {
    if (target.invalid) {
      if (!await clearCopy(target.unreadableRevision)) throw new Error('The saved copy changed.');
    } else if (saved || hasStorage) {
      const latest = await loadCopy();
      if (latest && !sameWorkspace(latest, target.copy)) {
        if (launch) openCurrentCopy(launch, latest);
        else { saved = latest; welcome(false, 'The saved copy changed in another tab.'); }
        return;
      }
      if (latest && !await clearCopy(copyRevision(latest))) throw new Error('The saved copy changed.');
    }
    copyUpdates?.postMessage('copy-changed');
    assistant.forgetHistory();
    saved = null;
    savedInvalid = false;
    offeredSaved = true;
    retire();
    clearView();
    replaceStarterHint(null);
    welcome(false, 'Reset complete. Choose a starting point to build again.');
  } catch {
    const message = 'This browser could not clear the saved copy. Try again.';
    if (launch) showEditorMessage(message, 'error');
    else byId('storage-notice').textContent = message;
  } finally {
    if (launch && active === launch) setBusy(launch, false);
    resetting = false;
    for (const button of launchButtons) button.disabled = false;
    if (!active) (clearButton.hidden ? freshButton : clearButton).focus({ preventScroll: true });
  }
});

window.addEventListener('pagehide', retire);
window.addEventListener('pageshow', event => {
  if (event.persisted) openSavedSession();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && active) {
    if (isExpired(active)) void expireSession(active);
    else void checkOpenCopy(active);
  }
});

async function openSavedSession() {
  checkingStorage = true;
  let message = '';
  try {
    saved = await loadCopy();
    hasStorage = true;
    savedInvalid = false;
    unreadableRevision = undefined;
    offeredSaved = true;
  } catch (error) {
    saved = null;
    savedInvalid = error instanceof InvalidSavedCopy;
    unreadableRevision = savedInvalid ? error.revision : undefined;
    hasStorage = savedInvalid;
    message = savedInvalid ? 'The saved copy could not be read. You can clear it or start editing.'
      : 'Browser storage is unavailable. You can still edit in this tab.';
  } finally {
    checkingStorage = false;
  }
  const starter = requestedStarter();
  if (starter && new URLSearchParams(location.search).get('new') === '1') {
    let selected;
    try {
      selected = sessionStorage.getItem('bagged-new-starter');
      sessionStorage.removeItem('bagged-new-starter');
    } catch { /* Let the chooser confirm the starter when tab storage is unavailable. */ }
    if (!saved || selected === starter) return start(starter);
    replaceStarterHint(null);
    return welcome(true, '', starter);
  }
  if (saved) return start('resume', saved);
  if (starter) return start(starter);
  welcome(false, message);
}
void openSavedSession();
