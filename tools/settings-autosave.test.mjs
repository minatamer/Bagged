import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../wp-content/themes/food-site/assets/settings-autosave.js', import.meta.url), 'utf8');

function settingsForm(data, allowed, screen = 'options-general.php', id = '') {
  let now = 100;
  const events = new Map();
  const requests = [];
  const form = { id, method: 'post', entries: data, getAttribute: () => screen === 'nav-menus.php' ? '' : 'options.php',
    checkValidity: () => true, addEventListener(name, handler) { events.set(name, handler); } };
  const window = {
    location: new URL(`https://wpsandbox.wordpress.net/scope:demo/wp-admin/${screen}`),
    baggedAutosaveFields: allowed,
    wpNavMenu: { menusChanged: false },
    jQuery: () => ({ one: (name, handler) => events.set(name, handler) }),
  };
  let respond = async () => ({ ok: true, json: async () => ({ success: true }), text: async () => '<div id="message" class="updated"></div>' });
  runInNewContext(script, {
    window, document: { querySelector: () => form, hidden: false }, Date: { now: () => now },
    URL, URLSearchParams, AbortSignal, FormData: function (element) { return Object.entries(element.entries); },
    DOMParser: class { parseFromString() { return { querySelector: selector => selector === '#message.updated' }; } },
    fetch: async (url, options) => {
      const body = Object.fromEntries(options.body);
      requests.push({ path: url.pathname, search: url.search, body });
      return respond(body);
    },
  });
  return {
    api: window.createBaggedSettingsAutosave(screen), requests,
    advance(milliseconds) { now += milliseconds; },
    respondWith(handler) { respond = handler; },
    menuItemAdded() {
      const handler = events.get('menu-item-added');
      events.delete('menu-item-added');
      handler?.();
    },
    submit() {
      let intercepted = false;
      events.get('submit')({ preventDefault() { intercepted = true; } });
      return intercepted;
    },
  };
}

test('a native settings edit submits only changed options after a pause and reuses the form nonce', async () => {
  const fields = { blogname: 'Bakery', admin_email: 'admin@example.org', option_page: 'general', _wpnonce: 'native' };
  const { api, advance, requests, respondWith } = settingsForm(fields, ['blogname']);
  let complete;
  respondWith(() => new Promise(resolve => { complete = resolve; }));
  api.autosave();
  fields.blogname = 'Bakery Cafe';
  api.autosave();
  advance(2000);
  api.autosave();
  assert.equal(requests.length, 0);
  advance(250);
  api.autosave();
  assert.equal(api.read().busy, true);
  assert.equal(requests[0].path, '/scope:demo/wp-admin/options.php');
  assert.equal(requests[0].body.bagged_autosave_fields, 'blogname');
  assert.equal(requests[0].body._wpnonce, 'native');
  assert.equal(Object.hasOwn(requests[0].body, 'admin_email'), false);
  complete({ ok: true, json: async () => ({ success: true }) });
  assert.equal((await api.flush()).outcome, 'saved');
  assert.equal(api.read().dirty, false);
  fields.admin_email = 'new@example.org';
  assert.equal((await api.flush()).outcome, 'manual');
  assert.equal(requests.length, 1);
});

test('Preview can flush a newer option edited during the prior write and retry a failed save', async () => {
  const fields = { date_format: 'F j, Y', date_format_custom: 'F j, Y' };
  const { api, requests, respondWith } = settingsForm(fields, ['date_format']);
  fields.date_format = '\\c\\u\\s\\t\\o\\m';
  fields.date_format_custom = 'Y/m/d';
  respondWith(async () => ({ ok: false }));
  assert.equal((await api.flush()).outcome, 'retry');
  assert.equal(api.read().dirty, true);
  respondWith(async body => {
    if (body.date_format_custom === 'Y/m/d') fields.date_format_custom = 'd/m/Y';
    return { ok: true, json: async () => ({ success: true }) };
  });
  assert.equal((await api.flush()).outcome, 'saved');
  assert.deepEqual(requests.map(request => request.body.date_format_custom), ['Y/m/d', 'Y/m/d', 'd/m/Y']);
  assert.equal(requests[2].body.bagged_autosave_fields, 'date_format');
});

test('selecting a static homepage waits for the page choice', async () => {
  const fields = { show_on_front: 'posts', page_on_front: '0' };
  const { api, requests } = settingsForm(fields, Object.keys(fields), 'options-reading.php');
  fields.show_on_front = 'page';
  assert.equal((await api.flush()).outcome, 'incomplete');
  assert.equal(requests.length, 0);
  fields.page_on_front = '6';
  assert.equal((await api.flush()).outcome, 'saved');
  assert.equal(requests[0].body.bagged_autosave_fields, 'show_on_front,page_on_front');
});

