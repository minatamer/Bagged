import { clearCopy, copyRevision, InvalidSavedCopy, loadCopy, readCopyRevision, saveCopy, SavedCopyConflict } from './storage.mjs';
import { askWordPress, nativeScreen, parsePrice, uploadPhoto, WorkspaceMessage } from './workspace.mjs';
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
const phoneLayout = matchMedia('(max-width: 1080px)');
const progress = byId('progress');
const progressCount = byId('progress-count');
const startupScene = byId('startup-scene');
const fallback = byId('fallback');
const dialog = byId('confirm-reset');
const saveDialog = byId('confirm-save');
const notice = byId('editor-notice');
const launchPanel = byId('stage-message');
const pageSelect = byId('preview-page');
const itemSelect = byId('menu-item');
const priceField = byId('price');
const designForm = byId('design-form');
const designFields = ['layout', 'palette', 'type', 'header'];
const templateForm = byId('page-template');
const sizeButtons = [...document.querySelectorAll('button[data-size]')];
const panelButtons = [...workspace.querySelectorAll('button[data-phone-view]')];
const nativeButtons = [...document.querySelectorAll('[data-native]')];
const liveControls = [...document.querySelectorAll('#workspace button, #workspace select, #workspace input, #copy-tools button')];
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
let previewAccent;
let lastChoice;
const tour = createWorkspaceTour({ onPanel: showPhoneView });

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
  progress.hidden = !pending;
  progressCount.hidden = true;
  startupScene.hidden = !pending;
  progress.removeAttribute('value');
  progress.removeAttribute('aria-valuetext');
  startButton.hidden = pending || !(options.retry || options.resume);
  startButton.textContent = options.retry ? 'Try again ↗' : 'Resume saved copy ↗';
  cancelButton.hidden = !pending;
  starterOptions.hidden = pending && lastChoice === 'resume';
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
  byId('copy-tools').hidden = true;
  workspace.hidden = true;
  showPhoneView('edit');
  byId('native-tools').open = false;
  previewAccent?.cancel();
  launchPanel.hidden = false;
  notice.hidden = true;
  designForm.reset();
  templateForm.reset();
  byId('photo-edit').reset();
  byId('design-feedback').hidden = true;
  byId('price-feedback').hidden = true;
  byId('photo-feedback').hidden = true;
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

function showPrice() {
  const item = active?.content?.items.find(item => item.id === itemSelect.value);
  priceField.setCustomValidity('');
  priceField.value = item ? parsePrice(item.price) : '';
}

function setBusy(launch, busy) {
  launch.busy = busy;
  runtime.inert = busy;
  runtime.setAttribute('aria-busy', String(busy));
  for (const control of liveControls) control.disabled = busy;
  if (!busy && !launch.content.items.length) {
    itemSelect.disabled = priceField.disabled = byId('save-price').disabled = true;
  }
}

function reflectDesign(design) {
  for (const field of designFields) {
    if (typeof design?.[field] === 'string') designForm.elements.namedItem(field).value = design[field];
  }
}

function selectedDesign() {
  const values = new FormData(designForm);
  return Object.fromEntries(designFields.map(field => [field, values.get(field)]));
}

async function reconcileDesign(launch, design, signal) {
  const latest = await askWordPress(launch.client, 'state');
  signal.throwIfAborted();
  const previous = launch.content.design;
  launch.content = latest;
  refreshControls(launch);
  return Object.fromEntries(designFields.map(field =>
    [field, design[field] === previous[field] ? latest.design[field] : design[field]]));
}

