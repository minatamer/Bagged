const intentKey = 'bagged-new-starter';
const intentLifetime = 60_000;
const isStarter = value => value === 'bakery' || value === 'scratch';

function sourcePage(value, origin) {
  const url = URL.parse(value);
  if (url?.origin === origin && (url.pathname === '/' || url.pathname.startsWith('/demo/sample/'))) {
    return url.pathname;
  }
  return null;
}

export function rememberStarterIntent(starter, { from = location.href, origin = location.origin, storage, now = Date.now() } = {}) {
  const source = sourcePage(from, origin);
  if (!isStarter(starter) || !source) return;
  try {
    (storage ?? sessionStorage).setItem(intentKey, JSON.stringify({ starter, source, createdAt: now }));
  } catch { /* The workspace can still open without the handoff. */ }
}

export function takeStarterIntent({ referrer, navigationType, origin, storage, now = Date.now() }) {
  try {
    const tab = storage ?? sessionStorage;
    const value = tab.getItem(intentKey);
    tab.removeItem(intentKey);
    if (!value || navigationType !== 'navigate') return null;
    const intent = JSON.parse(value);
    const age = now - intent?.createdAt;
    const source = sourcePage(referrer, origin);
    return source && intent?.source === source && isStarter(intent.starter) &&
      Number.isFinite(intent.createdAt) && age >= 0 && age < intentLifetime ? intent.starter : null;
  } catch {
    return null;
  }
}
