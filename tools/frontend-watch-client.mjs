const updates = new EventSource('/__bagged_frontend/events');
const loaded = Number(new URL(import.meta.url).searchParams.get('since'));
const seen = new Map();
const pendingStyles = new WeakMap();
const workspace = document.getElementById('workspace');
const launch = document.getElementById('stage-message');
let reloadQueued = false;

function updateStylesheet(path, version) {
  for (const link of document.querySelectorAll('link[rel="stylesheet"]:not([data-watch-loading])')) {
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== path) continue;
    pendingStyles.get(link)?.remove();
    const replacement = link.cloneNode();
    replacement.dataset.watchLoading = '';
    url.searchParams.set('watch', version);
    replacement.href = url.href;
    pendingStyles.set(link, replacement);
    replacement.addEventListener('load', () => {
      if (pendingStyles.get(link) !== replacement) return;
      pendingStyles.delete(link);
      link.remove();
      delete replacement.dataset.watchLoading;
    }, { once: true });
    replacement.addEventListener('error', () => {
      if (pendingStyles.get(link) === replacement) pendingStyles.delete(link);
      replacement.remove();
    }, { once: true });
    link.after(replacement);
  }
}

function reloadWhenReady() {
  if (!reloadQueued) return;
  if (!workspace || (workspace.hidden && launch.dataset.state === 'idle' && !document.querySelector('dialog[open]'))) {
    reloadQueued = false;
    location.reload();
  }
}

if (workspace) {
  const observer = new MutationObserver(reloadWhenReady);
  observer.observe(workspace, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(launch, { attributes: true, attributeFilter: ['data-state'] });
  for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('close', reloadWhenReady);
}

updates.addEventListener('message', event => {
  for (const [path, version] of Object.entries(JSON.parse(event.data))) {
    if (version <= (seen.get(path) ?? loaded)) continue;
    seen.set(path, version);
    if (path.endsWith('.css')) updateStylesheet(path, version);
    else {
      const workspaceFile = path === '/demo' || path.startsWith('/demo/');
      const shared = path === '/landing/section-scroll.js' || path === '/landing/starter-intent.mjs';
      if (workspace ? workspaceFile || shared : !workspaceFile) reloadQueued = true;
    }
  }
  reloadWhenReady();
});
