import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadNodeRuntime } from '@php-wasm/node';
import { defineWpConfigConsts } from '@wp-playground/blueprints';
import { bootWordPressAndRequestHandler } from '@wp-playground/wordpress';
import { TextWriter, Uint8ArrayReader, ZipReader } from '@zip.js/zip.js';
import { parse } from 'parse5';
import { CaptureError } from './public-capture.mjs';
import { prepareReferenceRebuild } from './reference-rebuild.mjs';

const host = 'https://bagged-reference-fixture.example';
const parentOrigin = 'http://127.0.0.1:46235';
const cms = "<?php require '/wordpress/wp-load.php'; wp_set_current_user(1); ";
const manifestFile = '/tmp/bagged-reference-import-0123456789abcdef0123456789abcdef.json';
const failurePlugin = '/wordpress/wp-content/mu-plugins/bagged-test-menu-error.php';
const logoEditor = '/wp-admin/customize.php?autofocus%5Bcontrol%5D=custom_logo&bagged_focus=logo';
const pins = JSON.parse(await readFile(new URL('./wordpress-versions.json', import.meta.url), 'utf8'));
const bridgeScripts = ['workspace.php', 'workspace-reference-import.php', 'seed-scratch.php', 'workspace-handoff.php',
  'workspace-project-export.php', 'workspace-project-restore.php'];

async function writeTree(php, source, destination) {
  php.mkdir(destination);
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = destination + '/' + entry.name;
    if (entry.isDirectory()) await writeTree(php, from, to);
    else if (entry.isFile()) php.writeFile(to, await readFile(from));
  }
}

async function installReferenceBridge(php) {
  await defineWpConfigConsts(php, { step: 'defineWpConfigConsts', method: 'rewrite-wp-config',
    consts: { BAGGED_WORKSPACE_ORIGIN: parentOrigin } });
  await writeTree(php, fileURLToPath(new URL('../wp-content/themes/food-site/', import.meta.url)),
    '/wordpress/wp-content/themes/food-site');
  php.mkdir('/bagged-layouts');
  for (const file of bridgeScripts) php.writeFile('/bagged-layouts/' + file, await readFile(new URL(file, import.meta.url)));
}

const attribute = (node, name) => node.attrs?.find(item => item.name === name)?.value;
const descendants = (node, predicate) => [
  ...(predicate(node) ? [node] : []), ...(node.childNodes ?? []).flatMap(child => descendants(child, predicate)),
];
const innerText = node => node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(innerText).join('');
const navigation = (document, name) => descendants(document, node => node.nodeName === 'nav' && attribute(node, 'aria-label') === name)[0];

