const byId = id => document.getElementById(id);
const startButton = byId('start');
const cancelButton = byId('cancel');
const runtime = byId('runtime');
const progress = byId('progress');
const fallback = byId('fallback');
const dialog = byId('confirm-reset');
const notice = byId('editor-notice');
const desktop = matchMedia('(min-width: 951px) and ((hover: hover) or (pointer: fine) or (pointer: none))');
const local = document.body.dataset.local === 'yes';
const sitekey = document.body.dataset.sitekey;
let active = null;
let turnstileScript = null;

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

function setStage(label, detail, options = {}) {
  byId('status').textContent = label;
  byId('status-detail').textContent = detail;
  progress.hidden = !options.pending;
  progress.removeAttribute('value');
  startButton.hidden = Boolean(options.pending);
  startButton.textContent = options.retry ? 'Try again' : 'Start';
  cancelButton.hidden = !options.pending;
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
  if (previous) {
    previous.abort.abort();
    cleanupChallenge(previous);
  }
  runtime.replaceChildren();
  runtime.hidden = true;
  byId('editor-tools').hidden = true;
  byId('stage-message').hidden = false;
  notice.hidden = true;
}

function launchError(label, detail, fallbackUrl) {
  retire();
  setStage(label, detail, { retry: true, fallback: fallbackUrl });
  startButton.focus({ preventScroll: true });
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

async function start() {
  if (active || !desktop.matches) return;
  const launch = { abort: new AbortController() };
  active = launch;
  const signal = launch.abort.signal;
  setStage('Verifying your start', 'Complete the security check if it appears.', { pending: true });
  cancelButton.focus({ preventScroll: true });
  try {
    const token = await proof(launch);
    if (active !== launch) return;
    cleanupChallenge(launch);
    const verified = await fetch('/editor/start', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }), signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    });
    if (!verified.ok) throw new Error('Start unavailable');
    const configuration = await verified.json();
    if (active !== launch) return;
    launch.fallback = configuration.fallback;
    setStage('Preparing WordPress', 'Loading the real editor and the Bakery starting content.', { pending: true });
    const mount = async () => {
      const [clientModule, recipe] = await Promise.all([
        import(configuration.client),
        fetch(configuration.blueprint, { signal }).then(response => {
          if (!response.ok) throw new Error('Could not load starting content');
          return response.json();
        }),
      ]);
      if (active !== launch) return;
      const frame = document.createElement('iframe');
      frame.id = 'wordpress-copy';
      frame.title = 'Temporary Bakery WordPress editor';
      runtime.append(frame);
      const started = await clientModule.startPlaygroundWeb({
        iframe: frame,
        remoteUrl: 'https://playground.wordpress.net/remote.html',
        workerMode: 'dedicated',
        disableProgressBar: true,
        blueprint: recipe,
        onClientConnected() {
          if (active === launch) byId('status-detail').textContent = 'WordPress is connected. Applying the Bakery setup.';
        },
        onBlueprintStepCompleted(_output, step) {
          if (active !== launch || step.step !== 'runPHP') return;
          byId('status-detail').textContent = 'Bakery pages and media are ready. Opening the dashboard.';
        },
      });
      await started.isReady();
      launch.client = started;
    };
    await timed(mount(), signal, 180_000);
    if (active !== launch) return;
    byId('stage-message').hidden = true;
    runtime.hidden = false;
    byId('editor-tools').hidden = false;
    notice.textContent = 'WordPress is ready.';
    notice.hidden = false;
    byId('dashboard').focus({ preventScroll: true });
  } catch {
    if (active !== launch) return;
    const label = launch.fallback ? 'The editor could not open' : 'Could not start your copy';
    const detail = launch.fallback
      ? 'Try again here or open a fresh temporary copy in WordPress Playground.'
      : 'Try again to run a fresh verification check.';
    launchError(label, detail, launch.fallback);
  }
}

async function goTo(path) {
  const launch = active;
  if (!launch?.client || launch.navigating) return;
  launch.navigating = true;
  notice.textContent = path === '/' ? 'Opening your bakery…' : 'Opening the WordPress dashboard…';
  notice.hidden = false;
  try {
    await timed(launch.client.goTo(path), launch.abort.signal, 20_000);
    if (active === launch) notice.hidden = true;
  } catch {
    if (active === launch) notice.textContent = 'This page could not load. Try the dashboard or site link again.';
  } finally {
    launch.navigating = false;
  }
}

function backToStart() {
  retire();
  setStage('Start a fresh copy', 'Allow a moment for WordPress and the bakery content to load. Changes last for this browser tab.');
  startButton.focus({ preventScroll: true });
}

startButton.addEventListener('click', start);
cancelButton.addEventListener('click', backToStart);
byId('dashboard').addEventListener('click', () => goTo('/wp-admin/'));
byId('view-site').addEventListener('click', () => goTo('/'));
byId('reset').addEventListener('click', () => {
  dialog.returnValue = '';
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'reset') backToStart();
});
window.addEventListener('pagehide', retire);
window.addEventListener('pageshow', event => {
  if (event.persisted) backToStart();
});

const desktopLink = byId('desktop-link');
desktopLink.value = new URL('/editor/', location.origin).href;
const copyButton = byId('copy');
const copyStatus = byId('copy-status');
copyButton.addEventListener('click', async () => {
  if (copyButton.getAttribute('aria-busy') === 'true') return;
  copyButton.setAttribute('aria-busy', 'true');
  copyStatus.textContent = 'Copying the desktop link…';
  try {
    await navigator.clipboard.writeText(desktopLink.value);
    copyStatus.textContent = 'Desktop link copied.';
  } catch {
    desktopLink.select();
    copyStatus.textContent = 'Copy the selected link to continue on a computer.';
  } finally {
    copyButton.removeAttribute('aria-busy');
  }
});
