import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { createNodeFsMountHandler, loadNodeRuntime } from '@php-wasm/node';
import { defineWpConfigConsts, importWordPressFiles } from '@wp-playground/blueprints';
import { bootWordPressAndRequestHandler } from '@wp-playground/wordpress';
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js';
import { parse } from 'parse5';
import { exportWordPressContent, nativeScreen, restoreWordPressDatabase } from '../playground/workspace.mjs';
import { createAssistant } from './assistant.mjs';

const root = resolve('.local/site');
const results = await mkdtemp(resolve('.local/editor-regression-'));
const receipt = JSON.parse(await readFile('dist/release.json', 'utf8'));
const release = join('dist', 'portfolio-demo', 'releases', receipt.release);
const packages = await Promise.all(['food-site.zip', 'food-site-core.zip', 'elementor.zip', 'bakery-fixtures.zip']
  .map(async name => [name, await readFile(join(release, name))]));
const sqlite = await readFile('node_modules/@wp-playground/cli/sqlite-database-integration.zip');
const mutationScript = await readFile(new URL('./editor-regression.php', import.meta.url));
const guide = await readFile('playground/index.html', 'utf8');
const common = ['settings', 'media', 'branding', 'new-page', 'native-autosave', 'restaurant-kit', 'seasonal-templates',
  'pages', 'specials', 'design', 'navigation', 'reading', 'remove-logo'];
const cases = { bakery: [...common.slice(0, -1), 'home', 'menu', 'about', 'visit', common.at(-1)], scratch: common };
const encoder = new TextEncoder();
const cms = "<?php require '/wordpress/wp-load.php'; wp_set_current_user(1); ";
const databasePath = /^wp-content\/database\/(?:[^/]+\/)*[^/]+\.sqlite$/i;

function descendants(node, predicate) {
  return [...(predicate(node) ? [node] : []), ...(node.childNodes ?? []).flatMap(child => descendants(child, predicate))];
}
const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
const hasClass = (node, value) => attr(node, 'class')?.split(/\s+/).includes(value);
const text = node => node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(text).join('');

async function boot(starter) {
  const directory = join(results, starter);
  const site = join(directory, 'site');
  await mkdir(site, { recursive: true });
  const entries = await readdir(root);
  for (const name of entries) {
    if (['wp-admin', 'wp-includes', 'index.php'].includes(name) || (/^wp-.*\.php$/.test(name) && name !== 'wp-config.php')) {
      await cp(join(root, name), join(site, name), { recursive: true });
    }
  }
  const origin = `https://${starter}.bagged-qa.example`;
  const runtime = await bootWordPressAndRequestHandler({
    siteUrl: origin, phpVersion: '8.3', maxPhpInstances: 1, cookieStore: false,
    createPhpRuntime: () => loadNodeRuntime('8.3', { emscriptenOptions: { processId: 1 } }),
    wordpressInstallMode: 'install-from-existing-files',
    hooks: { beforeWordPressFiles: async php => {
      php.mkdir('/wordpress');
      await php.mount('/wordpress', createNodeFsMountHandler(site));
    } },
    sqliteIntegrationPluginZip: new File([sqlite], 'sqlite-database-integration.zip'),
  });
  const php = await runtime.getPrimaryPhp();
  await defineWpConfigConsts(php, { step: 'defineWpConfigConsts', consts: { BAGGED_WORKSPACE_ORIGIN: 'https://bagged-qa.example' } });
  const run = async options => {
    const result = await php.run(options);
    assert.equal(result.exitCode, 0, result.errors);
    return result;
  };
  async function unpack(archives) {
    for (const [name, data] of archives) php.writeFile('/tmp/' + name, data);
    const paths = { 'food-site.zip': '/wordpress/wp-content/themes', 'food-site-core.zip': '/wordpress/wp-content/plugins',
      'elementor.zip': '/wordpress/wp-content/plugins', 'bakery-fixtures.zip': '/' };
    for (const [name] of archives) {
      php.mkdir(paths[name]);
      await run({ code: `<?php $zip = new ZipArchive(); if ($zip->open('/tmp/${name}') !== true || !$zip->extractTo('${paths[name]}')) throw new Exception('Could not unpack ${name}'); $zip->close();` });
    }
  }
  await unpack(packages);
  await run({ code: cms + `require_once ABSPATH . 'wp-admin/includes/plugin.php'; switch_theme('food-site');
    foreach (['food-site-core/food-site-core.php', 'elementor/elementor.php'] as $plugin) {
      $activation = activate_plugin($plugin); if (is_wp_error($activation)) throw new Exception($activation->get_error_message());
    }` });
  await run({ code: `<?php require '/bagged-layouts/${starter === 'bakery' ? 'seed-site.php' : 'seed-scratch.php'}';` });
  const auth = await run({ code: cms + `
    $until = time() + HOUR_IN_SECONDS;
    $token = WP_Session_Tokens::get_instance(1)->create($until);
    echo SECURE_AUTH_COOKIE . '=' . wp_generate_auth_cookie(1, $until, 'secure_auth', $token)
      . '; ' . LOGGED_IN_COOKIE . '=' . wp_generate_auth_cookie(1, $until, 'logged_in', $token);` });
  php.writeFile('/tmp/editor-regression.php', mutationScript);
  const call = (scriptPath, payload) => run({ scriptPath, method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: encoder.encode(JSON.stringify(payload)) });
  const bridge = (action, target) => call('/bagged-layouts/workspace.php', { action, target });
  async function state(action = 'state', target) {
    const output = (await bridge(action, target)).json;
    assert(output.data, `${starter}/${action}: ${output.error}`);
    return output.data;
  }
  const fingerprint = async () => (await state('change-id')).changeId;
  const archive = async () => {
    const output = await bridge('checkpoint');
    assert.equal(output.httpStatusCode, 200);
    assert.match(output.headers['content-type'][0], /zip/);
    return new Uint8Array(output.bytes);
  };
  function request(path, options = {}, authenticated = false) {
    const url = new URL(path, origin);
    assert.equal(url.origin, origin);
    return runtime.request({ ...options, url: url.pathname + url.search,
      headers: { ...options.headers, ...(authenticated ? { Cookie: auth.text } : {}) } });
  }
  async function preview(path, key, authenticated = false) {
    const url = new URL(path, origin);
    for (let redirect = 0; redirect < 3; redirect++) {
      const response = await request(url, { method: 'GET' }, authenticated);
      if (response.httpStatusCode === 200) {
        if (key) {
          const target = join(directory, 'previews', key + '.html');
          await mkdir(dirname(target), { recursive: true });
          await writeFile(target, response.text);
        }
        return response.text;
      }
      const location = response.headers.location?.[0];
      assert(location && response.httpStatusCode >= 300 && response.httpStatusCode < 400, `${key}: HTTP ${response.httpStatusCode}`);
      url.href = new URL(location, url).href;
    }
    throw new Error(`Too many preview redirects for ${key}`);
  }
  return { php, archive, fingerprint, state, request, preview, bridge, unpack,
    mutate: async key => (await call('/tmp/editor-regression.php', { key })).json };
}

async function verifySeasonalTemplates(session, site) {
  const screen = nativeScreen(site, 'seasonal-templates');
  const chooser = parse(await session.preview(screen, 'seasonal-chooser', true));
  const form = descendants(chooser, node => node.tagName === 'form' &&
    descendants(node, field => attr(field, 'name') === 'food_site_setup_nonce').length === 1)[0];
  assert(form, 'The seasonal chooser must render the WordPress starter form');
  const inputs = descendants(form, node => node.tagName === 'input');
  const choices = inputs.filter(input => attr(input, 'name') === 'restaurant_pages[]').map(input => attr(input, 'value'));
  for (const key of ['spring-collection', 'summer-specials', 'fall-collection', 'winter-new-year', 'halloween', 'christmas']) {
    assert(choices.includes(key), `The seasonal chooser must offer ${key}`);
  }
  assert(!choices.includes('catering'));
  const body = new URLSearchParams(inputs.filter(input => attr(input, 'type') === 'hidden')
    .map(input => [attr(input, 'name'), attr(input, 'value')]));
  body.set('prepare_mode', 'selected');
  for (const key of ['fall-collection', 'halloween', 'catering']) body.append('restaurant_pages[]', key);
  const submit = () => session.request(attr(form, 'action'), { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: encoder.encode(body.toString()) }, true);
  const response = await submit();
  assert.equal(response.httpStatusCode, 303);
  const result = response.headers.location[0];
  assert.equal(new URL(result).searchParams.get('section'), 'seasonal');
  const completed = await session.preview(result, 'seasonal-drafts-created', true);
  assert.match(completed, /Pages added to your demo: 2\./);
  assert.match(completed, /Edit existing Fall collection page/);
  assert.match(completed, /Edit existing Halloween special page/);
  const duplicate = await submit();
  assert.equal(duplicate.httpStatusCode, 303);
  assert.equal(new URL(duplicate.headers.location[0]).searchParams.get('existing'), '2');
  const { previewPages } = await session.state();
  for (const [label, heading, evidence] of [
    ['Fall collection', 'A taste of the fall harvest', 'seasonal-fall-preview'],
    ['Halloween special', 'Something wickedly delicious', 'seasonal-halloween-preview'],
  ]) {
    const page = previewPages.find(item => item.label === label);
    assert(page && !page.draft, `${label} must appear among published pages in the private workspace`);
    const rendered = await session.preview(page.path, evidence);
    assert(rendered.includes(heading), `${label} did not render its campaign content`);
    if (site.starter === 'bakery') {
      assert.match(rendered, /class="site-width bakery-campaign-page"/);
      assert.match(rendered, /wp-image-\d+/);
      assert.doesNotMatch(rendered, /Add a featured dish or offer/);
    } else {
      assert.match(rendered, /Add a featured dish or offer/);
      assert.doesNotMatch(rendered, /bakery-campaign-page/);
    }
  }
  return { path: '/', published: 'Fall collection' };
}

