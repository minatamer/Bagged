const scriptPath = '/bagged-layouts/workspace.php';
const encoder = new TextEncoder();
export const playgroundOrigins = new Set(['https://playground.wordpress.net', 'https://wpsandbox.wordpress.net']);
export class WorkspaceMessage extends Error {}
export class WorkspaceArchiveLimit extends WorkspaceMessage {
  constructor() {
    super('This copy is too large to save. Remove unused photos in Media and try again.');
  }
}

export function workspaceErrorMessage(error, fallback) {
  return error instanceof WorkspaceMessage && error.message ? error.message : fallback;
}

function workspaceRequest(client, action, target) {
  return client.run({
    scriptPath,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: encoder.encode(JSON.stringify({ action, target })),
    usePrimaryPhp: true,
  });
}

export async function exportWordPressCopy(client) {
  const response = await workspaceRequest(client, 'checkpoint');
  if (response.httpStatusCode === 413) {
    throw new WorkspaceArchiveLimit();
  }
  if (response.exitCode !== 0 || response.httpStatusCode !== 200 ||
      !response.headers['content-type']?.includes('application/zip')) {
    throw new Error('WordPress could not create a browser checkpoint.');
  }
  return response.bytes;
}

export async function exportWordPressContent(client) {
  const response = await workspaceRequest(client, 'handoff');
  if (response.httpStatusCode === 413) {
    throw new WorkspaceMessage(response.json?.error || 'This copy is too large to export.');
  }
  if (response.exitCode !== 0 || response.httpStatusCode !== 200 ||
      !response.headers['content-type']?.includes('application/zip') || !response.bytes.length) {
    throw new WorkspaceMessage('WordPress couldn’t create the export. Try again.');
  }
  return response.bytes;
}

export function downloadWordPressContent(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bagged-wordpress-content.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function askWordPress(client, action, target) {
  const response = await workspaceRequest(client, action, target);
  if (response.exitCode !== 0) throw new Error('WordPress could not complete this action.');
  let result;
  try {
    result = response.json;
  } catch {
    throw new Error('WordPress could not complete this action.');
  }
  if (result?.error) throw new WorkspaceMessage(result.error);
  if (!result?.data) throw new Error('WordPress could not complete this action.');
  return result.data;
}

function currentPlaygroundLocation(current) {
  if (typeof current !== 'string' || !current) return null;
  let url;
  try {
    url = new URL(current, 'https://playground.wordpress.net');
  } catch {
    return null;
  }
  if (!playgroundOrigins.has(url.origin)) return null;
  const path = url.pathname.replace(/^\/scope:[^/]+(?=\/|$)/, '') || '/';
  return { url, path };
}

export function isWordPressDashboard(current) {
  const location = currentPlaygroundLocation(current);
  return Boolean(location && !location.url.search && /^\/wp-admin\/(?:index\.php)?$/.test(location.path));
}

export function nativePostEditor(current) {
  const location = currentPlaygroundLocation(current);
  if (location?.path === '/wp-admin/post-new.php') return 'block';
  if (location?.path !== '/wp-admin/post.php') return null;
  const action = location.url.searchParams.get('action');
  if (action === 'elementor') return 'elementor';
  return !action || action === 'edit' ? 'block' : null;
}

export function currentPreviewPath(current) {
  const location = currentPlaygroundLocation(current);
  if (!location) return null;
  const { url, path } = location;
  if (path.startsWith('//') || /^\/wp-(?:admin(?:\/|$)|login\.php$)/.test(path)) return null;
  url.searchParams.delete('bagged_inspect');
  url.searchParams.delete('bagged_parent');
  return path + url.search + url.hash;
}

const standardScreens = {
  dashboard: '/wp-admin/',
  pages: '/wp-admin/edit.php?post_type=page',
  'new-page': '/wp-admin/post-new.php?post_type=page',
  'restaurant-kit': '/wp-admin/themes.php?page=bagged-restaurant-starter',
  navigation: '/wp-admin/nav-menus.php',
  reading: '/wp-admin/options-reading.php',
  specials: '/wp-admin/edit.php?post_type=food_special',
  media: '/wp-admin/upload.php',
  branding: '/wp-admin/customize.php?autofocus%5Bsection%5D=title_tagline',
  design: '/wp-admin/customize.php?autofocus%5Bsection%5D=bagged_storefront',
  settings: '/wp-admin/options-general.php',
};

export function nativeScreen(content, key) {
  if (Object.hasOwn(standardScreens, key)) return standardScreens[key];
  const page = content.pages[key];
  if (!page) throw new WorkspaceMessage('This starter page is missing. Open Manage pages to restore it.');
  const action = key === 'about' ? 'edit' : 'elementor';
  return '/wp-admin/post.php?post=' + page.id + '&action=' + action;
}
