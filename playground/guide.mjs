import { clearCopy, copyRevision, InvalidSavedCopy, loadCopy, readCopyRevision, saveCopy, SavedCopyConflict } from './storage.mjs';
import { askWordPress, currentPreviewPath, nativeScreen, playgroundOrigins, WorkspaceMessage } from './workspace.mjs';
import { createWorkspaceTour } from './workspace-tour.mjs';

const byId = id => document.getElementById(id);
const startButton = byId('start');
const cancelButton = byId('cancel');
const freshButton = byId('fresh');
const scratchButton = byId('scratch');
const legacyStarter = location.hash === '#fresh' ? freshButton : location.hash === '#scratch' ? scratchButton : null;
const starterHint = new URLSearchParams(location.search).get('starter');
const preferredStarter = starterHint === 'bakery' ? freshButton : starterHint === 'scratch' ? scratchButton : legacyStarter;
if (legacyStarter) history.replaceState(history.state, '', location.pathname + location.search);
const clearButton = byId('clear-copy');
const starterOptions = byId('starter-options');
const runtime = byId('runtime');
const workspace = byId('workspace');
const previewPanel = byId('preview-panel');
const previewLoading = byId('preview-loading');
const previewLoadingTitle = byId('preview-loading-title');
const phoneLayout = matchMedia('(max-width: 820px)');
const navigation = byId('workspace-nav');
const navigationToggle = byId('toggle-navigation');
const progressRow = byId('progress-row');
const progress = byId('progress');
const progressCount = byId('progress-count');
const startupScene = byId('startup-scene');
const fallback = byId('fallback');
const dialog = byId('confirm-reset');
const saveDialog = byId('confirm-save');
const notice = byId('editor-notice');
const launchPanel = byId('stage-message');
const pageSelect = byId('preview-page');
const sizeButtons = [...document.querySelectorAll('button[data-size]')];
const previewModeButtons = [...document.querySelectorAll('button[data-preview-mode]')];
const inspectHint = byId('inspect-hint');
const inspectDesign = byId('inspect-design');
const nativeButtons = [...document.querySelectorAll('[data-native]')];
const liveControls = [...workspace.querySelectorAll('button, select')];
const local = document.body.dataset.local === 'yes';
const sitekey = document.body.dataset.sitekey;
const launchButtons = [startButton, freshButton, scratchButton, clearButton];
const bakeryControls = [...document.querySelectorAll('[data-bakery-only]')];
let active = null;
let replacement = null;
let turnstileScript = null;
let saved = null;
let savedInvalid = false;
let hasStorage = false;
let offeredSaved = true;
let resetting = false;
let checkingStorage = true;
let lastChoice;
const tour = createWorkspaceTour({ onPanel: () => setNavigation(true) });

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
  progressCount.hidden = true;
  startupScene.hidden = !pending;
  progress.removeAttribute('value');
  progress.removeAttribute('max');
  progress.removeAttribute('aria-valuetext');
  startButton.hidden = pending || !(options.retry || options.resume);
  startButton.textContent = options.retry ? 'Try again ↗' : 'Resume saved copy ↗';
  cancelButton.hidden = !pending;
  starterOptions.hidden = pending;
  for (const button of launchButtons) button.disabled = pending || checkingStorage || resetting;
  clearButton.hidden = pending || !(saved || savedInvalid);
  fallback.hidden = !options.fallback;
  if (options.fallback) fallback.href = options.fallback;
}

function cleanupChallenge(launch) {
  if (launch.widget !== undefined && window.turnstile) {
    window.turnstile.remove(launch.widget);
    launch.widget = undefined;
  }
  byId('challenge').replaceChildren();
}

function retire() {
  const previous = active;
  active = null;
  replacement = null;
  if (saveDialog.open) saveDialog.close();
  if (previous) {
    previous.abort.abort();
    cleanupChallenge(previous);
  }
  tour.reset();
  runtime.replaceChildren();
  previewLoading.hidden = true;
  runtime.dataset.size = 'full';
  for (const button of sizeButtons) button.setAttribute('aria-pressed', String(button.dataset.size === 'full'));
  for (const button of nativeButtons) button.removeAttribute('aria-current');
  byId('copy-tools').hidden = true;
  workspace.hidden = true;
  setNavigation(false);
  launchPanel.hidden = false;
  notice.hidden = true;
}