function refreshControls(launch) {
  const scratch = launch.starter === 'scratch';
  for (const control of bakeryControls) control.hidden = scratch;
  const hasStarterHome = !scratch && Boolean(launch.content.pages.home);
  byId('photo-edit').hidden = !hasStarterHome;
  document.querySelector('[data-native="home"]').closest('li').hidden = !hasStarterHome;
  byId('edit-title').textContent = scratch ? 'Build your site' : 'Edit your site';
  reflectDesign(launch.content.design);
  const previousPage = launch.previewPath;
  pageSelect.replaceChildren(...launch.content.previewPages.map(page => new Option(page.label, page.path)));
  const options = Array.from(pageSelect.options);
  launch.previewPath = options.some(option => option.value === previousPage) ? previousPage : options[0]?.value || '/';
  pageSelect.value = launch.previewPath;
  const old = itemSelect.value;
  const items = launch.content.items;
  itemSelect.replaceChildren(...items.map(item => new Option(item.label, item.id)));
  if (items.length) {
    itemSelect.value = items.find(item => item.id === old)?.id ||
      items.find(item => item.label === 'Citrus Morning Bun')?.id || items[0].id;
    byId('price-feedback').hidden = true;
  } else {
    itemSelect.add(new Option('No editable prices', ''));
    showMessage(byId('price-feedback'), 'Open Menu in Elementor to restore an editable row.', 'error');
  }
  itemSelect.disabled = priceField.disabled = byId('save-price').disabled = launch.busy || !items.length;
  showPrice();
}

function showMode(launch, mode) {
  launch.mode = mode;
  byId('preview-title').textContent = mode === 'customer' ? 'Customer preview' : 'WordPress editor';
  byId('view-site').setAttribute('aria-pressed', String(mode === 'customer'));
  byId('dashboard').setAttribute('aria-pressed', String(mode === 'admin'));
  byId('preview-tools').hidden = mode === 'admin';
  runtime.dataset.size = mode === 'admin' ? 'full' : launch.size;
}

async function goTo(launch, path, mode, signal = launch.abort.signal) {
  if (!workspace.hidden) {
    previewLoadingTitle.textContent = mode === 'admin' ? 'Opening WordPress…' : 'Opening your preview…';
    previewLoading.hidden = false;
  }
  try {
    await timed(launch.client.goTo(path), signal, 22_000);
    if (active !== launch) return;
    if (mode === 'customer') {
      launch.previewPath = path;
      pageSelect.value = path;
    }
    showMode(launch, mode);
  } finally {
    if (active === launch) previewLoading.hidden = true;
  }
}

