const scriptPath = '/bagged-layouts/workspace.php';
const encoder = new TextEncoder();
export class WorkspaceMessage extends Error {}

export async function askWordPress(client, action) {
  const response = await client.run({
    scriptPath,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: encoder.encode(JSON.stringify({ action })),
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