function welcome(focus = false, message = '', choice = '') {
  const resume = Boolean(saved && offeredSaved);
  setStage('Choose a starting point.', 'Open a private WordPress workspace and make the site yours.', { resume });
  byId('storage-notice').textContent = message || (saved ? 'This saved copy stays in this browser.' : '');
  if (focus) (choice === 'scratch' ? scratchButton : resume && choice !== 'bakery' ? startButton : freshButton)
    .focus({ preventScroll: true });
}

function launchError(label, detail, fallbackUrl) {
  retire();
  setStage(label, detail, { retry: true, choice: lastChoice, fallback: fallbackUrl });
  byId('storage-notice').textContent = '';
  startButton.focus({ preventScroll: true });
}

function showMessage(element, text, kind = 'pending') {
  element.dataset.kind = kind;
  element.textContent = text;
  element.hidden = false;
}

function loadTurnstile(signal) {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile);
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const clear = () => {
        clearTimeout(timeout);
        delete window.baggedTurnstileReady;
        script.removeEventListener('error', failed);
      };
      const failed = () => {
        clear();
        script.remove();
        turnstileScript = null;
        reject(new Error('Verification could not load.'));
      };
      const timeout = setTimeout(failed, 15_000);
      window.baggedTurnstileReady = () => {
        clear();
        resolve(window.turnstile);
      };
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=baggedTurnstileReady';
      script.async = true;
      script.addEventListener('error', failed, { once: true });
      document.head.append(script);
    });
  }
  return timed(turnstileScript, signal, 18_000);
}

async function proof(launch) {
  if (local) return 'bagged-local-test';
  if (!sitekey) throw new Error('Verification unavailable');
  const signal = launch.abort.signal;
  const turnstile = await loadTurnstile(signal);
  if (active !== launch) throw signal.reason;
  const token = new Promise((resolve, reject) => {
    const failure = () => reject(new Error('Verification incomplete'));
    launch.widget = turnstile.render(byId('challenge'), {
      sitekey, action: 'editor_start', appearance: 'interaction-only',
      theme: 'light', retry: 'never', 'refresh-expired': 'manual',
      callback: resolve, 'error-callback': failure, 'expired-callback': failure, 'timeout-callback': failure,
    });
  });
  return timed(token, signal, 90_000);
}

function setBusy(launch, busy) {
  launch.busy = busy;
  runtime.inert = busy;
  runtime.setAttribute('aria-busy', String(busy));
  for (const control of liveControls) {
    if (control !== navigationToggle) control.disabled = busy;
  }
}

function refreshControls(launch) {
  for (const control of bakeryControls) {
    const key = control.querySelector('[data-native]')?.dataset.native;
    control.hidden = launch.starter === 'scratch' ||
      (['home', 'menu', 'about'].includes(key) && !launch.content.pages[key]);
  }
  const pages = launch.content.previewPages;
  const previous = pages.find(page => page.path === launch.previewPath) ||
    (launch.previewId && pages.find(page => page.id === launch.previewId));
  pageSelect.replaceChildren();
  for (const [label, draft] of [['Published pages', false], ['Draft pages', true]]) {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const page of pages) {
      if (Boolean(page.draft) === draft) group.append(new Option(page.label, page.path));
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

function showMode(launch, mode) {
  launch.mode = mode;
  byId('workspace-switcher').dataset.mode = mode;
  byId('preview-title').textContent = mode === 'customer' ? 'Customer preview' : 'WordPress editor';
  byId('view-site').setAttribute('aria-pressed', String(mode === 'customer'));
  byId('dashboard').setAttribute('aria-pressed', String(mode === 'admin'));
  byId('preview-tools').hidden = mode === 'admin';
  byId('preview-draft').hidden = mode === 'admin' ||
    !launch.content.previewPages.find(page => page.path === launch.previewPath)?.draft;
  inspectHint.hidden = mode === 'admin' || launch.previewMode !== 'inspect';
  if (inspectHint.hidden) inspectDesign.open = false;
  for (const button of previewModeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.previewMode === launch.previewMode));
  }
  runtime.dataset.size = mode === 'admin' ? 'full' : launch.size;
}

