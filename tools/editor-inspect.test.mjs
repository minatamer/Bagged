import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { completedTemplateAddition, currentWordPressView, nativePostEditor, nativeSaveSurface, nativeScreen, undoEditorView } from '../playground/workspace.mjs';

const script = readFileSync(new URL('../wp-content/themes/food-site/assets/inspect-admin.js', import.meta.url), 'utf8');
const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');

test('a native editor tour waits for the WordPress welcome dialog to close', () => {
  const source = readFileSync(new URL('../wp-content/themes/food-site/assets/editor-tours.js', import.meta.url), 'utf8');
  const findTarget = source.slice(source.indexOf('    function findTarget()'), source.indexOf('    function goTo(indexToShow)'));
  const shown = [];
  const target = { name: 'WordPress title field' };
  let welcomeOpen = true;
  let resume;
  const scope = {
    document: {}, nativeDialog: 'welcome modal', wait: null, deadline: 0, index: 0,
    current: () => true, performance: { now: () => 10000 },
    find: () => welcomeOpen, steps: [{ target: () => target }],
    showTarget: node => shown.push(node), window: { clearTimeout() {}, setTimeout: callback => { resume = callback; } },
  };
  runInNewContext(findTarget + '\nfindTarget();', scope);
  assert.deepEqual(shown, []);
  assert.equal(scope.deadline, 18000);
  welcomeOpen = false;
  resume();
  assert.deepEqual(shown, [target]);
});

test('the editor tour scrolls an inert target’s containers without invoking focus or edit actions', () => {
  const source = readFileSync(new URL('../wp-content/themes/food-site/assets/editor-tours.js', import.meta.url), 'utf8');
  const reveal = source.slice(source.indexOf('  function revealTourTarget('), source.indexOf('  function help('));
  const viewport = { innerHeight: 600, scrollBy: ({ top }) => { viewportOffset += top; },
    getComputedStyle: () => ({ overflowY: 'auto' }) };
  let viewportOffset = 0;
  let panelOffset = 0;
  const root = { clientHeight: 600 };
  const panel = { parentElement: root, clientHeight: 200, clientTop: 0, scrollHeight: 620,
    getBoundingClientRect: () => ({ top: 610 - viewportOffset }),
    scrollBy: ({ top }) => { panelOffset += top; } };
  const target = { parentElement: panel, ownerDocument: { defaultView: viewport, scrollingElement: root },
    getBoundingClientRect() {
      const top = 1010 - viewportOffset - panelOffset;
      return { top, bottom: top + 40, height: 40 };
    } };
  runInNewContext(reveal + '\nrevealTourTarget(target); revealTourTarget(target);', { window: viewport, target });
  assert.equal(panelOffset, 320);
  assert.equal(viewportOffset, 410);
  assert.equal(target.getBoundingClientRect().top, 280);
});

test('Replay guidance follows the current native visit and regains focus after dismissal', () => {
  const clickHandler = guide.slice(guide.indexOf("replayGuidance.addEventListener('click'"), guide.indexOf('async function openEditorGuidance('));
  const stateHandler = guide.slice(guide.indexOf("  if (type === 'bagged:editor-tour:state')"), guide.indexOf("  if (type === 'bagged:editor:state')"));
  const outbound = [];
  const locks = [];
  let focusCount = 0;
  const replayGuidance = { hidden: true, addEventListener(_type, handler) { this.click = handler; }, focus: () => ++focusCount };
  const editor = { postMessage: (message, origin) => outbound.push([message.type, message.visitId, origin]) };
  const origin = 'https://wpsandbox.wordpress.net';
  const launch = { mode: 'admin', editorGuidance: { id: 'current-visit', editor, origin } };
  const dispatch = runInNewContext(`${clickHandler}\n(event => { const type = event.data.type; ${stateHandler} })`, {
    active: launch, launch, replayGuidance, frame: { frames: [editor] }, setEditorGuidanceLock: open => locks.push(open),
  });
  const state = (open, replayAvailable, visitId = 'current-visit') => ({ source: editor, origin,
    data: { type: 'bagged:editor-tour:state', open, replayAvailable, visitId } });
  dispatch(state(false, true, 'previous-visit'));
  assert.equal(replayGuidance.hidden, true);
  dispatch(state(false, true));
  assert.equal(replayGuidance.hidden, false);
  assert.equal(focusCount, 0);
  replayGuidance.click();
  assert.deepEqual(outbound, [['bagged:editor-tour:replay', 'current-visit', origin]]);
  dispatch(state(true, false));
  assert.equal(replayGuidance.hidden, true);
  dispatch(state(false, true));
  assert.equal(replayGuidance.hidden, false);
  assert.equal(focusCount, 1);
  dispatch(state(false, false));
  assert.equal(replayGuidance.hidden, true);
  assert.deepEqual(locks, [false, true, false, false]);
});

test('resuming Site Identity reconnects the native tour in replay-only mode', async () => {
  const section = (start, end) => guide.slice(guide.indexOf(start), guide.indexOf(end));
  const open = section('async function openEditorGuidance(', 'async function applyNativeEdits(');
  const start = section('async function start(choice,', 'async function update(');
  const origin = 'https://wpsandbox.wordpress.net';
  const path = '/wp-admin/customize.php?autofocus%5Bsection%5D=title_tagline&bagged_focus=logo';
  const saved = { starter: 'scratch', createdAt: 1, format: 'compact', changeId: 'saved-revision' };
  let registered;
  const editor = { postMessage(message, target, ports) {
    registered = { ...message, target };
    ports[0].postMessage('available');
  } };
  const workspace = { hidden: true };
  const noop = () => {};
  const resume = runInNewContext(open + '\n' + start + "\nstart('resume');", {
    active: null, saved, offeredSaved: true, resetting: false, checkingStorage: false, hasStorage: true,
    lastChoice: undefined, requestedStarter: () => null, replaceStarterHint: noop, loadCopy: async () => saved,
    setStage: noop, byId: () => ({ focus: noop, contentWindow: { frames: [editor] } }), cancelButton: { focus: noop },
    admittedStart: async () => ({ blueprint: '/demo/releases/0123456789abcdef/scratch-blueprint.json' }),
    mount: async launch => Object.assign(launch, { mode: 'admin', adminShortcut: 'branding', content: { siteOrigin: origin },
      client: { getCurrentURL: async () => origin + '/scope:copy' + path } }),
    CONTENT_ARCHIVE_FORMAT: 'compact', isExpired: () => false, refreshControls: noop, launchPanel: {}, workspace,
    setBusy: noop, watchWorkspaceNavigation: noop, startRecovery: noop, assistant: { activate: noop },
    tour: { open: () => assert.fail('Restoring must not launch the overview.') },
    launchError: (...message) => assert.fail(message.join(' ')),
    closeEditorGuidance: noop, currentWordPressView, playgroundOrigins: new Set([origin]),
    URL, location: { origin: 'http://127.0.0.1:46235' }, crypto: { randomUUID: () => 'restored-visit' },
    AbortController, AbortSignal, timed: value => value,
    sessionStorage: { getItem: () => null }, guidanceKey: 'guide-history',
    MessageChannel: class {
      port1 = { close: noop };
      port2 = { postMessage: data => this.port1.onmessage({ data }) };
    },
  });
  await resume;
  await new Promise(setImmediate);
  assert.equal(workspace.hidden, false);
  assert.deepEqual(registered, { type: 'bagged:editor-tour:open', shortcut: 'branding', path,
    visitId: 'restored-visit', auto: false, target: origin });
});