async function saveCheckpoint(session, directory, key, changeId, attachment) {
  const bytes = await session.archive();
  const file = `${key}.zip`;
  await writeFile(join(directory, file), bytes);
  const database = await readZip(bytes, async entries => {
    const entry = entries.find(item => databasePath.test(item.filename));
    assert(entry?.uncompressedSize, `${key} has no SQLite checkpoint`);
    assert(!entries.some(item => item.filename === `${entry.filename}-wal`), 'Unexpected uncheckpointed SQLite journal');
    if (attachment) assert(entries.some(item => /uploads\/.*regression-logo\.jpg$/.test(item.filename)));
    return { path: '/wordpress/' + entry.filename, bytes: await entry.getData(new Uint8ArrayWriter()) };
  });
  return { key, changeId, file, database };
}

async function restoreDatabase(session, checkpoint) {
  session.php.writeFile(checkpoint.database.path, checkpoint.database.bytes);
  assert.equal(await session.fingerprint(), checkpoint.changeId, `Unexpected WordPress state after restoring ${checkpoint.key}`);
}

function restoreInOpenRuntime(session, from, checkpoint, view) {
  const client = {
    run: options => session.php.run(options),
    writeFile: async (path, bytes) => session.php.writeFile(path, bytes),
    unlink: async path => session.php.unlink(path),
  };
  return restoreWordPressDatabase(client, from, checkpoint, new AbortController().signal, view);
}

const inspectQuery = 'bagged_inspect=0123456789abcdef0123456789abcdef&bagged_parent=http%3A%2F%2Flocalhost%3A46235';

async function verifyMediaPromotions(session, starter) {
  const library = await session.preview('/wp-admin/upload.php', null, true);
  const addMedia = await session.preview('/wp-admin/media-new.php', null, true);
  assert.match(library, /id="wp-media-grid"/, `${starter}: the native library must render`);
  assert.match(addMedia, /id="plupload-upload-ui"/, `${starter}: the native upload controls must render`);
  for (const html of [library, addMedia]) {
    assert.doesNotMatch(html, /plugin_image_optimization|Speed up your website with Image Optimization|(?:ai-media-library|media-hints)(?:\.min)?\.js/);
  }
  console.log(`${starter}: native media screens render without the Elementor media promotions`);
}

async function verifyInspect(session, starter, site) {
  const read = async path => parse(await session.preview(`${path}${path.includes('?') ? '&' : '?'}${inspectQuery}`, null, true));
  const targets = dom => descendants(dom, node => attr(node, 'data-bagged-target'))
    .map(node => JSON.parse(attr(node, 'data-bagged-target')));
  async function route(target, screen, focus, params = {}, load = false) {
    assert(target, `${starter}/inspect: expected target for ${screen}/${focus}`);
    const response = await session.state('inspect', target);
    const editor = new URL(response.screen, 'https://verify.invalid');
    assert.equal(editor.pathname, `/wp-admin/${screen}`);
    assert.equal(editor.searchParams.get('bagged_focus'), focus);
    for (const [key, value] of Object.entries(params)) assert.equal(editor.searchParams.get(key), String(value));
    if (load) {
      const html = await session.preview(response.screen, null, true);
      assert.match(html, /inspect-admin\.js/, `${starter}/${focus} did not load the WordPress highlight script`);
    }
  }
  const storefront = await read('/');
  const main = targets(storefront);
  const find = (kind, field) => main.find(target => target.kind === kind && (!field || target.field === field));
  await route(find('identity', 'title'), 'customize.php', 'title', { 'autofocus[control]': 'blogname' }, true);
  if (starter === 'scratch') {
    assert(!find('identity', 'tagline'), 'The empty starter has no storefront tagline to inspect');
    await route(find('settings', 'homepage'), 'options-reading.php', 'homepage', {}, true);
    await route(find('new-page'), 'post-new.php', 'title', { post_type: 'page' }, true);
  } else {
    await route(find('identity', 'tagline'), 'customize.php', 'tagline', { 'autofocus[control]': 'blogdescription' });
    const navigation = main.find(target => target.kind === 'navigation' && target.id);
    assert(navigation, 'No rendered primary menu item is inspectable');
    await route(navigation, 'nav-menus.php', 'navigation', { bagged_menu_item: navigation.id }, true);
    const about = await read('/about/');
    for (const field of ['content', 'image', 'button']) {
      const target = targets(about).find(candidate => candidate.field === field && candidate.block);
      assert(target, `Missing About ${field} block`);
      await route(target, 'post.php', 'block', { post: site.pages.about.id, action: 'edit', bagged_block: target.block }, field === 'content');
    }
    const menu = await read('/menu/');
    for (const [dom, name, field, id] of [[storefront, 'elementor-widget-heading', 'title', site.pages.home.id],
      [storefront, 'bagged-photo', 'image', site.pages.home.id], [menu, 'bagged-price', 'price', site.pages.menu.id]]) {
      const widget = descendants(dom, node => hasClass(node, name) && attr(node, 'data-id'))[0];
      assert(widget, `Missing rendered Elementor ${field} widget`);
      const token = attr(widget, 'data-id');
      await route({ kind: 'post', id, field, widget: token }, 'post.php', field,
        { post: id, action: 'elementor', bagged_widget: token }, field === 'price');
    }
  }
  for (const [field, control] of [['layout', 'layout'], ['palette', 'palette'], ['fonts', 'type'], ['header', 'header']]) {
    await route({ kind: 'design', field }, 'customize.php', field, { 'autofocus[control]': `bagged_storefront_design[${control}]` });
  }
  const plain = parse(await session.preview('/'));
  assert.equal(targets(plain).length, 0, `${starter} marked up inspect targets for an anonymous customer`);
  console.log(`${starter}: Inspect targets, editor routes and highlight assets passed`);
}

async function readZip(bytes, check) {
  const zip = new ZipReader(new Uint8ArrayReader(bytes));
  try { return await check(await zip.getEntries()); }
  finally { await zip.close(); }
}

function assertBrand(html, expectedLogo) {
  const dom = parse(html);
  for (const tag of ['header', 'footer']) {
    const section = descendants(dom, node => node.tagName === tag && hasClass(node, `site-${tag}`))[0];
    assert(section, `Missing site ${tag}`);
    assert.equal(descendants(section, node => hasClass(node, 'custom-logo')).length, Number(expectedLogo));
    const label = descendants(section, node => hasClass(node, 'site-label'))[0];
    assert(label && text(label).includes('Juniper Kitchen QA'), `${tag} lost the site name`);
  }
}

async function verifyAssistant(session, starter) {
  const service = createAssistant({ local: true, env: { AI_PROVIDER: 'fixture' } });
  const { token } = service.grant().access;
  const catalog = await session.state('assistant-fields');
  const before = await session.fingerprint();
  const plan = message => service.plan({ token, message, history: [], choices: catalog.choices,
    fields: catalog.fields.map(({ id, label, type, current, options }) => ({ id, label, type, current, options })) });
  const guide = await plan(starter === 'bakery' ? 'Show me where to edit opening hours.' : 'Where can I change the site logo?');
  assert.equal(guide.status, 200);
  const target = catalog.fields.find(field => field.id === guide.guides[0]);
  if (starter === 'bakery') {
    assert.match(target?.label ?? '', /Visit page.*opening hours/i);
    assert.match(target.screen, /action=elementor/);
  } else {
    assert.equal(target?.id, 'site.logo');
  }
  assert.equal(guide.edits.length, 0);
  const proposal = await plan('Rename my business to Cedar Kitchen.');
  assert.equal(proposal.status, 200);
  assert(proposal.edits.some(edit => edit.id === 'site.title'));
  assert.equal(await session.fingerprint(), before);
  const applied = await session.state('assistant-apply', { revision: catalog.revision, edits: proposal.edits });
  assert(applied.saved.includes('site.title'));
  assert((await session.preview('/', 'assistant-edit')).includes('Cedar Kitchen'));
  const launch = await service.plan({ token, message: 'Run a launch check.', review: ['1 published pages inspected.'] });
  assert.equal(launch.status, 200);
  assert.deepEqual([launch.edits, launch.guides], [[], []]);
}