async function goTo(launch, path, mode, signal = launch.abort.signal, previewMode = launch.previewMode) {
  if (!workspace.hidden) {
    previewLoadingTitle.textContent = mode === 'admin' ? 'Opening WordPress…' : 'Opening your preview…';
    previewLoading.hidden = false;
  }
  let inspection;
  try {
    let destination = path;
    let inspectorReady;
    if (mode === 'customer' && previewMode === 'inspect') {
      const token = crypto.randomUUID().replaceAll('-', '');
      inspectorReady = new Promise(resolve => { inspection = { token, resolve }; });
      launch.pendingInspection = inspection;
      const url = new URL(path, window.location.origin);
      url.searchParams.set('bagged_inspect', token);
      url.searchParams.set('bagged_parent', window.location.origin);
      destination = url.pathname + url.search + url.hash;
    }
    await timed(Promise.all([launch.client.goTo(destination), inspectorReady]), signal, 22_000);
    if (active !== launch) return;
    if (mode === 'customer') {
      launch.previewMode = previewMode;
      launch.inspectToken = inspection?.token;
      setPreviewPage(launch, path);
    }
    showMode(launch, mode);
  } finally {
    if (inspection) launch.pendingInspection = null;
    if (active === launch) previewLoading.hidden = true;
  }
}

async function mount(launch, configuration, savedCopy) {
  const signal = launch.abort.signal;
  const [sdk, starterRecipe] = await Promise.all([
    import(configuration.client),
    fetch(configuration.blueprint, { signal }).then(response => {
      if (!response.ok) throw new Error('Could not load starting content');
      return response.json();
    }),
  ]);
  if (active !== launch) return;
  let recipe = starterRecipe;
  if (savedCopy) {
    setStage('Restoring your copy', 'Opening the pages and photos saved in this browser.', { pending: true });
    launch.restoring = true;
    const contents = new Uint8Array(await savedCopy.archive.arrayBuffer());
    if (active !== launch) return;
    // Install the saved database before Playground visits WordPress and issues its first auth cookie.
    recipe = {
      ...starterRecipe,
      steps: [
        ...starterRecipe.steps.filter(step => step.step === 'unzip'),
        { step: 'importWordPressFiles', wordPressFilesZip: { resource: 'literal', name: 'bagged.zip', contents } },
        { step: 'login' },
      ],
    };
  }
  const frame = document.createElement('iframe');
  frame.id = 'wordpress-copy';
  frame.title = 'Your live WordPress site';
  runtime.append(frame);
  const remainingSetupSteps = (recipe.steps || []).flatMap(step =>
    typeof step?.step === 'string' ? [step.step] : []);
  const steps = remainingSetupSteps.length;
  let openingWorkspace = false;
  function showOpeningWorkspace() {
    if (active !== launch || openingWorkspace) return;
    openingWorkspace = true;
    setStage('Opening your workspace', 'Connecting the editor and preparing your customer preview.', { pending: true });
  }
  const client = await sdk.startPlaygroundWeb({
    iframe: frame,
    remoteUrl: 'https://playground.wordpress.net/remote.html',
    workerMode: 'dedicated',
    disableProgressBar: true,
    blueprint: recipe,
    onClientConnected() {
      if (active === launch && !openingWorkspace) {
        byId('status-detail').textContent = savedCopy
          ? 'WordPress is connected. Applying your saved copy.'
          : launch.starter === 'scratch' ? 'WordPress is connected. Preparing your blank site.'
            : 'WordPress is connected. Loading the Bakery starter.';
      }
    },
    onBlueprintStepCompleted(_result, step) {
      if (active !== launch || openingWorkspace) return;
      const completedIndex = remainingSetupSteps.indexOf(step?.step);
      if (completedIndex === -1) return;
      remainingSetupSteps.splice(completedIndex, 1);
      if (!remainingSetupSteps.length) {
        showOpeningWorkspace();
        return;
      }
      const completed = steps - remainingSetupSteps.length;
      progress.max = steps;
      progress.value = completed;
      progress.setAttribute('aria-valuetext', `${completed} of ${steps} setup steps complete`);
      progressCount.textContent = `${completed} / ${steps} steps`;
      progressCount.hidden = false;
    },
  });
  await client.isReady();
  if (active !== launch) return;
  launch.sdk = sdk;
  launch.client = client;
  showOpeningWorkspace();
  launch.content = await askWordPress(client, 'state');
  if (active !== launch) return;
  launch.starter = launch.content.starter;
  launch.previewPath = '/';
  if (launch.starter === 'scratch' && !savedCopy) {
    await goTo(launch, nativeScreen(launch.content, 'dashboard'), 'admin');
  } else {
    await goTo(launch, '/', 'customer');
  }
}