test('the seasonal shortcut preserves its section when restoring the workspace', () => {
  const route = nativeScreen({}, 'seasonal-templates');
  const url = new URL(route, 'https://wpsandbox.wordpress.net');
  assert.equal(url.searchParams.get('section'), 'seasonal');
  assert.equal(url.hash, '');
  assert.equal(undoEditorView(`${route}&created=1`).path, route);
  assert.equal(currentWordPressView(`${route}&added=1`).path, route);
  assert(completedTemplateAddition(`${route}&added=1`));
  assert(!completedTemplateAddition(`${route}&existing=1`));
  assert.equal(undoEditorView(route.replace('seasonal', 'unsupported')).path, nativeScreen({}, 'restaurant-kit'));
});

test('WordPress toggle reopens the last screen without treating storefront or form actions as editor destinations', () => {
  assert.equal(currentWordPressView('https://wpsandbox.wordpress.net/scope:123/fall-collection/'), null);
  assert.equal(currentWordPressView('/wp-admin/admin-post.php?action=food_site_prepare_restaurant'), null);
  assert.equal(currentWordPressView('https://outside.example/wp-admin/'), null);
  assert.equal(currentWordPressView('/wp-admin/post.php?post=15&action=edit&message=1').path, '/wp-admin/post.php?post=15&action=edit');
  assert.equal(currentWordPressView('/wp-admin/edit.php?post_type=food_special').path, nativeScreen({}, 'specials'));
  assert.equal(currentWordPressView('/wp-admin/media-new.php').path, '/wp-admin/media-new.php');
});

test('sidebar setup routes preserve their task and selected menu when reopening WordPress', () => {
  for (const [key, destination] of [
    ['reading', '/wp-admin/edit.php?post_type=page&bagged_focus=homepage-setup'],
    ['reading', '/wp-admin/options-reading.php?bagged_focus=homepage'],
    ['navigation', '/wp-admin/nav-menus.php?menu=0&bagged_focus=header-create'],
    ['navigation', '/wp-admin/nav-menus.php?action=locations&bagged_focus=header-location'],
    ['navigation', '/wp-admin/nav-menus.php?menu=17&bagged_focus=header-links'],
  ]) {
    const route = nativeScreen({ setupScreens: { [key]: destination } }, key);
    assert.equal(route, destination);
    assert.equal(currentWordPressView(`${route}&message=1`).path, route);
  }
  const siteName = nativeScreen({}, 'settings');
  assert.equal(currentWordPressView(siteName).path, siteName);
  assert.equal(undoEditorView('/wp-admin/nav-menus.php?menu=17&action=delete&_wpnonce=untrusted').path, '/wp-admin/nav-menus.php?menu=17');
});

test('returning to WordPress or undoing preserves the control selected through Inspect', () => {
  for (const destination of [
    '/wp-admin/nav-menus.php?menu=17&bagged_focus=navigation&bagged_menu_item=61',
    '/wp-admin/post-new.php?post_type=page&bagged_focus=title',
    '/wp-admin/customize.php?autofocus%5Bcontrol%5D=custom_logo&bagged_focus=logo',
  ]) {
    const expected = new URL(destination, 'https://wpsandbox.wordpress.net');
    for (const reopen of [currentWordPressView, undoEditorView]) {
      const actual = new URL(reopen(`${destination}&_wpnonce=expired`).path, expected.origin);
      assert.equal(actual.pathname, expected.pathname);
      assert.deepEqual(Object.fromEntries(actual.searchParams), Object.fromEntries(expected.searchParams));
    }
  }
});

test('a WordPress shortcut waits for the active native editor to save before navigating', async () => {
  const code = [
    ['const editorNavigationPrompts =', 'function hideSaveToast('],
    ['async function keepPendingEditorOpen(', 'async function goTo('],
    ['async function openNative(', "byId('dashboard').addEventListener"],
  ].map(([start, end]) => guide.slice(guide.indexOf(start), guide.indexOf(end))).join('\n');
  for (const [kind, instruction] of [
    ['elementor', 'Wait for autosave or use Bagged Save'],
    ['block', 'Wait for autosave or use Bagged Save'],
  ]) {
    const calls = [];
    const previousContent = { setupScreens: { reading: '/wp-admin/edit.php?post_type=page&bagged_focus=homepage-setup' } };
    const liveContent = { setupScreens: { reading: '/wp-admin/options-reading.php?bagged_focus=homepage' } };
    const launch = { mode: 'admin', content: previousContent };
    const workspace = { dataset: { navigation: 'open' } };
    const saveToastTitle = { textContent: '' };
    let pending = kind;
    let navigation;
    const scope = {
      active: launch, workspace, saveToastTitle, notice: { hidden: false },
      update(_label, handler) { navigation = handler(launch, new AbortController().signal); },
      setNavigation(open) { workspace.dataset.navigation = open ? 'open' : 'closed'; },
      pendingNativeEditor: async () => pending,
      nativeSaveSurface,
      showSaveToast(detail, _kind, title) { calls.push(detail); saveToastTitle.textContent = title.error; },
      hideSaveToast() { calls.push('clear prompt'); },
      askWordPress: async (_client, action) => { calls.push(action); return liveContent; },
      refreshControls: () => calls.push('refresh controls'),
      nativeScreen,
      goTo: async (_launch, path) => { calls.push(path); },
      markNativeScreen() {}, saveView() {}, byId: () => ({ focus() {} }),
    };
    runInNewContext(code, scope);
    scope.openNative('reading');
    await navigation;
    assert.equal(workspace.dataset.navigation, 'closed');
    assert.deepEqual(calls, [`${instruction}, then try the shortcut again.`]);
    assert.equal(launch.content, previousContent);
    pending = null;
    scope.openNative('reading');
    await navigation;
    assert.equal(launch.content, liveContent);
    assert.deepEqual(calls.slice(1), ['state', 'refresh controls', liveContent.setupScreens.reading, 'clear prompt']);
  }
});

