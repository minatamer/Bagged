const scriptPath = '/bagged-layouts/workspace.php';
const photoPath = '/tmp/bagged-workspace-image';
const encoder = new TextEncoder();
export const maximumPhotoBytes = 4 * 1024 * 1024;
export class WorkspaceMessage extends Error {}

export async function askWordPress(client, action, fields = {}) {
  const response = await client.run({
    scriptPath,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: encoder.encode(JSON.stringify({ action, ...fields })),
    usePrimaryPhp: true,
  });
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

export async function uploadPhoto(client, file, alt) {
  if (!file?.size || file.size > maximumPhotoBytes || !/\.(?:jpe?g|png|webp)$/i.test(file.name)) {
    throw new WorkspaceMessage('Choose a JPG, PNG, or WebP photo up to 4 MB.');
  }
  try {
    await client.writeFile(photoPath, new Uint8Array(await file.arrayBuffer()));
    return await askWordPress(client, 'photo', { name: Array.from(file.name).slice(-45).join(''), alt });
  } finally {
    if (await client.fileExists(photoPath)) await client.unlink(photoPath);
  }
}

const standardScreens = {
  dashboard: '/wp-admin/',
  pages: '/wp-admin/edit.php?post_type=page',
  'new-page': '/wp-admin/post-new.php?post_type=page',
  navigation: '/wp-admin/nav-menus.php',
  reading: '/wp-admin/options-reading.php',
  specials: '/wp-admin/edit.php?post_type=food_special',
  media: '/wp-admin/upload.php',
  branding: '/wp-admin/customize.php?autofocus%5Bsection%5D=title_tagline',
  settings: '/wp-admin/options-general.php',
};

export function nativeScreen(content, key) {
  if (Object.hasOwn(standardScreens, key)) return standardScreens[key];
  const page = content.pages[key];
  if (!page) throw new WorkspaceMessage('This starter page is missing. Open Manage pages to restore it.');
  const action = key === 'about' ? 'edit' : 'elementor';
  return '/wp-admin/post.php?post=' + page.id + '&action=' + action;
}

export function parsePrice(value) {
  const price = value.trim().replace(/^(?:US\$|\$)\s*/i, '');
  return /^\d{1,5}(?:\.\d{1,2})?$/.test(price) ? price : '';
}