test('reference import through the native WordPress bridge', { timeout: 180000 }, async t => {
  const core = await readFile(new URL(`../.local/packages/wordpress.${pins.wordpress}.zip`, import.meta.url));
  const sqlite = await readFile(new URL('../node_modules/@wp-playground/cli/sqlite-database-integration.zip', import.meta.url));
  assert.equal(createHash('sha256').update(core).digest('hex'), pins.wordpressArchive.sha256);
  assert.equal(createHash('sha256').update(sqlite).digest('hex'), pins.sqliteArchiveSha256);
  const runtime = await bootWordPressAndRequestHandler({
    siteUrl: host, phpVersion: pins.php, maxPhpInstances: 1, cookieStore: false,
    createPhpRuntime: () => loadNodeRuntime(pins.php, { emscriptenOptions: { processId: 1 } }),
    wordPressZip: new File([core], 'wordpress.zip'),
    sqliteIntegrationPluginZip: new File([sqlite], 'sqlite-database-integration.zip'),
  });
  const php = await runtime.getPrimaryPhp();
  t.after(() => php.exit());
  const execute = async options => {
    const result = await php.run(options);
    assert.equal(result.exitCode, 0, result.errors);
    return result;
  };
  const run = code => execute({ code: cms + code });
  const call = (action, target) => execute({
    scriptPath: '/bagged-layouts/workspace.php', method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: new TextEncoder().encode(JSON.stringify({ action, target })),
  });
  const bridge = async (action, target) => (await call(action, target)).json;
  const changeId = async () => (await bridge('change-id')).data.changeId;
  const importSite = async content => bridge('reference-import', { revision: await changeId(), content });

  await installReferenceBridge(php);
  await run("switch_theme('food-site'); require '/bagged-layouts/seed-scratch.php';");
  php.writeFile('/tmp/reference-test.jpg', await readFile(new URL('../fixtures/media/country-sourdough.jpg', import.meta.url)));
  const fixture = (await run(String.raw`
    $upload = wp_upload_bits('fixture-hero.jpg', null, file_get_contents('/tmp/reference-test.jpg'));
    if ($upload['error']) throw new RuntimeException($upload['error']);
    $attachment = wp_insert_attachment(['post_title' => 'Fixture hero', 'post_mime_type' => 'image/jpeg', 'post_status' => 'inherit'], $upload['file'], 0, true);
    if (is_wp_error($attachment)) throw new RuntimeException($attachment->get_error_message());
    update_post_meta($attachment, '_wp_attachment_image_alt', 'A loaf of sourdough');
    $file = wp_upload_bits('fixture-logo.jpg', null, file_get_contents('/tmp/reference-test.jpg'));
    if ($file['error']) throw new RuntimeException($file['error']);
    $logo = wp_insert_attachment(['post_title'=>'Fixture logo', 'post_mime_type'=>'image/jpeg', 'post_status'=>'inherit'], $file['file'], 0, true);
    if (is_wp_error($logo)) throw new RuntimeException($logo->get_error_message());
    [$width, $height] = getimagesize($file['file']);
    $menu = wp_create_nav_menu('Existing menu');
    $menuItem = wp_update_nav_menu_item($menu, 0, ['menu-item-title' => 'Existing public navigation',
      'menu-item-type' => 'custom', 'menu-item-status' => 'publish', 'menu-item-url' => 'https://existing.example/links']);
    if (is_wp_error($menuItem)) throw new RuntimeException($menuItem->get_error_message());
    set_theme_mod('nav_menu_locations', ['primary' => $menu]);
    echo wp_json_encode(['attachment' => $attachment, 'menu' => $menu, 'logo' => $logo, 'width' => $width, 'height' => $height]);
  `)).json;

  const content = {
    identity: { title: 'Fixture Bakery', tagline: 'Bread and coffee, baked daily.', logo: {
      attachmentId: fixture.logo, width: fixture.width, height: fixture.height, alt: 'A sourdough loaf in the bakery logo',
    } },
    pages: [
      { id: 'home', title: 'Test Store', sections: [
        { type: 'heading', text: 'Test Store', layout: 'split', layoutGroup: 'home-s0' },
        { type: 'text', text: 'This photo and these pages are owner-cleared fixture content.', layout: 'split', layoutGroup: 'home-s0' },
        { type: 'image', attachmentId: fixture.attachment, width: 1000, height: 700, layout: 'split', layoutGroup: 'home-s0' },
        { type: 'text', text: 'An independent paragraph.' },
        { type: 'heading', text: 'Test Store', level: 2 },
        { type: 'link', text: 'See the catalog', pageId: 'winter' },
      ] },
      { id: 'winter', title: 'Winter catalog', sections: [
        { type: 'heading', text: 'Featured objects', level: 2 },
        { type: 'heading', text: 'Winter catalog', level: 2 },
        { type: 'image', width: 1600, height: 900, alt: 'Page cover', cover: true, reason: 'The cover image is unavailable.' },
        { type: 'products', items: [
        { name: 'Studio glass', price: 'From LE 320.00 EGP', currency: 'EGP', availability: 'sold-out', pageId: 'glass',
          image: { attachmentId: fixture.attachment, alt: 'A wide photo of the Studio glass', width: 1000, height: 700 },
          variants: [{ name: '350 ml', price: '320.00', availability: 'sold-out' },
            { name: '500 ml', price: 'EGP 400.00', availability: 'sold-out' },
            { name: 'Variant 47051224236185', price: '800.00' }, { name: 'Option 12', price: '810.00' },
            { name: 'gid://shopify/ProductVariant/2', price: '820.00' }, { name: 'Default Title', price: '830.00' },
            { name: 'Studio glass', price: '840.00' }] },
        { name: 'Studio mug', price: '900.00', currency: 'EGP', availability: 'unknown', description: 'A longer mug description.',
          image: { alt: 'A portrait photo of the Studio mug', width: 600, height: 900, reason: 'The original image is unavailable.' },
          variants: [{ name: 'Medium', price: '900' }, { name: 'Large', price: '1050.00' }] },
        { name: 'Studio cup', currency: 'EGP', variants: [{ name: 'Small', price: '185.50' }] },
      ] }] },
      { id: 'glass', title: 'Studio glass', sections: [
        { type: 'heading', text: 'Featured glass', layout: 'hero', layoutGroup: 'glass-s0' },
        { type: 'text', text: 'An editable introduction.', layout: 'hero', layoutGroup: 'glass-s0' },
        { type: 'image', width: 800, height: 1420, alt: 'Portrait of a glass', reason: 'Image permission is pending.', layout: 'gallery', layoutGroup: 'glass-product-gallery-0' },
        { type: 'image', attachmentId: fixture.attachment, width: 1000, height: 700, layout: 'gallery', layoutGroup: 'glass-product-gallery-0' },
        { type: 'image', attachmentId: fixture.logo, width: fixture.width, height: fixture.height, layout: 'gallery', layoutGroup: 'glass-product-gallery-0' },
        { type: 'link', text: 'View the delivery page', url: 'https://delivery.example/our-shop?q=coffee&shop=12' },
        { type: 'link', text: 'Related design', pageId: 'unselected', url: 'https://source.example/unselected' },
        { type: 'heading', text: '\u2060Studio glass', level: 2 },
        { type: 'heading', text: 'Studio glass care', level: 2 },
        { type: 'heading', text: 'STUDIO GLASS', level: 2 },
        { type: 'text', text: '320.00 EGP' },
        { type: 'text', text: 'Sold out' },
        { type: 'text', text: 'A 400.00 EGP gift option is available separately.' },
        { type: 'products', items: [{ name: '\u2060Studio glass', price: '320.00', currency: 'EGP', availability: 'sold-out',
          description: 'A longer glass description for the detail page.', pageId: 'glass' }] },
      ] },
    ],
    navigation: {
      header: [{ label: 'Home', pageId: 'home' }, { label: 'Shop', children: [{ label: 'Winter catalog', pageId: 'winter' }] }],
      footer: [{ label: 'Studio glass', pageId: 'glass' }, { label: 'Unavailable page', pageId: 'unselected' }],
    },
  };

  await t.test('rejects stale reviews, invalid destinations, and invalid uploads before creating posts', async () => {
    const before = await changeId();
    assert.match((await bridge('reference-import', { revision: 'stale', content })).error, /WordPress changed/);
    assert.match((await importSite({ ...content, navigation: { header: [{ label: 'Unsafe', url: 'javascript:alert(1)' }] } })).error, /HTTPS/);
    const wrongImage = { pages: [{ id: 'bad', title: 'Bad image', sections: [{ type: 'image', attachmentId: 99999 }] }] };
    assert.match((await importSite(wrongImage)).error, /approved media/);
    const invalidLogo = { ...content, identity: { ...content.identity, logo: { attachmentId: 99999, width: 150, height: 52 } } };
    assert.match((await importSite(invalidLogo)).error, /approved media/);
    assert.match((await bridge('reference-import', { revision: before, manifestFile: '/wordpress/wp-config.php' })).error, /manifest is unavailable/);
    assert.equal(await changeId(), before);
  });

  await t.test('keeps the native text fallback and records an actionable gap when a logo is unavailable', async () => {
    const missing = (await run(String.raw`
      require '/bagged-layouts/workspace-reference-import.php';
      $undo = [];
      $status = bagged_reference_write_identity(bagged_reference_identity(['logo'=>['width'=>240,'height'=>88,
          'reason'=>'Reuse permission could not be confirmed.']]), $undo);
      echo wp_json_encode(['status'=>$status, 'logo'=>has_custom_logo(), 'name'=>get_bloginfo('name'), 'writes'=>count($undo)]);
    `)).json;
    assert.deepEqual(missing, { status: { logo: { status: 'missing', width: 240, height: 88, editPath: logoEditor,
      reason: 'Reuse permission could not be confirmed.' } }, logo: false, name: 'Your business', writes: 0 });
  });

  await t.test('removes staged pages and the first staged menu when the second menu fails', async () => {
    php.mkdir('/wordpress/wp-content/mu-plugins');
    php.writeFile(failurePlugin, String.raw`<?php
        add_filter('pre_insert_term', static function ($term, $taxonomy) {
            return $taxonomy === 'nav_menu' && str_starts_with($term, 'Imported footer ')
                ? new WP_Error('fixture_failure', 'Test error') : $term;
        }, 10, 2);`);
    try {
      assert.match((await importSite(content)).error, /could not prepare/);
      const saved = await run(String.raw`
        echo wp_json_encode(['pages' => count(get_posts(['post_type'=>'page','post_status'=>'draft','numberposts'=>-1])),
            'menus' => count(wp_get_nav_menus()), 'primary' => get_nav_menu_locations()['primary'], 'receipt' => get_option('_bagged_reference_import')]);
      `);
      assert.deepEqual(saved.json, { pages: 0, menus: 1, primary: fixture.menu, receipt: false });
    } finally {
      php.unlink(failurePlugin);
    }
  });

  await t.test('restores the original title, tagline, logo and media metadata if the final receipt cannot save', async () => {
    const before = await changeId();
    php.writeFile(failurePlugin, String.raw`<?php
      add_filter('pre_update_option__bagged_reference_import', static fn ($next, $old) => isset($next['receipt']) ? $old : $next, 10, 2);`);
    try {
      assert.match((await importSite(content)).error, /could not prepare/);
      assert.equal(await changeId(), before);
      const identity = (await run(String.raw`
        echo wp_json_encode(['name'=>get_option('blogname'),'tagline'=>get_option('blogdescription'),
            'logo'=>has_custom_logo(),'alt'=>metadata_exists('post',${fixture.logo},'_wp_attachment_image_alt'),
            'receipt'=>get_option('_bagged_reference_import')]);
      `)).json;
      assert.deepEqual(identity, { name: 'Your business', tagline: '', logo: false, alt: false, receipt: false });
    } finally { php.unlink(failurePlugin); }
  });

  await t.test('builds editable draft blocks, a local photo, nested staged menus, and a missing-photo slot', async () => {
    php.writeFile(manifestFile, JSON.stringify(content));
    const created = await bridge('reference-import', { revision: await changeId(), manifestFile });
    assert.ok(created.data, created.error);
    const receipt = created.data;
    assert.equal(receipt.draftIds.length, 3);
    assert.equal(Object.keys(receipt.menus).length, 2);
    assert.deepEqual(receipt.skippedNavigation, { footer: ['Unavailable page'] });
    assert.deepEqual(receipt.identity, { title: content.identity.title, tagline: content.identity.tagline,
      logo: { status: 'attached', attachmentId: fixture.logo, width: fixture.width, height: fixture.height, editPath: logoEditor } });

    php.writeFile('/tmp/import-receipt.json', JSON.stringify(receipt));
    const readBack = (await run(String.raw`
      $receipt = json_decode(file_get_contents('/tmp/import-receipt.json'), true);
      $block_types = static function (array $blocks) use (&$block_types): array {
          $result = [];
          foreach ($blocks as $block) if ($block['blockName']) {
              $result[] = $block['blockName'];
              $result = [...$result, ...$block_types($block['innerBlocks'])];
          }
          return $result;
      };
      $data = [];
      foreach ($receipt['pages'] as $id => $postId) {
          $post = get_post($postId);
          $blocks = parse_blocks($post->post_content);
          $data[$id] = ['status'=>$post->post_status, 'title'=>$post->post_title, 'blocks'=>$block_types($blocks), 'content'=>$post->post_content,
              'rendered'=>do_blocks($post->post_content)];
      }
      foreach ($receipt['menus'] as $name => $id) {
          $data[$name] = array_map(static fn ($item) => ['id'=>$item->ID, 'title'=>$item->title,
              'parent'=>(int) $item->menu_item_parent, 'target'=>(int) $item->object_id], wp_get_nav_menu_items($id));
      }
      $data['locations'] = get_nav_menu_locations();
      $data['published'] = count(get_posts(['post_type'=>'page','post_status'=>'publish','numberposts'=>-1]));
      echo wp_json_encode($data);
    `)).json;
    for (const key of ['home', 'winter', 'glass']) assert.equal(readBack[key].status, 'draft');
    assert.equal(readBack.published, 0);
    assert.deepEqual(readBack.locations, { primary: fixture.menu });
    assert.deepEqual(readBack.home.blocks, ['core/columns', 'core/column', 'core/post-title', 'core/paragraph', 'core/column', 'core/image',
      'core/paragraph', 'core/buttons', 'core/button']);
    assert.match(readBack.home.content, /<!-- wp:post-title \{"level":1,"className":"bagged-reference-title"\} \/-->/);
    assert.match(readBack.home.content, new RegExp(`wp-image-${fixture.attachment}`));
    assert.match(readBack.home.content, /alt="A loaf of sourdough"/);
    assert.ok(readBack.home.content.includes(`page_id=${receipt.pages.winter}&#038;preview=true`));
    assert.doesNotMatch(readBack.home.content, /<h2[^>]*>Test Store<\/h2>/);
    assert.match(readBack.winter.rendered, /<h2[^>]*>Featured objects<\/h2>/);
    assert.doesNotMatch(readBack.winter.content, />Winter catalog<\/h2>/);
    assert.match(readBack.winter.rendered, /bagged-reference-catalog[^\"]*is-layout-grid/);
    assert.match(readBack.winter.rendered, /bagged-reference-product-price[^>]*>From 320\.00 EGP<\/p>/);
    assert.match(readBack.winter.rendered, /bagged-reference-product-price[^>]*>900\.00 EGP<\/p>/);
    const catalog = parse(readBack.winter.rendered);
    const cards = descendants(catalog, node => attribute(node, 'class')?.split(' ').includes('bagged-reference-product-card'));
    assert.equal(cards.length, 3);
    const glassLink = descendants(cards[0], node => node.nodeName === 'a')[0];
    assert.equal(innerText(glassLink), 'Studio glass');
    assert.equal(glassLink.parentNode.nodeName, 'h3');
    assert.equal(new URL(attribute(glassLink, 'href')).searchParams.get('page_id'), String(receipt.pages.glass));
    assert.doesNotMatch(readBack.winter.rendered, /View Studio glass/);
    const realPhoto = descendants(cards[0], node => node.nodeName === 'img')[0];
    assert.equal(attribute(realPhoto, 'alt'), 'A wide photo of the Studio glass');
    const missingPhoto = descendants(cards[1], node => node.nodeName === 'figcaption')[0];
    assert.match(innerText(missingPhoto), /600 × 900 px.*The original image is unavailable\./);
    assert.match(readBack.winter.content, /<!-- wp:list \{"className":"bagged-reference-product-options"\} -->/);
    assert.match(readBack.winter.rendered, /<li>350 ml · 320\.00 EGP<\/li>/);
    assert.match(readBack.winter.rendered, /<li>500 ml · 400\.00 EGP<\/li>/);
    assert.match(readBack.winter.rendered, /<li>Medium<\/li>/);
    assert.match(readBack.winter.rendered, /<li>Large · 1050\.00 EGP<\/li>/);
    assert.match(readBack.winter.rendered, /<li>Small · 185\.50 EGP<\/li>/);
    assert.doesNotMatch(readBack.winter.rendered, /A longer mug description/);
    assert.doesNotMatch(readBack.winter.rendered, /sold out|availability unconfirmed|option 12|47051224236185|productvariant|default title|8[0-4]0\.00/i);
    assert.doesNotMatch(readBack.winter.rendered, /add to cart|checkout|<form/i);
    assert.deepEqual(readBack.glass.blocks.slice(0, 8), ['core/group', 'core/group', 'core/post-title', 'core/paragraph',
      'core/paragraph', 'core/image', 'core/group', 'core/gallery']);
    const product = parse(readBack.glass.rendered);
    const withClass = (node, name) => attribute(node, 'class')?.split(' ').includes(name);
    const hero = descendants(product, node => withClass(node, 'bagged-reference-product-hero'))[0];
    const lead = descendants(hero, node => node.nodeName === 'img')[0];
    assert.ok(withClass(lead, `wp-image-${fixture.attachment}`));
    assert.match(innerText(hero), /Studio glass\s+320\.00 EGP\s+A longer glass description/);
    const gallery = descendants(product, node => withClass(node, 'bagged-reference-product-gallery'))[0];
    assert.equal(descendants(gallery, node => node.nodeName === 'img').length, 1);
    const repairs = descendants(product, node => node.nodeName === 'details')[0];
    assert.match(innerText(repairs), /1 photo to replace/);
    assert.equal(attribute(repairs, 'open'), undefined);
    assert.equal(readBack.glass.blocks.filter(name => name === 'core/image').length, 3);
    const missingBlock = readBack.glass.content.match(/<!-- wp:image (\{"aspectRatio"[^\n]+) -->\s*(<figure[^\n]+<\/figure>)\s*<!-- \/wp:image -->/);
    assert.deepEqual(JSON.parse(missingBlock[1]), { aspectRatio: '800/1420', scale: 'cover', width: '100%', sizeSlug: 'full', linkDestination: 'none' });
    const missingMarkup = parse(missingBlock[2]);
    const placeholder = descendants(missingMarkup, node => node.nodeName === 'img')[0];
    assert.equal(attribute(placeholder, 'style'), 'aspect-ratio:800/1420;object-fit:cover;width:100%;height:auto');
    assert.equal(attribute(placeholder, 'alt'), '');
    assert.equal(new URL(attribute(placeholder, 'src')).pathname, '/wp-content/themes/food-site/assets/reference-photo-placeholder.png');
    const caption = descendants(missingMarkup, node => node.nodeName === 'figcaption')[0];
    assert.match(innerText(caption), /800 × 1420 px.*Image permission is pending\./);
    assert.match(readBack.glass.rendered, /reference-photo-placeholder\.png/);
    assert.match(readBack.glass.content, /https:\/\/delivery\.example\/our-shop\?q=coffee&#038;shop=12/);
    assert.match(readBack.glass.rendered, /320\.00 EGP/);
    assert.equal((readBack.glass.rendered.match(/>320\.00 EGP<\//g) ?? []).length, 1);
    assert.doesNotMatch(readBack.glass.rendered, /Sold out/i);
    assert.match(readBack.glass.rendered, /A 400\.00 EGP gift option is available separately/);
    assert.match(readBack.glass.rendered, /A longer glass description for the detail page/);
    assert.doesNotMatch(readBack.glass.rendered, /bagged-reference-product-card/);
    assert.equal(readBack.glass.blocks.filter(name => name === 'core/post-title').length, 1);
    assert.match(readBack.glass.rendered, /<h2[^>]*>Studio glass care<\/h2>/);
    assert.doesNotMatch(readBack.glass.rendered, /<h2[^>]*>Studio\s+glass<\/h2>/i);
    assert.doesNotMatch(readBack.glass.rendered, /<h3[^>]*>\u2060?Studio glass<|View Studio glass/);
    assert.doesNotMatch(readBack.glass.content, /source\.example\/unselected/);
    assert.equal(readBack.header.find(item => item.title === 'Winter catalog').parent, readBack.header.find(item => item.title === 'Shop').id);
    assert.equal(readBack.header.find(item => item.title === 'Winter catalog').target, receipt.pages.winter);
    assert.equal(readBack.footer[0].target, receipt.pages.glass);
    assert.deepEqual((await importSite(content)).data, receipt);

    await run(String.raw`
      $receipt = json_decode(file_get_contents('/tmp/import-receipt.json'), true);
      $post = get_post($receipt['pages']['home']);
      $blocks = parse_blocks($post->post_content);
      foreach ($blocks as &$block) {
          if ($block['blockName'] !== 'core/paragraph') continue;
          $block['innerHTML'] = '<p>Edited in WordPress.</p>';
          $block['innerContent'] = [$block['innerHTML']];
          break;
      }
      $saved = wp_update_post(wp_slash(['ID'=>$post->ID, 'post_content'=>serialize_blocks($blocks)]), true);
      if (is_wp_error($saved)) throw new RuntimeException($saved->get_error_message());
    `);
    assert.deepEqual((await importSite(content)).data, receipt);
    const edited = await run(`echo get_post(${receipt.pages.home})->post_content;`);
    assert.match(edited.text, /Edited in WordPress/);
    const changed = structuredClone(content);
    changed.pages[0].title = 'Different import';
    assert.match((await importSite(changed)).error, /different or incomplete/);
  });

  await t.test('renders staged nested header and independent footer links for authorized previews only', async () => {
    const receipt = (await importSite(content)).data;
    const auth = (await run(String.raw`
      $sign = static function ($id) {
          $until = time() + HOUR_IN_SECONDS;
          $token = WP_Session_Tokens::get_instance($id)->create($until);
          return SECURE_AUTH_COOKIE . '=' . wp_generate_auth_cookie($id, $until, 'secure_auth', $token) . '; ' .
              LOGGED_IN_COOKIE . '=' . wp_generate_auth_cookie($id, $until, 'logged_in', $token);
      };
      $subscriber = wp_insert_user(['user_login'=>'fixture-subscriber', 'user_pass'=>wp_generate_password(), 'role'=>'subscriber']);
      if (is_wp_error($subscriber)) throw new RuntimeException($subscriber->get_error_message());
      echo wp_json_encode(['admin'=>$sign(1), 'subscriber'=>$sign($subscriber)]);
    `)).json;
    const request = (path, Cookie) => runtime.request({ url: path, method: 'GET', headers: Cookie ? { Cookie } : {} });
    const labels = nav => descendants(nav, node => node.nodeName === 'a').map(innerText);
    const brandLinks = document => descendants(document, node => node.nodeName === 'a' &&
        attribute(node, 'class')?.split(/\s+/).some(name => ['custom-logo-link', 'site-label'].includes(name)))
      .map(anchor => new URL(attribute(anchor, 'href'), host).href);
    const preview = await request(`/?page_id=${receipt.pages.home}&preview=true`, auth.admin);
    assert.equal(preview.httpStatusCode, 200);
    assert.doesNotMatch(preview.text, /bagged-cloth-breeze|cloth-breeze\.css/);
    assert.match(preview.headers['cache-control'].join(', '), /no-store|no-cache/);
    const rendered = parse(preview.text);
    const headings = (document, tag = 'h1') => descendants(document, node => node.nodeName === tag);
    assert.deepEqual(headings(rendered).map(innerText), ['Test Store']);
    assert.match(attribute(headings(rendered)[0], 'class'), /wp-block-post-title.*bagged-reference-title|bagged-reference-title.*wp-block-post-title/);
    const inspectQuery = new URLSearchParams({ bagged_inspect: '0123456789abcdef0123456789abcdef', bagged_parent: parentOrigin });
    const inspect = await request(`/?page_id=${receipt.pages.home}&preview=true&${inspectQuery}`, auth.admin);
    assert.deepEqual(JSON.parse(attribute(headings(parse(inspect.text))[0], 'data-bagged-target')),
      { kind: 'post', id: receipt.pages.home, field: 'title' });
    const regularTitle = await request(`/?page_id=${receipt.pages.glass}&preview=true`, auth.admin);
    assert.deepEqual(headings(parse(regularTitle.text)).map(innerText), ['Studio glass']);
    assert.ok(headings(parse(regularTitle.text), 'h2').map(innerText).includes('Featured glass'));
    const bitmap = await request('/wp-content/themes/food-site/assets/reference-photo-placeholder.png');
    assert.equal(bitmap.httpStatusCode, 200);
    assert.match(bitmap.headers['content-type'][0], /image\/png/);
    const storefrontLogo = descendants(rendered, node => node.nodeName === 'img' && attribute(node, 'class')?.split(/\s+/).includes('custom-logo'))[0];
    assert.match(attribute(storefrontLogo, 'src'), /fixture-logo\.jpg/);
    assert.equal(attribute(storefrontLogo, 'alt'), content.identity.logo.alt);
    assert.match(preview.text, /Bread and coffee, baked daily\./);
    const header = navigation(rendered, 'Main navigation');
    const footer = navigation(rendered, 'Footer navigation');
    assert.deepEqual(labels(header), ['Home', 'Winter catalog']);
    assert.deepEqual(labels(footer), ['Studio glass']);
    const [homeNav] = descendants(header, node => node.nodeName === 'a');
    const importedHome = new URL(attribute(homeNav, 'href'));
    assert.equal(importedHome.searchParams.get('page_id'), String(receipt.pages.home));
    const [shop] = descendants(header, node => attribute(node, 'class') === 'bagged-reference-submenu');
    assert.equal(shop.nodeName, 'details');
    assert.equal(attribute(shop, 'open'), undefined);
    assert.equal(shop.childNodes[0].nodeName, 'summary');
    assert.equal(innerText(shop.childNodes[0]), 'Shop');
    const submenu = shop.childNodes.find(node => attribute(node, 'class') === 'sub-menu');
    const catalog = descendants(submenu, node => node.nodeName === 'a')[0];
    assert.equal(innerText(catalog), 'Winter catalog');
    const destination = new URL(attribute(catalog, 'href'));
    assert.equal(destination.origin, host);
    assert.equal(destination.searchParams.get('page_id'), String(receipt.pages.winter));
    assert.equal(destination.searchParams.get('preview'), 'true');
    assert.equal(destination.searchParams.get('bagged_reference_preview'), '1');
    const clicked = await request(destination.pathname + destination.search, auth.admin);
    assert.equal(clicked.httpStatusCode, 200);
    assert.match(clicked.text, /From 320\.00 EGP/);
    const nestedPreview = parse(clicked.text);
    const replacements = descendants(nestedPreview, node => node.nodeName === 'details' &&
      (attribute(node, 'class') || '').includes('bagged-reference-photo-replacements'));
    assert.deepEqual(replacements.map(details => innerText(details.childNodes.find(node => node.nodeName === 'summary'))),
      ['Replace cover photo', 'Replace photo']);
    assert(replacements.every(details => attribute(details, 'open') === undefined));
    assert.match(innerText(replacements[0]), /1600 × 900.*cover image is unavailable/);
    assert.match(innerText(replacements[1]), /600 × 900.*original image is unavailable/);
    assert(clicked.text.indexOf('900.00 EGP') < clicked.text.indexOf('Replace photo'));
    assert.deepEqual(labels(navigation(nestedPreview, 'Main navigation')), ['Home', 'Winter catalog']);
    assert.deepEqual(brandLinks(nestedPreview), Array(4).fill(importedHome.href));
    const backHome = await request(importedHome.pathname + importedHome.search, auth.admin);
    assert.equal(backHome.httpStatusCode, 200);
    assert.deepEqual(headings(parse(backHome.text)).map(innerText), ['Test Store']);

    const marked = await request('/?bagged_reference_preview=1', auth.admin);
    assert.deepEqual(labels(navigation(parse(marked.text), 'Footer navigation')), ['Studio glass']);
    for (const [path, cookie] of [['/?bagged_reference_preview=1'], ['/?bagged_reference_preview=1', auth.subscriber], ['/', auth.admin]]) {
      const publicView = parse((await request(path, cookie)).text);
      assert.deepEqual(labels(navigation(publicView, 'Main navigation')), ['Existing public navigation']);
      assert.deepEqual(labels(navigation(publicView, 'Footer navigation')), ['Existing public navigation']);
      assert.deepEqual(brandLinks(publicView), Array(4).fill(`${host}/`));
    }
    const guest = await request(destination.pathname + destination.search);
    assert.equal(guest.httpStatusCode, 404);
    assert.doesNotMatch(guest.text, /From 320\.00 EGP/);

    const variant = (await run(String.raw`
      $menu = ${receipt.menus.header};
      $items = array_column(wp_get_nav_menu_items($menu), 'ID', 'title');
      $public_page = wp_insert_post(['post_title'=>'Published guide','post_type'=>'page','post_status'=>'publish']);
      $add = static fn ($title, $parent, $page) => wp_update_nav_menu_item($menu, 0,
          ['menu-item-title'=>$title,'menu-item-parent-id'=>$parent,'menu-item-type'=>'post_type',
          'menu-item-object'=>'page','menu-item-object-id'=>$page,'menu-item-status'=>'publish']);
      echo wp_json_encode(['publicPage'=>$public_page,'publicItem'=>$add('Public guide', $items['Shop'], $public_page),
          'draftItem'=>$add('Draft under Home', $items['Home'], ${receipt.pages.glass}), 'publicUrl'=>get_permalink($public_page)]);
    `)).json;
    try {
      const changed = parse((await request(`/?page_id=${receipt.pages.home}&preview=true`, auth.admin)).text);
      const linkedNav = navigation(changed, 'Main navigation');
      const [linkedGroup] = descendants(linkedNav, node => node.nodeName === 'summary' && attribute(node, 'aria-label') === 'Links under Home');
      assert.equal(attribute(linkedGroup.parentNode, 'open'), undefined);
      const parentLink = linkedGroup.parentNode.parentNode.childNodes.find(node => node.nodeName === 'a');
      assert.equal(innerText(parentLink), 'Home');
      assert.equal(attribute(parentLink, 'href'), importedHome.href);
      assert.deepEqual(labels(linkedGroup.parentNode), ['Draft under Home']);
      await run(`set_theme_mod('nav_menu_locations', ['primary'=>${receipt.menus.header}]);`);
      const assigned = parse((await request('/')).text);
      const assignedNav = navigation(assigned, 'Main navigation');
      assert.deepEqual(labels(assignedNav), ['Public guide']);
      const [assignedShop] = descendants(assignedNav, node => node.nodeName === 'details');
      assert.equal(innerText(assignedShop.childNodes[0]), 'Shop');
      const [publicLink] = descendants(assignedShop, node => node.nodeName === 'a');
      assert.equal(attribute(publicLink, 'href'), variant.publicUrl);
      assert.deepEqual(brandLinks(assigned), Array(4).fill(`${host}/`));
    } finally {
      await run(`set_theme_mod('nav_menu_locations', ['primary'=>${fixture.menu}]);` +
        `wp_delete_post(${variant.draftItem}, true); wp_delete_post(${variant.publicItem}, true); wp_delete_post(${variant.publicPage}, true);`);
    }

    const screens = (await bridge('state')).data.setupScreens;
    assert.equal(screens.navigation, screens.referenceHeaderMenu);
    for (const [kind, key] of [['header', 'referenceHeaderMenu'], ['footer', 'referenceFooterMenu']]) {
      const editor = new URL(screens[key], host);
      assert.equal(editor.pathname, '/wp-admin/nav-menus.php');
      assert.equal(editor.searchParams.get('menu'), String(receipt.menus[kind]));
      const loaded = await request(screens[key], auth.admin);
      assert.equal(loaded.httpStatusCode, 200);
      assert.match(loaded.text, new RegExp(`Imported ${kind} · `));
      assert.match(loaded.text, /Save Menu updates this menu in your Bagged preview/);
    }
    assert.deepEqual((await run('echo wp_json_encode(get_nav_menu_locations());')).json, { primary: fixture.menu });

    const customizer = await request(logoEditor, auth.admin);
    assert.equal(customizer.httpStatusCode, 200);
    assert.match(customizer.text, /custom_logo/);
    await run(String.raw`
      update_option('blogname','Fixture Bakery and Café');
      update_option('blogdescription','Fresh loaves, espresso and pastry.');
      update_post_meta(${fixture.logo}, '_wp_attachment_image_alt', 'Sourdough logo for Fixture Bakery and Café');
      set_theme_mod('custom_logo', ${fixture.attachment});
      $changed_title = wp_update_post(['ID' => ${receipt.pages.home}, 'post_title' => 'Test Store revised'], true);
      if (is_wp_error($changed_title)) throw new RuntimeException($changed_title->get_error_message());
    `);
    const editedPreview = await request(`/?page_id=${receipt.pages.home}&preview=true`, auth.admin);
    assert.match(editedPreview.text, /Fixture Bakery and Café/);
    assert.match(editedPreview.text, /Fresh loaves, espresso and pastry\./);
    assert.match(editedPreview.text, /fixture-hero\.jpg/);
    assert.deepEqual(headings(parse(editedPreview.text)).map(innerText), ['Test Store revised']);
    assert.equal((await bridge('state')).data.hasLogo, true);
    assert.deepEqual((await importSite(content)).data, receipt);
    assert.equal((await run("echo (int) get_theme_mod('custom_logo');")).text, String(fixture.attachment));
    await run(`set_theme_mod('custom_logo', ${fixture.logo});`);
  });

  await t.test('downloads and restores opted-in draft menus with remapped links while keeping the default ZIP public-only', async t => {
    const original = (await importSite(content)).data;
    const elementor = await readFile(new URL(`../.local/packages/elementor.${pins.plugins.elementor.version}.zip`, import.meta.url));
    const importer = await readFile(new URL('../.local/packages/wordpress-importer.0.9.7.zip', import.meta.url));
    assert.equal(createHash('sha256').update(elementor).digest('hex'), pins.plugins.elementor.sha256);
    assert.equal(createHash('sha256').update(importer).digest('hex'), 'd1b4d5c516351a5433fd98a58e1ff965c7822048d63de38840b6c7c506f422a6');
    const activate = String.raw`
      require_once ABSPATH . 'wp-admin/includes/plugin.php';
      foreach (['food-site-core/food-site-core.php', 'elementor/elementor.php'] as $plugin) {
          $status = activate_plugin($plugin);
          if (is_wp_error($status)) throw new RuntimeException($status->get_error_message());
      }
    `;
    const unzip = (archive, directory) => `
      $zip = new ZipArchive();
      if ($zip->open('${archive}') !== true || !$zip->extractTo('${directory}')) throw new RuntimeException('Fixture ZIP could not open.');
      $zip->close();
    `;
    await writeTree(php, fileURLToPath(new URL('../wp-content/plugins/food-site-core/', import.meta.url)),
      '/wordpress/wp-content/plugins/food-site-core');
    php.writeFile('/tmp/elementor.zip', elementor);
    await run(unzip('/tmp/elementor.zip', '/wordpress/wp-content/plugins') + activate);
    await run(String.raw`
      $draft = get_post(${original.pages.winter});
      $link = esc_url(food_site_workspace_preview_url($draft));
      $page = wp_insert_post(wp_slash(['post_type'=>'page', 'post_status'=>'publish', 'post_title'=>'Public catalog note',
        'post_content'=>'<!-- wp:paragraph --><p><a href="'.$link.'">Catalog preview</a></p><!-- /wp:paragraph -->']), true);
      if (is_wp_error($page)) throw new RuntimeException($page->get_error_message());
      $item = wp_update_nav_menu_item(${fixture.menu}, 0, ['menu-item-title'=>'Custom draft preview','menu-item-type'=>'custom',
          'menu-item-status'=>'publish','menu-item-url'=>food_site_workspace_preview_url($draft)]);
      if (is_wp_error($item)) throw new RuntimeException($item->get_error_message());
    `);

    async function download(includeDrafts) {
      const result = await call('handoff-project', includeDrafts === undefined ? {} : { includeDrafts });
      assert.equal(result.httpStatusCode, 200, result.text);
      assert.equal(result.headers['content-type'][0], 'application/zip');
      const reader = new ZipReader(new Uint8ArrayReader(result.bytes));
      try {
        const entries = await reader.getEntries();
        const json = await entries.find(entry => entry.filename === 'project.json').getData(new TextWriter());
        const wxr = await entries.find(entry => entry.filename === 'content.xml').getData(new TextWriter());
        return { bytes: result.bytes, manifest: JSON.parse(json), wxr };
      } finally { await reader.close(); }
    }

    const defaultArchive = await download();
    assert.equal(defaultArchive.manifest.includeDrafts, false);
    assert.equal(defaultArchive.manifest.settings.referenceImport, undefined);
    assert.equal(defaultArchive.manifest.settings.options.blogname, 'Fixture Bakery and Café');
    assert.equal(defaultArchive.manifest.settings.logo, fixture.logo);
    for (const id of original.draftIds) assert.equal(defaultArchive.manifest.posts[id], undefined);
    assert.match(defaultArchive.wxr, /Public catalog note/);
    assert.match(defaultArchive.wxr, /Existing public navigation/);
    assert.match(defaultArchive.wxr, /Catalog preview/);
    assert.doesNotMatch(defaultArchive.wxr, /imported-header-|imported-footer-|preview=true|Winter catalog|Studio glass|Custom draft preview/);

    const full = await download(true);
    assert.equal(full.manifest.includeDrafts, true);
    assert.deepEqual(full.manifest.settings.referenceImport.pages, original.pages);
    assert.deepEqual(Object.keys(full.manifest.settings.referenceImport.menus), ['header', 'footer']);
    assert.match(full.wxr, /Existing public navigation/);
    assert.match(full.wxr, /Studio glass/);

    const restoredHost = 'https://bagged-restored-fixture.example';
    const fresh = await bootWordPressAndRequestHandler({
      siteUrl: restoredHost, phpVersion: pins.php, maxPhpInstances: 1, cookieStore: false,
      createPhpRuntime: () => loadNodeRuntime(pins.php, { emscriptenOptions: { processId: 2 } }),
      wordPressZip: new File([core], 'wordpress.zip'),
      sqliteIntegrationPluginZip: new File([sqlite], 'sqlite-database-integration.zip'),
    });
    const target = await fresh.getPrimaryPhp();
    t.after(() => target.exit());
    const targetRun = async code => {
      const result = await target.run({ code: cms + code });
      assert.equal(result.exitCode, 0, result.errors || result.text);
      return result;
    };
    target.writeFile('/tmp/project.zip', full.bytes);
    target.writeFile('/tmp/default.zip', defaultArchive.bytes);
    target.writeFile('/tmp/elementor.zip', elementor);
    target.writeFile('/tmp/importer.zip', importer);
    await targetRun(unzip('/tmp/project.zip', '/tmp/project') + unzip('/tmp/project/food-site.zip', '/wordpress/wp-content/themes') +
      unzip('/tmp/project/food-site-core.zip', '/wordpress/wp-content/plugins') + unzip('/tmp/elementor.zip', '/wordpress/wp-content/plugins') +
      unzip('/tmp/importer.zip', '/wordpress/wp-content/plugins') + "switch_theme('food-site');" + activate);
    const restore = (await targetRun(String.raw`
      foreach ([${[...original.draftIds, fixture.logo].join(',')}] as $id) {
          $reserved = wp_insert_post(['post_type'=>'wp_block','post_title'=>'Reserve source draft ID','post_status'=>'draft','import_id'=>$id], true);
          if ($reserved !== $id) throw new RuntimeException('Source ID was not reserved.');
      }
      require '/tmp/project/restore.php';
      $zip = new ZipArchive();
      if ($zip->open('/tmp/default.zip') !== true) throw new RuntimeException('Default ZIP could not open.');
      $tampered = json_decode($zip->getFromName('project.json'), true);
      $tampered['settings']['referenceImport'] = ['menus'=>[], 'pages'=>[]];
      $zip->addFromString('project.json', wp_json_encode($tampered));
      $zip->close();
      try { bagged_restore_wordpress_project('/tmp/default.zip'); }
      catch (RuntimeException $error) { $rejected = $error->getMessage(); }
      $result = bagged_restore_wordpress_project('/tmp/project.zip');
      $archive = get_option('_bagged_reference_import')['receipt'];
      $menus = [];
      foreach ($archive['menus'] as $role => $id) {
          $menus[$role] = array_map(static fn ($item) => ['id'=>$item->ID,'label'=>$item->title,
              'parent'=>(int) $item->menu_item_parent,'target'=>(int) $item->object_id], wp_get_nav_menu_items($id));
      }
      $pages = (array) $archive['pages'];
      $primary = wp_get_nav_menu_object(get_nav_menu_locations()['primary']);
      $primary_links = array_column(wp_get_nav_menu_items($primary->term_id), 'url', 'title');
      $logo = (int) get_theme_mod('custom_logo');
      echo wp_json_encode(['rejected'=>$rejected ?? null,'result'=>$result,'repeat'=>bagged_restore_wordpress_project('/tmp/project.zip'),
          'pages'=>$pages,'statuses'=>array_map('get_post_status',$pages),'header'=>$menus['header'],'footer'=>$menus['footer'],
          'identity'=>['title'=>get_option('blogname'),'tagline'=>get_option('blogdescription'),'logo'=>$logo,
              'alt'=>get_post_meta($logo,'_wp_attachment_image_alt',true),'url'=>wp_get_attachment_url($logo),'icon'=>has_site_icon()],
          'primary'=>$primary->name,'primaryLinks'=>$primary_links,'directSiteReceipt'=>food_site_reference_import_receipt(),
          'home'=>get_post($pages['home'])->post_content,'winter'=>get_post($pages['winter'])->post_content,
          'glass'=>get_post($pages['glass'])->post_content,'placeholderSha'=>hash_file('sha256', get_theme_file_path('/assets/reference-photo-placeholder.png'))]);
    `)).json;
    assert.match(restore.rejected, /outside the project scope/);
    assert.match(restore.result, /Bagged project restored/);
    assert.match(restore.repeat, /already restored/);
    assert.deepEqual(restore.statuses, { home: 'draft', winter: 'draft', glass: 'draft' });
    assert.notEqual(restore.pages.home, original.pages.home);
    assert.notEqual(restore.pages.winter, original.pages.winter);
    assert.notEqual(restore.pages.glass, original.pages.glass);
    assert.deepEqual(restore.header.map(item => item.label), ['Home', 'Shop', 'Winter catalog']);
    assert.equal(restore.header[0].target, restore.pages.home);
    assert.equal(restore.header[2].parent, restore.header[1].id);
    assert.equal(restore.header[2].target, restore.pages.winter);
    assert.equal(restore.footer[0].label, 'Studio glass');
    assert.equal(restore.footer[0].target, restore.pages.glass);
    assert.equal(restore.primary, 'Existing menu');
    assert.equal(new URL(restore.primaryLinks['Custom draft preview']).searchParams.get('page_id'), String(restore.pages.winter));
    assert.equal(restore.identity.title, 'Fixture Bakery and Café');
    assert.equal(restore.identity.tagline, 'Fresh loaves, espresso and pastry.');
    assert.notEqual(restore.identity.logo, fixture.logo);
    assert.equal(restore.identity.alt, 'Sourdough logo for Fixture Bakery and Café');
    assert.match(restore.identity.url, /^https:\/\/bagged-restored-fixture\.example\/.*\/fixture-logo\.jpg$/);
    assert.equal(restore.identity.icon, false);
    assert.match(restore.home, /<!-- wp:post-title /);
    assert.match(restore.glass, /https:\/\/bagged-restored-fixture\.example\/wp-content\/themes\/food-site\/assets\/reference-photo-placeholder\.png/);
    const originalBitmap = await readFile(new URL('../wp-content/themes/food-site/assets/reference-photo-placeholder.png', import.meta.url));
    assert.equal(restore.placeholderSha, createHash('sha256').update(originalBitmap).digest('hex'));
    assert.deepEqual(restore.directSiteReceipt, []);
    const link = (html, label) => new URL(attribute(descendants(parse(html), node => node.nodeName === 'a' && innerText(node) === label)[0], 'href'));
    for (const [html, label, page] of [[restore.home, 'See the catalog', 'winter'], [restore.winter, 'Studio glass', 'glass']]) {
      const destination = link(html, label);
      assert.equal(destination.origin, restoredHost);
      assert.equal(destination.searchParams.get('page_id'), String(restore.pages[page]));
      assert.equal(destination.searchParams.get('preview'), 'true');
    }

    await defineWpConfigConsts(target, { step: 'defineWpConfigConsts', method: 'rewrite-wp-config', consts: { BAGGED_WORKSPACE_ORIGIN: parentOrigin } });
    const embedded = (await targetRun("update_option('bagged_starter', 'scratch'); echo wp_json_encode(food_site_workspace_setup_links());")).json;
    assert.match(embedded.referenceHeaderMenu, /nav-menus\.php\?menu=\d+&bagged_focus=reference-header-links/);
    assert.match(embedded.referenceFooterMenu, /nav-menus\.php\?menu=\d+&bagged_focus=reference-footer-links/);
  });
});

test('discovers 37 storefront routes and writes all 36 eligible fixtures as editable drafts in one prepared copy', { timeout: 120000 }, async t => {
  const source = 'https://rights-cleared.example.org';
  const products = Array.from({ length: 20 }, (_, index) => '/products/studio-' + (index + 1));
  const collections = ['winter', 'spring', 'summer', 'autumn', 'house', 'mugs', 'coffee'].map(label => '/collections/' + label);
  const pages = ['story', 'delivery', 'visit', 'contact', 'hours', 'menu'].map(label => '/pages/' + label);
  const articles = ['/blogs/updates', '/blogs/updates/hello'];
  const wishlist = '/pages/swym-share-wishlist';
  const paths = ['/', ...collections, ...pages, ...products, ...articles, wishlist];
  const html = (title, body = '') => `<main><h1>${title}</h1><p>Owned fixture content about ${title}.</p>${body}</main>`;
  const docs = new Map(paths.map(path => [path, html(path.split('/').at(-1))]));
  const link = (path, label) => `<a href="${path}">${label}</a>`;
  const labeled = path => link(path, path.split('/').at(-1));
  const storefront = `<main><section class="image-with-text"><img src="/images/hero.png" alt="Café hero" width="960" height="640"><h1>Rights-cleared coffee studio</h1>
    <p>Meet the neighbors.</p>${link(pages[2], 'Plan a visit')}</section><ul class="multicolumn-list">
    <li><img src="/images/local.png" alt="Early visitor"><h2>Early mornings</h2><p>Order a double espresso.</p></li>
    <li><img src="/images/regular.png" alt="Afternoon visitor"><h2>Late afternoons</h2><p>Cool down with iced coffee.</p></li></ul>
    <section class="gallery"><img src="/images/first.png" alt="Counter"><img src="/images/second.png" alt="Seating"></section></main>`;
  docs.set('/', '<header><nav><ul><li>' + link('/', 'Home') + '</li><li><details><summary>Shop</summary><ul>' +
    collections.slice(0, 4).map(path => `<li>${labeled(path)}</li>`).join('') + '</ul></details></li><li>' + labeled(pages[0]) +
    '</li><li>' + link('/cart', 'Cart') + '</li></ul></nav></header>' + storefront +
    '<footer>' + labeled(pages[3]) + labeled(pages[4]) + '</footer>');
  const maps = [collections, pages, products, articles, ['/', wishlist]];
  const sitemaps = maps.map((_, index) => '/sitemap_store_' + index + '.xml');
  const sitemap = (list, root, item) => `<${root}>${list.map(path => `<${item}><loc>${source}${path}</loc></${item}>`).join('')}</${root}>`;
  docs.set('/sitemap.xml', sitemap(sitemaps, 'sitemapindex', 'sitemap'));
  for (const [index, map] of maps.entries()) docs.set(sitemaps[index], sitemap(map, 'urlset', 'url'));
  docs.set(collections[0], html('Winter studio', '<ul>' + products.slice(0, 9).map((path, index) =>
    `<li class="card-wrapper"><h3>${link(path, 'Studio ' + (index + 1))}</h3>` +
    `<span class="price-item--regular">LE ${100 + index}.00 EGP</span>${index === 8 ? '<span>Sold out</span>' : ''}</li>`).join('') + '</ul>'));
  for (const [index, path] of products.entries()) {
    const schema = { '@type': 'Product', name: 'Studio ' + (index + 1), offers: { '@type': 'Offer', price: (100 + index) + '.00',
      priceCurrency: 'EGP', availability: index === 8 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } };
    docs.set(path, '<script type="application/ld+json">' + JSON.stringify(schema) + '</script>' + html(schema.name));
  }
  const visits = [];
  const review = await prepareReferenceRebuild(source, { purpose: 'migration', env: { FAKE_MODE: 'true' },
    async fetchPage(target, options) {
      const url = new URL(target);
      assert.equal(url.origin, source);
      assert.equal(options.allowUrl(url), true);
      visits.push(url.pathname);
      if (!docs.has(url.pathname)) throw Object.assign(new CaptureError('network'), { statusCode: 404 });
      return { url, bytes: Buffer.from(docs.get(url.pathname)), type: url.pathname.endsWith('.xml') ? 'application/xml' : 'text/html' };
    },
  });
  assert.equal(paths.length, 37);
  assert.equal(review.evidenceSummary.routeCounts.fetched, 36);
  assert.equal(review.pages.length, 36);
  assert.equal(review.sitemapStatus.status, 'complete');
  assert.equal(review.truncated, false);
  assert(!visits.some(path => path === '/cart' || path === wishlist));
  const expected = review.pages.map(page => page.id);
  const importedRoute = path => review.routes.find(route => route.url === source + path)?.id;

  const core = await readFile(new URL(`../.local/packages/wordpress.${pins.wordpress}.zip`, import.meta.url));
  const sqlite = await readFile(new URL('../node_modules/@wp-playground/cli/sqlite-database-integration.zip', import.meta.url));
  assert.equal(createHash('sha256').update(core).digest('hex'), pins.wordpressArchive.sha256);
  assert.equal(createHash('sha256').update(sqlite).digest('hex'), pins.sqliteArchiveSha256);
  const scale = await bootWordPressAndRequestHandler({
    siteUrl: 'https://bagged-scale-fixture.example', phpVersion: pins.php, maxPhpInstances: 1, cookieStore: false,
    createPhpRuntime: () => loadNodeRuntime(pins.php, { emscriptenOptions: { processId: 3 } }),
    wordPressZip: new File([core], 'wordpress.zip'), sqliteIntegrationPluginZip: new File([sqlite], 'sqlite.zip'),
  });
  const copy = await scale.getPrimaryPhp();
  t.after(() => copy.exit());
  await installReferenceBridge(copy);
  const seed = await copy.run({ code: cms + "switch_theme('food-site'); require '/bagged-layouts/seed-scratch.php';" });
  assert.equal(seed.exitCode, 0, seed.text);
  const native = async (action, target) => {
    const result = await copy.run({ scriptPath: '/bagged-layouts/workspace.php', method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: new TextEncoder().encode(JSON.stringify({ action, target })) });
    assert.equal(result.exitCode, 0, result.text);
    return result.json;
  };
  const prepared = JSON.stringify({ pages: review.pages, navigation: review.navigation });
  assert(Buffer.byteLength(prepared) < 512 * 1024, 'the complete fixture fits the staged native manifest budget');
  copy.writeFile(manifestFile, prepared);
  const change = (await native('change-id')).data.changeId;
  const imported = await native('reference-import', { revision: change, manifestFile });
  assert(imported.data, imported.error);
  const receipt = imported.data;
  assert.deepEqual(Object.keys(receipt.pages), expected);
  assert.equal(new Set(receipt.draftIds).size, 36);
  const verification = await copy.run({ code: cms + String.raw`
    $receipt = get_option('_bagged_reference_import')['receipt'];
    $ids = array_values((array) $receipt['pages']);
    $catalog = get_post(${receipt.pages[importedRoute(collections[0])]});
    $marker = get_post(${receipt.pages[importedRoute(products[19])]});
    $home = get_post(${receipt.pages[importedRoute('/')]});
    $structure = [];
    foreach (parse_blocks($home->post_content) as $layout) {
        $name = $layout['blockName'];
        if ($name === 'core/columns') $structure['split'] = array_map(
            static fn ($column) => array_column($column['innerBlocks'], 'blockName'), $layout['innerBlocks']);
        if (($layout['attrs']['className'] ?? '') === 'bagged-reference-card-grid') $structure['grid'] = array_map(
            static fn ($card) => array_column($card['innerBlocks'], 'blockName'), $layout['innerBlocks']);
        if ($name === 'core/gallery') $structure['gallery'] = array_column($layout['innerBlocks'], 'blockName');
    }
    $menus = (array) $receipt['menus'];
    $header = wp_get_nav_menu_items($menus['header']);
    $footer = wp_get_nav_menu_items($menus['footer']);
    echo wp_json_encode(['drafts'=>array_map('get_post_status', $ids), 'published'=>count(get_posts(['post_type'=>'page', 'post_status'=>'publish'])),
      'catalog'=>$catalog->post_content, 'tail'=>$marker->post_content, 'structure'=>$structure, 'home'=>$home->post_content,
      'header'=>array_column($header, 'title'), 'footer'=>array_column($footer, 'title')]);
  ` });
  assert.equal(verification.exitCode, 0, verification.text);
  assert.deepEqual(verification.json.drafts, Array(36).fill('draft'));
  assert.equal(verification.json.published, 0);
  assert.equal((verification.json.catalog.match(/Suggested dimensions/g) ?? []).length, 9);
  assert.match(verification.json.catalog, /108\.00 EGP/);
  assert.doesNotMatch(verification.json.catalog, /LE 108|Sold out/i);
  assert.match(verification.json.tail, /Studio 20/);
  assert.deepEqual(verification.json.structure, {
    split: [['core/image'], ['core/post-title', 'core/paragraph', 'core/buttons']],
    grid: [['core/image', 'core/heading', 'core/paragraph'], ['core/image', 'core/heading', 'core/paragraph']],
    gallery: ['core/image', 'core/image'],
  });
  assert.match(verification.json.home, /Café hero[\s\S]+<!-- wp:post-title [\s\S]+Early mornings[\s\S]+Late afternoons[\s\S]+Counter[\s\S]+Seating/);
  assert.deepEqual(verification.json.header, ['Home', 'Shop', 'winter', 'spring', 'summer', 'autumn', 'story', 'Browse catalog']);
  assert.deepEqual(verification.json.footer, ['contact', 'hours']);
  t.diagnostic(`Opened ${receipt.draftIds.length} draft IDs; staged manifest was ${Buffer.byteLength(prepared)} bytes.`);
});