test('a Bakery shortcut refreshes the page and opens its current editor or the Pages fallback', async () => {
  const code = guide.slice(guide.indexOf('async function openNative('), guide.indexOf("byId('dashboard').addEventListener"));
  for (const editor of ['elementor', 'block', null]) {
    const menu = { id: 17, path: '/?page_id=17&preview=true', editor };
    const staleMenu = { id: 17, path: '/menu/', editor: editor === 'elementor' ? 'block' : 'elementor' };
    const launch = { starter: 'bakery', mode: 'customer', content: { pages: { menu: staleMenu } } };
    const paths = [];
    const messages = [];
    const shortcuts = [];
    const guidance = [];
    const scope = {
      active: launch, workspace: { dataset: { navigation: 'closed' } }, notice: { hidden: true },
      update: (_label, handler) => handler(launch, new AbortController().signal), setNavigation() {},
      keepPendingEditorOpen: async () => false, askWordPress: async () => ({ pages: editor ? { menu } : {} }),
      refreshControls() {}, nativeScreen, goTo: async (_launch, path) => paths.push(path),
      markNativeScreen: key => shortcuts.push(key), saveView() {}, byId: () => ({ focus() {} }),
      clearEditorNavigationPrompt() {}, showEditorMessage: message => messages.push(message),
      openEditorGuidance: (_launch, key) => guidance.push(key),
    };
    const openNative = runInNewContext(code + '\nopenNative;', scope);
    await openNative('menu', { guidance: true });
    const expected = editor ? `/wp-admin/post.php?post=17&action=${editor === 'elementor' ? 'elementor' : 'edit'}` : '/wp-admin/edit.php?post_type=page';
    assert.deepEqual(paths, [expected]);
    assert.deepEqual(shortcuts, [editor ? 'menu' : 'pages']);
    assert.deepEqual(guidance, shortcuts);
    if (editor) assert.deepEqual(messages, []);
    else assert.match(messages[0], /In Pages, check Trash or add a replacement/);
  }
});

test('saving the first block draft remembers its edit route even if the native URL stays on Add Page', async () => {
  const start = guide.indexOf('async function applyNativeEdits(');
  const end = guide.indexOf('async function keepPendingEditorOpen(', start);
  const savedViews = [];
  let response = { kind: 'block', result: { outcome: 'saved', id: 42 } };
  const saveEditor = runInNewContext(guide.slice(start, end) + '\napplyNativeEdits;', {
    requestNativeEditor: async () => response,
    saveView: launch => savedViews.push(launch.adminPath),
    refreshSave() {},
  });
  const launch = { mode: 'admin', adminPath: '/wp-admin/post-new.php?post_type=page', nativePending: true };
  assert.equal(await saveEditor(launch), 42);
  assert.equal(launch.adminPath, '/wp-admin/post.php?post=42&action=edit');
  assert.deepEqual(savedViews, [launch.adminPath]);

  response = { kind: 'settings', result: { outcome: 'saved' } };
  launch.adminPath = '/wp-admin/options-general.php';
  assert.equal(await saveEditor(launch), null);
  assert.equal(launch.adminPath, '/wp-admin/options-general.php');
  assert.equal(savedViews.length, 1);
});

test('native tours resolve the live editor controls and the visible menu submit', () => {
  const source = readFileSync(new URL('../wp-content/themes/food-site/assets/editor-tours.js', import.meta.url), 'utf8');
  const selectors = source.slice(source.indexOf('  const blockTitle ='), source.indexOf('  const reducedMotion ='));
  const definitions = source.slice(source.indexOf('  const step ='), source.indexOf('  function bounds('));
  const location = { search: '' };
  const title = '.wp-block-post-title[contenteditable]';
  const canvas = '.bagged-editor-view-switch button:nth-of-type(2)';
  const inserter = '.editor-document-tools__inserter-toggle';
  const publish = '.editor-post-publish-panel__toggle';
  const menuSubmit = '#save_menu_footer';
  const visible = new Set([title, canvas, inserter, publish, menuSubmit]);
  const find = (_root, selector) => selector.split(', ').find(candidate => visible.has(candidate));
  const tourSteps = runInNewContext(selectors + definitions + '\ntourSteps;', {
    location, URLSearchParams, document: {}, find, inFrame: find,
  });
  for (const key of ['home', 'menu', 'about', 'visit']) {
    location.search = '?action=elementor';
    assert.equal(tourSteps(key)[0].target(), canvas);
    location.search = '?action=edit';
    assert.equal(tourSteps(key)[0].target(), title);
    assert.equal(tourSteps(key)[1].target(), inserter);
  }
  assert.equal(tourSteps('new-page')[1].target(), inserter);
  assert.equal(tourSteps('new-page')[2].target(), publish);
  for (const path of ['?bagged_focus=header-create', '?bagged_focus=header-menu']) {
    location.search = path;
    assert.equal(tourSteps('navigation').at(-1).target(), menuSubmit);
  }
});

function openEditor(pathname, dialogs = [], fieldReady = true) {
  const pending = [];
  const events = new Map();
  const highlighted = [];
  const visible = () => [{}];
  const document = {
    readyState: 'complete',
    getElementById: () => null,
    addEventListener(type, listener) { events.set(type, listener); },
    querySelectorAll(selector) {
      if (dialogs.some(dialog => selector.includes(dialog))) return [{ getClientRects: visible }];
      if (selector === '#title' && fieldReady) return [title];
      return [];
    },
    querySelector: () => null,
  };
  const title = { ownerDocument: document, getClientRects: visible, matches: () => true,
    setAttribute: name => highlighted.push(name), scrollIntoView() {}, focus() {} };
  const window = { location: { pathname, search: '?bagged_focus=title' }, setTimeout: callback => pending.push(callback) };
  runInNewContext(script, { window, document, URLSearchParams, AbortController });
  return { highlighted, enableField() { fieldReady = true; }, continue() { pending.shift()?.(); },
    dismiss() { events.get('keydown')({ isTrusted: true }); dialogs.shift(); },
    interact() { events.get('pointerdown')({ isTrusted: true }); } };
}

test('Inspect waits for the existing-page welcome guide and focuses after dismissal', () => {
  const editor = openEditor('/wp-admin/post.php', ['.edit-post-welcome-guide']);
  assert.deepEqual(editor.highlighted, []);
  editor.dismiss();
  editor.continue();
  assert.deepEqual(editor.highlighted, ['data-bagged-focus-highlight']);
});

test('Inspect waits while both new-page onboarding dialogs are open', () => {
  const editor = openEditor('/wp-admin/post-new.php', ['.edit-post-welcome-guide', '.editor-start-page-options__modal']);
  editor.dismiss();
  editor.continue();
  assert.deepEqual(editor.highlighted, []);
  editor.dismiss();
  editor.continue();
  assert.deepEqual(editor.highlighted, ['data-bagged-focus-highlight']);
});

test('ordinary input after onboarding still cancels pending automatic focus', () => {
  const editor = openEditor('/wp-admin/post.php', ['.edit-post-welcome-guide'], false);
  editor.dismiss();
  editor.continue();
  editor.interact();
  editor.enableField();
  editor.continue();
  assert.deepEqual(editor.highlighted, []);
});