test('existing menu edits send the native serialized item fields and first-menu creation stays explicit', async () => {
  const fields = { action: 'update', menu: '4', 'menu-item-title[7]': 'Visit', 'update-nav-menu-nonce': 'native' };
  const { api, requests } = settingsForm(fields, [], 'nav-menus.php', 'update-nav-menu');
  fields['menu-item-title[7]'] = 'Find us';
  assert.equal((await api.flush()).outcome, 'saved');
  assert.deepEqual(JSON.parse(requests[0].body['nav-menu-data']), [
    { name: 'action', value: 'update' }, { name: 'menu', value: '4' },
    { name: 'menu-item-title[7]', value: 'Find us' }, { name: 'update-nav-menu-nonce', value: 'native' },
  ]);
  const empty = { action: 'update', menu: '0', 'menu-name': '' };
  const first = settingsForm(empty, [], 'nav-menus.php', 'update-nav-menu');
  empty['menu-name'] = 'Primary';
  assert.equal((await first.api.flush()).outcome, 'manual');
  assert.equal(first.requests.length, 0);
});

test('opening a menu does not autosave when WordPress initializes its parent and order dropdowns', async () => {
  const fields = { action: 'update', menu: '4', 'menu-item-title[7]': 'Home',
    'menu-item-parent-id[7]': '0', 'menu-item-position[7]': '1', 'update-nav-menu-nonce': 'native' };
  const { api, advance, requests } = settingsForm(fields, [], 'nav-menus.php', 'update-nav-menu');
  api.autosave();
  fields['menu-item-parent[7]'] = '0';
  fields['menu-item-order[7]'] = '1';
  api.autosave();
  assert.equal(api.read().dirty, false);
  advance(2500);
  api.autosave();
  assert.equal((await api.flush()).outcome, 'clean');
  assert.equal(requests.length, 0);
});

test('WordPress suggestions stay clean until someone edits or explicitly creates the first menu', async () => {
  const fields = { 'zero-menu-state': 'true', action: 'update', menu: '0', 'menu-name': 'Menu 1' };
  const { api, menuItemAdded, requests, submit } = settingsForm(fields, [], 'nav-menus.php', 'update-nav-menu');
  fields['menu-name'] = 'Header';
  fields['menu-item-title[7]'] = 'Home';
  fields['menu-item-parent-id[7]'] = '0';
  menuItemAdded();
  assert.equal((await api.flush()).outcome, 'manual');
  fields['menu-name'] = 'Menu 1';
  assert.equal((await api.flush()).outcome, 'clean');
  fields['menu-item-title[7]'] = 'Welcome';
  assert.equal((await api.flush()).outcome, 'manual');
  assert.equal(submit(), false);
  assert.equal(requests.length, 0);
});

test('native menu parent changes and DOM reordering save the actual item parents and positions', async () => {
  const fields = { action: 'update', menu: '4', 'menu-item-title[7]': 'Home', 'menu-item-parent-id[7]': '0',
    'menu-item-position[7]': '1', 'menu-item-title[8]': 'Visit', 'menu-item-parent-id[8]': '0',
    'menu-item-position[8]': '2' };
  const { api, requests } = settingsForm(fields, [], 'nav-menus.php', 'update-nav-menu');
  // Core moves the item in the DOM before preparing the position inputs on manual submit.
  for (const field of ['menu-item-title[7]', 'menu-item-parent-id[7]', 'menu-item-position[7]']) {
    const value = fields[field];
    delete fields[field];
    fields[field] = value;
  }
  assert.equal((await api.flush()).outcome, 'saved');
  assert.equal(requests[0].body['menu-item-position[8]'], '1');
  assert.equal(requests[0].body['menu-item-position[7]'], '2');
  fields['menu-item-parent-id[7]'] = '8';
  assert.equal((await api.flush()).outcome, 'saved');
  assert.equal(requests[1].body['menu-item-parent-id[7]'], '8');
  assert.equal(requests[1].body['menu-item-position[7]'], '2');
  assert.equal(api.read().dirty, false);
});

test('media sizes and menu locations use their own native form actions', async () => {
  const sizes = { option_page: 'media', thumbnail_size_w: '150', thumbnail_size_h: '150' };
  const media = settingsForm(sizes, Object.keys(sizes), 'options-media.php');
  sizes.thumbnail_size_w = '180';
  assert.equal((await media.api.flush()).outcome, 'saved');
  assert.equal(media.requests[0].body.bagged_autosave_fields, 'thumbnail_size_w');
  const fields = { 'menu-locations[primary]': '4', _wpnonce: 'native' };
  const locations = settingsForm(fields, [], 'nav-menus.php');
  fields['menu-locations[primary]'] = '0';
  assert.equal((await locations.api.flush()).outcome, 'saved');
  assert.equal(locations.requests[0].search, '?action=locations');
  assert.equal(locations.requests[0].body['menu-locations[primary]'], '0');
});

test('Customizer requires intentional scheduling to stay in WordPress', async () => {
  const values = { saved: false, saving: false, selectedChangesetStatus: 'future' };
  const requests = [];
  const customize = {
    state: name => ({ get: () => values[name] }),
    settings: { theme: { active: true } },
    dirtyValues: () => ({ blogname: 'Bakery' }),
    previewer: { async save({ status }) { requests.push(status); values.saved = true; } },
  };
  const window = { wp: { customize } };
  runInNewContext(script, { window });
  const api = window.createBaggedSettingsAutosave('customize.php');
  assert.equal((await api.flush()).outcome, 'manual');
  assert.deepEqual(requests, []);
  values.selectedChangesetStatus = 'publish';
  assert.equal((await api.flush()).outcome, 'saved');
  assert.deepEqual(requests, ['publish']);
});
