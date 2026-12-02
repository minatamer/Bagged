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

async function boot(starter, month) {
  const directory = join(results, month ? `${starter}-month-${month}` : starter);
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
  await defineWpConfigConsts(php, { step: 'defineWpConfigConsts', method: 'rewrite-wp-config',
    consts: { BAGGED_WORKSPACE_ORIGIN: 'https://bagged-qa.example',
      ...(month ? { BAGGED_BAKERY_MONTH: month, BAGGED_INLINE_FIXTURE_PHOTOS: true } : {}) } });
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

async function verifyBakerySeasonMenus() {
  const seasons = JSON.parse(await readFile(new URL('../fixtures/bakery-seasons.json', import.meta.url)));
  const months = Object.values(seasons).flatMap(season => season.months).sort((left, right) => left - right);
  assert.deepEqual(months, Array.from({ length: 12 }, (_, index) => index + 1));
  const route = '/specials/seasonal-menu/';
  for (const [key, season] of Object.entries(seasons)) {
    const session = await boot('bakery', season.months[0]);
    try {
      const seasonal = parse(await session.preview(route, 'seasonal-menu'));
      assert.equal(text(descendants(seasonal, node => node.tagName === 'h1')[0]), season.title);
      assert(descendants(seasonal, node => node.tagName === 'img' && attr(node, 'alt') === season.alt).length);
      assert(descendants(seasonal, node => attr(node, 'id') === 'bagged-fixture-photos')
        .map(node => JSON.parse(text(node))).some(photos => photos['seasonal-' + key]));
      const columns = descendants(seasonal, node => hasClass(node, 'seasonal-menu-section'));
      assert.equal(columns.length, 2);
      for (const [column, items] of [[columns[0], season.bakery], [columns[1], season.drinks]]) {
        assert.deepEqual(descendants(column, node => node.tagName === 'h3').map(text), items.map(item => item[0]));
        assert.deepEqual(descendants(column, node => hasClass(node, 'seasonal-menu-price')).map(text), items.map(item => item[1]));
      }
      for (const path of ['/', '/menu/', '/specials/']) {
        const page = parse(await session.preview(path, path === '/' ? 'home' : path.split('/')[1]));
        assert(descendants(page, node => node.tagName === 'a' && new URL(attr(node, 'href') || '/', 'https://bakery.bagged-qa.example').pathname === route).length,
          `Expected a link to the seasonal menu from ${path}`);
      }
      const state = await session.state();
      assert.equal(state.previewPages.filter(page => page.path === route && page.type === 'food_special' && !page.draft).length, 1);
      console.log(`${season.title}: featured photo and fallback, four priced items, three storefront entry points, and workspace preview passed`);
    } finally {
      session.php.exit();
    }
  }
  const scratch = await boot('scratch', 12);
  try {
    assert(!(await scratch.state()).previewPages.some(page => page.path === route));
  } finally {
    scratch.php.exit();
  }
  console.log('Scratch: no seasonal menu seeded');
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

async function verifyPrimaryPublicationVisibility(session) {
  const native = async code => {
    const result = await session.php.run({ code: cms + code });
    assert.equal(result.exitCode, 0, result.errors || result.text);
    return result.json;
  };
  const fixture = await native(String.raw`
    $locations = get_theme_mod('nav_menu_locations', false);
    $menu = wp_create_nav_menu('Primary visibility regression');
    if (is_wp_error($menu)) throw new RuntimeException($menu->get_error_message());
    $add = static function ($label, $post, $parent = 0) use ($menu) {
        $id = wp_update_nav_menu_item($menu, 0, [
            'menu-item-title' => 'Visibility canary ' . $label, 'menu-item-status' => 'publish',
            'menu-item-type' => $post ? 'post_type' : 'custom', 'menu-item-object' => $post ? get_post_type($post) : 'custom',
            'menu-item-object-id' => $post, 'menu-item-parent-id' => $parent, 'menu-item-url' => $post ? '' : '/#menu-proof',
        ]);
        if (!$id || is_wp_error($id)) throw new RuntimeException('Could not add menu item ' . $label);
        return $id;
    };
    $pages = [];
    $items = [];
    foreach (['Public', 'Draft', 'Pending', 'Private', 'Future', 'Password'] as $label) {
        $pages[$label] = wp_insert_post([
            'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Visibility page ' . $label,
            'post_content' => 'Native menu regression fixture.', 'post_password' => $label === 'Password' ? 'local-fixture' : '',
        ], true);
        if (is_wp_error($pages[$label])) throw new RuntimeException($pages[$label]->get_error_message());
        $items[$label] = $add($label, $pages[$label]);
        if ($label === 'Draft') {
            $items['Child'] = $add('Child', $pages['Public'], $items['Draft']);
            $items['Grandchild'] = $add('Grandchild', 0, $items['Child']);
        }
    }
    $special_type = get_post_type_object('food_special');
    if (!$special_type || !$special_type->show_in_nav_menus) throw new RuntimeException('Specials must support native menu items');
    $special = wp_insert_post(['post_type' => 'food_special', 'post_status' => 'publish', 'post_title' => 'Visibility special proof'], true);
    if (is_wp_error($special)) throw new RuntimeException($special->get_error_message());
    $items['Special'] = $add('Special', $special);
    if (get_post_meta($items['Special'], '_menu_item_object', true) !== 'food_special' ||
        is_wp_error(wp_update_post(['ID' => $special, 'post_status' => 'private'], true)) || get_post_status($special) !== 'private') {
        throw new RuntimeException('Could not set up the linked private Special');
    }
    $items['Sibling'] = $add('Sibling', 0);
    set_theme_mod('nav_menu_locations', ['primary' => $menu] + get_nav_menu_locations());
    foreach (['Draft','Pending','Private','Future'] as $label) {
        $change = ['ID' => $pages[$label], 'post_status' => strtolower($label)];
        if ($label === 'Future') {
            $change['post_date_gmt'] = gmdate('Y-m-d H:i:s', time() + WEEK_IN_SECONDS);
            $change['post_date'] = get_date_from_gmt($change['post_date_gmt']);
        }
        if (is_wp_error(wp_update_post($change, true)) || get_post_status($pages[$label]) !== strtolower($label)) {
            throw new RuntimeException('Could not change publication state ' . $label);
        }
    }
    echo wp_json_encode(compact('locations', 'menu', 'pages', 'special', 'items'));
  `);
  const links = root => descendants(root, node => node.tagName === 'a' && text(node).startsWith('Visibility canary '))
    .map(node => text(node).slice('Visibility canary '.length));
  const preview = async (expected, key, authenticated = false) => {
    const document = parse(await session.preview('/', key, authenticated));
    for (const tag of ['header', 'footer']) {
      const region = descendants(document, node => node.tagName === tag && hasClass(node, `site-${tag}`))[0];
      assert(region, `Missing storefront ${tag}`);
      assert.deepEqual(links(region), expected);
    }
  };
  const stored = () => native(`echo wp_json_encode(array_map('intval', wp_list_pluck(wp_get_nav_menu_items(${fixture.menu}), 'ID')));`);
  try {
    const visible = ['Public', 'Password', 'Sibling'];
    await preview(visible, 'primary-publication-anonymous');
    await preview(visible, 'primary-publication-authenticated', true);
    const admin = await session.preview(`/wp-admin/nav-menus.php?action=edit&menu=${fixture.menu}`, 'primary-publication-editor', true);
    for (const label of Object.keys(fixture.items)) assert(admin.includes('Visibility canary ' + label));
    assert.deepEqual(await stored(), Object.values(fixture.items));
    const republish = [fixture.pages.Draft, fixture.special];
    assert.deepEqual(await native(`echo wp_json_encode(array_map(
      static fn ($id) => wp_update_post(['ID' => $id, 'post_status' => 'publish'], true), [${republish.join(',')}]
    ));`), republish);
    await preview(['Public', 'Draft', 'Child', 'Grandchild', 'Password', 'Special', 'Sibling'], 'primary-publication-republished');
    assert.deepEqual(await stored(), Object.values(fixture.items));
  } finally {
    const locations = Buffer.from(JSON.stringify(fixture.locations)).toString('base64');
    await native(`wp_delete_nav_menu(${fixture.menu});
      foreach ([${[...Object.values(fixture.pages), fixture.special].join(',')}] as $id) wp_delete_post($id, true);
      $locations = json_decode(base64_decode('${locations}'), true);
      $locations === false ? remove_theme_mod('nav_menu_locations') : set_theme_mod('nav_menu_locations', $locations);
      echo wp_json_encode(true);`);
  }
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
    await route(find('settings', 'homepage'), 'edit.php', 'homepage-setup', { post_type: 'page' }, true);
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
    if (starter === 'bakery') {
      const query = 'Change the site name to API Counter Bakery, use the Editorial homepage layout, set Country Sourdough on the Bakery Menu to US$9.25, and change the main headline on the Home page to “Fresh bread at the counter”.';
      const catalog = await session.state('assistant-fields', { query });
      assert(catalog.fields.length <= 235);
      assert(catalog.fields.some(field => field.id === 'site.title'));
      assert(catalog.fields.some(field => field.id === 'design.layout'));
      assert(catalog.fields.some(field => field.type === 'usd' && field.label.includes('Country Sourdough')));
      assert(catalog.fields.some(field => field.id.startsWith('widget.') && field.current === 'Bread worth getting up for.'));
      const broadMenu = await session.state('assistant-fields', { query:
        'Show me two or three items and current prices on my existing Bakery Menu. Help me choose one to update. Do not change anything yet.' });
      for (const [item, price] of [['Country Sourdough', 'US$8.50'], ['Butter Croissant', 'US$4.00']]) {
        assert(broadMenu.fields.some(field => field.type === 'usd' && field.label.includes(item) && field.current === price),
          'The broad Menu review should include the current price for ' + item);
      }
      const homePhoto = await session.state('assistant-fields', { query:
        'I’d like to review Good bread for good neighbors as the main headline on Home. Please use Pear and almond pastry for the big picture as well.' });
      assert(homePhoto.fields.some(field => field.type === 'image' && field.label === 'Home page · Hero · photo'));
      assert(homePhoto.choices.media.some(choice => choice.label === 'Pear and almond pastry'));
    }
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
    await verifyAssistantImageReplacement(session, native);
    await verifyAssistantList(session, native);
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
  const newTab = 'image-link-new-tab';
  const relation = 'image-link-rel';
  const cssClass = 'image-link-class';
  const options = [[newTab, 'Yes'], [relation, 'external nofollow'], [cssClass, 'photo-link']];
  assert.equal(add?.type, 'url');
  assert.equal(add.current, '');
  assert.equal(change?.current, '/visit/#oven');
  assert.equal(remove?.type, 'copy');
  assert(!field(id(0, 'image-link-remove')));
  for (const [option, current] of options) {
    assert.equal(field(id(1, option))?.current, current);
    assert(!field(id(0, option)), 'An unlinked image must not offer edits to its anchor');
  }
  for (const [target, path, control] of [[add, 0, 'image-link'], [change, 1, 'image-link'], [remove, 1, 'image-link-remove'],
    ...options.map(([option]) => [field(id(1, option)), 1, option])]) {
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
    for (const [option] of options) assert(!field(id(path, option)));
    assert((await apply(initial.revision, [[id(path), '/visit/']])).error);
  }
  for (const unsafe of ['javascript:void(0)', 'data:text/plain,photo']) assert((await apply(initial.revision, [[add.id, unsafe]])).error);
  assert((await apply(initial.revision, [[remove.id, '/menu/']])).error);
  assert.match((await apply(initial.revision, [[change.id, '/menu/'], [remove.id, '']])).error, /whether to change or remove/);
  assert.match((await apply(initial.revision, [[id(1, cssClass), 'replacement'], [remove.id, '']])).error, /whether to change or remove/);
  for (const [option, invalid] of [[newTab, 'later'], [relation, 'external opener'], [relation, 'zero=one'], [cssClass, '<b>class</b>']]) {
    assert((await apply(initial.revision, [[id(1, option), invalid]])).error);
  }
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
  const undoLinkEdit = async (archive, revision) => {
    const result = await restoreInOpenRuntime(session, await session.fingerprint(), { archive, changeId: revision }, { reopenPost: page });
    if (!result.restored) {
      assert(!result.changed, 'Undo must still see the reviewed revision');
      await importWordPressFiles(session.php, { step: 'importWordPressFiles', wordPressFilesZip: new File([archive], 'bagged.zip') });
      await session.unpack(packages.slice(0, 3));
    }
    assert.equal(await session.fingerprint(), revision);
    return result.restored ? 'in-place Undo' : 'full checkpoint restore';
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

  const beforeOptions = await review();
  const optionsArchive = new Blob([await session.archive()]);
  const advanced = [[id(0, newTab), 'Yes'], [id(0, relation), 'external sponsored'], [id(0, cssClass), 'photo-feature warm'],
    [id(1, newTab), 'no']];
  const advancedResult = await apply(beforeOptions.revision, advanced);
  assert.deepEqual(new Set(advancedResult.data?.saved), new Set(advanced.map(([fieldId]) => fieldId)), advancedResult.error);
  const advancedPreview = parse(await session.preview(url, 'gutenberg-image-link-options'));
  const advancedShelves = picture(advancedPreview, 'Bakery shelves');
  const advancedOven = picture(advancedPreview, 'Bakery oven');
  assert.equal(attr(advancedShelves.link, 'target'), '_blank');
  assert.equal(attr(advancedShelves.link, 'rel'), 'external sponsored noopener');
  assert.equal(attr(advancedShelves.link, 'class'), 'photo-feature warm');
  assert.equal(attr(advancedShelves.link, 'href'), '/menu/#shelves');
  assert.equal(attr(advancedShelves.captionLink, 'href'), '/menu/#bread');
  assert.equal(attr(advancedOven.link, 'target'), undefined);
  assert.equal(attr(advancedOven.link, 'rel'), 'external nofollow');
  assert.equal(attr(advancedOven.link, 'title'), 'Visit the oven');
  const blank = [[id(0, newTab), 'No'], [id(0, relation), ''], [id(0, cssClass), '']];
  const blanked = await apply((await review()).revision, blank);
  assert.deepEqual(new Set(blanked.data?.saved), new Set(blank.map(([fieldId]) => fieldId)), blanked.error);
  const blankShelf = picture(parse((await readBlocks())[0].innerHTML), 'Bakery shelves');
  for (const attribute of ['target', 'rel', 'class']) assert.equal(attr(blankShelf.link, attribute), undefined);
  const optionsUndo = await undoLinkEdit(optionsArchive, beforeOptions.revision);
  assert.deepEqual((await readBlocks()).slice(0, 2), linked.slice(0, 2));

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

  const removalUndo = await undoLinkEdit(archive, beforeRemoval.revision);
  const restored = await readBlocks();
  assert.deepEqual(restored[1], linked[1]);
  assert.equal(restored[4].innerHTML, cleared[4].innerHTML, 'Undo must preserve the unrelated native paragraph edit');
  assert.equal(attr(picture(parse(await session.preview(url, 'gutenberg-image-link-undo')), 'Bakery oven').link, 'href'), '/visit/#new-oven');
  console.log(`Gutenberg Image destinations and advanced link options passed with saved markup, preview and restore (${optionsUndo}, ${removalUndo})`);
}

async function verifyNativeAssistantControls(starter, checks) {
  const session = await boot(starter);
  const native = async source => {
    const result = await session.php.run({ code: cms + source });
    assert.equal(result.exitCode, 0, result.errors);
    try {
      return result.json;
    } catch (error) {
      throw new Error(`Unexpected native ${starter} response: ${result.text.slice(0, 400)}`, { cause: error });
    }
  };
  try {
    for (const check of checks) await check(session, native);
  } finally {
    session.php.exit();
  }
}

async function verifyAssistantImageReplacement(session, native) {
  const title = 'Orchard Image Replacement Canary';
  const { page, url, old, next, small, adjacent } = await native(String.raw`
    require_once ABSPATH . 'wp-admin/includes/image.php';
    update_option('image_default_size', 'medium');
    update_option('image_default_link_type', 'file');
    update_option('medium_size_w', 300);
    update_option('medium_size_h', 300);
    update_option('large_size_w', 1024);
    update_option('large_size_h', 1024);
    $image = static function (string $name, int $width, int $height, string $alt, string $caption = ''): array {
      ob_start();
      imagepng(imagecreatetruecolor($width, $height));
      $upload = wp_upload_bits(sanitize_title($name) . '.png', null, ob_get_clean());
      if ($upload['error']) throw new RuntimeException($upload['error']);
      $id = wp_insert_attachment(wp_slash(['post_title' => $name, 'post_mime_type' => 'image/png',
        'post_status' => 'inherit', 'post_excerpt' => $caption]), $upload['file'], 0, true);
      if (is_wp_error($id)) throw new RuntimeException($id->get_error_message());
      wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $upload['file']));
      update_post_meta($id, '_wp_attachment_image_alt', $alt);
      $media = wp_prepare_attachment_for_js($id);
      return array_intersect_key($media, array_flip(['id', 'url', 'link', 'alt', 'caption', 'sizes']));
    };
    $old = $image('Original Orchard Photo', 1400, 900, 'Original orchard image');
    $next = $image('Replacement Orchard Photo', 800, 520, 'Fresh orchard fruit', 'The new orchard in spring.');
    $small = $image('Small Orchard Photo', 110, 80, 'A small orchard sign');
    $figure = static function (string $key, string $size, string $destination, ?string $href, array $extra = [],
        string $alt = 'Original orchard image', bool $stale = false) use ($old): string {
      $attributes = array_replace([
        'id' => $old['id'], 'sizeSlug' => $size, 'linkDestination' => $destination,
        'anchor' => $key, 'width' => '210px', 'className' => 'orchard-photo-canary',
      ], $extra);
      $alt = esc_attr($alt);
      $source = esc_url($old['sizes'][$size]['url'] ?? $old['url']);
      $stale = $stale ? ' srcset="' . esc_attr($source . ' 300w, ' . $old['url'] . ' 1400w') . '" sizes="100vw"' : '';
      $img = '<img src="' . $source . '" alt="' . $alt . '" class="wp-image-' . $old['id'] . '" '
        . 'style="width:210px;height:auto" title="Keep this title"' . (($attributes['isDecorative'] ?? false) ? ' role="none"' : '') . $stale . '/>';
      $caption = ($attributes['isDecorative'] ?? false) ? '' :
        '<figcaption class="wp-element-caption">Keep <em>this caption</em> and <a href="/visit/#farm">its link</a>.</figcaption>';
      $body = $href === null ? $img : '<a class="orchard-photo-link" href="' . esc_url($href) . '" target="_blank" rel="noopener">' . $img . '</a>';
      return '<!-- wp:image ' . serialize_block_attributes($attributes) . ' --><figure id="' . esc_attr($key)
        . '" class="wp-block-image size-' . $size . ' is-resized orchard-photo-canary">' . $body . $caption . '</figure><!-- /wp:image -->';
    };
    $content = $figure('replace-media', 'medium', 'media', $old['url'], [], 'Original orchard image', true)
      . $figure('replace-attachment', 'large', 'attachment', $old['link'])
      . $figure('replace-custom', 'medium', 'custom', '/visit/#orchard')
      . $figure('replace-decorative', 'medium', 'none', null, ['isDecorative' => true], '')
      . $figure('replace-bound-url', 'medium', 'none', null, ['metadata' => ['bindings' => ['url' => [
        'source' => 'core/post-meta', 'args' => ['key' => 'orchard_photo_url'],
      ]]]])
      . $figure('replace-bound-alt', 'medium', 'none', null, ['metadata' => ['bindings' => ['alt' => [
        'source' => 'core/post-meta', 'args' => ['key' => 'orchard_photo_alt'],
      ]]]]);
    $adjacent = 'An unrelated orchard paragraph saved in WordPress.';
    $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/section-photo-story');
    if (empty($pattern['content'])) throw new RuntimeException('The shipped photo and story section was not found');
    $content .= '<!-- wp:paragraph --><p>' . $adjacent . '</p><!-- /wp:paragraph -->' . $pattern['content'];
    $page = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish',
      'post_title' => '${title}', 'post_content' => $content]), true);
    if (is_wp_error($page)) throw new RuntimeException($page->get_error_message());
    $url = get_permalink($page);
    echo wp_json_encode(compact('page', 'url', 'old', 'next', 'small', 'adjacent'));
  `);
  assert(old.sizes.large?.url && next.sizes.medium?.url, 'Require real registered renditions');
  assert(!next.sizes.large && !small.sizes.medium, 'Require distinct fallback paths');
  assert.notEqual(next.url, next.sizes.medium.url);
  assert.notEqual(next.link, old.link);
  const blocks = () => native(`echo wp_json_encode(parse_blocks(get_post_field('post_content', ${page}, 'raw')));`);
  const lookup = (tree, predicate, raw = [], editor = []) => {
    let index = -1;
    for (const [position, block] of tree.entries()) {
      if (block.blockName === null && !block.innerHTML.trim()) continue;
      const entry = { block, raw: [...raw, position], editor: [...editor, ++index] };
      if (predicate(block)) return entry;
      const child = lookup(block.innerBlocks, predicate, entry.raw, entry.editor);
      if (child) return child;
    }
    return null;
  };
  const find = (tree, key) => lookup(tree, block => block.blockName === 'core/image' && block.attrs.anchor === key);
  const initial = await blocks();
  const placeholder = lookup(initial, block => block.blockName === 'core/image' && !block.innerHTML.trim());
  assert(placeholder, 'The shipped section should include a real empty Image block');
  const id = (entry, control) => ['block', page, ...entry.raw, control].join('.');
  const query = () => session.state('assistant-fields', {
    query: 'Replace photo image and image alternative alt text in "' + title + '", including its photo and story placeholder',
  });
  const review = await query();
  const guide = (entry, field, control, catalog = review) => {
    const target = catalog.fields.find(candidate => candidate.id === id(entry, field));
    assert(target, 'Missing Image control ' + id(entry, field));
    const screen = new URL(target.screen, url);
    assert.equal(screen.searchParams.get('bagged_focus'), 'block');
    assert.equal(screen.searchParams.get('bagged_block'), entry.editor.join('.'));
    assert.equal(screen.searchParams.get('bagged_control'), control);
  };
  const selected = [
    ['replace-media', next, 'medium', next.sizes.medium.url, next.url],
    ['replace-attachment', next, 'medium', next.sizes.medium.url, next.link],
    ['replace-custom', small, 'full', small.url, '/visit/#orchard'],
    ['replace-decorative', next, 'medium', next.sizes.medium.url, null],
  ];
  const apply = async (revision, edits) => (await session.bridge('assistant-apply', { revision, edits })).json;
  for (const [key, control, value] of [['replace-bound-url', 'image', String(next.id)],
    ['replace-bound-alt', 'alt', 'Do not change a binding'], ['replace-decorative', 'alt', 'Do not describe decorative image']]) {
    const denied = id(find(initial, key), control);
    assert(!review.fields.some(candidate => candidate.id === denied));
    assert.equal(typeof (await apply(review.revision, [{ id: denied, value }])).error, 'string');
  }
  assert.equal(await session.fingerprint(), review.revision);
  const mixed = find(initial, 'replace-media');
  const alt = 'Fresh orchard fruit alongside an old farm sign';
  guide(mixed, 'alt', 'image-alt');
  guide(placeholder, 'image', 'image-replace');
  assert(!review.fields.some(candidate => candidate.id === id(placeholder, 'alt')), 'Offer alt editing only after the placeholder has an image');
  const changes = selected.map(([key, media]) => {
    const entry = find(initial, key);
    guide(entry, 'image', 'image-replace');
    return { id: id(entry, 'image'), value: String(media.id) };
  });
  // Explicit per-block alt should win over attachment alt regardless of the review order.
  changes.unshift({ id: id(mixed, 'alt'), value: alt });
  changes.push({ id: id(placeholder, 'image'), value: String(next.id) });
  const archive = new Blob([await session.archive()]);
  const update = await apply(review.revision, changes);
  assert.equal(update.data?.failed, null, update.error);
  assert.deepEqual([...update.data.saved].sort(), changes.map(edit => edit.id).sort());
  assert.match((await apply(review.revision, [changes[0]])).error, /newer changes/);

  const after = await blocks();
  const customer = parse(await session.preview(url, 'assistant-image-replacement'));
  const photo = (tree, key) => {
    const figure = descendants(tree, node => node.tagName === 'figure' && attr(node, 'id') === key)[0];
    assert(figure, 'Missing saved photo ' + key);
    const image = descendants(figure, node => node.tagName === 'img')[0];
    assert(image, 'Missing photo source in ' + key);
    const link = image.parentNode.tagName === 'a' ? image.parentNode : null;
    const caption = descendants(figure, node => node.tagName === 'figcaption')[0];
    return { figure, image, link, caption };
  };
  for (const [key, media, size, source, href] of selected) {
    const original = find(initial, key).block;
    const stored = find(after, key).block;
    assert.deepEqual(stored.attrs, { ...original.attrs, id: media.id, sizeSlug: size });
    assert(!stored.innerHTML.includes(old.url));
    const dom = photo(parse(stored.innerHTML), key);
    assert(hasClass(dom.figure, 'size-' + size) && hasClass(dom.figure, 'orchard-photo-canary'));
    assert(hasClass(dom.image, 'wp-image-' + media.id) && !hasClass(dom.image, 'wp-image-' + old.id));
    assert.equal(attr(dom.image, 'src'), source);
    assert.equal(attr(dom.image, 'style'), 'width:210px;height:auto');
    assert.equal(attr(dom.image, 'title'), 'Keep this title');
    const expectedAlt = stored.attrs.isDecorative ? '' : key === 'replace-media' ? alt : media.alt;
    assert.equal(attr(dom.image, 'alt'), expectedAlt);
    assert.equal(attr(dom.image, 'role'), stored.attrs.isDecorative ? 'none' : undefined);
    assert.equal(attr(dom.image, 'srcset'), undefined);
    assert.equal(attr(dom.image, 'sizes'), undefined);
    if (href) {
      assert.equal(attr(dom.link, 'href'), href);
      assert.equal(attr(dom.link, 'class'), 'orchard-photo-link');
      assert.equal(attr(dom.link, 'target'), '_blank');
      assert.equal(attr(dom.link, 'rel'), 'noopener');
      assert.equal(text(dom.caption), 'Keep this caption and its link.');
      assert.equal(text(descendants(dom.caption, node => node.tagName === 'em')[0]), 'this caption');
      assert.equal(attr(descendants(dom.caption, node => node.tagName === 'a')[0], 'href'), '/visit/#farm');
    } else {
      assert.equal(dom.link, null);
      assert.equal(dom.caption, undefined);
    }
    const rendered = photo(customer, key);
    assert.equal(attr(rendered.image, 'src'), source);
    assert.equal(attr(rendered.image, 'alt'), expectedAlt);
    assert.equal(rendered.link ? attr(rendered.link, 'href') : null, href);
    assert(!(attr(rendered.image, 'srcset') ?? '').includes('original-orchard-photo'));
  }
  assert.equal(await native(`echo wp_json_encode(get_post_meta(${next.id}, '_wp_attachment_image_alt', true));`), next.alt);
  for (const key of ['replace-bound-url', 'replace-bound-alt']) assert.deepEqual(find(after, key).block, find(initial, key).block);
  const inserted = placeholder.raw.slice(0, -1).reduce((tree, index) => tree[index].innerBlocks, after)[placeholder.raw.at(-1)];
  assert.equal(inserted.attrs.id, next.id);
  assert.equal(inserted.attrs.sizeSlug, 'medium');
  assert.equal(inserted.attrs.linkDestination, 'media');
  guide(placeholder, 'alt', 'image-alt', await query());
  const section = descendants(customer, node => hasClass(node, 'bagged-photo'))[0];
  const sectionPhoto = descendants(section, node => node.tagName === 'img')[0];
  assert.equal(attr(sectionPhoto, 'src'), next.sizes.medium.url);
  assert.equal(attr(sectionPhoto.parentNode, 'href'), next.url);
  assert.equal(text(descendants(section, node => node.tagName === 'figcaption')[0]), next.caption);
  assert(descendants(customer, node => node.tagName === 'p' && text(node) === adjacent).length);
  assert(descendants(customer, node => node.tagName === 'h2' && text(node) === 'Our story').length);

  const undone = await restoreInOpenRuntime(session, await session.fingerprint(), { archive, changeId: review.revision }, { reopenPost: page });
  if (!undone.restored) {
    assert(!undone.changed, 'Undo must still see the reviewed revision');
    await importWordPressFiles(session.php, { step: 'importWordPressFiles', wordPressFilesZip: new File([archive], 'bagged.zip') });
    await session.unpack(packages.slice(0, 3));
  }
  assert.equal(await session.fingerprint(), review.revision);
  assert.deepEqual(await blocks(), initial);
  const restored = parse(await session.preview(url, 'assistant-image-replacement-undo'));
  assert.equal(attr(photo(restored, 'replace-media').link, 'href'), old.url);
  assert(descendants(restored, node => node.tagName === 'p' && text(node) === adjacent).length);

  const home = await native(`
    $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/home');
    if (empty($pattern['content'])) throw new RuntimeException('The Home pattern was not found');
    echo wp_json_encode(wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'draft',
      'post_title' => 'QA First Home Photo', 'post_content' => $pattern['content']])));
  `);
  assert(home > 0);
  const homeReview = await session.state('assistant-fields', { query: 'Add an image to the hero on QA First Home Photo' });
  const hero = homeReview.fields.find(field => field.label.includes('QA First Home Photo') && field.label.includes('hero · add an image'));
  assert.equal(hero?.current, 'No image');
  const homeResult = await session.state('assistant-apply', { revision: homeReview.revision, edits: [{ id: hero.id, value: String(next.id) }] });
  assert.deepEqual(homeResult.saved, [hero.id]);
  const homeContent = await native(`echo wp_json_encode(get_post_field('post_content', ${home}, 'raw'));`);
  const heroPhoto = descendants(parse(homeContent), node => node.tagName === 'img')[0];
  assert(hasClass(heroPhoto, 'wp-image-' + next.id));
  console.log('Gutenberg Image selection and replacement matched the reviewed media, links, accessibility and '
    + (undone.restored ? 'in-place Undo' : 'full checkpoint restore'));
}

async function verifyListStarter(starter) {
  const session = await boot(starter);
  const native = async source => {
    const result = await session.php.run({ code: cms + source });
    assert.equal(result.exitCode, 0, result.errors);
    return result.json;
  };
  try {
    await verifyAssistantList(session, native);
  } finally {
    session.php.exit();
  }
}

async function verifyAssistantList(session, native) {
  const title = 'Orchard List Settings Canary';
  const { page, url } = await native(String.raw`
    $content = "\n" . '<!-- wp:list {"ordered":true,"type":"upper-alpha","start":7,"reversed":true,"anchor":"orchard-root-list","className":"orchard-list-accent","style":{"spacing":{"margin":{"top":"12px"}}}} -->'
      . '<ol start="7" reversed="" id="orchard-root-list" class="wp-block-list orchard-list-accent" style="list-style-type:upper-alpha;margin-top:12px">'
      . '<!-- wp:list-item {"anchor":"orchard-first-item"} --><li id="orchard-first-item"><strong>Orchard opening</strong> and <a href="/visit/#orchard">visit times</a>'
      . '<!-- wp:list {"anchor":"orchard-nested-list"} --><ul id="orchard-nested-list" class="wp-block-list">'
      . '<!-- wp:list-item --><li>Nested preserves</li><!-- /wp:list-item -->'
      . '<!-- wp:list-item --><li>Nested pears</li><!-- /wp:list-item --></ul><!-- /wp:list -->'
      . '</li><!-- /wp:list-item -->' . "\n"
      . '<!-- wp:list-item --><li>Orchard closing</li><!-- /wp:list-item --></ol><!-- /wp:list -->'
      . '<!-- wp:list {"ordered":true,"type":"i","start":2} --><ol class="wp-block-list" type="i" start="2"><li>Legacy olive crates</li></ol><!-- /wp:list -->'
      . '<!-- wp:list {"ordered":true} --><ul class="wp-block-list"><!-- wp:list-item --><li>Mismatched wrapper</li><!-- /wp:list-item --></ul><!-- /wp:list -->'
      . '<!-- wp:paragraph --><p>Original staff note.</p><!-- /wp:paragraph -->';
    $page = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => '${title}',
      'post_content' => $content]), true);
    if (is_wp_error($page)) throw new RuntimeException($page->get_error_message());
    $url = get_permalink($page);
    echo wp_json_encode(compact('page', 'url'));
  `);
  const read = () => native(`echo wp_json_encode(parse_blocks(get_post_field('post_content', ${page}, 'raw')));`);
  const before = await read();
  const rootIndex = before.findIndex(block => block.attrs?.anchor === 'orchard-root-list');
  const root = before[rootIndex];
  const firstItem = root.innerBlocks[0];
  const nestedIndex = firstItem.innerBlocks.findIndex(block => block.attrs.anchor === 'orchard-nested-list');
  const nested = firstItem.innerBlocks[nestedIndex];
  assert(rootIndex > 0 && nestedIndex === 0, 'Exercise raw and visible editor paths with leading whitespace');
  const legacyIndex = before.findIndex(block => block.innerHTML.includes('Legacy olive crates'));
  const malformedIndex = before.findIndex(block => block.blockName === 'core/list' && block.innerBlocks[0]?.innerHTML.includes('Mismatched wrapper'));
  const adjacentIndex = before.findIndex(block => block.innerHTML.includes('Original staff note.'));
  assert(legacyIndex >= 0 && malformedIndex >= 0 && adjacentIndex >= 0);
  const rootId = suffix => 'block.' + page + '.' + rootIndex + '.list-' + suffix;
  const nestedId = suffix => 'block.' + page + '.' + rootIndex + '.0.' + nestedIndex + '.list-' + suffix;
  const review = () => session.state('assistant-fields', {
    query: 'Ordered unordered List mode style start value reverse numbered markers on "' + title + '"',
  });
  const apply = async (revision, edits) => (await session.bridge('assistant-apply', {
    revision, edits: edits.map(([id, value]) => ({ id, value })),
  })).json;
  const save = async (catalog, edits) => {
    const result = await apply(catalog.revision, edits);
    assert.equal(result.data?.failed, null, result.error);
    assert.deepEqual([...result.data.saved].sort(), edits.map(([id]) => id).sort());
  };
  const guide = (catalog, id, path, control, type) => {
    const field = catalog.fields.find(item => item.id === id);
    assert.equal(field?.type, type, 'Missing exact List field ' + id);
    const destination = new URL(field.screen, url);
    assert.equal(destination.searchParams.get('bagged_focus'), 'block');
    assert.equal(destination.searchParams.get('bagged_block'), path);
    assert.equal(destination.searchParams.get('bagged_control'), control);
  };
  const catalog = await review();
  const types = { mode: 'text', style: 'text', start: 'copy', reversed: 'text' };
  for (const [key, type] of Object.entries(types)) guide(catalog, rootId(key), '0', 'list-' + key, type);
  guide(catalog, nestedId('mode'), '0.0.0', 'list-mode', 'text');
  for (const key of ['style', 'start', 'reversed']) assert(!catalog.fields.some(item => item.id === nestedId(key)));
  for (const index of [legacyIndex, malformedIndex]) {
    const id = 'block.' + page + '.' + index + '.list-mode';
    assert(!catalog.fields.some(item => item.id === id));
    assert.equal(typeof (await apply(catalog.revision, [[id, 'unordered']])).error, 'string');
  }
  for (const [key, value] of [['mode', 'numbered'], ['style', 'armenian'], ['start', '1.5'], ['start', '2147483648'],
    ['start', '-2147483649'], ['reversed', 'maybe']]) {
    assert.equal(typeof (await apply(catalog.revision, [[rootId(key), value]])).error, 'string');
  }
  for (const [key, value] of [['style', 'decimal'], ['start', '0'], ['reversed', 'no']]) {
    const conflict = await apply(catalog.revision, [[rootId('mode'), 'unordered'], [rootId(key), value]]);
    assert.equal(typeof conflict.error, 'string');
    assert.equal(await session.fingerprint(), catalog.revision);
  }
  assert.equal(await session.fingerprint(), catalog.revision);

  const element = (dom, id) => {
    const found = descendants(dom, node => attr(node, 'id') === id)[0];
    assert(found, 'Missing rendered list element ' + id);
    return found;
  };
  const markers = node => Object.fromEntries((attr(node, 'style') ?? '').split(';').filter(part => part.includes(':'))
    .map(part => part.split(':', 2).map(value => value.trim())));
  const render = async evidence => {
    const dom = parse(await session.preview(url, evidence));
    const outer = element(dom, 'orchard-root-list'), inner = element(dom, 'orchard-nested-list');
    const item = element(dom, 'orchard-first-item');
    assert.equal(item.parentNode, outer);
    assert.equal(inner.parentNode, item);
    assert.equal(text(descendants(item, node => node.tagName === 'strong')[0]), 'Orchard opening');
    assert.equal(attr(descendants(item, node => node.tagName === 'a')[0], 'href'), '/visit/#orchard');
    assert.deepEqual(inner.childNodes.filter(node => node.tagName === 'li').map(text), ['Nested preserves', 'Nested pears']);
    assert(hasClass(outer, 'wp-block-list') && hasClass(outer, 'orchard-list-accent'));
    assert.equal(markers(outer)['margin-top'], '12px');
    return { dom, outer, inner };
  };
  await save(catalog, [[rootId('style'), 'lower-roman'], [rootId('start'), '-2'], [rootId('reversed'), 'no'],
    [nestedId('mode'), 'ordered']]);
  assert.match((await apply(catalog.revision, [[rootId('start'), '0']])).error, /newer changes/i);
  const changed = await read();
  const changedRoot = changed[rootIndex], changedItem = changedRoot.innerBlocks[0];
  const expectedAttributes = { ...root.attrs, type: 'lower-roman', start: -2 };
  delete expectedAttributes.reversed;
  assert.deepEqual(changedRoot.attrs, expectedAttributes);
  assert.deepEqual(changedItem.innerContent, firstItem.innerContent);
  assert.deepEqual(changedItem.innerBlocks[nestedIndex].innerBlocks, nested.innerBlocks);
  assert.deepEqual(changedRoot.innerBlocks[1], root.innerBlocks[1]);
  for (const index of [legacyIndex, malformedIndex, adjacentIndex]) assert.deepEqual(changed[index], before[index]);
  const ordered = await render('assistant-list-ordered-options');
  assert.equal(ordered.outer.tagName, 'ol');
  assert.equal(ordered.inner.tagName, 'ol');
  assert.equal(attr(ordered.outer, 'start'), '-2');
  assert.equal(attr(ordered.outer, 'reversed'), undefined);
  assert.equal(attr(ordered.outer, 'type'), undefined);
  assert.equal(markers(ordered.outer)['list-style-type'], 'lower-roman');
  const orderedReview = await review();
  for (const [key, type] of Object.entries(types)) guide(orderedReview, nestedId(key), '0.0.0', 'list-' + key, type);

  await save(orderedReview, [[rootId('start'), '0'], [rootId('reversed'), 'yes']]);
  const note = 'Staff note saved separately in WordPress.';
  assert.equal(await native(`
    $content = str_replace('Original staff note.', '${note}', get_post_field('post_content', ${page}, 'raw'));
    echo wp_json_encode(wp_update_post(wp_slash(['ID' => ${page}, 'post_content' => $content]), true));
  `), page);
  const checkpoint = await review();
  const archive = new Blob([await session.archive()]);
  const checkpointBlocks = await read();
  await save(checkpoint, [[rootId('mode'), 'unordered']]);
  const bulleted = await read();
  const latent = { ...checkpointBlocks[rootIndex].attrs };
  delete latent.ordered;
  assert.deepEqual(bulleted[rootIndex].attrs, latent);
  assert.deepEqual(bulleted[rootIndex].innerBlocks, checkpointBlocks[rootIndex].innerBlocks);
  const unordered = await render('assistant-list-unordered');
  assert.equal(unordered.outer.tagName, 'ul');
  assert.equal(unordered.inner.tagName, 'ol');
  assert.equal(attr(unordered.outer, 'start'), '0');
  assert.notEqual(attr(unordered.outer, 'reversed'), undefined);
  assert.equal(markers(unordered.outer)['list-style-type'], undefined);
  const unorderedReview = await review();
  guide(unorderedReview, rootId('mode'), '0', 'list-mode', 'text');
  for (const key of ['style', 'start', 'reversed']) assert(!unorderedReview.fields.some(item => item.id === rootId(key)));

  const undo = await restoreInOpenRuntime(session, await session.fingerprint(),
    { archive, changeId: checkpoint.revision }, { reopenPost: page });
  assert.equal(undo.restored, true);
  assert.deepEqual(await read(), checkpointBlocks);
  const restored = await render('assistant-list-undo');
  assert.equal(restored.outer.tagName, 'ol');
  assert.equal(attr(restored.outer, 'start'), '0');
  assert.notEqual(attr(restored.outer, 'reversed'), undefined);
  assert.equal(markers(restored.outer)['list-style-type'], 'lower-roman');
  assert(descendants(restored.dom, node => node.tagName === 'p' && text(node) === note).length);
  await save(await review(), [[rootId('start'), ''], [rootId('reversed'), 'no'], [rootId('style'), 'decimal']]);
  const reset = await read();
  assert.equal(reset[rootIndex].attrs.start, undefined);
  assert.equal(reset[rootIndex].attrs.reversed, undefined);
  assert.equal(reset[rootIndex].attrs.type ?? 'decimal', 'decimal');
  const defaults = await render('assistant-list-ordered-defaults');
  assert.equal(defaults.outer.tagName, 'ol');
  for (const key of ['start', 'reversed', 'type']) assert.equal(attr(defaults.outer, key), undefined);
  assert.equal(markers(defaults.outer)['list-style-type'], undefined);
  assert.deepEqual(reset[rootIndex].innerBlocks, checkpointBlocks[rootIndex].innerBlocks);
  console.log('WordPress Lists matched native wrapper, nested blocks, ordered settings and Undo');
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
      ['text_transform', 'none', 'none', 'uppercase', 'uppercase'],
      ['font_style', 'italic', 'italic', 'normal', 'normal'],
      ['line_height_tablet', '1.2em', slider(1.2, 'em'), '1.4em', slider(1.4, 'em')],
      ['letter_spacing_mobile', '-0.4px', slider(-0.4), '-1.2px', slider(-1.2)],
    ] },
    { manual: 'cad2001', assistant: 'cad2002', type: 'text-editor', settings: { editor: '<p>Orchard body copy</p>' }, controls: [
      ['font_family', 'Georgia', 'Georgia', 'Tahoma', 'Tahoma'],
      ['font_size_mobile', '16px', slider(16), '19px', slider(19)],
      ['font_weight', '400', '400', '500', '500'],
      ['line_height', '1.5em', slider(1.5, 'em'), '1.65em', slider(1.65, 'em')],
      ['letter_spacing_tablet', '0.2px', slider(0.2), '0.4px', slider(0.4)],
      ['word_spacing_tablet', '0.1em', slider(0.1, 'em'), '0.25em', slider(0.25, 'em')],
    ] },
    { manual: 'cad4001', assistant: 'cad4002', type: 'button', settings: { text: 'Plan a visit', link: { url: '/visit/' } }, controls: [
      ['font_size', '16px', slider(16), '21px', slider(21)],
      ['font_weight', '400', '400', '600', '600'],
      ['text_decoration', 'none', 'none', 'underline', 'underline'],
      ['word_spacing_mobile', '1px', slider(1), '3px', slider(3)],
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
  const apply = async (revision, edits) => (await session.bridge('assistant-apply', { revision, edits })).json;
  const queries = [
    `Adjust the Heading typography Font Size and Weight, Tablet Line Height and Phone Letter Spacing in "${title}"`,
    `Change the Heading typography Transform and Style in "${title}"`,
    `Adjust Text Editor typography Family, Phone Size, Weight, Line Height, Tablet Letter and Word Spacing in "${title}"`,
    `Adjust Button typography Size, Weight and Decoration and Phone Word Spacing in "${title}"`,
  ];
  const reviews = [];
  for (const query of queries) reviews.push(await session.state('assistant-fields', { query }));
  const [initial] = reviews;
  assert(reviews.every(review => review.revision === initial.revision));
  const byId = new Map(reviews.flatMap(review => review.fields.map(field => [field.id, field])));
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
        const expected = property.replaceAll('_', '-') + ':' + value;
        assert(declarations.some(([, selector, style]) => selector.includes('.elementor-element-' + widget) &&
          style.replace(/[\s"']/g, '').split(';').some(declaration => declaration === expected ||
            (property === 'font_family' && declaration.startsWith(expected + ',')))),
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
  const button = descendants(markup, node => attr(node, 'data-id') === pairs[2].assistant)[0];
  assert(descendants(heading, node => node.tagName === 'h3' && text(node) === 'Orchard heading').length);
  assert(descendants(body, node => node.tagName === 'p' && text(node) === 'Orchard body copy').length);
  assert(descendants(button, node => node.tagName === 'a' && attr(node, 'href') === '/visit/' && text(node).trim() === 'Plan a visit').length);
  for (const [key, value] of [['font_size', '25%'], ['font_weight', '450'], ['line_height_tablet', '-2em'],
    ['letter_spacing_mobile', 'calc(1px + 1em)'], ['font_family', 'Unregistered QA font'],
    ['text_transform', 'sideways'], ['word_spacing_mobile', '51px']]) {
    assert.match((await apply(revision, [{ id: id(pairs[0].assistant, key), value }])).error, /proposed value/i);
  }
  const reset = id(pairs[2].assistant, 'text_decoration');
  assert.deepEqual((await apply(revision, [{ id: reset, value: 'default' }])).data, { saved: [reset], failed: null });
  revision = await session.fingerprint();
  const resetState = await readback();
  assert.equal(resetState.widgets[pairs[2].assistant].settings.typography_text_decoration, '');
  assert.deepEqual(resetState.widgets[pairs[2].assistant].settings.link, pairs[2].settings.link);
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
  console.log('Elementor Heading, Text Editor and Button typography: paired native settings, responsive CSS, preserved bindings, rejection, and '
    + (undone.restored ? 'in-place Undo' : 'full checkpoint restore') + ' passed');
}

async function verifyAssistantElementorImageStyle(session, native) {
  const slider = (size, unit = 'px') => ({ size, unit, sizes: [] });
  const title = 'Orchard Image Style Canary';
  const manual = 'ace1001';
  const assistant = 'ace1002';
  const empty = 'ace2001';
  const bound = 'ace2002';
  const filled = 'ace2003';
  const initialStyles = { height: slider(180), height_tablet: slider(240), 'object-fit': 'cover',
    'object-fit_tablet': 'contain', 'object-position': 'top center', opacity: slider(0.9), opacity_hover: slider(0.45) };
  const controls = [
    ['space_tablet', 'Default', '80%', slider(80, '%'), 'max-width:80%'],
    ['height', '180px', '35vh', slider(35, 'vh'), 'height:35vh'],
    ['object-fit_tablet', 'contain', 'scale down', 'scale-down', 'object-fit:scale-down'],
    ['object-position_mobile', 'top center', 'bottom right', 'bottom right', 'object-position:bottom right'],
    ['opacity', '0.9', '70%', slider(0.7), 'opacity:0.7'],
  ];
  const serialize = value => Buffer.from(JSON.stringify(value)).toString('base64');
  const updates = Object.fromEntries(controls.map(([key, , , stored]) => [key, stored]));
  const { post, url, boundPost } = await native(String.raw`
    $image = imagecreatetruecolor(24, 16);
    imagefilledrectangle($image, 0, 0, 23, 15, imagecolorallocate($image, 125, 65, 20));
    ob_start();
    imagepng($image);
    $file = wp_upload_bits('bagged-image-style.png', null, ob_get_clean());
    if ($file['error']) throw new RuntimeException($file['error']);
    $attachment = wp_insert_attachment(['post_title' => 'Orchard photograph', 'post_mime_type' => 'image/png'], $file['file'], 0, true);
    if (is_wp_error($attachment)) throw new RuntimeException($attachment->get_error_message());
    $post = wp_insert_post(['post_title' => '${title}', 'post_type' => 'page', 'post_status' => 'publish'], true);
    if (is_wp_error($post)) throw new RuntimeException($post->get_error_message());
    update_post_meta($post, '_elementor_template_type', 'wp-page');
    $document = \Elementor\Plugin::$instance->documents->get($post, false);
    $document->set_is_built_with_elementor(true);
    $styles = json_decode(base64_decode('${serialize(initialStyles)}'), true, 16, JSON_THROW_ON_ERROR);
    $updates = json_decode(base64_decode('${serialize(updates)}'), true, 16, JSON_THROW_ON_ERROR);
    $widget = static fn (string $id, array $settings): array => ['id' => $id, 'elType' => 'widget', 'widgetType' => 'image', 'elements' => [],
      'settings' => ['image' => ['id' => $attachment, 'url' => $file['url']], 'image_size' => 'full', 'caption_source' => 'custom',
        'caption' => 'Orchard photograph caption'] + $settings];
    if (!$document->save(['elements' => [['id' => 'ace0000', 'elType' => 'container', 'settings' => ['content_width' => 'full'], 'elements' => [
      $widget('${manual}', array_replace($styles, $updates)),
      $widget('${assistant}', $styles),
      $widget('${empty}', []),
      $widget('${filled}', ['object-fit' => 'fill'] + $styles),
    ]]]])) throw new RuntimeException('Could not save Image style fixture');
    $boundPost = wp_insert_post(['post_title' => '${title} Bindings', 'post_type' => 'page', 'post_status' => 'draft'], true);
    if (is_wp_error($boundPost)) throw new RuntimeException($boundPost->get_error_message());
    update_post_meta($boundPost, '_elementor_template_type', 'wp-page');
    $bound_document = \Elementor\Plugin::$instance->documents->get($boundPost, false);
    $bound_document->set_is_built_with_elementor(true);
    $bound_height = '[elementor-tag id="fixture" name="retired-height-tag" settings="%7B%7D"]';
    if (!$bound_document->save(['elements' => [['id' => 'ace0000', 'elType' => 'container', 'elements' => [
      $widget('${bound}', ['__dynamic__' => ['height_tablet' => $bound_height]] + $styles),
    ]]]])) throw new RuntimeException('Could not save Image binding fixture');
    $url = get_permalink($post);
    echo wp_json_encode(compact('post', 'url', 'boundPost'));
  `);
  const readback = () => native(String.raw`
    $document = \Elementor\Plugin::$instance->documents->get(${post});
    $widgets = array_column($document->get_elements_data()[0]['elements'], null, 'id');
    $file = new \Elementor\Core\Files\CSS\Post(${post});
    $breakpoints = array_map(static fn ($device) => $device->get_value(), \Elementor\Plugin::$instance->breakpoints->get_active_breakpoints());
    echo wp_json_encode(['widgets' => $widgets, 'css' => $file->get_content(), 'breakpoints' => $breakpoints]);
  `);
  const id = (widget, key, page = post) => 'elstyle.' + page + '.' + widget + '.' + key.replaceAll('_', '-');
  const review = await session.state('assistant-fields', { query: `Set the Image Max Width and Height and Normal Opacity in "${title}"` });
  const cropReview = await session.state('assistant-fields', { query: `Change the Image Tablet Object Fit and Phone Object Position in "${title}"` });
  assert.equal(cropReview.revision, review.revision);
  const fields = new Map([...review.fields, ...cropReview.fields].map(field => [field.id, field]));
  for (const [key, current] of controls) {
    const field = fields.get(id(assistant, key));
    assert.equal(field?.current, current, `Missing Image setting ${key}`);
    const target = new URL(field.screen, url);
    assert.equal(target.searchParams.get('bagged_focus'), 'elementor-style');
    assert.equal(target.searchParams.get('bagged_widget'), assistant);
    assert.equal(target.searchParams.get('bagged_control'), key);
  }
  const apply = async (revision, edits) => (await session.bridge('assistant-apply', { revision, edits })).json;
  for (const [widget, key, value] of [[empty, 'object-fit', 'cover'],
    [filled, 'object-position', 'bottom left'], [assistant, 'opacity_hover', '60%']]) {
    const field = id(widget, key);
    assert(!fields.has(field), `Inactive Image setting ${key} should be omitted`);
    assert.match((await apply(review.revision, [{ id: field, value }])).error, /field.*changed/i);
  }
  const bindings = await session.state('assistant-fields', { query: `Change the Image Phone Object Fit in "${title} Bindings"` });
  const boundFit = id(bound, 'object-fit_mobile', boundPost);
  assert(bindings.fields.some(field => field.id === id(bound, 'height', boundPost)), 'The bound fixture must be found by name');
  assert(!bindings.fields.some(field => field.id === boundFit), 'A dynamic height must keep dependent fit unavailable');
  assert.match((await apply(review.revision, [{ id: boundFit, value: 'contain' }])).error, /field.*changed/i);
  for (const [key, value] of [['height', '501px'], ['height', '101vh'], ['opacity', '9%'], ['object-fit_tablet', 'stretch'],
    ['object-position_mobile', '42% 70%']]) {
    assert.match((await apply(review.revision, [{ id: id(assistant, key), value }])).error, /proposed value/i);
  }
  assert.match((await apply(review.revision, [
    { id: id(assistant, 'object-fit_tablet'), value: 'fill' },
    { id: id(assistant, 'object-position_mobile'), value: 'bottom right' },
  ])).error, /hides Object Position/);
  const before = await readback();
  const archive = new Blob([await session.archive()]);
  assert.equal(await session.fingerprint(), review.revision);
  const edits = controls.map(([key, , value]) => ({ id: id(assistant, key), value }));
  const [maxWidth, height, fit, position, opacity] = edits;
  assert.deepEqual((await apply(review.revision, [maxWidth, height, position, fit, opacity])).data,
    { saved: edits.map(edit => edit.id), failed: null });
  const saved = await session.fingerprint();
  const after = await readback();
  assert.deepEqual(after.widgets[assistant].settings, after.widgets[manual].settings);
  for (const widget of [manual, empty, filled]) assert.deepEqual(after.widgets[widget], before.widgets[widget]);
  const rules = after.css.split(/(@media[^{]+\{)/);
  for (const [key, , , , property] of controls) {
    const device = key.match(/_(tablet|mobile)$/)?.[1];
    const media = device ? rules.findIndex(item => item.replace(/\s/g, '').includes(`(max-width:${after.breakpoints[device]}px)`)) : -1;
    if (device) assert(media > 0, `${device} CSS should be present`);
    const declarations = [...rules[media + 1].matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const expected = property.replace(/\s/g, '');
    for (const widget of [manual, assistant]) {
      assert(declarations.some(([, selector, values]) => selector.includes('.elementor-element-' + widget) && selector.includes('img') &&
        !selector.includes(':hover') && values.replace(/\s/g, '').split(';').includes(expected)), `Missing ${key} CSS for ${widget}`);
    }
  }
  assert.match(after.css, /\.elementor-element-ace1002:hover img\{[^{}]*opacity:\s*(?:0?\.45)/);
  const markup = parse(await session.preview(url, 'assistant-elementor-image-style'));
  const figure = descendants(markup, node => attr(node, 'data-id') === assistant)[0];
  assert(descendants(figure, node => node.tagName === 'img').length);
  assert(descendants(figure, node => node.tagName === 'figcaption' && text(node).trim() === 'Orchard photograph caption').length);
  assert.match((await apply(review.revision, [{ id: id(assistant, 'opacity'), value: '80%' }])).error, /newer changes/i);
  const undone = await restoreInOpenRuntime(session, saved, { archive, changeId: review.revision }, { reopenPost: post });
  if (!undone.restored) {
    assert(!undone.changed);
    await importWordPressFiles(session.php, { step: 'importWordPressFiles', wordPressFilesZip: new File([archive], 'bagged.zip') });
    await session.unpack(packages.slice(0, 3));
  }
  assert.deepEqual((await readback()).widgets, before.widgets);
  assert.equal(await session.fingerprint(), review.revision);
  console.log('Elementor Image size, Object Fit, Object Position and Normal opacity: native settings, responsive CSS, unchanged Hover, and recovery passed');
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

async function verifyAssistantAppendPublish(starter) {
  const session = await boot(starter);
  try {
    const draft = await session.php.run({ code: cms + `
      $title = 'Append and publish QA';
      $id = wp_insert_post(['post_type'=>'page','post_status'=>'draft','post_title'=>$title,
          'post_content'=>'<!-- wp:paragraph --><p>Original copy stays.</p><!-- /wp:paragraph -->']);
      echo wp_json_encode(['id' => $id, 'title' => $title]);
    ` });
    assert.equal(draft.exitCode, 0, draft.errors);
    const { id } = draft.json;
    assert(id > 0);
    const [append, status] = [`post.${id}.blocks.paragraph`, `post.${id}.status`];
    const catalog = await session.state('assistant-fields', { query: 'Append a paragraph to Append and publish QA and publish the page.' });
    assert(catalog.fields.some(field => field.id === append));
    assert(catalog.fields.some(field => field.id === status));
    const apply = async edits => (await session.bridge('assistant-apply', { revision: catalog.revision, edits })).json;
    const edit = { id: append, value: 'Walk-ins are welcome.' };
    const pattern = catalog.choices.blockpattern[0].value;
    const misplaced = await apply([edit, { id: `post.${id}.blocks.pattern`, value: pattern }]);
    assert.match(misplaced.error, /structure change on its own/);
    assert.equal(await session.fingerprint(), catalog.revision);
    const result = await apply([{ id: status, value: 'publish' }, edit]);
    assert.deepEqual(result.data?.saved, [append, status], result.error);
    const published = (await session.state()).previewPages.find(page => page.id === id && !page.draft);
    assert(published);
    const preview = await session.preview(published.path, 'append-and-publish');
    const paragraphs = descendants(parse(preview), node => node.tagName === 'p').map(text);
    assert(paragraphs.includes('Original copy stays.'));
    assert(paragraphs.includes('Walk-ins are welcome.'));
    console.log(`${starter}: the reviewed block saved before publication, with overlapping structural changes still rejected.`);
  } finally {
    session.php.exit();
  }
}

async function verifyAssistantPublication(starter) {
  const session = await boot(starter);
  const native = async source => {
    const result = await session.php.run({ code: cms + source });
    assert.equal(result.exitCode, 0, result.errors);
    return result.json;
  };
  try {
    const protectedBody = 'Unlisted fixture body must stay out of the assistant and public response.';
    const fakePassword = 'disposable-publication-fixture-only';
    const fixture = await native(`
      update_option('timezone_string', 'America/New_York');
      $time = current_datetime()->modify('+90 days')->setTime(17, 45);
      $date = $time->format('Y-m-d H:i');
      $when = $time->getTimestamp();
      $utc = gmdate('Y-m-d H:i:s', $when);
      $posts = [];
      foreach (['page' => 'Page', 'food_special' => 'Special'] as $type => $label) {
        foreach (['Direct', 'Reviewed', 'Protected'] as $source) {
          $title = "Orchard $label $source Switchboard";
          $marker = "Orchard $label $source body marker.";
          $locked = $source === 'Protected';
          $content = $locked ? '${protectedBody}' : $marker;
          $post = wp_insert_post(wp_slash([
            'post_type' => $type, 'post_title' => $title, 'post_status' => $locked ? 'publish' : 'draft',
            'post_excerpt' => $content, 'post_content' => '<!-- wp:paragraph --><p>' . $content . '</p><!-- /wp:paragraph -->',
            'post_password' => $locked ? '${fakePassword}' : '',
          ]), true);
          if (is_wp_error($post)) throw new RuntimeException($post->get_error_message());
          $posts[$type][$source] = ['id' => $post, 'title' => $title, 'marker' => $marker, 'url' => get_permalink($post)];
        }
      }
      echo wp_json_encode(compact('posts', 'date', 'when', 'utc'));
    `);
    const readback = id => native(`
      $post = get_post(${id});
      echo wp_json_encode(['status' => $post->post_status, 'local' => $post->post_date, 'utc' => $post->post_date_gmt,
        'cron' => wp_next_scheduled('publish_future_post', [$post->ID]), 'protected' => $post->post_password !== '',
        'url' => get_permalink($post->ID)]);
    `);
    const updateNative = async (id, values) => {
      const data = Buffer.from(JSON.stringify(values)).toString('base64');
      const [code, status] = await native(String.raw`
        $request = new WP_REST_Request('POST', rest_get_route_for_post(${id}));
        $request->set_body_params(json_decode(base64_decode('${data}'), true, 8, JSON_THROW_ON_ERROR));
        $request->set_param('_fields', 'status');
        $response = rest_do_request($request);
        echo wp_json_encode([$response->get_status(), $response->get_data()['status'] ?? null]);
      `);
      assert.equal(code, 200, 'Could not save the native publication state');
      assert.equal(status, values.status);
      return readback(id);
    };
    const catalog = query => session.state('assistant-fields', { query });
    const named = post => catalog('Publication status or schedule for "' + post.title + '"');
    const operations = (review, post) => review.fields.filter(field =>
      /^(?:post|block|widget|elementor|elstyle)$/.test(field.id.split('.')[0]) && field.id.split('.')[1] === String(post.id));
    const field = (review, id) => review.fields.find(candidate => candidate.id === id);
    const apply = async (revision, edits) => (await session.bridge('assistant-apply', { revision, edits })).json;
    const change = async (review, id, value) => {
      const result = await apply(review.revision, [{ id, value }]);
      assert.deepEqual(result.data, { saved: [id], failed: null }, result.error);
    };
    const manifest = async () => {
      const result = await session.php.run({ scriptPath: '/bagged-layouts/workspace-portfolio.php', method: 'POST' });
      assert(result.json?.success && !result.json.data.limitExceeded, 'Expected a small eligible PDF manifest');
      return result.json.data.pages;
    };
    const inWorkspace = async post => (await session.state()).previewPages.find(page => page.id === post.id);
    const inExport = async post => (await manifest()).some(page => page.key === 'post-' + post.id);
    const publicArchive = async () => session.preview('/specials/', null);

    for (const [type, { Direct: direct, Reviewed: reviewed, Protected: locked }] of Object.entries(fixture.posts)) {
      const status = 'post.' + reviewed.id + '.status';
      const schedule = 'post.' + reviewed.id + '.schedule';
      const visibility = 'post.' + locked.id + '.visibility';
      const protectedReview = await named(locked);
      assert.deepEqual(operations(protectedReview, locked).map(({ id, type }) => [id, type]), [[visibility, 'guide']]);
      assert.equal(operations(await catalog('publication status and schedule'), locked).length, 0);
      for (const result of [protectedReview, await catalog('Edit the page and Special body copy')]) {
        assert(!JSON.stringify(result).includes(protectedBody));
        assert(!JSON.stringify(result).includes(fakePassword));
      }
      assert((await readback(locked.id)).protected);
      const protectedHtml = await session.preview(locked.url, null);
      assert.match(protectedHtml, /post-password-form/);
      assert(!protectedHtml.includes(protectedBody));
      assert(!await inExport(locked));

      const review = await named(reviewed);
      assert.deepEqual(new Set(review.choices[field(review, status)?.options]?.map(option => option.value)),
        new Set(['draft', 'pending', 'publish', 'private']));
      for (const next of ['pending', 'publish', 'private', 'draft']) {
        const manual = await updateNative(direct.id, { status: next });
        const proposal = await named(reviewed);
        await change(proposal, status, next);
        const actual = await readback(reviewed.id);
        assert.equal(actual.status, manual.status);
        assert.equal(actual.protected, false);
        assert.equal(actual.cron, false);
        if (next === 'publish') {
          assert.match((await session.preview(actual.url, null)), new RegExp(reviewed.marker));
          assert.equal((await inWorkspace(reviewed))?.draft, false);
          assert(await inExport(reviewed));
          if (type === 'food_special') assert((await publicArchive()).includes(reviewed.title));
          reviewed.url = actual.url;
        } else if (next === 'private') {
          const hidden = await session.request(reviewed.url, { method: 'GET' });
          assert.equal(hidden.httpStatusCode, 404);
          assert(!hidden.text.includes(reviewed.marker));
          assert(!await inWorkspace(reviewed));
          assert(!await inExport(reviewed));
          if (type === 'food_special') assert(!(await publicArchive()).includes(reviewed.title));
          const ordinary = await catalog('publication status and schedule');
          const partial = await catalog(reviewed.title.replace(' Switchboard', ''));
          assert.equal(operations(ordinary, reviewed).length, 0);
          assert.equal(operations(partial, reviewed).length, 0);
          const metadata = operations(await named(reviewed), reviewed);
          assert(metadata.some(item => item.id === status));
          assert(metadata.every(item => [status, schedule, 'post.' + reviewed.id + '.visibility'].includes(item.id)));
        }
      }

      const before = await named(reviewed);
      for (const invalid of ['2028-02-30 17:45', fixture.date.replace(' ', 'T'), fixture.date + ':00', '2000-01-01 10:00']) {
        assert.equal(typeof (await apply(before.revision, [{ id: schedule, value: invalid }])).error, 'string');
      }
      const conflict = await apply(before.revision, [{ id: schedule, value: fixture.date }, { id: status, value: 'pending' }]);
      assert.equal(typeof conflict.error, 'string');
      assert.equal(await session.fingerprint(), before.revision);
      const manual = await updateNative(direct.id, { status: 'future', date: fixture.date.replace(' ', 'T') + ':00' });
      const proposal = await named(reviewed);
      await change(proposal, schedule, fixture.date);
      const future = await readback(reviewed.id);
      assert.deepEqual([future.status, future.local, future.utc, future.cron], ['future', fixture.date + ':00', fixture.utc, fixture.when]);
      assert.deepEqual([future.status, future.local, future.utc, future.cron], [manual.status, manual.local, manual.utc, manual.cron]);
      const hidden = await session.request(reviewed.url, { method: 'GET' });
      assert.equal(hidden.httpStatusCode, 404);
      assert(!hidden.text.includes(reviewed.marker));
      assert(!await inWorkspace(reviewed));
      assert(!await inExport(reviewed));
      if (type === 'food_special') assert(!(await publicArchive()).includes(reviewed.title));
      assert.equal(operations(await catalog('publication status and schedule'), reviewed).length, 0);
      const scheduled = await named(reviewed);
      const metadata = operations(scheduled, reviewed);
      assert(metadata.some(item => item.id === status));
      assert(metadata.every(item => [status, schedule, 'post.' + reviewed.id + '.visibility'].includes(item.id)));
      const stale = await apply(proposal.revision, [{ id: status, value: 'draft' }]);
      assert.match(stale.error, /newer changes/i);
      assert.equal(await session.fingerprint(), scheduled.revision);
      const archive = new Blob([await session.archive()]);

      await updateNative(direct.id, { status: 'draft' });
      await change(await named(reviewed), status, 'draft');
      const draft = await readback(reviewed.id);
      assert.equal(draft.status, 'draft');
      assert.equal(draft.cron, false);
      const now = await native("echo wp_json_encode(current_datetime()->format('Y-m-d\\TH:i:s'));");
      await updateNative(direct.id, { status: 'publish', date: now });
      await change(await named(reviewed), status, 'publish');
      const published = await readback(reviewed.id);
      assert.equal(published.status, 'publish');
      assert.equal(published.cron, false);
      assert(Date.parse(published.utc.replace(' ', 'T') + 'Z') < fixture.when * 1000);
      assert((await session.preview(published.url, null)).includes(reviewed.marker));
      assert(await inExport(reviewed));

      const undone = await restoreInOpenRuntime(session, await session.fingerprint(),
        { archive, changeId: scheduled.revision }, { reopenPost: reviewed.id });
      assert.equal(undone.restored, true);
      assert.equal(await session.fingerprint(), scheduled.revision);
      assert.deepEqual(await readback(reviewed.id), future);
      assert(!await inWorkspace(reviewed));
      assert(!await inExport(reviewed));
      console.log(starter + ': ' + type + ' native and assistant publication, scheduling, protection, and Undo passed');
    }
    await verifyPublicationRole(session, fixture.date);
  } finally {
    session.php.exit();
  }
}

async function verifyPublicationRole(session, date) {
  const result = await session.php.run({
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: encoder.encode(JSON.stringify({ action: 'change-id' })),
    code: cms + String.raw`
      ob_start();
      require '/bagged-layouts/workspace.php';
      ob_end_clean();
      require_once '/bagged-layouts/workspace-assistant.php';
      $role = 'bagged_publication_contributor';
      add_role($role, 'Publication fixture contributor', ['read' => true, 'edit_pages' => true, 'edit_posts' => true]);
      $user = wp_insert_user(['user_login' => 'publication-fixture-contributor', 'user_pass' => wp_generate_password(), 'role' => $role]);
      if (is_wp_error($user)) throw new RuntimeException($user->get_error_message());
      $fixtures = [];
      foreach (['page', 'food_special'] as $type) {
        foreach (['WordPress', 'Assistant'] as $path) {
          $post = wp_insert_post(['post_type' => $type, 'post_status' => 'draft', 'post_author' => $user,
            'post_title' => "Contributor $type $path fixture", 'post_content' => 'Contributor fixture body'], true);
          if (is_wp_error($post)) throw new RuntimeException($post->get_error_message());
          $fixtures[$type][$path] = $post;
        }
      }
      wp_set_current_user($user);
      $rest = static function (int $post, string $status): int {
        $request = new WP_REST_Request('POST', rest_get_route_for_post($post));
        $request->set_body_params(['status' => $status]);
        return rest_do_request($request)->get_status();
      };
      $apply = static function (string $id, string $value): array {
        ob_start();
        bagged_workspace_assistant('assistant-apply', ['revision' => bagged_workspace_change_id(), 'edits' => [compact('id', 'value')]]);
        return json_decode(ob_get_clean(), true, 8, JSON_THROW_ON_ERROR);
      };
      $report = [];
      foreach ($fixtures as $type => $posts) {
        $manual = $posts['WordPress'];
        $assistant = $posts['Assistant'];
        $key = "post.$assistant";
        $allowed = "$key.status";
        $catalog = bagged_assistant_catalog('Publication status for "' . get_the_title($assistant) . '"');
        $options = $catalog->fields[$allowed]['options'] ?? '';
        $report[$type] = [
          'canEdit' => current_user_can('edit_post', $assistant),
          'canPublish' => current_user_can(get_post_type_object($type)->cap->publish_posts),
          'choices' => array_column($catalog->choices[$options] ?? [], 'value'),
          'fullStatus' => $options === 'status',
          'schedule' => isset($catalog->fields["$key.schedule"]),
          'allowed' => [],
        ];
        foreach (['pending', 'draft'] as $status) {
          $restCode = $rest($manual, $status);
          $saved = $apply($allowed, $status);
          $report[$type]['allowed'][$status] = [$restCode, $saved['data']['saved'] === [$allowed],
            get_post_status($manual), get_post_status($assistant)];
        }
        $report[$type]['denied'] = [];
        foreach (['publish', 'private', 'future'] as $status) {
          $report[$type]['denied'][$status] = [$rest($manual, $status), isset($apply($allowed, $status)['error'])];
        }
        $report[$type]['scheduleDenied'] = isset($apply("$key.schedule", '${date}')['error']);
        $report[$type]['final'] = [get_post_status($manual), get_post_status($assistant)];
      }
      echo wp_json_encode($report);
    `,
  });
  assert.equal(result.exitCode, 0, result.errors);
  for (const type of ['page', 'food_special']) {
    const evidence = result.json[type];
    assert.equal(evidence.canEdit, true);
    assert.equal(evidence.canPublish, false);
    assert.deepEqual(new Set(evidence.choices), new Set(['pending', 'draft']));
    assert.equal(evidence.fullStatus, false);
    assert.equal(evidence.schedule, false);
    assert.deepEqual(evidence.allowed, { pending: [200, true, 'pending', 'pending'], draft: [200, true, 'draft', 'draft'] });
    assert.deepEqual(evidence.denied, { publish: [403, true], private: [403, true], future: [403, true] });
    assert.equal(evidence.scheduleDenied, true);
    assert.deepEqual(evidence.final, ['draft', 'draft']);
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
    await verifyPrimaryPublicationVisibility(session);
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
    assert.equal(imported.draftIds.length, 1);
    assert((await session.state()).previewPages.some(page =>
      page.id === imported.draftIds[0] && page.draft && page.label === 'Imported menu'));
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

async function verifySharedIdentity(native) {
  const [original, replacement] = await native(`echo wp_json_encode(get_posts([
    'post_type' => 'attachment', 'post_status' => 'inherit', 'post_mime_type' => 'image', 'fields' => 'ids', 'numberposts' => 2,
  ]));`);
  assert(original && replacement, 'Bakery needs two fixture images for identity sync');
  const kit = '$kit = \\Elementor\\Plugin::$instance->kits_manager->get_active_kit(); ';
  const identity = () => native(kit + `echo wp_json_encode([
    (int) get_theme_mod('custom_logo'), (int) get_option('site_icon'),
    (int) $kit->get_settings('site_logo')['id'], (int) $kit->get_settings('site_favicon')['id'],
  ]);`);
  await native(`set_theme_mod('custom_logo', ${original}); update_option('site_icon', ${replacement});`);
  assert.deepEqual(await identity(), [original, replacement, original, replacement]);
  const saved = await native(kit + `echo wp_json_encode($kit->save(['settings' => [
    'post_status' => 'publish',
    'site_logo' => ['id' => ${replacement}, 'url' => wp_get_attachment_url(${replacement})],
    'site_favicon' => ['id' => ${original}, 'url' => wp_get_attachment_url(${original})],
  ]]));`);
  assert.equal(saved, true);
  assert.deepEqual(await identity(), [replacement, original, replacement, original]);
  await native(`set_theme_mod('custom_logo', ${original}); delete_option('site_icon');`);
  assert.deepEqual(await identity(), [original, 0, original, 0]);
  const config = await native(kit + `
    $key = \\Elementor\\Core\\Settings\\Page\\Manager::META_KEY;
    $saved = $kit->get_meta($key);
    $saved['site_logo'] = ['id' => ${replacement}, 'url' => wp_get_attachment_url(${replacement})];
    $kit->update_meta($key, wp_slash($saved));
    $elementor = \\Elementor\\Plugin::$instance;
    $elementor->editor->set_edit_mode(true);
    $config = $elementor->documents->ajax_get_document_config(['id' => $kit->get_main_id()]);
    echo wp_json_encode([
      $config['settings']['settings']['site_logo']['id'],
      $config['settings']['controls']['site_logo']['default']['id'],
      $kit->get_meta($key)['site_logo']['id'],
    ]);
  `);
  assert.deepEqual(config, [original, original, replacement], 'Opening a stale kit should show the WordPress logo without writing');
  await native("remove_theme_mod('custom_logo');");
  assert.deepEqual(await identity(), [0, 0, 0, 0]);
}

async function verifyScopedGeneralSettings(session, native) {
  const path = '/wp-admin/options-general.php?bagged_focus=site-title';
  const html = await session.preview(path, null, true);
  const policyStyle = /tr:has\(:is\(#siteurl,#home,#new_admin_email,#users_can_register,#default_role\)\)\{display:none\}/;
  assert(policyStyle.test(html), 'General Settings rows should be hidden before first paint');
  assert(html.search(policyStyle) < html.indexOf('<form method="post" action="options.php"'));
  const form = descendants(parse(html), node => node.tagName === 'form' && attr(node, 'action') === 'options.php')[0];
  const inputs = descendants(form, node => node.tagName === 'input');
  const input = name => inputs.find(node => attr(node, 'name') === name);
  const nonce = attr(input('_wpnonce'), 'value');
  assert(nonce && ['blogname', 'blogdescription', 'site_icon', 'date_format_custom', 'time_format_custom'].every(input));
  const submit = values => session.request('/wp-admin/options.php', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: encoder.encode(new URLSearchParams({ action: 'update', option_page: 'general', _wpnonce: nonce, _wp_http_referer: path, ...values }).toString()),
  }, true);
  const infrastructure = () => native(`echo wp_json_encode(array_map('get_option', [
    'admin_email', 'new_admin_email', 'siteurl', 'home', 'users_can_register', 'default_role',
  ]));`);
  const initial = await infrastructure();
  const saved = await submit({ option_page: ' general ', blogname: 'General settings QA', timezone_string: 'UTC+5.5', new_admin_email: 'bad@example.invalid',
    siteurl: 'https://bad.example.invalid', home: 'https://bad.example.invalid', users_can_register: '1', default_role: 'administrator' });
  assert.equal(saved.httpStatusCode, 302);
  assert.deepEqual(await infrastructure(), initial);
  assert.deepEqual(await native("echo wp_json_encode([get_option('blogname'), (float) get_option('gmt_offset'), get_option('timezone_string')]);"),
    ['General settings QA', 5.5, '']);
  const autosave = await submit({ blogdescription: 'General settings autosaved tagline', bagged_autosave_fields: 'blogdescription' });
  assert.equal(autosave.json.success, true);
  assert.equal(await native("echo wp_json_encode(get_option('blogdescription'));"), 'General settings autosaved tagline');
  for (const response of [await session.request('/wp-admin/options.php', { method: 'GET' }, true),
    await submit({ option_page: ' options ', page_options: 'admin_email', admin_email: 'bad@example.invalid' })]) {
    assert.equal(response.httpStatusCode, 302);
    assert.match(response.headers.location[0], /options-general\.php$/);
  }
  const rest = method => native(`
    $request = new WP_REST_Request('${method}', '/wp/v2/settings');
    $request->set_body_params(['title' => 'REST settings QA', 'email' => 'bad@example.invalid', 'url' => 'https://bad.example.invalid']);
    $response = rest_do_request($request);
    echo wp_json_encode([$response->get_status(), $response->get_data()]);
  `);
  const [status, settings] = await rest('POST');
  assert.equal(status, 200);
  assert.equal(settings.title, 'REST settings QA');
  assert(!Object.hasOwn(settings, 'email') && !Object.hasOwn(settings, 'url'));
  assert.deepEqual(await infrastructure(), initial);

  const configPath = '/wordpress/wp-config.php';
  const config = session.php.readFileAsText(configPath);
  try {
    session.php.writeFile(configPath, config.split('\n').filter(line => !line.includes('BAGGED_WORKSPACE_ORIGIN')).join('\n'));
    assert(!policyStyle.test(await session.preview(path, null, true)), 'Ordinary WordPress should retain the General Settings rows');
    const [normalStatus, normalSettings] = await rest('GET');
    assert.equal(normalStatus, 200);
    assert(Object.hasOwn(normalSettings, 'email') && Object.hasOwn(normalSettings, 'url'));
  } finally {
    session.php.writeFile(configPath, config);
  }
}

async function verifySetupDestinations(starter) {
  console.log(starter + ': preparing isolated WordPress for homepage and menu checks');
  const session = await boot(starter);
  try {
    const initial = await session.state();
    const directory = join(results, starter, 'setup-checkpoints');
    await mkdir(directory, { recursive: true });
    const save = async key => saveCheckpoint(session, directory, key, await session.fingerprint());
    const native = async code => {
      const response = await session.php.run({ code: cms + code });
      assert.equal(response.exitCode, 0, response.errors);
      return response.text ? response.json : undefined;
    };
    const open = async (key, expectedFocus) => {
      const current = await session.state();
      const path = nativeScreen(current, key);
      const target = key === 'reading' ? { kind: 'settings', field: 'homepage' } : { kind: 'navigation' };
      const inspected = await session.state('inspect', target);
      assert.equal(inspected.screen, path, 'Sidebar and Inspect should open the same setup destination');
      const url = new URL(path, current.siteOrigin);
      assert.equal(url.searchParams.get('bagged_focus'), expectedFocus);
      return parse(await session.preview(path, null, true));
    };
    const field = (document, id) => descendants(document, node => attr(node, 'id') === id)[0];
    const selectedValue = select => attr(descendants(select, node => node.tagName === 'option' &&
      attr(node, 'selected') !== undefined)[0], 'value');
    const homeId = async () => (await session.state()).previewPages.find(page => page.path === '/').id;
    const header = async () => {
      const document = parse(await session.preview('/', null));
      const menu = descendants(document, node => node.tagName === 'nav' && attr(node, 'aria-label') === 'Main navigation')[0];
      return menu ? descendants(menu, node => node.tagName === 'a').map(link => text(link).trim()) : [];
    };
    const homePage = async status => {
      const id = await native("echo wp_json_encode(wp_insert_post(['post_type' => 'page', 'post_status' => '" + status +
        "', 'post_title' => 'Setup QA Home', 'post_content' => '<p>Setup homepage content sentinel.</p>'], true));");
      assert(Number.isInteger(id) && id > 0);
      return id;
    };
    const setHome = id => native("update_option('page_on_front', " + id + "); update_option('show_on_front', 'page');");

    if (starter === 'bakery') {
      await verifySharedIdentity(native);
      console.log('Bakery: shared WordPress and Elementor logo and favicon replacement, removal and stale editor config passed');
      const fixture = initial.pages.home.id;
      const about = initial.pages.about.id;
      const postEditor = (id, action) => `/wp-admin/post.php?post=${id}&action=${action}`;
      const builderMode = (id, enabled) => native(`\\Elementor\\Plugin::$instance->documents->get(${id})->set_is_built_with_elementor(${enabled});`);
      for (const [key, action] of [['home', 'elementor'], ['menu', 'elementor'], ['about', 'edit'], ['visit', 'elementor']]) {
        assert.equal(nativeScreen(initial, key), postEditor(initial.pages[key].id, action));
      }
      await open('navigation', 'header-links');
      assert.equal(selectedValue(field(await open('reading', 'homepage'), 'page_on_front')), String(fixture));
      const replacement = await homePage('publish');
      await setHome(replacement);
      assert.equal(await homeId(), replacement);
      assert.match(await session.preview('/', null), /Setup homepage content sentinel/);
      assert.equal(nativeScreen(await session.state(), 'home'), '/wp-admin/post.php?post=' + fixture + '&action=elementor');
      await native("wp_update_post(['ID' => " + fixture + ", 'post_status' => 'draft'], true);");
      assert.equal(nativeScreen(await session.state(), 'home'), postEditor(fixture, 'elementor'),
        'The existing Home fixture remains editable when it is a draft');
      await builderMode(fixture, false);
      assert.equal(nativeScreen(await session.state(), 'home'), postEditor(fixture, 'edit'));
      assert.match(await session.preview(postEditor(fixture, 'edit'), null, true), /"shortcuts":\["home"\]/);
      const homeInspect = await session.state('inspect', { kind: 'post', field: 'content', id: fixture, block: '0' });
      assert.equal(homeInspect.screen, `${postEditor(fixture, 'edit')}&bagged_focus=block&bagged_block=0`);
      await builderMode(fixture, true);
      assert.equal(nativeScreen(await session.state(), 'home'), postEditor(fixture, 'elementor'));
      await native("wp_update_post(['ID' => " + about + ", 'post_status' => 'pending'], true);");
      assert.equal(nativeScreen(await session.state(), 'about'), postEditor(about, 'edit'),
        'The existing About fixture remains editable while pending');
      await builderMode(about, true);
      assert.equal(nativeScreen(await session.state(), 'about'), postEditor(about, 'elementor'));
      assert.match(await session.preview(postEditor(about, 'elementor'), null, true), /"shortcuts":\["about"\]/);
      await builderMode(about, false);
      assert.equal(nativeScreen(await session.state(), 'about'), postEditor(about, 'edit'));
      await native('wp_trash_post(' + fixture + ');');
      const trashed = await session.state();
      assert(!Object.hasOwn(trashed.pages, 'home'));
      assert.throws(() => nativeScreen(trashed, 'home'), /Open Manage pages to restore it/);
      assert.equal(await homeId(), replacement);
      console.log('Bakery: replacement storefront root, switching editors on draft Home and pending About, and missing fixture fallback passed');
      return;
    }

    const blank = await open('reading', 'homepage-setup');
    const logo = await session.state('inspect', { kind: 'identity', field: 'logo' });
    const logoEditor = new URL(logo.screen, initial.siteOrigin);
    assert.equal(logoEditor.pathname, '/wp-admin/customize.php');
    assert.equal(logoEditor.searchParams.get('autofocus[control]'), 'custom_logo');
    assert.equal(logoEditor.searchParams.get('bagged_focus'), 'logo');
    assert.match(text(field(blank, 'bagged-setup-guidance')), /Create and publish a page first/);
    const create = await open('navigation', 'header-create');
    assert(field(create, 'menu-name'));
    assert.match(text(field(create, 'bagged-setup-guidance')), /Publish a page to add it as a link/);
    const home = await homePage('draft');
    const drafts = await open('reading', 'homepage-setup');
    assert.match(text(field(drafts, 'bagged-setup-guidance')), /Open a draft below and publish it/);
    assert(descendants(drafts, node => node.tagName === 'a' && text(node).trim() === 'Setup QA Home').length);
    await native("wp_update_post(['ID' => " + home + ", 'post_status' => 'publish'], true);");
    const reading = await open('reading', 'homepage');
    assert(descendants(field(reading, 'page_on_front'), node => attr(node, 'value') === String(home)).length);
    const beforeHome = await save('before-homepage');
    await setHome(home);
    const assignedHome = await save('assigned-homepage');
    assert.equal(selectedValue(field(await open('reading', 'homepage'), 'page_on_front')), String(home));
    assert.match(await session.preview('/', null), /Setup homepage content sentinel/);
    await restoreDatabase(session, beforeHome);
    assert.equal(await homeId(), undefined);
    await restoreDatabase(session, assignedHome);
    assert.equal(await homeId(), home);

    const menu = await native("echo wp_json_encode(wp_create_nav_menu('Setup QA menu'));");
    assert(Number.isInteger(menu) && menu > 0);
    const locations = await open('navigation', 'header-location');
    assert(descendants(field(locations, 'locations-primary'), node => attr(node, 'value') === String(menu)).length);
    assert.deepEqual(await header(), []);
    await native("set_theme_mod('nav_menu_locations', ['primary' => " + menu + '] + get_nav_menu_locations());');
    const empty = await open('navigation', 'header-links');
    assert(field(empty, 'menu-to-edit'));
    assert.deepEqual(await header(), []);
    const visit = await native("echo wp_json_encode(wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Setup QA Visit'], true));");
    assert(Number.isInteger(visit) && visit > 0);
    const editLink = (item, page, label, position) => native('echo wp_json_encode(wp_update_nav_menu_item(' + menu + ', ' + item +
      ", ['menu-item-type' => 'post_type', 'menu-item-object' => 'page', 'menu-item-object-id' => " + page +
      ", 'menu-item-title' => '" + label + "', 'menu-item-status' => 'publish', 'menu-item-position' => " + position + ']));');
    const homeLink = await editLink(0, home, 'Home setup link', 1);
    const visitLink = await editLink(0, visit, 'Visit setup link', 2);
    assert(Number.isInteger(homeLink) && Number.isInteger(visitLink));
    const itemEditor = await session.state('inspect', { kind: 'navigation', id: homeLink });
    const itemUrl = new URL(itemEditor.screen, initial.siteOrigin);
    assert.equal(itemUrl.searchParams.get('menu'), String(menu));
    assert.equal(itemUrl.searchParams.get('bagged_menu_item'), String(homeLink));
    assert.deepEqual(await header(), ['Home setup link', 'Visit setup link']);
    const beforeMenuEdit = await save('before-menu-rename');
    await editLink(homeLink, home, 'Welcome setup link', 2);
    await editLink(visitLink, visit, 'Visit setup link', 1);
    const afterMenuEdit = await session.fingerprint();
    assert.notEqual(afterMenuEdit, beforeMenuEdit.changeId);
    const primaryEditor = await open('navigation', 'header-links');
    assert.match(text(field(primaryEditor, 'menu-to-edit')), /Welcome setup link/);
    assert.equal(selectedValue(field(await open('reading', 'homepage'), 'page_on_front')), String(home));
    assert.deepEqual(await header(), ['Visit setup link', 'Welcome setup link']);
    await open('navigation', 'header-links');
    assert.equal(await session.fingerprint(), afterMenuEdit, 'Entering and leaving native editors must not change saved data');
    await restoreDatabase(session, beforeMenuEdit);
    assert.deepEqual(await header(), ['Home setup link', 'Visit setup link']);
    assert.equal(await homeId(), home);
    assert((await session.state()).previewPages.some(page => page.id === visit && !page.draft));
    console.log('Scratch: homepage prerequisites, Reading selection, and homepage restore passed');
    console.log('Scratch: new, unassigned and assigned-empty menus, published page links, rename/reorder, read-only visits, and menu restore passed');
    await verifyScopedGeneralSettings(session, native);
    console.log('Scratch: scoped General Settings native Save, autosave, REST settings, and ordinary WordPress controls passed');
  } finally {
    session.php.exit();
  }
}

const nativeControlModes = new Map([
  ['--assistant-image-links', verifyAssistantImageLinks],
  ['--assistant-image-replacement', verifyAssistantImageReplacement],
  ['--assistant-elementor-typography', verifyAssistantElementorTypography],
  ['--assistant-elementor-image-style', verifyAssistantElementorImageStyle],
]);
const args = process.argv.slice(2);
if (args.includes('--bakery-season-menus')) {
  await verifyBakerySeasonMenus();
  console.log(`Seasonal storefront previews saved in ${results}`);
} else {
  const nativeControls = args.filter(argument => nativeControlModes.has(argument)).map(argument => nativeControlModes.get(argument));
  const [selected] = args.filter(argument => !nativeControlModes.has(argument) &&
    !['--setup-destinations', '--assistant-catalog', '--assistant-publication', '--assistant-list', '--assistant-append-publish'].includes(argument));
  assert(selected === undefined || Object.hasOwn(cases, selected), 'Select bakery or scratch.');
  const verify = args.includes('--setup-destinations') ? verifySetupDestinations
    : args.includes('--assistant-list') ? verifyListStarter
    : nativeControls.length ? starter => verifyNativeAssistantControls(starter, nativeControls)
    : args.includes('--assistant-append-publish') ? verifyAssistantAppendPublish
    : args.includes('--assistant-publication') ? verifyAssistantPublication
    : args.includes('--assistant-catalog') ? verifyAssistantCatalog : verifyStarter;
  for (const starter of selected ? [selected] : Object.keys(cases)) await verify(starter);
  console.log(`Editor regression previews saved in ${results}`);
}