test('Inspect opens only Gutenberg publication disclosures and focuses the current native field', () => {
  for (const [target, disclosure, fieldSelector] of [
    ['status', '.editor-post-status__toggle',
      '.editor-change-status__content .editor-change-status__options input[type="radio"]:checked:not(:disabled)'],
    ['date', '.editor-post-schedule__dialog-toggle',
      '.editor-post-schedule__dialog .block-editor-publish-date-time-picker .components-datetime__time-field-month select:not(:disabled)'],
  ]) {
    for (const alreadyOpen of [false, true]) {
      const pending = [];
      const actions = [];
      let documentPanel = false;
      let expanded = alreadyOpen;
      let fieldReady = false;
      const document = {
        readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
        querySelectorAll(selector) {
          if (selector === disclosure && documentPanel) return [toggle];
          if (selector === fieldSelector && expanded && fieldReady) return [field];
          return [];
        },
      };
      const toggle = { getClientRects: () => [{}], getAttribute: name => name === 'aria-expanded' ? String(expanded) : null,
        click: () => actions.push('open disclosure') };
      const field = { ownerDocument: document, getClientRects: () => [{}], matches: () => true, scrollIntoView() {},
        setAttribute: name => actions.push(name), focus: () => actions.push(`focus ${target}`),
        click: () => assert.fail('Guidance must never activate the native edit.') };
      const editor = { getCurrentPostId: () => 42 };
      const settings = { getActiveComplementaryArea: () => documentPanel ? 'edit-post/document' : 'edit-post/block' };
      const data = { select: store => store === 'core/editor' ? editor : store === 'core/interface' ? settings : {},
        dispatch(store) {
          assert.equal(store, 'core/interface');
          return { enableComplementaryArea(scope, area) {
            assert.equal(scope, 'core');
            assert.equal(area, 'edit-post/document');
            actions.push('open document settings');
            documentPanel = true;
          } };
        } };
      const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=${target}` };
      const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
      runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
      assert.deepEqual(actions, ['open document settings']);
      pending.shift()();
      pending.shift()();
      const disclosures = alreadyOpen ? [] : ['open disclosure'];
      assert.deepEqual(actions, ['open document settings', ...disclosures]);
      expanded = true;
      fieldReady = true;
      pending.shift()();
      assert.deepEqual(actions, ['open document settings', ...disclosures, 'data-bagged-focus-highlight', `focus ${target}`]);
    }
  }
});

test('Inspect switches from Code editor mode before selecting and highlighting a block', () => {
  const pending = [];
  const actions = [];
  let mode = 'text';
  const block = { clientId: 'about-photo' };
  const document = {
    readyState: 'complete',
    getElementById: () => null,
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: selector => selector === '[data-block="about-photo"]' && mode === 'visual' ? [field] : [],
  };
  const field = {
    ownerDocument: document,
    getClientRects: () => [{}],
    matches: () => true,
    setAttribute: name => actions.push(name),
    querySelectorAll: () => [],
    scrollIntoView() {},
    focus() {},
  };
  const editor = { getCurrentPostId: () => 8, getEditorMode: () => mode };
  const data = {
    select: store => store === 'core/editor' ? editor : { getBlocks: () => [block] },
    dispatch: store => store === 'core/editor'
      ? { switchEditorMode(value) { mode = value; actions.push(value); } }
      : { selectBlock(id) { actions.push(id); } },
  };
  const location = { pathname: '/wp-admin/post.php', search: '?bagged_focus=block&bagged_block=0' };
  const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
  runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
  assert.deepEqual(actions, ['visual']);
  pending.shift()();
  assert.deepEqual(actions, ['visual', 'about-photo', 'data-bagged-focus-highlight']);
});

test('Inspect selects the exact Gutenberg heading and waits for its native level button', () => {
  const pending = [];
  const actions = [];
  const heading = { clientId: 'brunch-heading', name: 'core/heading' };
  const group = { clientId: 'menu-group', name: 'core/group', innerBlocks: [heading] };
  let selected;
  let toolbarReady = false;
  const document = {
    readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
    querySelectorAll: selector => toolbarReady && selector === '.block-editor-block-toolbar button[aria-label="Change level"]' ? [level] : [],
  };
  const level = {
    ownerDocument: document, getClientRects: () => [{}], matches: () => true,
    setAttribute: name => actions.push(name), scrollIntoView() {}, focus: () => actions.push('focus'),
    click: () => assert.fail('The guide must not activate the field.'),
  };
  const editor = { getCurrentPostId: () => 8, getEditorMode: () => 'visual' };
  const blocks = { getBlocks: () => [group], getSelectedBlockClientId: () => selected };
  const data = {
    select: store => store === 'core/editor' ? editor : blocks,
    dispatch: () => ({ selectBlock(id) { selected = id; actions.push(id); } }),
  };
  const location = { pathname: '/wp-admin/post.php', search: '?bagged_focus=block&bagged_block=0.0&bagged_control=heading-level' };
  const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
  runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
  assert.deepEqual(actions, ['brunch-heading']);
  toolbarReady = true;
  pending.shift()();
  assert.deepEqual(actions, ['brunch-heading', 'data-bagged-focus-highlight', 'focus']);
});

test('Inspect opens Gutenberg Button link settings and focuses the requested option without changing it', () => {
  for (const [control, label] of [['button-link-new-tab', 'Open in new tab'], ['button-link-nofollow', 'Mark as nofollow']]) {
    const pending = [];
    const actions = [];
    let phase = 'preview';
    let selected;
    const visible = () => [{}];
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
      querySelectorAll: selector => selector === '.block-editor-link-control' && selected === 'menu-button' ? [popover] : [],
    };
    const checkbox = { getClientRects: visible, matches: () => true, focus: () => actions.push('focus'),
      click: () => assert.fail('The guide must not edit the setting.') };
    const option = { textContent: label, ownerDocument: document, control: checkbox,
      setAttribute: name => actions.push(name), scrollIntoView() {} };
    const pencil = { getClientRects: visible, click() { actions.push('edit'); phase = 'editor'; } };
    const drawer = { getClientRects: visible, click() { actions.push('advanced'); phase = 'advanced'; } };
    const popover = { getClientRects: visible, querySelectorAll(selector) {
      if (phase === 'preview' && selector === '.block-editor-link-control__preview button[aria-label="Edit link"]') return [pencil];
      if (phase === 'editor' && selector === '.block-editor-link-control__drawer-toggle[aria-expanded="false"]') return [drawer];
      if (phase === 'advanced' && selector === '.block-editor-link-control__setting label') return [option];
      return [];
    } };
    const blocks = { getBlocks: () => [{ innerBlocks: [{ clientId: 'menu-button', name: 'core/button' }] }],
      getSelectedBlockClientId: () => selected };
    const editor = { getCurrentPostId: () => 8, getEditorMode: () => 'visual' };
    const data = { select: store => store === 'core/editor' ? editor : blocks,
      dispatch: () => ({ selectBlock(id) { selected = id; actions.push(id); } }) };
    const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=block&bagged_block=0.0&bagged_control=${control}` };
    const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['menu-button', 'edit']);
    pending.shift()();
    assert.deepEqual(actions, ['menu-button', 'edit', 'advanced']);
    pending.shift()();
    assert.deepEqual(actions, ['menu-button', 'edit', 'advanced', 'data-bagged-focus-highlight', 'focus']);
  }
});