async function start(choice) {
  if (active || resetting || checkingStorage) return;
  const savedCopy = choice === 'resume' && offeredSaved ? saved : null;
  if (choice === 'resume' && !savedCopy) return;
  lastChoice = choice;
  const starter = savedCopy ? savedCopy.starter || 'bakery' : choice;
  const launch = {
    abort: new AbortController(), size: 'full', previewMode: 'preview', busy: false, starter, savedCopy,
  };
  active = launch;
  const signal = launch.abort.signal;
  byId('storage-notice').textContent = '';
  setStage('Verifying your start', 'Complete the security check if it appears.', { pending: true });
  cancelButton.focus();
  try {
    const token = await proof(launch);
    if (active !== launch) return;
    cleanupChallenge(launch);
    const verified = await fetch('/demo/start', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, starter }), signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    });
    if (!verified.ok) throw new Error('Start unavailable');
    const configuration = await verified.json();
    if (active !== launch) return;
    launch.fallback = configuration.fallback;
    launch.release = /^\/demo\/releases\/([a-f0-9]{16})\/(?:scratch-)?blueprint\.json$/.exec(configuration.blueprint)?.[1];
    if (savedCopy && savedCopy.release !== launch.release) {
      offeredSaved = false;
      lastChoice = starter;
      launchError('A new version is ready', 'The saved copy belongs to an earlier release. Choose a starting point to open a new copy.');
      return;
    }
    setStage('Preparing WordPress', starter === 'scratch' ? 'Starting WordPress with a blank site.'
      : 'Starting WordPress and loading the Bakery.', { pending: true });
    await timed(mount(launch, configuration, savedCopy), signal, 180_000);
    if (active !== launch) return;
    refreshControls(launch);
    launchPanel.hidden = true;
    byId('copy-tools').hidden = false;
    workspace.hidden = false;
    setBusy(launch, false);
    if (!savedCopy) tour.welcome(launch.starter);
    else byId('preview-title').focus({ preventScroll: true });
  } catch {
    if (active !== launch) return;
    if (launch.restoring) {
      offeredSaved = false;
      lastChoice = starter;
      launchError('Could not restore your copy', 'Your saved copy is still here. Choose a starting point to open a new copy.', launch.fallback);
      return;
    }
    launchError(launch.fallback ? 'The editor could not open' : 'Could not start your copy',
      launch.fallback ? 'Try again here or open a fresh copy in WordPress Playground.' : 'Try again to run a fresh verification check.',
      launch.fallback);
  }
}