async function verifyAssistantCatalog(starter) {
  const session = await boot(starter);
  const native = async code => {
    const result = await session.php.run({ code: cms + code });
    assert.equal(result.exitCode, 0, result.errors);
    return result.json;
  };
  try {
    const seed = await native(String.raw`
      $older = ['post_date' => '2024-02-01 12:00:00', 'post_date_gmt' => '2024-02-01 12:00:00'];
      $image = static function ($name, $width, $height) use ($older) {
        ob_start();
        imagepng(imagecreatetruecolor($width, $height));
        $upload = wp_upload_bits(sanitize_title($name) . '.png', null, ob_get_clean());
        if ($upload['error']) throw new RuntimeException($upload['error']);
        $id = wp_insert_attachment($older + ['post_title' => $name, 'post_mime_type' => 'image/png', 'post_status' => 'inherit'], $upload['file']);
        wp_update_attachment_metadata($id, compact('width', 'height'));
        return $id;
      };
      $icon = $image('Lemon mosaic canary', 512, 512);
      $rectangle = $image('Long bakery sign', 640, 350);
      $page = wp_insert_post($older + ['post_title' => 'Lemon launch canary', 'post_content' => 'The older storefront page',
        'post_type' => 'page', 'post_status' => 'publish']);
      $draft = wp_insert_post($older + ['post_title' => 'Unpublished canary', 'post_type' => 'page', 'post_status' => 'draft']);
      $widget = wp_insert_post($older + ['post_title' => 'Zulu Terrace', 'post_type' => 'page', 'post_status' => 'publish']);
      update_post_meta($widget, '_elementor_template_type', 'wp-page');
      $document = \Elementor\Plugin::$instance->documents->get($widget, false);
      $document->set_is_built_with_elementor(true);
      if (!$document->save(['elements' => [[
        'id' => 'da348bf', 'elType' => 'container', 'settings' => ['content_width' => 'full'], 'elements' => [[
          'id' => 'fa371db', 'elType' => 'widget', 'widgetType' => 'heading', 'settings' => ['title' => 'Blue fig brunch'], 'elements' => [],
        ]],
      ]]])) throw new RuntimeException('Could not seed native Elementor fixture');
      $trashed = wp_insert_post($older + ['post_title' => 'Zulu supper archive', 'post_type' => 'page', 'post_status' => 'trash']);
      for ($index = 0; $index < 125; $index++) {
        wp_insert_post(['post_title' => "Later storefront $index", 'post_type' => 'page', 'post_status' => 'publish']);
        wp_insert_post(['post_title' => "Earlier trash $index", 'post_type' => 'page', 'post_status' => 'trash']);
        if ($index < 49) wp_insert_attachment(['post_title' => "Later photo $index", 'post_mime_type' => 'image/png', 'post_status' => 'inherit']);
      }
      echo wp_json_encode(compact('icon', 'rectangle', 'page', 'draft', 'widget', 'trashed'));
    `);
    const contains = (catalog, group, id) => catalog.choices[group].some(choice => choice.value === String(id));
    const before = await session.state('assistant-fields');
    assert(!contains(before, 'media', seed.icon));
    assert(!contains(before, 'pages', seed.page));
    const image = await session.state('assistant-fields', { query: 'Set the site icon to "Lemon mosaic canary".' });
    assert(contains(image, 'icons', seed.icon));
    const other = await session.state('assistant-fields', { query: 'Use Long bakery sign as my site icon.' });
    assert(contains(other, 'media', seed.rectangle));
    assert(!contains(other, 'icons', seed.rectangle));
    const query = 'Set "Lemon launch canary" as my homepage.';
    const page = await session.state('assistant-fields', { query });
    assert(contains(page, 'pages', seed.page));
    assert(!contains(page, 'pages', seed.draft));
    assert(page.choices.pages.length <= 60 && page.fields.length <= 235);
    const apply = async (id, value, revision) => (await session.bridge('assistant-apply', {
      revision, edits: [{ id, value: String(value) }],
    })).json;
    assert((await apply('site.icon', seed.rectangle, other.revision)).error);
    assert((await apply('site.homepage', seed.draft, page.revision)).error);
    assert.equal(await session.fingerprint(), before.revision);
    const iconApplied = await apply('site.icon', seed.icon, image.revision);
    assert.deepEqual(iconApplied.data?.saved, ['site.icon'], iconApplied.error);
    assert.match((await apply('site.homepage', seed.page, page.revision)).error, /newer changes/);
    const reviewedAgain = await session.state('assistant-fields', { query });
    const pageApplied = await apply('site.homepage', seed.page, reviewedAgain.revision);
    assert.deepEqual(pageApplied.data?.saved, ['site.homepage'], pageApplied.error);
    assert.deepEqual(await native("echo wp_json_encode([(int) get_option('site_icon'), (int) get_option('page_on_front')]);"), [seed.icon, seed.page]);
    assert.match(await session.preview('/', 'older-homepage'), /The older storefront page/);

    const findField = (catalog, id) => catalog.fields.find(field => field.id === id);
    const olderField = `post.${seed.page}.body`;
    const widgetField = `widget.${seed.widget}.fa371db.title`;
    const restoreField = `post.${seed.trashed}.restore`;
    assert(!findField(before, olderField) && !findField(before, widgetField) && !findField(before, restoreField));
    const namedPage = await session.state('assistant-fields', { query: 'Edit the body text on the Lemon launch canary page.' });
    assert.match(findField(namedPage, olderField)?.current ?? '', /The older storefront page/);
    const updatedPage = await apply(olderField, 'Updated late storefront copy', namedPage.revision);
    assert.deepEqual(updatedPage.data?.saved, [olderField], updatedPage.error);
    assert.match(await session.preview('/', 'older-homepage-edited'), /Updated late storefront copy/);

    const namedWidget = await session.state('assistant-fields', { query: 'Change the Blue fig brunch heading on “Zulu Terrace”.' });
    assert.match(findField(namedWidget, widgetField)?.screen ?? '', /action=elementor/);
    const updatedWidget = await apply(widgetField, 'Weekend fig brunch', namedWidget.revision);
    assert.deepEqual(updatedWidget.data?.saved, [widgetField], updatedWidget.error);
    const widgetUrl = await native(`echo wp_json_encode(get_permalink(${seed.widget}));`);
    assert.match(await session.preview(widgetUrl, 'older-elementor-edited'), /Weekend fig brunch/);

    const namedTrash = await session.state('assistant-fields', { query: 'Restore “Zulu supper archive” from Trash.' });
    assert.match(findField(namedTrash, restoreField)?.screen ?? '', /post_status=trash/);
    const restored = await apply(restoreField, 'restore', namedTrash.revision);
    assert.deepEqual(restored.data?.saved, [restoreField], restored.error);
    assert.equal(await native(`echo wp_json_encode(get_post_status(${seed.trashed}));`), 'draft');
    assert.match(await session.preview('/', 'older-homepage-after-restore'), /Updated late storefront copy/);

    const hierarchy = await native(`
      $insert = static function ($title, $content = '') {
        return wp_insert_post(['post_type' => 'page', 'post_title' => $title, 'post_content' => $content, 'post_status' => 'publish']);
      };
      $parent = $insert('Zulu group parent');
      $child = $insert('Zulu group child', 'A published child page');
      $manual = $insert('Manual child');
      $draft = wp_insert_post(['post_type' => 'page', 'post_title' => 'Zulu draft candidate', 'post_status' => 'draft']);
      $request = new WP_REST_Request('POST', '/wp/v2/pages/' . $manual);
      $request->set_param('parent', $parent);
      $request->set_param('menu_order', -7);
      $response = rest_do_request($request);
      echo wp_json_encode([$parent, $child, $draft, $response->get_status(), get_post_field('post_parent', $manual),
        get_post_field('menu_order', $manual)]);
    `);
    const [parentId, childId, draftId, manualStatus, manualParent, manualOrder] = hierarchy;
    assert.deepEqual([manualStatus, Number(manualParent), Number(manualOrder)], [200, parentId, -7]);
    const parentField = `post.${childId}.parent`;
    const orderField = `post.${childId}.order`;
    const pageLayout = () => session.state('assistant-fields', { query: 'Put “Zulu group child” under the “Zulu group parent” page and set the page order.' });
    const layout = await pageLayout();
    assert(layout.choices.pageparents?.some(choice => choice.value === String(parentId)));
    assert.match(findField(layout, parentField)?.screen ?? '', /post\.php.*bagged_focus=parent/);
    const orderScreen = findField(layout, orderField)?.screen ?? '';
    assert.match(orderScreen, new RegExp(`edit\\.php.*bagged_focus=page-order.*bagged_post=${childId}`));
    const orderUi = await session.preview(orderScreen, 'page-order-native', true);
    assert.match(orderUi, /inline-edit-menu-order-input/);
    const layoutApply = async (items, revision = layout.revision) => (await session.bridge('assistant-apply', {
      revision, edits: items.map(([id, value]) => ({ id, value: String(value) })),
    })).json;
    assert((await layoutApply([[parentField, draftId]])).error);
    assert((await layoutApply([[parentField, childId]])).error);
    assert((await layoutApply([[orderField, '2147483648']])).error);
    assert.match((await layoutApply([[parentField, parentId], [`post.${parentId}.parent`, childId]])).error, /cycle/i);
    assert.equal(await session.fingerprint(), layout.revision);
    const laidOut = await layoutApply([[parentField, parentId], [orderField, -7]]);
    assert.deepEqual(laidOut.data?.saved, [parentField, orderField], laidOut.error);
    const readLayout = async () => native(`echo wp_json_encode([(int) get_post_field('post_parent', ${childId}),
      (int) get_post_field('menu_order', ${childId}), get_permalink(${childId})]);`);
    const [savedParent, savedOrder, url] = await readLayout();
    assert.deepEqual([savedParent, savedOrder], [parentId, -7]);
    assert.match(url, /zulu-group-parent\/zulu-group-child/);
    assert.match(await session.preview(url, 'nested-page'), /A published child page/);
    const nestedRevision = await session.fingerprint();
    const nestedArchive = new Blob([await session.archive()]);
    assert.match((await layoutApply([[parentField, 0]])).error, /newer changes/);
    assert.deepEqual((await layoutApply([[parentField, 0]], (await pageLayout()).revision)).data?.saved, [parentField]);
    assert.equal((await readLayout())[0], 0);
    assert.equal((await readLayout())[1], -7);
    const undo = await restoreInOpenRuntime(session, await session.fingerprint(), {
      archive: nestedArchive, changeId: nestedRevision,
    }, { reopenPost: childId });
    assert.equal(undo.restored, true);
    assert.deepEqual(await readLayout(), [parentId, -7, url]);
    assert.match(await session.preview('/', 'homepage-after-page-hierarchy-undo'), /Updated late storefront copy/);
    await verifyAssistantHeadingLevel(session, native);
    await verifyAssistantButtonLinks(session, native);
    await verifyAssistantImageCaptions(session, native);
    await verifyAssistantImageLinks(session, native);
    await verifyAssistantElementorCaptions(session, native);
    await verifyAssistantElementorTypography(session, native);
    console.log(starter + ': late media, homepage, page/Elementor content, Trash, page hierarchy, Gutenberg Heading levels and Elementor captions passed');
  } finally {
    session.php.exit();
  }
}