test('Inspect reveals the native Image caption or focuses Remove caption without deleting it', () => {
  for (const removing of [false, true]) {
    const pending = [];
    const actions = [];
    let revealed = removing;
    let selected;
    const label = removing ? 'Remove caption' : 'Add caption';
    const buttonSelector = `.block-editor-block-toolbar button[aria-label="${label}"]`;
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
      querySelectorAll(selector) {
        if (selector === '[data-block="menu-photo"]') return [figure];
        if (selector === buttonSelector && (!revealed || removing)) return [toolbar];
        return [];
      },
    };
    const element = name => ({ ownerDocument: document, getClientRects: () => [{}], matches: () => true,
      setAttribute: () => actions.push(`highlight ${name}`), scrollIntoView() {}, focus: () => actions.push(`focus ${name}`) });
    const toolbar = { ...element(label), click() {
      assert.equal(removing, false);
      revealed = true;
      actions.push('add');
    } };
    const caption = element('caption');
    const figure = { ...element('figure'), querySelectorAll: selector => revealed && selector === 'figcaption[contenteditable="true"]' ? [caption] : [] };
    const blocks = { getBlocks: () => [{ clientId: 'menu-photo', name: 'core/image' }], getSelectedBlockClientId: () => selected };
    const editor = { getCurrentPostId: () => 8, getEditorMode: () => 'visual' };
    const data = { select: store => store === 'core/editor' ? editor : blocks,
      dispatch: () => ({ selectBlock(id) { selected = id; actions.push(id); } }) };
    const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=block&bagged_block=0&bagged_control=image-caption${removing ? '-remove' : ''}` };
    const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    if (!removing) pending.shift()();
    const name = removing ? label : 'caption';
    assert.deepEqual(actions, ['menu-photo', ...(removing ? [] : ['add']), `highlight ${name}`, `focus ${name}`]);
  }
});

test('Inspect focuses each native Gutenberg Image link setting without editing it', () => {
  for (const [control, label, alreadyOpen] of [
    ['image-link', 'Link', false], ['image-link-remove', 'Remove link', false], ['image-link-remove', 'Remove link', true],
    ['image-link-new-tab', 'Open in new tab', false], ['image-link-rel', 'Link relation', true],
    ['image-link-class', 'Link CSS class', false],
  ]) {
    const pending = [];
    const actions = [];
    const direct = control === 'image-link';
    const removing = control === 'image-link-remove';
    const linkSelector = '.block-editor-block-toolbar button[aria-label="Link"][aria-expanded]';
    let selected;
    let toolbarReady = false;
    let opened = alreadyOpen;
    let popoverReady = alreadyOpen;
    let settingsOpen = false;
    const canvas = { addEventListener() {}, querySelectorAll: selector => selector === '.block-editor-url-popover' && popoverReady ? [popover] : [] };
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {},
      querySelector: selector => selector === 'iframe[name="editor-canvas"]' ? { contentDocument: canvas } : null,
      querySelectorAll: selector => selector === linkSelector && toolbarReady && selected === 'bread-photo' ? [toolbar] : [],
    };
    const element = (name, ownerDocument = document) => ({
      ownerDocument, getClientRects: () => [{}], matches: () => true, scrollIntoView() {},
      setAttribute: () => actions.push(`highlight ${name}`), focus: () => actions.push(`focus ${name}`),
    });
    const toolbar = { ...element('Link'), getAttribute: () => String(opened), click() {
      assert(!direct && !opened, 'The guide may only open the image’s link popover once for an option.');
      actions.push('open link');
      opened = true;
    } };
    const remove = { ...element('Remove link', canvas), getAttribute: () => 'Remove link', click: () => assert.fail('The guide must never remove the image link.') };
    const input = { ...element(label, canvas), click: () => assert.fail('The guide must never edit the link settings.') };
    const option = { ...element(label, canvas), getAttribute: () => null, textContent: label, control: input };
    const settings = { getClientRects: () => [{}], click() { actions.push('open settings'); settingsOpen = true; } };
    const popover = { getClientRects: () => [{}], querySelectorAll(selector) {
      if (selector === 'button') return [remove];
      if (selector === '.block-editor-url-popover__settings label' && settingsOpen) return [option];
      if (selector === '.block-editor-url-popover__settings-toggle[aria-expanded="false"]' && !settingsOpen) return [settings];
      return [];
    } };
    const photo = { clientId: 'bread-photo', name: 'core/image' };
    const blocks = { getBlocks: () => [{ innerBlocks: [{ clientId: 'spare-photo', name: 'core/image' }, photo] }],
      getSelectedBlockClientId: () => selected };
    const editor = { getCurrentPostId: () => 8, getEditorMode: () => 'visual' };
    const data = { select: store => store === 'core/editor' ? editor : blocks,
      dispatch: () => ({ selectBlock(id) { selected = id; actions.push(id); } }) };
    const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=block&bagged_block=0.1&bagged_control=${control}` };
    const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['bread-photo']);
    toolbarReady = true;
    pending.shift()();
    if (!direct && !alreadyOpen) {
      assert.deepEqual(actions, ['bread-photo', 'open link']);
      pending.shift()();
      assert.deepEqual(actions, ['bread-photo', 'open link']);
      popoverReady = true;
      pending.shift()();
    }
    if (!direct && !removing) pending.shift()();
    assert.deepEqual(actions, ['bread-photo', ...(!direct && !alreadyOpen ? ['open link'] : []),
      ...(!direct && !removing ? ['open settings'] : []), `highlight ${label}`, `focus ${label}`]);
  }
});

test('Inspect focuses the selected Image replacement or the empty block’s local Media Library button', () => {
  for (const empty of [false, true]) {
    const pending = [];
    const actions = [];
    const show = () => [{}];
    const toolbar = '.block-editor-block-toolbar button[aria-haspopup="true"]:not(:disabled)';
    let selected;
    let controlsReady = false;
    const canvas = { addEventListener() {}, querySelectorAll: selector =>
      controlsReady && selector === '[data-block="hero-image"]' ? [figure] : [] };
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {},
      querySelector: selector => selector === 'iframe[name="editor-canvas"]' ? { contentDocument: canvas } : null,
      querySelectorAll: selector => controlsReady && selector === toolbar && !empty && selected === 'hero-image' ? [replace] : [],
    };
    const button = (textContent, ownerDocument) => ({ textContent, ownerDocument, getClientRects: show, getAttribute: () => null,
      matches: () => true, scrollIntoView() {}, setAttribute: () => actions.push(`highlight ${textContent}`),
      focus: () => actions.push(`focus ${textContent}`), click: () => assert.fail('The guide must not activate a media picker.') });
    const replace = button('Remplacer', document);
    const library = button('Médiathèque', canvas);
    const placeholder = { getClientRects: show, querySelectorAll: selector => selector === 'button:not(:disabled)' ? [library] : [] };
    const figure = { getClientRects: show, querySelectorAll: selector => empty && selector === '.block-editor-media-placeholder' ? [placeholder] : [] };
    const nested = { innerBlocks: [{ clientId: 'other-image', name: 'core/image' }, { clientId: 'hero-image', name: 'core/image' }] };
    const blocks = { getBlocks: () => [nested], getSelectedBlockClientId: () => selected };
    const data = { select: store => store === 'core/editor' ? { getCurrentPostId: () => 8 } : blocks,
      dispatch: () => ({ selectBlock(id) { selected = id; actions.push(id); } }) };
    const location = { pathname: '/wp-admin/post.php', search: '?bagged_focus=block&bagged_block=0.1&bagged_control=image-replace' };
    const window = { location, wp: { data, i18n: { __: label => ({ 'Media Library': 'Médiathèque', Replace: 'Remplacer' })[label] } },
      setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['hero-image']);
    controlsReady = true;
    pending.shift()();
    const label = empty ? 'Médiathèque' : 'Remplacer';
    assert.deepEqual(actions, ['hero-image', `highlight ${label}`, `focus ${label}`]);
  }
});

