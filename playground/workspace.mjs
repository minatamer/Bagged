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

export async function exportWordPressContent(client, { project = false, includeDrafts = false } = {}) {
  const response = project
    ? await workspaceRequest(client, 'handoff-project', { includeDrafts })
    : await workspaceRequest(client, 'handoff');
  if (response.httpStatusCode === 413) {
    throw new WorkspaceMessage(response.json?.error || 'This copy is too large to export.');
  }
  if (response.exitCode !== 0 || response.httpStatusCode !== 200 ||
      !response.headers['content-type']?.includes('application/zip') || !response.bytes.length) {
    throw new WorkspaceMessage('WordPress couldn’t create the export. Try again.');
  }
  return response.bytes;
}

export function prepareWordPressDownload(bytes, project = false) {
  return {
    url: URL.createObjectURL(new Blob([bytes], { type: 'application/zip' })),
    filename: project ? 'bagged-wordpress-project.zip' : 'bagged-wordpress-content.zip',
  };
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

export async function restoreWordPressDatabase(client, from, to, signal, view) {
  const archive = crypto.randomUUID().replaceAll('-', '');
  const path = '/tmp/bagged-undo-' + archive + '.zip';
  const bytes = new Uint8Array(await to.archive.arrayBuffer());
  signal.throwIfAborted();
  try {
    await client.writeFile(path, bytes);
    signal.throwIfAborted();
    // Once started, let the database operation report its result so the caller can roll it back.
    return await askWordPress(client, 'restore-database', {
      archive, expected: from, desired: to.changeId, ...(view && { includeState: true, reopenPost: view.reopenPost }),
    });
  } finally {
    await client.unlink(path).catch(() => {});
  }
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

export function nativeSaveSurface(current) {
  const { path } = currentPlaygroundLocation(current) ?? {};
  if (/^\/wp-admin\/(?:options-(?:general|reading|media)|nav-menus|customize)\.php$/.test(path || '')) return 'settings';
  return nativePostEditor(current);
}

export function currentPreviewPath(current) {
  const location = currentPlaygroundLocation(current);
  if (!location) return null;
  const { url, path } = location;
  if (path.startsWith('//') || /^\/wp-(?:admin(?:\/|$)|login\.php$)/.test(path)) return null;
  url.searchParams.delete('bagged_inspect');
  url.searchParams.delete('bagged_parent');
  url.searchParams.delete('bagged_reference_preview');
  return path + url.search + url.hash;
}

export function currentWordPressView(current) {
  const location = currentPlaygroundLocation(current);
  if (!location?.path.startsWith('/wp-admin/') || /^\/wp-admin\/(?:admin-post|admin-ajax|options)\.php$/.test(location.path)) return null;
  return undoEditorView(current);
}

export function completedTemplateAddition(current) {
  const location = currentPlaygroundLocation(current);
  return location?.path === '/wp-admin/themes.php' && location.url.searchParams.get('page') === 'bagged-restaurant-starter' &&
    /^[1-9]\d?$/.test(location.url.searchParams.get('added') ?? '');
}

const standardScreens = {
  dashboard: '/wp-admin/',
  pages: '/wp-admin/edit.php?post_type=page',
  'new-page': '/wp-admin/post-new.php?post_type=page',
  'restaurant-kit': '/wp-admin/themes.php?page=bagged-restaurant-starter',
  'seasonal-templates': '/wp-admin/themes.php?page=bagged-restaurant-starter&section=seasonal',
  navigation: '/wp-admin/nav-menus.php?bagged_focus=header-links',
  reading: '/wp-admin/options-reading.php?bagged_focus=homepage',
  specials: '/wp-admin/edit.php?post_type=food_special',
  media: '/wp-admin/upload.php',
  branding: '/wp-admin/customize.php?autofocus%5Bsection%5D=title_tagline',
  design: '/wp-admin/customize.php?autofocus%5Bsection%5D=bagged_storefront',
  settings: '/wp-admin/options-general.php?bagged_focus=site-title',
};

const undoAdminQueries = {
  'edit.php': ['post_type', 'post_status', 'paged', 's', 'orderby', 'order', 'bagged_focus'],
  'post-new.php': ['post_type', 'bagged_focus'],
  'upload.php': ['mode', 'm', 'paged', 's'],
  'nav-menus.php': ['menu', 'action', 'bagged_focus', 'bagged_menu_item'],
  'customize.php': ['autofocus[panel]', 'autofocus[section]', 'autofocus[control]', 'bagged_focus'],
  'themes.php': ['page'],
  'options-general.php': ['bagged_focus'],
  'options-reading.php': ['bagged_focus'],
  'options-media.php': ['bagged_focus'],
};
const undoAdminScreens = new Set([
  'index.php', 'media-new.php', 'widgets.php', 'options-writing.php', 'options-discussion.php',
  'options-permalink.php', 'options-privacy.php', 'plugins.php', 'users.php', 'profile.php',
]);

export function undoEditorView(current) {
  const location = currentPlaygroundLocation(current);
  if (!location?.path.startsWith('/wp-admin/')) return { path: standardScreens.dashboard };
  const name = location.path.slice('/wp-admin/'.length) || 'index.php';
  const query = location.url.searchParams;
  if (name === 'post.php') {
    const post = Number(query.get('post'));
    const action = query.get('action') || 'edit';
    if (Number.isSafeInteger(post) && post > 0 && ['edit', 'elementor'].includes(action)) {
      const params = new URLSearchParams({ post, action });
      for (const key of ['bagged_focus', 'bagged_widget', 'bagged_block', 'bagged_control']) {
        if (query.has(key)) params.set(key, query.get(key));
      }
      return { path: '/wp-admin/post.php?' + params, post };
    }
    return { path: standardScreens.pages };
  }
  if (!Object.hasOwn(undoAdminQueries, name) && !undoAdminScreens.has(name)) return { path: standardScreens.pages };
  const params = new URLSearchParams();
  for (const key of undoAdminQueries[name] ?? []) {
    const value = query.get(key);
    if (value === null || key === 'page' && value !== 'bagged-restaurant-starter' ||
        key === 'action' && value !== 'locations') continue;
    params.set(key, value);
  }
  if (name === 'themes.php' && params.get('page') === 'bagged-restaurant-starter' && query.get('section') === 'seasonal') {
    params.set('section', 'seasonal');
  }
  return { path: location.path + (params.size ? '?' + params : '') };
}

export function nativeScreen(content, key) {
  if (key === 'reading' || key === 'navigation') {
    const destination = content.setupScreens?.[key];
    if (destination) return destination;
  }
  if (Object.hasOwn(standardScreens, key)) return standardScreens[key];
  const page = content.pages[key];
  if (!page) throw new WorkspaceMessage('This starter page is missing. Open Manage pages to restore it.');
  const editor = page.editor ?? (key === 'about' ? 'block' : 'elementor');
  const action = editor === 'elementor' ? 'elementor' : 'edit';
  return '/wp-admin/post.php?post=' + page.id + '&action=' + action;
}