async function verifyAssistantHeadingLevel(session, native) {
  const [post, url, initial] = await native(String.raw`
    $content = '<!-- wp:heading {"anchor":"brunch-title","className":"brunch"} -->
      <h2 class="wp-block-heading brunch" id="brunch-title">Fresh <em>Sunday</em> <a href="/menu/">brunch</a></h2>
    <!-- /wp:heading -->

    <!-- wp:heading {"level":3,"levelOptions":[3,4]} -->
      <h3 class="wp-block-heading">Limited heading</h3>
    <!-- /wp:heading -->

    <!-- wp:heading {"metadata":{"bindings":{"content":{"source":"core/post-meta","args":{"key":"headline"}}}}} -->
      <h2 class="wp-block-heading">Bound headline</h2>
    <!-- /wp:heading -->

    <!-- wp:paragraph --><p>Nearby paragraph</p><!-- /wp:paragraph -->';
    $post = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Gutenberg Brunch', 'post_content' => $content]));
    echo wp_json_encode([$post, get_permalink($post), get_post_field('post_content', $post)]);
  `);
  const review = () => session.state('assistant-fields', { query: 'Change the fresh Sunday brunch heading level on “Gutenberg Brunch” to H4.' });
  const start = await review();
  const headings = start.fields.filter(field => field.id.startsWith(`block.${post}.`) && field.id.endsWith('.level'));
  assert.deepEqual(headings.map(field => field.current), ['H2', 'H3']);
  assert.match(headings[0].label, /Fresh Sunday brunch/);
  assert.match(headings[0].screen, /bagged_focus=block&bagged_block=0&bagged_control=heading-level$/);
  assert.match(headings[1].label, /\(H3, H4\)/);
  const apply = async (field, value, revision) => (await session.bridge('assistant-apply', {
    revision, edits: [{ id: field.id, value }],
  })).json;
  assert((await apply(headings[1], 'H6', start.revision)).error);
  assert((await apply(headings[0], 'H7', start.revision)).error);
  assert.equal(await session.fingerprint(), start.revision);
  const saved = await apply(headings[0], 'H4', start.revision);
  assert.deepEqual(saved.data?.saved, [headings[0].id], saved.error);
  assert.match((await apply(headings[0], 'H5', start.revision)).error, /newer changes/);
  const content = () => native(`echo wp_json_encode(get_post_field('post_content', ${post}));`);
  const heading = /<h4 class="wp-block-heading brunch" id="brunch-title">Fresh <em>Sunday<\/em> <a href="\/menu\/">brunch<\/a><\/h4>/;
  const edited = await content();
  assert.match(edited, /<!-- wp:heading [^\n]*"level":4/);
  assert.match(edited, heading);
  assert.equal(edited.slice(edited.indexOf('<!-- /wp:heading -->')), initial.slice(initial.indexOf('<!-- /wp:heading -->')));
  assert.match(await session.preview(url, 'gutenberg-heading-level'), heading);
  const revert = await apply(headings[0], 'H2', (await review()).revision);
  assert.deepEqual(revert.data?.saved, [headings[0].id], revert.error);
  assert.equal(await content(), initial);
}

async function verifyAssistantButtonLinks(session, native) {
  const [post, url] = await native(String.raw`
    $content = '<!-- wp:buttons --><div class="wp-block-buttons">
      <!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="/menu/" rel="external sponsored nofollowed"><strong>See the cafe menu</strong></a></div><!-- /wp:button -->
      <!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button">Unlinked button</a></div><!-- /wp:button -->
      <!-- wp:button {"tagName":"button"} --><div class="wp-block-button"><button type="button" class="wp-block-button__link wp-element-button">HTML button</button></div><!-- /wp:button -->
    </div><!-- /wp:buttons -->';
    $post = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Button Link Canary', 'post_content' => $content]));
    echo wp_json_encode([$post, get_permalink($post)]);
  `);
  const review = () => session.state('assistant-fields', { query: 'On Button Link Canary, open the See the cafe menu button in a new tab and mark it nofollow' });
  const initial = await review();
  const links = initial.fields.filter(field => field.id.startsWith(`block.${post}.`) && /\.link-(new-tab|nofollow)$/.test(field.id));
  assert.deepEqual(links.map(field => field.current), ['No', 'No']);
  const [newTab, nofollow] = links;
  assert.match(newTab.screen, /bagged_block=0\.0&bagged_control=button-link-new-tab$/);
  assert.match(nofollow.screen, /bagged_block=0\.0&bagged_control=button-link-nofollow$/);
  const edit = async (review, updates) => (await session.bridge('assistant-apply', {
    revision: review.revision, edits: updates.map(([field, value]) => ({ id: field.id, value })),
  })).json;
  assert((await edit(initial, [[newTab, 'open']])).error);
  assert.equal(await session.fingerprint(), initial.revision);
  const saved = await edit(initial, [[newTab, 'Yes'], [nofollow, 'yes']]);
  assert.deepEqual(saved.data?.saved, [newTab.id, nofollow.id], saved.error);
  assert.match((await edit(initial, [[newTab, 'no']])).error, /newer changes/);
  const output = async (key) => {
    const html = parse(await session.preview(url, key));
    return descendants(html, node => node.tagName === 'a' && text(node).trim() === 'See the cafe menu')[0];
  };
  const enabled = await output('gutenberg-button-link-enabled');
  assert.equal(attr(enabled, 'target'), '_blank');
  assert.equal(attr(enabled, 'rel'), 'external sponsored nofollowed noopener nofollow');
  assert.equal(attr(enabled, 'href'), '/menu/');
  assert(descendants(enabled, element => element.tagName === 'strong').length);
  assert.deepEqual((await edit(await review(), [[nofollow, 'no']])).data?.saved, [nofollow.id]);
  const independent = await output('gutenberg-button-existing-tab');
  assert.equal(attr(independent, 'target'), '_blank');
  assert.equal(attr(independent, 'rel'), 'external sponsored nofollowed noopener');
  assert.deepEqual((await edit(await review(), [[newTab, 'no']])).data?.saved, [newTab.id]);
  const disabled = await output('gutenberg-button-link-disabled');
  assert(!attr(disabled, 'target'));
  assert.equal(attr(disabled, 'rel'), 'external sponsored nofollowed');
}

async function verifyAssistantImageCaptions(session, native) {
  const [page, url] = await native(String.raw`
    $content = '<!-- wp:image --><figure class="wp-block-image"><a href="/visit/"><img src="/counter.jpg" alt="Counter bread"/></a></figure><!-- /wp:image -->'
      . '<!-- wp:image --><figure class="wp-block-image"><img src="/oven.jpg" alt="Oven bread"/><figcaption class="wp-element-caption">Fresh <em>loaves</em> from <a href="/menu/">our menu</a></figcaption></figure><!-- /wp:image -->'
      . '<!-- wp:image {"isDecorative":true} --><figure class="wp-block-image"><img src="/flour.jpg" alt="" role="none"/></figure><!-- /wp:image -->'
      . '<!-- wp:image {"metadata":{"bindings":{"caption":{"source":"core/post-meta","args":{"key":"picture_caption"}}}}} --><figure class="wp-block-image"><img src="/window.jpg" alt="Window"/><figcaption class="wp-element-caption"></figcaption></figure><!-- /wp:image -->';
    $page = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Caption Garden Test', 'post_content' => $content]));
    echo wp_json_encode([$page, get_permalink($page)]);
  `);
  const review = () => session.state('assistant-fields', { query: 'Add or edit the image captions for Counter bread and Oven bread on Caption Garden Test' });
  const initial = await review();
  const row = suffix => initial.fields.find(field => field.id === `block.${page}.${suffix}`);
  const plain = row('0.caption');
  const rich = row('1.inline-text-2');
  const captionLink = row('1.inline-url-1');
  const remove = row('1.caption-remove');
  assert.equal(plain.current, '');
  assert.match(plain.screen, /bagged_block=0&bagged_control=image-caption$/);
  assert.equal(rich.current, 'loaves');
  assert.match(remove.screen, /bagged_block=1&bagged_control=image-caption-remove$/);
  assert(!row('2.caption') && !row('3.caption'));
  const apply = async (revision, changes) => (await session.bridge('assistant-apply', {
    revision, edits: changes.map(([field, value]) => ({ id: field.id, value })),
  })).json;
  assert((await apply(initial.revision, [[plain, '<b>markup</b>']])).error);
  assert.match((await apply(initial.revision, [[remove, ''], [rich, 'rolls']])).error, /whether to remove or edit/);
  assert.equal(await session.fingerprint(), initial.revision);
  const changes = [[plain, 'Baked at dawn & served warm.\nAsk at the counter.'], [rich, 'rolls'], [captionLink, '/visit/#bread']];
  const edited = await apply(initial.revision, changes);
  assert.deepEqual(edited.data?.saved, changes.map(([field]) => field.id), edited.error);
  assert.match((await apply(initial.revision, [[plain, 'Stale']])).error, /newer changes/);
  const caption = (article, alt) => {
    const image = descendants(article, node => node.tagName === 'img' && attr(node, 'alt') === alt)[0];
    const figure = image.parentNode.tagName === 'a' ? image.parentNode.parentNode : image.parentNode;
    return [image, descendants(figure, node => node.tagName === 'figcaption')[0]];
  };
  const previewed = parse(await session.preview(url, 'image-captions-added'));
  const [counter, counterCaption] = caption(previewed, 'Counter bread');
  const [, ovenCaption] = caption(previewed, 'Oven bread');
  assert.equal(attr(counter.parentNode, 'href'), '/visit/');
  assert.match(text(counterCaption), /Baked at dawn & served warm\./);
  assert(descendants(counterCaption, node => node.tagName === 'br').length);
  assert.equal(text(descendants(ovenCaption, node => node.tagName === 'em')[0]), 'rolls');
  assert.equal(attr(descendants(ovenCaption, node => node.tagName === 'a')[0], 'href'), '/visit/#bread');
  const result = await apply((await review()).revision, [[plain, ''], [remove, '']]);
  assert.deepEqual(result.data?.saved, [plain.id, remove.id], result.error);
  const cleared = parse(await session.preview(url, 'image-captions-removed'));
  assert(!caption(cleared, 'Counter bread')[1] && !caption(cleared, 'Oven bread')[1]);
}