test('Inspect opens the Image Content inspector and focuses its editable Alternative text field', () => {
  for (const readOnly of [false, true]) {
    const pending = [];
    const actions = [];
    const show = () => [{}];
    let selected;
    let area = 'edit-post/document';
    let contentOpen = false;
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
      querySelectorAll: selector => area === 'edit-post/block' && selector === '.block-editor-block-inspector' ? [inspector] : [],
    };
    const field = { ownerDocument: document, readOnly, getClientRects: show, matches: () => true, scrollIntoView() {},
      setAttribute: () => actions.push('highlight alt'), focus: () => actions.push('focus alt'),
      click: () => assert.fail('The guide must not edit alt text.') };
    const label = { textContent: 'Alternative text', control: field, getClientRects: show, getAttribute: () => null };
    const content = { textContent: '', getClientRects: show, getAttribute: name => name === 'aria-label' ? 'Content' : null,
      click: () => actions.push('open Content tab') };
    const inspector = { getClientRects: show, querySelectorAll(selector) {
      if (!contentOpen && selector === '.block-editor-block-inspector__tabs [role="tab"][aria-selected="false"]') return [content];
      if (contentOpen && selector === '.components-textarea-control label') return [label];
      return [];
    } };
    const blocks = { getBlocks: () => [{ clientId: 'hero-image', name: 'core/image' }], getSelectedBlockClientId: () => selected };
    const data = {
      select: store => store === 'core/editor' ? { getCurrentPostId: () => 8 } : store === 'core/block-editor' ? blocks
        : { getActiveComplementaryArea: () => area },
      dispatch(store) {
        if (store === 'core/block-editor') return { selectBlock(id) { selected = id; actions.push(id); } };
        assert.equal(store, 'core/interface');
        return { enableComplementaryArea(owner, panel) { assert.equal(owner, 'core'); area = panel; actions.push(panel); } };
      },
    };
    const location = { pathname: '/wp-admin/post.php', search: '?bagged_focus=block&bagged_block=0&bagged_control=image-alt' };
    const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['hero-image', 'edit-post/block']);
    pending.shift()();
    pending.shift()();
    assert.deepEqual(actions, ['hero-image', 'edit-post/block', 'open Content tab']);
    contentOpen = true;
    pending.shift()();
    assert.deepEqual(actions, ['hero-image', 'edit-post/block', 'open Content tab', ...(readOnly ? [] : ['highlight alt', 'focus alt'])]);
  }
});

test('Inspect guides the selected List mode and focuses Ordered when numbering requires it', () => {
  for (const [control, ordered, expected] of [
    ['list-mode', false, 'À puces'], ['list-mode', true, 'Numérotée'], ['list-start', false, 'Numérotée'],
  ]) {
    const pending = [];
    const actions = [];
    let selected;
    let toolbarReady = false;
    const toolbar = '.block-editor-block-toolbar button[aria-label]:not(:disabled):not([aria-disabled="true"])';
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
      querySelectorAll: selector => selector === toolbar && toolbarReady && selected === 'offers-list' ? buttons : [],
    };
    const buttons = ['À puces', 'Numérotée'].map(label => ({ ownerDocument: document, getClientRects: () => [{}],
      getAttribute: name => name === 'aria-label' ? label : null, matches: () => true, scrollIntoView() {},
      setAttribute: () => actions.push(`highlight ${label}`), focus: () => actions.push(`focus ${label}`),
      click: () => assert.fail('The guide must not change the List mode.') }));
    const list = { clientId: 'offers-list', name: 'core/list', attributes: { ordered } };
    const group = { clientId: 'campaign', name: 'core/group', innerBlocks: [{ clientId: 'other-list', name: 'core/list' }, list] };
    const blocks = { getBlocks: () => [group], getSelectedBlockClientId: () => selected };
    const data = { select: store => store === 'core/editor' ? { getCurrentPostId: () => 8 } : blocks,
      dispatch(store) { assert.equal(store, 'core/block-editor'); return { selectBlock(id) { selected = id; actions.push(id); } }; } };
    const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=block&bagged_block=0.1&bagged_control=${control}` };
    const window = { location, wp: { data, i18n: { __: label => ({ Ordered: 'Numérotée', Unordered: 'À puces' })[label] } },
      setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['offers-list']);
    toolbarReady = true;
    pending.shift()();
    assert.deepEqual(actions, ['offers-list', `highlight ${expected}`, `focus ${expected}`]);
  }
});

test('Inspect opens List Settings and focuses the exact native numbering control', () => {
  for (const [control, selector, label] of [
    ['list-style', '.components-select-control label', 'List style'],
    ['list-start', '.components-text-control label', 'Start value'],
    ['list-reversed', '.components-toggle-control label', 'Reverse order'],
  ]) {
    const pending = [];
    const actions = [];
    const show = () => [{}];
    let selected;
    let area = 'edit-post/document';
    let settingsOpen = false;
    const document = {
      readyState: 'complete', getElementById: () => null, addEventListener() {}, querySelector: () => null,
      querySelectorAll: query => area === 'edit-post/block' && query === '.block-editor-block-inspector' ? [inspector] : [],
    };
    const field = { ownerDocument: document, getClientRects: show, matches: () => true, scrollIntoView() {},
      setAttribute: () => actions.push(`highlight ${label}`), focus: () => actions.push(`focus ${label}`),
      click: () => assert.fail('The guide must not change the numbering control.') };
    const fieldLabel = { textContent: label, control: field, getClientRects: show, getAttribute: () => null };
    const tabs = ['Content', 'Settings'].map(name => ({ textContent: name, getClientRects: show, getAttribute: () => null,
      click: () => { assert.equal(name, 'Settings'); actions.push('open Settings tab'); } }));
    const inspector = { getClientRects: show, querySelectorAll(query) {
      if (!settingsOpen && query === '.block-editor-block-inspector__tabs [role="tab"][aria-selected="false"]') return tabs;
      if (settingsOpen && query === selector) return [fieldLabel];
      return [];
    } };
    const blocks = { getBlocks: () => [{ clientId: 'offers-list', name: 'core/list', attributes: { ordered: true } }],
      getSelectedBlockClientId: () => selected };
    const data = {
      select: store => store === 'core/editor' ? { getCurrentPostId: () => 8 } : store === 'core/block-editor' ? blocks
        : { getActiveComplementaryArea: () => area },
      dispatch(store) {
        if (store === 'core/block-editor') return { selectBlock(id) { selected = id; actions.push(id); } };
        assert.equal(store, 'core/interface');
        return { enableComplementaryArea(owner, panel) { assert.equal(owner, 'core'); area = panel; actions.push(panel); } };
      },
    };
    const location = { pathname: '/wp-admin/post.php', search: `?bagged_focus=block&bagged_block=0&bagged_control=${control}` };
    const window = { location, wp: { data }, setTimeout: callback => pending.push(callback) };
    runInNewContext(script, { window, document, CSS: { escape: value => value }, URLSearchParams, AbortController });
    assert.deepEqual(actions, ['offers-list', 'edit-post/block']);
    pending.shift()();
    pending.shift()();
    assert.deepEqual(actions, ['offers-list', 'edit-post/block', 'open Settings tab']);
    settingsOpen = true;
    pending.shift()();
    assert.deepEqual(actions, ['offers-list', 'edit-post/block', 'open Settings tab', `highlight ${label}`, `focus ${label}`]);
  }
});

test('only trusted Playground native post editors need the Preview status probe', () => {
  const elementor = '/wp-admin/post.php?post=5&action=elementor';
  assert.equal(nativePostEditor(elementor), 'elementor');
  assert.equal(nativePostEditor(`https://wpsandbox.wordpress.net/scope:123${elementor}`), 'elementor');
  assert.equal(nativePostEditor(`https://outside.example${elementor}`), null);
  assert.equal(nativePostEditor('/wp-admin/post.php?post=5&action=edit'), 'block');
  assert.equal(nativePostEditor('/wp-admin/post.php?post=5'), 'block');
  assert.equal(nativePostEditor('/wp-admin/post-new.php?post_type=page'), 'block');
  assert.equal(nativePostEditor('/wp-admin/post.php?post=5&action=trash'), null);
  assert.equal(nativePostEditor('/?action=elementor'), null);
});