async function previewSavedChange(launch, path, signal, recoveryMessage) {
  launch.previewPath = path;
  try {
    await goTo(launch, path, 'customer', signal);
  } catch {
    throw new WorkspaceMessage(recoveryMessage);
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
  const client = await sdk.startPlaygroundWeb({
    iframe: frame,
    remoteUrl: 'https://playground.wordpress.net/remote.html',
    workerMode: 'dedicated',
    disableProgressBar: true,
    blueprint: recipe,
    onClientConnected() {
      if (active === launch) {
        byId('status-detail').textContent = savedCopy
          ? 'WordPress is connected. Applying your saved copy.'
          : launch.starter === 'scratch' ? 'WordPress is connected. Preparing your blank site.'
            : 'WordPress is connected. Loading the Bakery starter.';
      }
    },
    onBlueprintStepCompleted(_result, step) {
      if (active !== launch) return;
      const completedIndex = remainingSetupSteps.indexOf(step?.step);
      if (completedIndex === -1) return;
      remainingSetupSteps.splice(completedIndex, 1);
      progress.max = steps;
      progress.value = steps - remainingSetupSteps.length;
      const count = `${progress.value} of ${steps} setup steps complete`;
      progress.setAttribute('aria-valuetext', count);
      progressCount.textContent = count;
      progressCount.hidden = false;
    },
  });
  await client.isReady();
  if (active !== launch) return;
  launch.sdk = sdk;
  launch.client = client;
  setStage('Opening your workspace', 'Connecting the editor and preparing your customer preview.', { pending: true });
  launch.content = await askWordPress(client, 'state');
  if (active !== launch) return;
  launch.starter = launch.content.starter;
  launch.previewPath = launch.starter === 'bakery' ? launch.content.pages.menu?.path || '/' : '/';
  await goTo(launch, launch.previewPath, 'customer');
}

async function start(choice) {
  if (active || resetting || checkingStorage) return;
  const savedCopy = choice === 'resume' && offeredSaved ? saved : null;
  if (choice === 'resume' && !savedCopy) return;
  lastChoice = choice;
  const starter = savedCopy ? savedCopy.starter || 'bakery' : choice;
  const launch = { abort: new AbortController(), size: 'full', busy: false, starter, savedCopy };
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
    showMessage(notice, savedCopy ? 'Your saved edits are open.'
      : launch.starter === 'scratch' ? 'Your blank WordPress site is ready.' : 'Your WordPress copy of the Bakery is ready.', 'success');
    if (!savedCopy) tour.welcome(launch.starter);
    else if (phoneLayout.matches) showPhoneView('edit', true);
    else byId('edit-title').focus({ preventScroll: true });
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

function showPhoneView(view, focus = false) {
  workspace.dataset.phoneView = view;
  for (const button of panelButtons) button.setAttribute('aria-pressed', String(button.dataset.phoneView === view));
  if (!phoneLayout.matches || !focus) return;
  const title = byId(view === 'edit' ? 'edit-title' : 'preview-title');
  const switcher = workspace.querySelector('.workspace-switch');
  const position = title.getBoundingClientRect();
  if (position.top < switcher.getBoundingClientRect().bottom || position.bottom > window.innerHeight) {
    title.dispatchEvent(new Event('bagged:scroll-to', { bubbles: true }));
    return;
  }
  title.focus({ preventScroll: true });
}

function revealUpdate() {
  if (phoneLayout.matches) showPhoneView('preview', true);
  previewAccent?.cancel();
  previewAccent = previewPanel.querySelector('.preview-head').animate(
    [{ backgroundColor: '#fff1c9' }, { backgroundColor: 'transparent' }],
    { duration: 620, easing: 'ease-out' },
  );
}

for (const button of panelButtons) {
  button.addEventListener('click', () => {
    showPhoneView(button.dataset.phoneView, true);
    if (button.dataset.phoneView === 'edit' && active?.mode === 'admin') {
      const design = selectedDesign();
      update('Checking your WordPress design…', async (launch, signal) => {
        reflectDesign(await reconcileDesign(launch, design, signal));
        notice.hidden = true;
      }, 'The WordPress design could not refresh. Your choices are still here.', notice, { keepOpen: true });
    }
  });
}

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
itemSelect.addEventListener('change', showPrice);
priceField.addEventListener('input', () => priceField.setCustomValidity(''));

designForm.addEventListener('submit', event => {
  event.preventDefault();
  const design = selectedDesign();
  const feedback = byId('design-feedback');
  update('Saving your design in WordPress…', async (launch, signal) => {
    const nextDesign = launch.mode === 'admin' ? await reconcileDesign(launch, design, signal) : design;
    reflectDesign(nextDesign);
    const savedDesign = await askWordPress(launch.client, 'design', { design: nextDesign });
    signal.throwIfAborted();
    if (active !== launch) return;
    launch.content.design = savedDesign;
    reflectDesign(savedDesign);
    await previewSavedChange(launch, '/', signal, 'Your design was saved. Open Preview my site to try again.');
    if (active !== launch) return;
    showMessage(feedback, 'Design applied.', 'success');
    showMessage(notice, 'Your design is now on the Home preview.', 'success');
    revealUpdate();
  }, 'The design could not be saved. Your choices are still here.', feedback, { keepOpen: true });
});

templateForm.addEventListener('submit', event => {
  event.preventDefault();
  const template = byId('page-template-choice').value;
  update('Creating your WordPress draft…', async launch => {
    const { id } = await askWordPress(launch.client, 'page-template', { template });
    if (active !== launch) return;
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid draft identity.');
    try {
      await openNativePath(launch, `/wp-admin/post.php?post=${id}&action=edit`);
    } catch {
      throw new WorkspaceMessage('Your draft is in WordPress. Open Manage pages to continue editing.');
    }
    if (active === launch) showMessage(notice, 'Draft ready. Edit it in WordPress, then publish when ready.', 'success');
  }, 'WordPress could not create this draft. Try again.');
});

byId('menu-edit').addEventListener('submit', event => {
  event.preventDefault();
  const price = parsePrice(priceField.value);
  if (!price) {
    priceField.setCustomValidity('Enter an amount like 4.75.');
    priceField.reportValidity();
    return;
  }
  const id = itemSelect.value;
  const feedback = byId('price-feedback');
  update('Saving this price in WordPress…', async (launch, signal) => {
    const item = await askWordPress(launch.client, 'price', { id, price });
    signal.throwIfAborted();
    if (active !== launch) return;
    const entry = launch.content.items.find(entry => entry.id === item.id);
    if (entry) entry.price = item.price;
    showPrice();
    await previewSavedChange(launch, item.path, signal, 'Your price was saved. Open Preview my site to try again.');
    if (active !== launch) return;
    showMessage(feedback, item.label + ' is now ' + item.price + '.', 'success');
    showMessage(notice, item.label + ' is now ' + item.price + ' on your Menu.', 'success');
    revealUpdate();
  }, 'The price or preview could not be updated. Try opening the Menu preview.', feedback, { keepOpen: true });
});

function changeHomePhoto(readPhoto, alt) {
  const feedback = byId('photo-feedback');
  update('Importing the photo into WordPress…', async (launch, signal) => {
    const file = await readPhoto(signal);
    if (signal.aborted) throw signal.reason;
    const result = await uploadPhoto(launch.client, file, alt);
    signal.throwIfAborted();
    if (active !== launch) return;
    byId('photo-edit').reset();
    await previewSavedChange(launch, result.path, signal, 'Your photo was saved. Open Preview my site to try again.');
    if (active !== launch) return;
    showMessage(feedback, 'Photo updated on Home.', 'success');
    showMessage(notice, 'The new photo is now on Home.', 'success');
    revealUpdate();
  }, 'The photo or preview could not be updated. Try opening the Home preview.', feedback, { budget: 65_000, keepOpen: true });
}

byId('photo-edit').addEventListener('submit', event => {
  event.preventDefault();
  const file = byId('photo').files[0];
  changeHomePhoto(() => file, byId('photo-alt').value.trim());
});

byId('sample-photo').addEventListener('click', () => {
  changeHomePhoto(async signal => {
    const response = await fetch('/landing/pear-and-almond.jpg', { signal });
    if (!response.ok) throw new WorkspaceMessage('The sample photo could not load. Try again or use your own.');
    return new File([await response.blob()], 'pastry-counter.jpg', { type: 'image/jpeg' });
  }, 'Pear and almond pastries on a ceramic plate');
});

async function openNativePath(launch, path) {
  if (phoneLayout.matches && workspace.dataset.phoneView !== 'preview') showPhoneView('preview', true);
  await goTo(launch, path, 'admin');
}

function openNative(key) {
  update('Opening WordPress…', async launch => {
    await openNativePath(launch, nativeScreen(launch.content, key));
    if (active === launch) notice.hidden = true;
  }, 'This WordPress screen could not open. Try again.');
}

byId('dashboard').addEventListener('click', () => openNative('dashboard'));
for (const button of nativeButtons) {
  button.addEventListener('click', () => openNative(button.dataset.native));
}
byId('view-site').addEventListener('click', () => {
  update('Opening the customer site…', async (launch, signal) => {
    if (launch.mode === 'admin') {
      const content = await askWordPress(launch.client, 'state');
      signal.throwIfAborted();
      if (active !== launch) return;
      launch.content = content;
      refreshControls(launch);
    }
    await goTo(launch, launch.previewPath, 'customer', signal);
    if (active === launch) notice.hidden = true;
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

function confirmReplacement(launch, revision) {
  replacement = { launch, revision };
  notice.hidden = true;
  saveDialog.returnValue = '';
  saveDialog.showModal();
}

function saveCurrentCopy(confirmation) {
  update('Checking the saved copy in this browser…', async (launch, signal) => {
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