async function verifyAssistantImageLinks(session, native) {
  const [page, url] = await native(String.raw`
    $content = '<!-- wp:image --><figure class="wp-block-image"><img src="/bread-shelf.jpg" alt="Bakery shelves"/><figcaption class="wp-element-caption">See <a href="/menu/#bread">today’s bread</a>.</figcaption></figure><!-- /wp:image -->'
      . '<!-- wp:image {"linkDestination":"custom","lightbox":{"enabled":true}} --><figure class="wp-block-image"><a class="photo-link" href="/visit/#oven" target="_blank" rel="external nofollow" title="Visit the oven"><img src="/oven-light.jpg" alt="Bakery oven"/></a><figcaption class="wp-element-caption"><em>Open</em> for <a href="/visit/#hours">visits</a>.</figcaption></figure><!-- /wp:image -->'
      . '<!-- wp:image {"isDecorative":true} --><figure class="wp-block-image"><img src="/flour-line.jpg" alt="" role="none"/></figure><!-- /wp:image -->'
      . '<!-- wp:image {"metadata":{"bindings":{"url":{"source":"core/post-meta","args":{"key":"bakery_photo"}}}}} --><figure class="wp-block-image"><img src="/flour-bag.jpg" alt="Bound photo"/></figure><!-- /wp:image -->'
      . '<!-- wp:paragraph --><p>Original opening note.</p><!-- /wp:paragraph -->';
    $page = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Image Link Canary', 'post_content' => $content]), true);
    if (is_wp_error($page)) throw new RuntimeException($page->get_error_message());
    echo wp_json_encode([$page, get_permalink($page)]);
  `);
  const review = () => session.state('assistant-fields', { query: 'Edit the image click-through links for Bakery shelves and Bakery oven on Image Link Canary' });
  const id = (path, field = 'image-link') => `block.${page}.${path}.${field}`;
  const initial = await review();
  const field = (suffix) => initial.fields.find(item => item.id === suffix);
  const add = field(id(0));
  const change = field(id(1));
  const remove = field(id(1, 'image-link-remove'));
  assert.equal(add?.type, 'url');
  assert.equal(add.current, '');
  assert.equal(change?.current, '/visit/#oven');
  assert.equal(remove?.type, 'copy');
  assert(!field(id(0, 'image-link-remove')));
  for (const [target, path, control] of [[add, 0, 'image-link'], [change, 1, 'image-link'], [remove, 1, 'image-link-remove']]) {
    const screen = new URL(target.screen, url);
    assert.equal(screen.searchParams.get('bagged_focus'), 'block');
    assert.equal(screen.searchParams.get('bagged_block'), String(path));
    assert.equal(screen.searchParams.get('bagged_control'), control);
  }

  const apply = async (revision, changes) => (await session.bridge('assistant-apply', {
    revision, edits: changes.map(([id, value]) => ({ id, value })),
  })).json;
  for (const path of [2, 3]) {
    assert(!field(id(path)) && !field(id(path, 'image-link-remove')));
    assert((await apply(initial.revision, [[id(path), '/visit/']])).error);
  }
  for (const unsafe of ['javascript:void(0)', 'data:text/plain,photo']) assert((await apply(initial.revision, [[add.id, unsafe]])).error);
  assert((await apply(initial.revision, [[remove.id, '/menu/']])).error);
  assert.match((await apply(initial.revision, [[change.id, '/menu/'], [remove.id, '']])).error, /whether to change or remove/);
  assert.equal(await session.fingerprint(), initial.revision);

  const readBlocks = () => native(`$blocks = array_values(array_filter(parse_blocks(get_post_field('post_content', ${page})), static fn ($block) => $block['blockName'] !== null));
    echo wp_json_encode($blocks);`);
  const picture = (dom, alt) => {
    const image = descendants(dom, node => node.tagName === 'img' && attr(node, 'alt') === alt)[0];
    assert(image, `Missing picture with alternative text “${alt}”`);
    const link = image.parentNode.tagName === 'a' ? image.parentNode : null;
    const figure = (link ?? image).parentNode;
    const caption = descendants(figure, node => node.tagName === 'figcaption')[0];
    assert(caption, `Missing caption for “${alt}”`);
    return { link, caption, captionLink: descendants(caption, node => node.tagName === 'a')[0] };
  };
  const edits = [[add.id, '/menu/#shelves'], [change.id, '/visit/#new-oven']];
  const saved = await apply(initial.revision, edits);
  assert.deepEqual(saved.data?.saved, edits.map(([id]) => id), saved.error);
  assert.match((await apply(initial.revision, [[change.id, '/visit/#stale']])).error, /newer changes/);
  const linked = await readBlocks();
  assert.equal(linked[0].attrs.linkDestination, 'custom');
  assert.equal(linked[1].attrs.linkDestination, 'custom');
  assert.equal(linked[1].attrs.lightbox.enabled, false);
  const editedAnchor = picture(parse(linked[1].innerHTML), 'Bakery oven').link;
  for (const [name, value] of Object.entries({ class: 'photo-link', target: '_blank', rel: 'external nofollow', title: 'Visit the oven' })) {
    assert.equal(attr(editedAnchor, name), value);
  }
  const edited = parse(await session.preview(url, 'gutenberg-image-links-added'));
  const shelves = picture(edited, 'Bakery shelves');
  const oven = picture(edited, 'Bakery oven');
  assert.equal(attr(shelves.link, 'href'), '/menu/#shelves');
  assert.equal(attr(shelves.captionLink, 'href'), '/menu/#bread');
  assert.equal(attr(oven.link, 'href'), '/visit/#new-oven');
  assert.equal(attr(oven.captionLink, 'href'), '/visit/#hours');

  const savedNote = 'An unrelated opening note saved natively.';
  assert.equal(await native(`$content = str_replace('Original opening note.', '${savedNote}', get_post_field('post_content', ${page}));
    echo wp_json_encode(wp_update_post(wp_slash(['ID' => ${page}, 'post_content' => $content]), true));`), page);
  const beforeRemoval = await review();
  const archive = new Blob([await session.archive()]);
  const removed = await apply(beforeRemoval.revision, [[remove.id, '']]);
  assert.deepEqual(removed.data?.saved, [remove.id], removed.error);
  const cleared = await readBlocks();
  assert.equal(cleared[1].attrs.linkDestination, 'none');
  const noLink = picture(parse(await session.preview(url, 'gutenberg-image-link-removed')), 'Bakery oven');
  assert.equal(noLink.link, null);
  assert.equal(attr(noLink.captionLink, 'href'), '/visit/#hours');
  assert.equal(text(descendants(noLink.caption, node => node.tagName === 'em')[0]), 'Open');
  assert(cleared[4].innerHTML.includes(savedNote));

  const undo = await restoreInOpenRuntime(session, await session.fingerprint(), { archive, changeId: beforeRemoval.revision }, { reopenPost: page });
  assert.equal(undo.restored, true);
  const restored = await readBlocks();
  assert.deepEqual(restored[1], linked[1]);
  assert.equal(restored[4].innerHTML, cleared[4].innerHTML, 'Undo must preserve the unrelated native paragraph edit');
  assert.equal(attr(picture(parse(await session.preview(url, 'gutenberg-image-link-undo')), 'Bakery oven').link, 'href'), '/visit/#new-oven');
}