test('Bagged can ask the supported WordPress settings screens to save', () => {
  for (const page of ['options-general', 'options-reading', 'options-media', 'nav-menus', 'customize']) {
    assert.equal(nativeSaveSurface(`https://wpsandbox.wordpress.net/scope:123/wp-admin/${page}.php`), 'settings');
  }
  assert.equal(nativeSaveSurface('/wp-admin/options-permalink.php'), null);
  assert.equal(nativeSaveSurface('https://outside.example/wp-admin/options-general.php'), null);
});

test('the native Elementor status responder returns only the saver state to its workspace', () => {
  const top = {};
  const replies = [];
  let onMessage;
  let changed = true;
  const window = {
    top, location: { pathname: '/wp-admin/post.php', search: '?post=5&action=elementor' },
    addEventListener(type, listener) { if (type === 'message') onMessage = listener; },
    elementor: { saver: { isEditorChanged: () => changed } },
  };
  runInNewContext(script, { window, document: { readyState: 'complete' }, URLSearchParams });
  const ports = [{ postMessage: state => replies.push(state) }];
  onMessage({ source: {}, data: 'bagged:editor:pending-changes', ports });
  onMessage({ source: top, data: 'bagged:unknown', ports });
  onMessage({ source: top, data: 'bagged:editor:pending-changes', ports: [] });
  assert.deepEqual(replies, []);
  onMessage({ source: top, data: 'bagged:editor:pending-changes', ports });
  changed = false;
  onMessage({ source: top, data: 'bagged:editor:pending-changes', ports });
  assert.deepEqual(replies, [true, false]);
});

test('the block editor status mirrors WordPress dirty entities and supports the post-only fallback', () => {
  const top = {};
  const replies = [];
  let onMessage;
  let records = [{ name: 'page', key: 5 }];
  const stores = {
    core: { __experimentalGetDirtyEntityRecords: () => records },
    'core/editor': { isEditedPostDirty: () => true },
  };
  const window = {
    top, location: { pathname: '/wp-admin/post-new.php', search: '?post_type=page' },
    addEventListener(type, listener) { if (type === 'message') onMessage = listener; },
    wp: { data: { select: name => stores[name] } },
  };
  runInNewContext(script, { window, document: { readyState: 'complete' }, URLSearchParams });
  const event = { source: top, data: 'bagged:editor:pending-changes', ports: [{ postMessage: value => replies.push(value) }] };
  onMessage(event);
  records = [];
  onMessage(event);
  delete stores.core.__experimentalGetDirtyEntityRecords;
  onMessage(event);
  assert.deepEqual(replies, [true, false, true]);
});

function connectNative(kind, native) {
  const origin = 'https://bagged.example';
  const messages = [];
  const listeners = {};
  let time = 0;
  const top = { postMessage: (message, target) => messages.push([message, target]) };
  const location = { pathname: '/wp-admin/post.php', search: kind === 'elementor' ? '?post=5&action=elementor' : '?post=5' };
  const window = {
    top, location, baggedWorkspaceOrigin: origin,
    addEventListener(type, listener) { listeners[type] = listener; },
    setInterval(listener) { listeners.state = listener; },
    ...native,
  };
  const document = { readyState: 'complete', addEventListener(type, listener) { listeners[type] = listener; } };
  runInNewContext(script, { window, document, URLSearchParams, Date: { now: () => time } });
  function save(sendOrigin = origin, source = top) {
    return new Promise(resolve => listeners.message({
      source, origin: sendOrigin, data: 'bagged:editor:save',
      ports: [{ postMessage: result => { if (result !== 'accepted') resolve({ ...result }); } }],
    }));
  }
  return { save, messages, sendState: listeners.state,
    input() { listeners.input(); }, async tick(ms) {
      time += ms;
      listeners.state();
      await new Promise(resolve => setImmediate(resolve));
    } };
}

test('Elementor keeps the document status when Bagged saves edits', async () => {
  const post = { id: 5, editor: { isChanged: true }, config: { status: { value: 'publish' } },
    container: { settings: { get: () => post.config.status.value } } };
  const writes = [];
  const fixture = connectNative('elementor', {
    elementor: { documents: { getCurrent: () => post } },
    $e: { async run(command, args) {
      writes.push([command, args.status]);
      post.editor.isChanged = false;
    } },
  });
  fixture.sendState();
  assert.equal(fixture.messages[0][0].pending, true);
  assert.equal(await Promise.race([fixture.save('https://other.example'), 'ignored']), 'ignored');
  assert.equal(await Promise.race([fixture.save('https://bagged.example', {}), 'ignored']), 'ignored');
  assert.deepEqual(writes, []);
  assert.deepEqual(await fixture.save(), { outcome: 'saved', id: 5 });
  fixture.sendState();
  assert.equal(fixture.messages[1][0].pending, false);
  assert.deepEqual(await fixture.save(), { outcome: 'clean', id: 5 });
  post.config.status.value = 'draft';
  post.editor.isChanged = true;
  assert.deepEqual(await fixture.save(), { outcome: 'saved', id: 5 });
  assert.deepEqual(writes, [['document/save/update', 'publish'], ['document/save/update', 'draft']]);
});

