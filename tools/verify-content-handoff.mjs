import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createNodeFsMountHandler, loadNodeRuntime } from '@php-wasm/node';
import { bootWordPressAndRequestHandler } from '@wp-playground/wordpress';

const wpCore = resolve('.local/site');
const sqlite = await readFile('node_modules/@wp-playground/cli/sqlite-database-integration.zip');
const importer = await readFile('.local/packages/wordpress-importer.0.9.7.zip');
assert.equal(createHash('sha256').update(importer).digest('hex'), 'd1b4d5c516351a5433fd98a58e1ff965c7822048d63de38840b6c7c506f422a6');
const photo = await readFile('fixtures/media/country-sourdough.jpg');
const bridge = await readFile('tools/workspace-handoff.php');
const migrationBridge = await readFile('tools/workspace-migration.php');

async function fresh(siteUrl) {
  const temp = await mkdtemp(resolve('.local/bagged-handoff-proof-'));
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
source.writeFile('/tmp/bagged-source.jpg', photo);
source.writeFile('/tmp/handoff.php', bridge);
source.writeFile('/tmp/migration.php', migrationBridge);
const archive = await run(source, String.raw`<?php
require '/wordpress/wp-load.php';
require '/tmp/handoff.php';
require '/tmp/migration.php';
wp_set_current_user(1);
$campaigns = food_site_campaigns();
if (count($campaigns) !== 10 || !isset($campaigns['spring-collection'], $campaigns['fall-collection'])) throw new Exception('Missing seasonal collection');
foreach ($campaigns as $key => $campaign) {
  $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/'.$key);
  if (!str_contains(do_blocks($pattern['content']), $campaign[2])) throw new Exception('Missing campaign '.$key);
}
if (food_site_starter_prepare(['christmas','halloween'])['created'] !== 2 ||
    food_site_starter_prepare(['christmas','halloween'])['existing'] !== 2) throw new Exception('Duplicate campaign draft');
$built = bagged_migration_content(['menu' => [['name'=>'Proof loaf','price'=>'US$8.75','detail'=>'Sourdough']]]);
if (!str_contains($built['menu'][1], 'US$8.75')) throw new Exception('Menu import missing USD value');
try {
  bagged_migration_content(['menu' => [['name'=>'Proof loaf','price'=>'EUR 8.75']]]);
  throw new Exception('Unexpected unconfirmed currency');
} catch (InvalidArgumentException $expected) {}
$upload = wp_upload_bits('handoff-proof.jpg', null, file_get_contents('/tmp/bagged-source.jpg'));
$attachment = wp_insert_attachment(['post_title'=>'Handoff hero','post_mime_type'=>'image/jpeg','post_status'=>'inherit'], $upload['file']);
update_post_meta($attachment, '_wp_attachment_image_alt', 'A proof loaf');
$content = '<!-- wp:paragraph --><p>Proof loaf US$8.75</p><!-- /wp:paragraph -->';
$content .= '<!-- wp:image {"id":'.$attachment.'} --><figure class="wp-block-image"><img src="'.esc_url($upload['url']).'" alt="A proof loaf" class="wp-image-'.$attachment.'"/></figure><!-- /wp:image -->';
$page = wp_insert_post(wp_slash(['post_type'=>'page','post_title'=>'Proof Menu','post_status'=>'publish','post_content'=>$content]));
set_post_thumbnail($page, $attachment);
$menu = wp_create_nav_menu('Proof navigation');
wp_update_nav_menu_item($menu, 0, ['menu-item-object'=>'page','menu-item-object-id'=>$page,'menu-item-type'=>'post_type','menu-item-status'=>'publish']);
$special = wp_insert_post(['post_type'=>'food_special','post_title'=>'Proof Special','post_status'=>'draft']);
if (!$special) throw new Exception('Special not created');
bagged_workspace_handoff();
`);
assert.equal(archive.headers['content-type'][0], 'application/zip');
assert.equal(Buffer.from(archive.bytes.subarray(0, 2)).toString('ascii'), 'PK');

const target = await fresh('https://destination.example.org');
assert.equal(target.fileExists('/tmp/handoff.zip'), false);
target.writeFile('/tmp/handoff.zip', archive.bytes);
target.writeFile('/tmp/importer.zip', importer);
const result = await run(target, String.raw`<?php
define('WP_LOAD_IMPORTERS', true);
require '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/admin.php';
wp_set_current_user(1);
$zip = new ZipArchive();
$zip->open('/tmp/handoff.zip');
$zip->extractTo('/tmp/bagged-content');
$zip->close();
$zip->open('/tmp/importer.zip');
$zip->extractTo(WP_PLUGIN_DIR);
$zip->close();
$map = json_decode(file_get_contents('/tmp/bagged-content/media-map.json'), true);
if (!$map) throw new Exception('Archive has no media.');
$files = array_flip($map);
add_filter('pre_http_request', static function ($pre, $args, $url) use ($files) {
  if (!isset($files[$url])) return new WP_Error('offline', 'Only the bounded local fixture media is available.');
  $source = '/tmp/bagged-content/' . $files[$url];
  if (!empty($args['filename'])) copy($source, $args['filename']);
  return ['headers'=>['content-type'=>'image/jpeg','content-length'=>filesize($source)],
    'body'=>empty($args['filename']) ? file_get_contents($source) : '', 'filename'=>$args['filename'] ?? null,
    'response'=>['code'=>200,'message'=>'OK'],'cookies'=>[]];
}, 10, 3);
require WP_PLUGIN_DIR . '/wordpress-importer/wordpress-importer.php';
$importer = new WP_Import();
$importer->fetch_attachments = true;
ob_start();
try { $importer->import('/tmp/bagged-content/content.xml'); }
finally { $receipt = ob_get_clean(); }
$pages = get_posts(['post_type'=>'page','title'=>'Proof Menu','post_status'=>'publish']);
$specials = get_posts(['post_type'=>'food_special','title'=>'Proof Special','post_status'=>'draft']);
$photos = get_posts(['post_type'=>'attachment','title'=>'Handoff hero','post_status'=>'inherit']);
$campaigns = get_posts(['post_type'=>'page','post_status'=>'draft','meta_key'=>'_bagged_starter_pattern']);
$menu = wp_get_nav_menu_object('Proof navigation');
if (!$pages || !$specials || !$photos || count($campaigns) !== 2 || !$menu) throw new Exception(wp_strip_all_tags($receipt));
$photo = $photos[0];
$page = $pages[0];
if (get_post_meta($photo->ID, '_wp_attachment_image_alt', true) !== 'A proof loaf' || !is_file(get_attached_file($photo->ID))) throw new Exception('Attachment bytes or metadata missing');
if ((int)get_post_thumbnail_id($page->ID) !== $photo->ID || !str_contains($page->post_content,'US$8.75')) throw new Exception('Page or attachment reference missing');
$items = wp_get_nav_menu_items($menu->term_id);
if (!$items || (int)$items[0]->object_id !== $page->ID) throw new Exception('Navigation did not reconnect to the imported page');
echo 'Round-trip verified: editable page, Special, two campaign drafts, menu link, attachment bytes, alt text, and featured image.';
`);
console.log(result.text);
source.exit();
target.exit();