async function verifyAssistantElementorCaptions(session, native) {
  session.php.mkdir('/wordpress/wp-content/mu-plugins');
  session.php.writeFile('/wordpress/wp-content/mu-plugins/caption-canary.php', String.raw`<?php
    add_action('elementor/dynamic_tags/register', static function ($manager) {
      class Bagged_Caption_Canary_Tag extends \Elementor\Core\DynamicTags\Tag {
        public function get_name() { return 'bagged-caption-fixture'; }
        public function get_title() { return 'Caption fixture'; }
        public function get_group() { return 'base'; }
        public function get_categories() { return ['text']; }
        public function render() { echo 'Dynamic caption sample'; }
      }
      $manager->register(new Bagged_Caption_Canary_Tag());
    });`);
  const { page, url, image } = await native(String.raw`
    $page = wp_insert_post(['post_title' => 'Parlor Caption Canary', 'post_type' => 'page', 'post_status' => 'publish']);
    ob_start();
    imagepng(imagecreatetruecolor(160, 160));
    $uploads = wp_upload_bits('parlor-caption.png', null, ob_get_clean());
    if ($uploads['error']) throw new RuntimeException($uploads['error']);
    $image = wp_insert_attachment(['post_title' => 'Sourdough caption canary', 'post_mime_type' => 'image/png',
      'post_excerpt' => 'Existing picture description', 'post_status' => 'inherit'], $uploads['file']);
    wp_update_attachment_metadata($image, ['width' => 160, 'height' => 160, 'file' => _wp_relative_upload_path($uploads['file'])]);
    update_post_meta($image, '_wp_attachment_image_alt', 'Small sourdough photo');
    update_post_meta($page, '_elementor_template_type', 'wp-page');
    $document = \Elementor\Plugin::$instance->documents->get($page, false);
    $document->set_is_built_with_elementor(true);
    $tag = '[elementor-tag id="fixture" name="bagged-caption-fixture" settings="%7B%7D"]';
    $media = ['image' => ['id' => $image, 'url' => $uploads['url']], 'image_size' => 'full'];
    $widget = ['elType' => 'widget', 'widgetType' => 'image', 'elements' => []];
    $widgets = [
      $widget + ['id' => '1ab1000', 'settings' => $media],
      $widget + ['id' => '1ab2000', 'settings' => $media + ['caption_source' => 'custom', '__dynamic__' => ['caption' => $tag]]],
      $widget + ['id' => '1ab3000', 'settings' => ['image' => ['id' => 0, 'url' => '']]],
    ];
    if (!$document->save(['elements' => [[
      'id' => '1ab4000', 'elType' => 'container', 'settings' => ['content_width' => 'full'], 'elements' => $widgets,
    ]]])) throw new RuntimeException('Could not seed native Elementor caption fixture');
    $url = get_permalink($page);
    echo wp_json_encode(compact('page', 'url', 'image'));
  `);
  const review = () => session.state('assistant-fields', { query: 'Parlor Caption Canary image caption source and custom text' });
  const initial = await review();
  const controlMetadata = await session.php.run({ code: cms.replace('<?php ', "<?php define('WP_ADMIN', true); ") + String.raw`
    $widget = \Elementor\Plugin::$instance->widgets_manager->get_widget_types('image');
    echo wp_json_encode($widget->get_controls('caption_source')['options']);` });
  assert.equal(controlMetadata.exitCode, 0, controlMetadata.errors);
  const mode = `elementor.${page}.1ab1000.caption-source`;
  const custom = `elementor.${page}.1ab1000.custom-caption`;
  const editorControl = (catalog, id) => {
    const field = catalog.fields.find(field => field.id === id);
    const destination = new URL(field.screen, url);
    assert.equal(destination.searchParams.get('bagged_focus'), 'image');
    assert.equal(destination.searchParams.get('bagged_widget'), '1ab1000');
    return destination.searchParams.get('bagged_control');
  };
  const registeredOptions = Object.entries(controlMetadata.json).map(([value, label]) => ({ value, label }));
  assert.deepEqual(initial.choices.imagecaptions, registeredOptions);
  assert.equal(editorControl(initial, mode), 'caption_source');
  assert.equal(editorControl(initial, custom), 'caption_source');
  assert(!initial.fields.some(field => field.id === `elementor.${page}.1ab2000.custom-caption`));
  assert(!initial.fields.some(field => field.id === `elementor.${page}.1ab3000.caption-source`));

  const apply = async (revision, edits) => (await session.bridge('assistant-apply', {
    revision, edits: Object.entries(edits).map(([id, value]) => ({ id, value })),
  })).json;
  assert.match((await apply(initial.revision, { [mode]: 'invalid' })).error, /proposed value/i);
  assert.match((await apply(initial.revision, { [custom]: '<em>Markup</em>' })).error, /proposed value/i);
  assert.match((await apply(initial.revision, { [mode]: 'none', [custom]: 'Conflicting changes' })).error, /Choose a caption source/);
  assert.match((await apply(initial.revision, { [`widget.${page}.1ab1000.image`]: '0', [custom]: 'Missing image' })).error, /Keep the image selected/);
  assert.equal(await session.fingerprint(), initial.revision);
  const preview = async (evidence, expected) => {
    const html = parse(await session.preview(url, evidence));
    const image = descendants(html, node => attr(node, 'data-id') === '1ab1000')[0];
    assert.equal(attr(descendants(image, node => node.tagName === 'img')[0], 'alt'), 'Small sourdough photo');
    assert.deepEqual(descendants(image, node => node.tagName === 'figcaption').map(text), expected);
  };
  await preview('elementor-caption-before', []);
  const attached = await apply(initial.revision, { [mode]: 'attachment' });
  assert.deepEqual(attached.data?.saved, [mode], attached.error);
  await preview('elementor-caption-attachment', ['Existing picture description']);
  assert.match((await apply(initial.revision, { [mode]: 'none' })).error, /newer changes/);
  const caption = 'Baked with oats & honey';
  const written = await apply((await review()).revision, { [custom]: caption });
  assert.deepEqual(written.data?.saved, [custom], written.error);
  const after = await review();
  assert.equal(editorControl(after, custom), 'caption');
  await preview('elementor-caption-custom', [caption]);
  const settings = await native(`$data = \\Elementor\\Plugin::$instance->documents->get(${page})->get_elements_data();
    echo wp_json_encode(array_column($data[0]['elements'], 'settings'));`);
  assert.equal(settings[0].caption_source, 'custom');
  assert.equal(settings[0].caption, caption);
  assert.equal(settings[0].image.id, image);
  assert.equal(settings[0].image_size, 'full');
  assert.match(settings[1].__dynamic__.caption, /bagged-caption-fixture/);
  const cleared = await apply(after.revision, { [mode]: 'none' });
  assert.deepEqual(cleared.data?.saved, [mode], cleared.error);
  await preview('elementor-caption-removed', []);
}

