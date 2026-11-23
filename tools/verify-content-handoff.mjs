import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createNodeFsMountHandler, loadNodeRuntime } from '@php-wasm/node';
import { bootWordPressAndRequestHandler } from '@wp-playground/wordpress';

const wpCore = resolve('.local/site');
const sqlite = await readFile('node_modules/@wp-playground/cli/sqlite-database-integration.zip');

async function fresh(siteUrl) {
  const temp = await mkdtemp(resolve('.local/bagged-campaign-proof-'));
  for (const entry of await readdir(wpCore, { withFileTypes: true })) {
    if (['wp-content', 'wp-config.php'].includes(entry.name)) continue;
    await cp(join(wpCore, entry.name), join(temp, entry.name), { recursive: true });
  }
  await mkdir(join(temp, 'wp-content', 'themes'), { recursive: true });
  await cp('wp-content/themes/food-site', join(temp, 'wp-content', 'themes', 'food-site'), { recursive: true });
  await cp('wp-content/plugins/food-site-core', join(temp, 'wp-content', 'plugins', 'food-site-core'), { recursive: true });
  const runtime = await bootWordPressAndRequestHandler({
    siteUrl, phpVersion: '8.3', maxPhpInstances: 1,
    createPhpRuntime: () => loadNodeRuntime('8.3', { emscriptenOptions: { processId: 1 } }),
    wordpressInstallMode: 'install-from-existing-files',
    hooks: { beforeWordPressFiles: async php => {
      php.mkdir('/wordpress');
      await php.mount('/wordpress', createNodeFsMountHandler(temp));
    } },
    sqliteIntegrationPluginZip: new File([sqlite], 'sqlite-database-integration.zip'),
  });
  const php = await runtime.getPrimaryPhp();
  await run(php, "<?php require '/wordpress/wp-load.php'; require_once ABSPATH . 'wp-admin/includes/plugin.php'; wp_set_current_user(1); switch_theme('food-site'); activate_plugin('food-site-core/food-site-core.php');");
  return php;
}

async function run(php, code) {
  const result = await php.run({ code });
  assert.equal(result.exitCode, 0, result.errors);
  return result;
}

const source = await fresh('https://source.example.org');
await run(source, String.raw`<?php
require '/wordpress/wp-load.php';
wp_set_current_user(1);
$campaigns = food_site_campaigns();
if (count($campaigns) !== 8) throw new Exception('Wrong campaign count');
foreach ($campaigns as $key => $campaign) {
  $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/'.$key);
  if (!str_contains(do_blocks($pattern['content']), $campaign[2])) throw new Exception('Missing campaign '.$key);
}
if (food_site_starter_prepare(['christmas','halloween'])['created'] !== 2 ||
    food_site_starter_prepare(['christmas','halloween'])['existing'] !== 2) throw new Exception('Duplicate campaign draft');
`);
console.log('Verified eight campaign patterns, editable blocks, draft creation and duplicate prevention.');
source.exit();