test('Elementor applies idle edits to the actual page, and Save joins the same operation', async () => {
  const post = { id: 5, editor: { isChanged: true }, config: { status: { value: 'publish' } },
    container: { settings: { get: () => 'publish' } } };
  const writes = [];
  let finish;
  const fixture = connectNative('elementor', {
    elementor: { documents: { getCurrent: () => post } },
    $e: { run(command, { status }) {
      writes.push([command, status]);
      return new Promise(resolve => { finish = () => { post.editor.isChanged = false; resolve(); }; });
    } },
  });
  await fixture.tick(0);
  await fixture.tick(1800);
  fixture.input();
  await fixture.tick(1000);
  assert.deepEqual(writes, []);
  await fixture.tick(1300);
  assert.deepEqual(writes, [['document/save/update', 'publish']]);
  assert.equal(fixture.messages.at(-1)[0].editor, 'saving');
  const manual = fixture.save();
  finish();
  assert.deepEqual(await manual, { outcome: 'saved', id: 5 });
  await fixture.tick(400);
  assert.equal(fixture.messages.at(-1)[0].saved, true);
  assert.equal(fixture.messages.at(-1)[0].pending, false);
  assert.equal(writes.length, 1);
});

test('Elementor autosave requests no visibility changes and leaves a failed draft open for retry', async () => {
  const post = { id: 7, editor: { isChanged: true }, config: { status: { value: 'draft' } },
    container: { settings: { get: () => editedStatus } } };
  let editedStatus = 'publish';
  let failure = true;
  const writes = [];
  const fixture = connectNative('elementor', {
    elementor: { documents: { getCurrent: () => post } },
    $e: { async run(_command, { status }) {
      writes.push(status);
      if (failure) throw Error('Save failed');
      post.editor.isChanged = false;
    } },
  });
  await fixture.tick(0);
  await fixture.tick(2300);
  await fixture.tick(400);
  assert.equal(fixture.messages.at(-1)[0].editor, 'visibility');
  assert.deepEqual(writes, []);
  editedStatus = 'draft';
  fixture.input();
  await fixture.tick(2300);
  await fixture.tick(400);
  assert.equal(fixture.messages.at(-1)[0].editor, 'retry');
  await fixture.tick(5000);
  assert.deepEqual(writes, ['draft']);
  assert.equal(post.editor.isChanged, true);
  failure = false;
  assert.deepEqual(await fixture.save(), { outcome: 'saved', id: 7 });
  assert.deepEqual(writes, ['draft', 'draft']);
});

test('only private Elementor demos hide the installer and duplicate preview actions', () => {
  for (const demo of [false, true]) {
    const actions = [];
    const register = action => actions.push(action);
    const appBar = {
      toolsMenu: { registerToggleAction: register },
      utilitiesMenu: { registerAction: register },
      documentOptionsMenu: { registerAction: register },
    };
    const window = { baggedElementorWorkspace: demo, elementorV2: { editorAppBar: appBar },
      location: { pathname: '/wp-admin/post.php', search: '?post=5&action=elementor' } };
    const document = { documentElement: { setAttribute() {} } };
    runInNewContext(script, { window, document, URLSearchParams });
    assert.deepEqual(actions.map(({ id, overwrite, props }) => [id, overwrite, props.visible]), demo ? [
      ['toggle-angie', true, false],
      ['document-preview-button', true, false],
      ['document-view-page', true, false],
    ] : []);
  }
});

test('the block editor saves a new page as a draft and defers visibility changes and failed saves', async () => {
  const post = { id: 7, status: 'auto-draft' };
  let edited = post.status;
  let dirty = true;
  let fail = false;
  let writes = 0;
  const editor = {
    getCurrentPost: () => post, isSavingPost: () => false, isEditedPostDirty: () => dirty,
    getEditedPostAttribute: field => field === 'status' ? edited : post[field], isEditedPostSaveable: () => true, didPostSaveRequestFail: () => fail,
  };
  const fixture = connectNative('block', { wp: { data: {
    select: name => name === 'core/editor' ? editor : {},
    dispatch: () => ({
      editPost({ status }) { edited = status; },
      async savePost() { writes++; if (!fail) { post.status = edited; dirty = false; } },
    }),
  } } });
  assert.deepEqual(await fixture.save(), { outcome: 'saved', id: 7 });
  assert.equal(post.status, 'draft');
  dirty = true;
  edited = 'publish';
  assert.deepEqual(await fixture.save(), { outcome: 'visibility' });
  assert.equal(writes, 1);
  edited = 'draft';
  fail = true;
  assert.deepEqual(await fixture.save(), { outcome: 'retry' });
  assert.equal(dirty, true);
});

test('a published block page saves after idle without switching screens or publishing again', async () => {
  const post = { id: 52, status: 'publish' };
  let dirty = true;
  let writes = 0;
  const editor = { getCurrentPost: () => post, isSavingPost: () => false, isEditedPostDirty: () => dirty,
    getEditedPostAttribute: field => post[field], isEditedPostSaveable: () => true, didPostSaveRequestFail: () => false };
  const fixture = connectNative('block', { wp: { data: {
    select: name => name === 'core/editor' ? editor : {},
    dispatch: () => ({ async savePost() { writes++; dirty = false; } }),
  } } });
  await fixture.tick(0);
  await fixture.tick(1900);
  assert.equal(writes, 0);
  await fixture.tick(400);
  await fixture.tick(400);
  assert.equal(writes, 1);
  assert.equal(fixture.messages.at(-1)[0].saved, true);
  assert.equal(fixture.messages.at(-1)[0].pending, false);
});

test('manual block publication date and password changes wait for WordPress Save', async () => {
  const post = { id: 52, status: 'publish', date: '2026-08-09T09:00:00', date_gmt: '2026-08-09T06:00:00', password: '' };
  let pending = {};
  let dirty = true;
  let writes = 0;
  const editor = { getCurrentPost: () => post, isSavingPost: () => false, isEditedPostDirty: () => dirty,
    getEditedPostAttribute: field => pending[field] ?? post[field], isEditedPostSaveable: () => true, didPostSaveRequestFail: () => false };
  const fixture = connectNative('block', { wp: { data: {
    select: name => name === 'core/editor' ? editor : {},
    dispatch: () => ({ async savePost() { writes++; dirty = false; } }),
  } } });
  for (pending of [{ date: '2026-08-10T09:00:00' }, { date_gmt: '2026-08-09T07:00:00' }, { password: 'fixture-value' }]) {
    assert.deepEqual(await fixture.save(), { outcome: 'visibility' });
  }
  assert.equal(writes, 0);
  pending = {};
  assert.deepEqual(await fixture.save(), { outcome: 'saved', id: 52 });
  assert.equal(writes, 1);
});