async function verifyAssistantElementorTypography(session, native) {
  const title = 'Orchard Typography Canary';
  const slider = (size, unit = 'px') => ({ size, unit, sizes: [] });
  const pairs = [
    { manual: 'cad1001', assistant: 'cad1002', type: 'heading', settings: { title: 'Orchard heading', header_size: 'h3' }, controls: [
      ['font_size', '31px', slider(31), '43px', slider(43)],
      ['font_weight', '400', '400', '700', '700'],
      ['line_height_tablet', '1.2em', slider(1.2, 'em'), '1.4em', slider(1.4, 'em')],
      ['letter_spacing_mobile', '-0.4px', slider(-0.4), '-1.2px', slider(-1.2)],
    ] },
    { manual: 'cad2001', assistant: 'cad2002', type: 'text-editor', settings: { editor: '<p>Orchard body copy</p>' }, controls: [
      ['font_size_mobile', '16px', slider(16), '19px', slider(19)],
      ['font_weight', '400', '400', '500', '500'],
      ['line_height', '1.5em', slider(1.5, 'em'), '1.65em', slider(1.65, 'em')],
      ['letter_spacing_tablet', '0.2px', slider(0.2), '0.4px', slider(0.4)],
    ] },
  ];
  const widget = (id, widgetType, settings) => ({ id, elType: 'widget', widgetType, settings, elements: [] });
  const globalHeading = 'cad3001';
  const dynamicText = 'cad3002';
  const inheritedHeading = 'cad3003';
  const local = { typography_typography: 'custom', typography_font_family: 'Georgia', typography_font_style: 'italic' };
  const kitTypography = { ...local, typography_font_weight: '600', typography_font_size: slider(34),
    typography_font_size_tablet: slider(29), typography_font_size_mobile: slider(23), typography_line_height: slider(1.37, 'em') };
  const global = { typography_typography: 'globals/typography?id=primary' };
  const dynamic = { typography_font_size_tablet: '[elementor-tag id="fixture" name="bagged-typography-fixture" settings="%7B%7D"]' };
  const widgets = pairs.flatMap(({ manual, assistant, type, settings, controls }) => {
    const initial = { ...settings, ...local, ...Object.fromEntries(controls.map(([key, , value]) => ['typography_' + key, value])) };
    return [widget(manual, type, initial), widget(assistant, type, initial)];
  });
  widgets.push(
    widget(globalHeading, 'heading', { title: 'Global binding remains', header_size: 'h4', __globals__: global }),
    widget(dynamicText, 'text-editor', { editor: '<p>Dynamic binding remains</p>', ...local, __dynamic__: dynamic }),
    widget(inheritedHeading, 'heading', { title: 'Inherited heading remains', header_size: 'h5' }),
  );
  const serialize = value => Buffer.from(JSON.stringify(value)).toString('base64');
  const { post, url } = await native(String.raw`
    $manager = \Elementor\Plugin::$instance;
    delete_option('elementor_disable_typography_schemes');
    $kit = $manager->kits_manager->get_active_kit();
    $system = $kit->get_settings('system_typography');
    $typography = json_decode(base64_decode('${serialize(kitTypography)}'), true, 16, JSON_THROW_ON_ERROR);
    foreach ($system as &$font) {
      if ($font['_id'] === 'primary') $font = array_replace($font, $typography);
    }
    unset($font);
    if (!$kit->save(['settings' => ['system_typography' => $system]])) throw new RuntimeException('Could not save the native typography defaults');
    $post = wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => '${title}'], true);
    if (is_wp_error($post)) throw new RuntimeException($post->get_error_message());
    update_post_meta($post, '_elementor_template_type', 'wp-page');
    $document = $manager->documents->get($post, false);
    $document->set_is_built_with_elementor(true);
    $widgets = json_decode(base64_decode('${serialize(widgets)}'), true, 16, JSON_THROW_ON_ERROR);
    if (!$document->save(['elements' => [[
      'id' => 'cad0000', 'elType' => 'container', 'settings' => ['content_width' => 'full', 'flex_direction' => 'column'],
      'elements' => $widgets,
    ]]])) throw new RuntimeException('Could not save the native typography fixture');
    $url = get_permalink($post);
    echo wp_json_encode(compact('post', 'url'));
  `);
  const manualUpdates = Object.fromEntries(pairs.map(({ manual, controls }) => [manual,
    Object.fromEntries(controls.map(([key, , , , value]) => ['typography_' + key, value]))]));
  assert.equal(await native(String.raw`
    $document = \Elementor\Plugin::$instance->documents->get(${post});
    $elements = $document->get_elements_data();
    $updates = json_decode(base64_decode('${serialize(manualUpdates)}'), true, 16, JSON_THROW_ON_ERROR);
    foreach ($elements[0]['elements'] as &$widget) {
      if (isset($updates[$widget['id']])) $widget['settings'] = array_replace($widget['settings'], $updates[$widget['id']]);
    }
    unset($widget);
    echo wp_json_encode($document->save(['elements' => $elements]));
  `), true, 'Could not save the native typography comparisons');
  const readback = () => native(String.raw`
    $document = \Elementor\Plugin::$instance->documents->get(${post});
    $widgets = array_column($document->get_elements_data()[0]['elements'], null, 'id');
    $file = new \Elementor\Core\Files\CSS\Post(${post});
    $breakpoints = array_map(static fn ($device) => $device->get_value(), \Elementor\Plugin::$instance->breakpoints->get_active_breakpoints());
    echo wp_json_encode(['widgets' => $widgets, 'css' => $file->get_content(), 'breakpoints' => $breakpoints]);
  `);
  const id = (widget, key) => 'elstyle.' + post + '.' + widget + '.typography-' + key.replaceAll('_', '-');
  const review = () => session.state('assistant-fields', {
    query: title + ' Heading Text Editor typography font size weight line height letter spacing Desktop Tablet Phone',
  });
  const apply = async (revision, edits) => (await session.bridge('assistant-apply', { revision, edits })).json;
  const initial = await review();
  const byId = new Map(initial.fields.map(field => [field.id, field]));
  for (const { assistant, controls } of pairs) {
    for (const [key, current] of controls) {
      const operation = id(assistant, key);
      const field = byId.get(operation);
      assert(field, 'Missing typography operation ' + operation);
      assert.equal(field.editor, 'Elementor');
      assert.equal(field.current, current);
      const destination = new URL(field.screen, url);
      assert.equal(destination.searchParams.get('post'), String(post));
      assert.equal(destination.searchParams.get('bagged_focus'), 'elementor-style');
      assert.equal(destination.searchParams.get('bagged_widget'), assistant);
      assert.equal(destination.searchParams.get('bagged_control'), 'typography_' + key);
    }
    assert(!byId.has(id(assistant, 'font_weight_mobile')), 'Elementor Weight is not responsive');
  }
  const unavailable = [id(globalHeading, 'font_size'), id(dynamicText, 'font_size_tablet')];
  for (const operation of unavailable) {
    assert(!byId.has(operation), 'A bound control should be omitted: ' + operation);
    assert.match((await apply(initial.revision, [{ id: operation, value: '24px' }])).error, /field.*changed/i);
  }
  const inheritedOperation = id(inheritedHeading, 'font_size_tablet');
  const inheritedField = byId.get(inheritedOperation);
  assert.equal(inheritedField?.current, '29px');
  assert.equal(new URL(inheritedField.screen, url).searchParams.get('bagged_control'), 'typography_font_size_tablet');
  const before = await readback();
  assert.deepEqual(before.widgets[globalHeading].settings.__globals__, global);
  assert.deepEqual(before.widgets[dynamicText].settings.__dynamic__, dynamic);
  assert.equal(await session.fingerprint(), initial.revision);
  const undoArchive = new Blob([await session.archive()]);
  let revision = initial.revision;
  for (const { assistant, controls } of pairs) {
    const edits = controls.map(([key, , , value]) => ({ id: id(assistant, key), value }));
    const response = await apply(revision, edits);
    assert.deepEqual(response.data, { saved: edits.map(edit => edit.id), failed: null }, response.error);
    revision = await session.fingerprint();
  }
  const inherited = await apply(revision, [{ id: inheritedOperation, value: '38px' }]);
  assert.deepEqual(inherited.data, { saved: [inheritedOperation], failed: null }, inherited.error);
  revision = await session.fingerprint();
  assert.notEqual(revision, initial.revision);
  const after = await readback();
  const rules = (css, width) => {
    const rulesByWidth = css.split(/(@media[^{]+\{)/);
    if (!width) return rulesByWidth[0];
    const media = rulesByWidth.findIndex(item => item.replace(/\s/g, '').includes('(max-width:' + width + 'px)'));
    assert(media > 0, 'Missing generated Elementor breakpoint at ' + width + ' px');
    return rulesByWidth[media + 1];
  };
  for (const { manual, assistant, controls } of pairs) {
    assert.deepEqual(after.widgets[assistant].settings, after.widgets[manual].settings);
    assert.deepEqual(after.widgets[manual], before.widgets[manual]);
    for (const [key, , , value, stored] of controls) {
      assert.deepEqual(after.widgets[assistant].settings['typography_' + key], stored);
      const [, property, device] = /^(.*?)(?:_(tablet|mobile))?$/.exec(key);
      const declarations = [...rules(after.css, after.breakpoints[device]).matchAll(/([^{}]+)\{([^{}]*)\}/g)];
      for (const widget of [manual, assistant]) {
        assert(declarations.some(([, selector, style]) => selector.includes('.elementor-element-' + widget) &&
          style.replace(/\s/g, '').split(';').includes(property.replaceAll('_', '-') + ':' + value)),
        'Expected native CSS for ' + widget + ' ' + key + ' = ' + value);
      }
    }
  }
  for (const widget of [globalHeading, dynamicText]) assert.deepEqual(after.widgets[widget], before.widgets[widget]);
  assert.deepEqual(after.widgets[inheritedHeading].settings, {
    ...before.widgets[inheritedHeading].settings, ...kitTypography, typography_font_size_tablet: slider(38),
  });
  assert.match(rules(after.css, after.breakpoints.tablet), /\.elementor-element-cad3003[^{}]*\{[^{}]*font-size:\s*38px[;}]/);
  assert.match(rules(after.css, after.breakpoints.mobile), /\.elementor-element-cad3003[^{}]*\{[^{}]*font-size:\s*23px[;}]/);
  const markup = parse(await session.preview(url, 'assistant-elementor-typography'));
  const heading = descendants(markup, node => attr(node, 'data-id') === pairs[0].assistant)[0];
  const body = descendants(markup, node => attr(node, 'data-id') === pairs[1].assistant)[0];
  assert(descendants(heading, node => node.tagName === 'h3' && text(node) === 'Orchard heading').length);
  assert(descendants(body, node => node.tagName === 'p' && text(node) === 'Orchard body copy').length);
  for (const [key, value] of [['font_size', '25%'], ['font_weight', '450'], ['line_height_tablet', '-2em'],
    ['letter_spacing_mobile', 'calc(1px + 1em)']]) {
    assert.match((await apply(revision, [{ id: id(pairs[0].assistant, key), value }])).error, /proposed value/i);
  }
  assert.match((await apply(initial.revision, [{ id: id(pairs[0].assistant, 'font_size'), value: '45px' }])).error, /newer changes/i);
  assert.equal(await session.fingerprint(), revision);
  const undone = await restoreInOpenRuntime(session, revision, { archive: undoArchive, changeId: initial.revision }, { reopenPost: post });
  if (!undone.restored) {
    assert(!undone.changed, 'Undo must still see the reviewed revision');
    await importWordPressFiles(session.php, { step: 'importWordPressFiles', wordPressFilesZip: new File([undoArchive], 'bagged.zip') });
    await session.unpack(packages.slice(0, 3));
  }
  assert.deepEqual((await readback()).widgets, before.widgets);
  assert.equal(await session.fingerprint(), initial.revision);
  console.log('Elementor Heading and Text Editor typography: paired native settings, responsive CSS, preserved bindings, rejection, and '
    + (undone.restored ? 'in-place Undo' : 'full checkpoint restore') + ' passed');
}

async function verifyWidgetCheckpoints(session) {
  const options = "['widget_categories', 'widget_rss', 'widget_text']";
  const execute = async source => {
    const result = await session.php.run({ code: cms + source });
    assert.equal(result.exitCode, 0, result.errors);
    return result.text;
  };
  const saved = Buffer.from(await execute(`
    $widgets = ${options};
    $keys = [...$widgets, 'sidebars_widgets'];
    echo wp_json_encode(array_combine($keys, array_map('get_option', $keys)));
    foreach ($widgets as $key) update_option($key, []);
    update_option('sidebars_widgets', ['wp_inactive_widgets' => [], 'array_version' => 3]);
  `)).toString('base64');
  const version = () => session.state('change-id', { includeUndo: true });
  try {
    const empty = await version();
    await execute(`foreach (${options} as $key) update_option($key, [1 => [], '_multiwidget' => 1]);`);
    assert.deepEqual(await version(), empty, 'Opening the Customizer created an empty widget checkpoint');
    await execute("update_option('widget_text', [1 => ['title' => 'Bakery update', 'text' => 'Visit this weekend.'], '_multiwidget' => 1]);");
    assert.notEqual((await version()).changeId, empty.changeId, 'Saved widget content was missed');
    await execute("update_option('widget_text', [1 => [], '_multiwidget' => 1]); update_option('sidebars_widgets', ['sidebar-1' => ['text-1'], 'array_version' => 3]);");
    const assigned = await version();
    await execute("update_option('widget_text', []);");
    assert.notEqual((await version()).changeId, assigned.changeId, 'The empty widget assigned to a sidebar was missed');
    console.log('Bakery: empty Customizer placeholders, widget content, and assigned widgets passed');
  } finally {
    await execute(`foreach (json_decode(base64_decode('${saved}'), true, 16, JSON_THROW_ON_ERROR) as $key => $value) {
      $value === false ? delete_option($key) : update_option($key, $value);
    }`);
  }
}

async function verifyStarter(starter) {
  console.log(`${starter}: preparing isolated WordPress`);
  const session = await boot(starter);
  try {
    const initial = await session.state();
    const initialVersion = await session.state('change-id', { includeUndo: true });
    await session.preview('/', null, true);
    assert.deepEqual(await session.state('change-id', { includeUndo: true }), initialVersion,
      `${starter}: opening the customer site must not create an Undo checkpoint`);
    const nav = descendants(parse(guide), node => attr(node, 'id') === 'workspace-nav')[0];
    const bakery = descendants(nav, node => attr(node, 'data-bakery-only') !== undefined);
    const bakeryKeys = bakery.flatMap(item => descendants(item, node => attr(node, 'data-native')).map(node => attr(node, 'data-native')));
    for (const node of descendants(nav, node => attr(node, 'data-native'))) {
      const key = attr(node, 'data-native');
      if (starter === 'scratch' && bakeryKeys.includes(key)) continue;
      assert(cases[starter].includes(key), `Add a regression case for ${key}`);
      assert.match(nativeScreen(initial, key), /^\/wp-admin\//);
    }
    const directory = join(results, starter, 'checkpoints');
    await mkdir(directory, { recursive: true });
    await session.preview('/', 'before');
    await verifyMediaPromotions(session, starter);
    if (starter === 'bakery') await verifyWidgetCheckpoints(session);
    await verifyInspect(session, starter, initial);
    let previous = await saveCheckpoint(session, directory, 'before', await session.fingerprint());
    let previousExpected = { path: '/', text: initial.name };
    const history = [{ key: previous.key, changeId: previous.changeId, file: previous.file }];
    for (const key of cases[starter]) {
      const expected = key === 'seasonal-templates' ? await verifySeasonalTemplates(session, initial) : await session.mutate(key);
      const after = await session.fingerprint();
      assert.notEqual(after, previous.changeId, `${starter}/${key} was missed by the autosave fingerprint`);
      const current = await saveCheckpoint(session, directory, key, after, expected.attachment);
      if (key === 'branding') {
        const html = await session.preview(`/?${inspectQuery}`, null, true);
        const logo = descendants(parse(html), node => hasClass(node, 'custom-logo-link'))[0];
        const inspection = await session.state('inspect', JSON.parse(attr(logo, 'data-bagged-target')));
        assert.equal(new URL(inspection.screen, 'https://verify.invalid').searchParams.get('autofocus[control]'), 'custom_logo');
      }
      if (expected.draft) assert((await session.state()).previewPages.some(page => page.draft && page.label.includes(expected.draft)));
      if (expected.published) assert((await session.state()).previewPages.some(page => !page.draft && page.label === expected.published));
      const html = await session.preview(expected.path, key);
      if (expected.text) assert(html.includes(expected.text), `${starter}/${key}: missing ${expected.text}`);
      if (expected.logo !== undefined) assertBrand(html, expected.logo);
      if (expected.design) for (const token of ['bagged-layout-editorial', 'bagged-palette-olive', 'bagged-type-classic', 'bagged-header-compact']) assert(html.includes(token), token);
      if (['settings', 'media', 'design', 'home', 'about'].includes(key)) {
        const archive = new Blob([await readFile(join(directory, previous.file))]);
        const undo = { archive, changeId: previous.changeId };
        if (key === 'settings') {
          const conflict = await restoreInOpenRuntime(session, previous.changeId, undo);
          assert.deepEqual(conflict, { restored: false, changed: true });
          const mismatch = await restoreInOpenRuntime(session, current.changeId, { ...undo, changeId: current.changeId });
          assert.deepEqual(mismatch, { restored: false });
          assert.equal(await session.fingerprint(), current.changeId, 'Failed restore must retain the current content');
        }
        const start = performance.now();
        const restored = await restoreInOpenRuntime(session, current.changeId, undo, { reopenPost: initial.pages.home?.id ?? 999999 });
        if (key === 'media') {
          assert.deepEqual(restored, { restored: false }, 'Uploads require a complete restore');
          assert.equal(await session.fingerprint(), current.changeId);
          await restoreDatabase(session, previous);
        } else {
          assert.equal(restored.restored, true, `${starter}/${key}: compatible restore should reuse the live runtime`);
          assert.equal(restored.state.changeId, previous.changeId);
          assert.equal(restored.state.starter, starter);
          assert(restored.state.previewPages.some(page => page.path === '/'));
          assert.equal(restored.state.canReopenPost, Boolean(initial.pages.home?.id));
          assert.equal(await session.fingerprint(), previous.changeId);
          console.log(`${starter}: ${key} database restore reused the open runtime in ${Math.round(performance.now() - start)} ms`);
        }
      } else {
        await restoreDatabase(session, previous);
      }
      const safePath = new URL(previousExpected.path, 'https://verify.invalid').pathname;
      const restored = await session.preview(safePath, `undo-${key}`);
      if (previousExpected.text) assert(restored.includes(previousExpected.text), `Undo lost ${previousExpected.text} before ${key}`);
      await restoreDatabase(session, current);
      previous = current;
      previousExpected = expected;
      history.push({ key, changeId: current.changeId, file: current.file });
      console.log(`${starter}: ${key} checkpoint, preview and prior database restore passed`);
    }
    await writeFile(join(directory, 'index.json'), JSON.stringify({ release: receipt.release, starter, history }, null, 2));
    const handoff = await session.bridge('handoff');
    await readZip(new Uint8Array(handoff.bytes), async entries => {
      const xml = entries.find(entry => entry.filename.endsWith('.xml'));
      assert(xml);
      assert.match(new TextDecoder().decode(await xml.getData(new Uint8ArrayWriter())), /Regression page published/);
    });
    const draft = (await session.php.run({ code: cms + `
      echo wp_insert_post(['post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Bagged project draft proof']);
    ` })).text;
    assert.match(draft, /^[1-9]\d*$/);
    const projectClient = { run: options => session.php.run(options) };
    for (const includeDrafts of [undefined, true]) {
      const bytes = await exportWordPressContent(projectClient, { project: true, includeDrafts });
      await readZip(new Uint8Array(bytes), async entries => {
        const file = name => entries.find(entry => entry.filename === name);
        const readText = async name => new TextDecoder().decode(await file(name).getData(new Uint8ArrayWriter()));
        const manifest = JSON.parse(await readText('project.json'));
        assert.equal(manifest.format, 'bagged-wordpress-project');
        assert.equal(manifest.includeDrafts, includeDrafts === true);
        assert.equal(manifest.settings.showSiteMark, starter === 'bakery');
        assert.equal(manifest.posts[draft], includeDrafts ? 'page' : undefined);
        assert.match(await readText('content.xml'), /Regression page published/);
        for (const required of ['food-site.zip', 'food-site-core.zip', 'restore.php']) {
          assert(file(required)?.uncompressedSize, `Missing ${required} in the editable project for ${starter}`);
        }
      });
    }
    const imported = await session.state('migration', { revision: await session.fingerprint(),
      content: { menu: [{ name: 'Imported proof loaf', price: 'US$8.75', detail: 'Regression input' }] } });
    assert(imported.saved.includes('menu'));
    assert((await session.state()).previewPages.some(page => page.draft && page.label === 'Imported menu'));
    await verifyAssistant(session, starter);
    await session.archive();
    for (const key of ['remove-logo', 'branding']) {
      const bytes = await readFile(join(directory, `${key}.zip`));
      await importWordPressFiles(session.php, { step: 'importWordPressFiles', wordPressFilesZip: new File([bytes], 'bagged.zip') });
      await session.unpack(packages.slice(0, 3));
      assertBrand(await session.preview('/', `restored-${key}`), key === 'branding');
    }
    console.log(`${starter}: handoff, reviewed migration, assistant guide/apply/launch, and restored checkpoint previews passed`);
  } finally {
    session.php.exit();
  }
}

const [selected] = process.argv.slice(2).filter(argument => argument !== '--assistant-catalog');
assert(selected === undefined || Object.hasOwn(cases, selected), 'Select bakery or scratch.');
const verify = process.argv.includes('--assistant-catalog') ? verifyAssistantCatalog : verifyStarter;
for (const starter of selected ? [selected] : Object.keys(cases)) await verify(starter);
console.log(`Editor regression previews saved in ${results}`);