async function update(label, operation, failure, feedback = notice, options = {}) {
  const launch = active;
  if (!launch?.client || launch.busy || !launch.content) return;
  const focused = document.activeElement;
  const job = new AbortController();
  const signal = AbortSignal.any([job.signal, launch.abort.signal]);
  setBusy(launch, true);
  showMessage(feedback, label);
  try {
    await timed(operation(launch, signal), signal, options.budget ?? 50_000);
  } catch (error) {
    job.abort(error);
    if (active !== launch) return;
    if (error.name === 'TimeoutError' && !options.keepOpen) {
      launchError('WordPress stopped responding', 'Try again to restart WordPress. Any previously saved copy stays available.', launch.fallback);
    } else {
      showMessage(feedback, error instanceof WorkspaceMessage ? error.message : failure, 'error');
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
  open = phoneLayout.matches && open;
  workspace.dataset.navigation = open ? 'open' : 'closed';
  navigationToggle.setAttribute('aria-expanded', String(open));
  navigation.inert = phoneLayout.matches && !open;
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
phoneLayout.addEventListener('change', () => setNavigation(false));
setNavigation(false);

startButton.addEventListener('click', () => start(launchPanel.dataset.state === 'error' ? lastChoice : 'resume'));
freshButton.addEventListener('click', () => start('bakery'));
scratchButton.addEventListener('click', () => start('scratch'));
cancelButton.addEventListener('click', () => {
  retire();
  welcome(true, 'Setup canceled. Both starting points are ready.', lastChoice);
});
byId('replay-tour').addEventListener('click', () => {
  if (active?.content && !active.busy) tour.replay(active.starter);
});
function openNative(key) {
  update('Opening WordPress…', async (launch, signal) => {
    setNavigation(false, workspace.dataset.navigation === 'open');
    await goTo(launch, nativeScreen(launch.content, key), 'admin', signal);
    if (active !== launch) return;
    for (const button of nativeButtons) {
      if (button.dataset.native === key) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    byId('preview-title').focus({ preventScroll: true });
    notice.hidden = true;
  }, 'This WordPress screen could not open. Try again.', notice, { keepOpen: true });
}

byId('dashboard').addEventListener('click', () => openNative('dashboard'));
for (const button of nativeButtons) {
  button.addEventListener('click', () => openNative(button.dataset.native));
}
byId('view-site').addEventListener('click', () => {
  update('Opening the customer site…', async (launch, signal) => {
    setNavigation(false, workspace.dataset.navigation === 'open');
    const content = await askWordPress(launch.client, 'state');
    signal.throwIfAborted();
    if (active !== launch) return;
    launch.content = content;
    refreshControls(launch);
    await goTo(launch, launch.previewPath, 'customer', signal);
    if (active !== launch) return;
    for (const button of nativeButtons) button.removeAttribute('aria-current');
    byId('preview-title').focus({ preventScroll: true });
    notice.hidden = true;
  }, 'This customer page could not open. Try again.', notice, { keepOpen: true });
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
  }, 'This customer page could not open. Choose a page to try again.', notice, { keepOpen: true });
});
for (const button of sizeButtons) {
  button.addEventListener('click', () => {
    if (!active?.client || active.mode !== 'customer') return;
    active.size = button.dataset.size;
    runtime.dataset.size = active.size;
    for (const choice of sizeButtons) choice.setAttribute('aria-pressed', String(choice === button));
  });
}

function changePreviewMode(mode) {
  if (active?.mode !== 'customer' || active.previewMode === mode) return;
  update(mode === 'inspect' ? 'Opening Inspect…' : 'Opening the customer site…', async (launch, signal) => {
    const current = await launch.client.getCurrentURL().catch(() => null);
    signal.throwIfAborted();
    if (active !== launch) return;
    await goTo(launch, currentPreviewPath(current) ?? launch.previewPath, 'customer', signal, mode);
    if (active === launch) notice.hidden = true;
  }, 'This preview mode could not open. Try again.', notice, { keepOpen: true });
}

function openInspectedTarget(target) {
  update('Finding the WordPress control…', async (launch, signal) => {
    const { screen } = await askWordPress(launch.client, 'inspect', target);
    signal.throwIfAborted();
    if (active !== launch) return;
    if (typeof screen !== 'string' || !screen.startsWith('/wp-admin/')) {
      throw new WorkspaceMessage('This area could not be matched to a WordPress control.');
    }
    await goTo(launch, screen, 'admin', signal);
    if (active !== launch) return;
    for (const button of nativeButtons) button.removeAttribute('aria-current');
    notice.hidden = true;
  }, 'This WordPress control could not open. Try the area again.', notice, { keepOpen: true });
}

for (const button of previewModeButtons) {
  button.addEventListener('click', () => changePreviewMode(button.dataset.previewMode));
}
for (const button of inspectDesign.querySelectorAll('button[data-inspect-design]')) {
  button.addEventListener('click', () => {
    inspectDesign.open = false;
    inspectDesign.querySelector('summary').focus();
    openInspectedTarget({ kind: 'design', field: button.dataset.inspectDesign });
  });
}

window.addEventListener('message', event => {
  const launch = active;
  if (!launch || !playgroundOrigins.has(event.origin)) return;
  const frame = byId('wordpress-copy')?.contentWindow;
  if (!frame || !event.source || (event.source !== frame && event.source.parent !== frame)) return;
  const { type, token, target } = event.data ?? {};
  if (type === 'bagged:inspect:ready' && launch.pendingInspection && token === launch.pendingInspection.token) {
    launch.pendingInspection.resolve();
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
  saveDialog.returnValue = '';
  saveDialog.showModal();
}

function saveCurrentCopy(confirmation) {
  update('Checking the saved copy in this browser…', async (launch, signal) => {
    if (workspace.dataset.navigation === 'open') setNavigation(false, true);
    try {
      const latest = await readCopyRevision(signal);
      signal.throwIfAborted();
      const approved = confirmation ? confirmation.revision : copyRevision(launch.savedCopy);
      if (latest !== null && latest !== approved) {
        confirmReplacement(launch, latest);
        return;
      }
      showMessage(notice, 'Saving the WordPress copy to this browser…');
      const bytes = await launch.sdk.zipWpContent(launch.client);
      signal.throwIfAborted();
      saved = await saveCopy(launch.release, bytes, signal, launch.starter, latest);
      launch.savedCopy = saved;
      savedInvalid = false;
      hasStorage = true;
      offeredSaved = true;
      if (active === launch) showMessage(notice, 'Saved to this browser. You can resume after closing the tab.', 'success');
    } catch (error) {
      if (error instanceof SavedCopyConflict && active === launch && !signal.aborted) {
        confirmReplacement(launch, error.revision);
        return;
      }
      throw new WorkspaceMessage(error instanceof RangeError ? error.message
        : 'This browser could not save the copy. Your current WordPress session stays open.');
    }
  }, 'This browser could not save the copy. Your current WordPress session stays open.', notice,
  { budget: 90_000, keepOpen: true });
}
byId('save-copy').addEventListener('click', () => saveCurrentCopy());
saveDialog.addEventListener('close', () => {
  const confirmation = replacement;
  replacement = null;
  if (saveDialog.returnValue === 'replace' && confirmation?.launch === active) saveCurrentCopy(confirmation);
});

const askReset = () => {
  if (active?.busy || resetting) return;
  dialog.returnValue = '';
  dialog.showModal();
};
byId('reset').addEventListener('click', askReset);
clearButton.addEventListener('click', askReset);
dialog.addEventListener('close', async () => {
  if (dialog.returnValue !== 'reset' || active?.busy || resetting) return;
  resetting = true;
  const launch = active;
  if (launch) {
    setBusy(launch, true);
    showMessage(notice, 'Clearing this copy…');
  } else {
    byId('storage-notice').textContent = 'Clearing this copy…';
  }
  for (const button of launchButtons) button.disabled = true;
  try {
    if (saved || savedInvalid || hasStorage) await clearCopy();
    saved = null;
    savedInvalid = false;
    offeredSaved = true;
    retire();
    welcome(false, 'Reset complete. Choose a starting point to build again.');
  } catch {
    const message = 'This browser could not clear the saved copy. Try again.';
    if (launch) showMessage(notice, message, 'error');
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
  if (event.persisted) welcome();
});

loadCopy().then(record => {
  hasStorage = true;
  saved = record;
  welcome();
}).catch(error => {
  if (error instanceof InvalidSavedCopy) {
    savedInvalid = hasStorage = true;
    if (!active && !resetting) welcome(false, 'The saved copy could not be read. You can clear it or start editing.');
  } else if (!active && !resetting) {
    byId('storage-notice').textContent = 'Browser storage is unavailable. You can still edit in this tab.';
  }
}).finally(() => {
  checkingStorage = false;
  for (const button of launchButtons) button.disabled = false;
  if (preferredStarter && document.activeElement === document.body) {
    preferredStarter.dispatchEvent(new CustomEvent('bagged:scroll-to', { bubbles: true, detail: { block: 'nearest' } }));
  }
});
