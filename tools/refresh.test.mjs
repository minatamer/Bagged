import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { isWordPressDashboard, currentPreviewPath, currentWordPressView, nativeScreen, undoEditorView } from '../playground/workspace.mjs';
import { SavedCopyConflict } from '../playground/storage.mjs';

const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');
const code = guide.slice(guide.indexOf('function restoredRecipe('), guide.indexOf('async function start(choice'))
  .replace('import(configuration.client)', 'loadSdk(configuration.client)');

function workspace({ format = 'content-v1', failBundle = false, cancel = false, mode = 'admin', removedEditor = false } = {}) {
  const launch = { abort: new AbortController(), starter: 'bakery', release: 'aaaaaaaaaaaaaaaa' };
  const archive = { format, release: launch.release, archive: new Blob(['test bytes']) };
  const frames = [];
  const attempts = [];
  const messages = [];
  const budgets = [];
  const shortcuts = [];
  const content = {
    starter: 'bakery', changeId: 'verified', canReopenPost: !removedEditor,
    previewPages: [{ path: '/' }, { path: '/menu/' }],
  };
  const elements = new Map();
  const context = {
    active: launch, CONTENT_ARCHIVE_FORMAT: 'content-v1', URL, Uint8Array, hostedReferenceCandidate: false,
    location: new URL('https://bagged.example/demo/'),
    restoredView: () => ({ mode, size: 'phone', path: '/menu/',
      adminPath: removedEditor ? '/wp-admin/post.php?post=17&action=elementor' : '/wp-admin/options-general.php',
      adminShortcut: removedEditor ? 'menu' : 'settings' }),
    nativeButtons: ['settings', 'menu'].map(native => ({ dataset: { native } })),
    markNativeScreen: shortcut => shortcuts.push(shortcut),
    loadSdk: async () => ({
      async startPlaygroundWeb(options) {
        attempts.push(options);
        if (options.wordpressInstallMode && cancel) launch.abort.abort();
        if (options.wordpressInstallMode && (failBundle || cancel)) throw new Error('The bundle did not open');
        return { isReady: async () => {}, getCurrentURL: async () => 'https://wpsandbox.wordpress.net/scope:test' + options.blueprint.landingPage };
      },
    }),
    fetch: async () => ({ ok: true, json: async () => ({ constants: {}, steps: [{ step: 'unzip' }, { step: 'login' }] }) }),
    document: { createElement: () => ({ remove() { this.isConnected = false; } }) },
    runtime: { append(frame) { frame.isConnected = true; frames.push(frame); } },
    timed: async (promise, _signal, budget) => { budgets.push(budget); return promise; },
    askWordPress: async () => content, wordpressChangeId: async () => content.changeId,
    byId: id => elements.get(id),
    setStage: (title, detail) => messages.push({ title, detail }),
    showMode: (copy, mode) => { copy.mode = mode; },
    goTo: async (copy, path, view) => {
      assert.equal(path, removedEditor ? '/wp-admin/edit.php?post_type=page' : '/menu/');
      assert.equal(view, mode);
      copy.mode = view;
    },
    validChangeId: value => value === 'verified', isWordPressDashboard, currentPreviewPath, currentWordPressView, nativeScreen, undoEditorView,
  };
  const mount = runInNewContext(code + '\nmount;', context);
  return { launch, frames, attempts, messages, budgets, shortcuts,
    open: () => mount(launch, { client: '/demo/catalog.mjs', blueprint: '/demo/releases/aaaaaaaaaaaaaaaa/blueprint.json' }, archive) };
}

test('a compact checkpoint loads from the pinned bundle and returns to General Settings', async () => {
  const fixture = workspace();
  await fixture.open();
  const [attempt] = fixture.attempts;
  assert.equal(fixture.attempts.length, 1);
  assert.deepEqual(fixture.budgets, [38_000, 12_000, 15_000, 2500]);
  assert.equal(attempt.wordpressInstallMode, 'do-not-attempt-installing');
  assert.equal(attempt.blueprint.landingPage, '/wp-admin/options-general.php');
  assert.equal(attempt.blueprint.steps[1].zipFile.url, 'https://bagged.example/demo/releases/aaaaaaaaaaaaaaaa/restore-runtime.zip');
  assert.equal(attempt.blueprint.steps[3].step, 'importWordPressFiles');
  assert.equal(fixture.launch.savedChangeId, 'verified');
  assert.equal(fixture.launch.size, 'phone');
});

test('a failed bundled restore removes its frame and starts the standard restore once', async () => {
  const fixture = workspace({ failBundle: true });
  await fixture.open();
  assert.equal(fixture.attempts.length, 2);
  assert.equal(fixture.attempts[1].wordpressInstallMode, undefined);
  assert.deepEqual(fixture.frames.map(frame => frame.isConnected), [false, true]);
  assert.equal(fixture.launch.restoreBundleFailed, true);
  assert(fixture.messages.some(({ detail }) => detail.includes('standard WordPress setup')));
});

test('refreshing from customer preview also retains the last WordPress path and shortcut', async () => {
  const fixture = workspace({ mode: 'customer' });
  await fixture.open();
  assert.equal(fixture.launch.mode, 'customer');
  assert.equal(fixture.launch.previewPath, '/menu/');
  assert.equal(fixture.launch.adminPath, '/wp-admin/options-general.php');
  assert.equal(fixture.launch.adminShortcut, 'settings');
});

test('refreshing a removed editor opens Pages with the matching shortcut selected', async () => {
  const fixture = workspace({ removedEditor: true });
  await fixture.open();
  assert.equal(fixture.launch.mode, 'admin');
  assert.equal(fixture.launch.adminPath, '/wp-admin/edit.php?post_type=page');
  assert.deepEqual(fixture.shortcuts, ['pages']);
});

test('a legacy archive uses the standard runtime and cancel does not launch a replacement', async () => {
  const legacy = workspace({ format: 'old' });
  await legacy.open();
  assert.equal(legacy.attempts.length, 1);
  assert.equal(legacy.attempts[0].wordpressInstallMode, undefined);
  const canceled = workspace({ cancel: true });
  await assert.rejects(canceled.open(), { name: 'AbortError' });
  assert.equal(canceled.attempts.length, 1);
  assert.equal(canceled.frames[0].isConnected, false);
});

test('retrying a temporarily failed resume keeps the same saved archive', async () => {
  const source = guide.slice(guide.indexOf('async function start(choice'), guide.indexOf('async function update('));
  const saved = { createdAt: 500, starter: 'scratch' };
  const restored = [];
  const errors = [];
  const scope = {
    saved, offeredSaved: true, active: null, resetting: false, checkingStorage: false, lastChoice: null, AbortController, SavedCopyConflict,
    requestedStarter: () => 'scratch', byId: () => ({}), setStage() {}, cancelButton: { focus() {} },
    loadCopy: async () => saved, admittedStart: async () => ({ blueprint: '/demo/releases/aaaaaaaaaaaaaaaa/scratch-blueprint.json' }),
    timed: promise => promise,
    async mount(launch, _configuration, archive) {
      launch.restoring = true;
      restored.push(archive);
      throw new Error('Temporary restoration error');
    },
    launchError(title) { errors.push(title); scope.active = null; },
  };
  const start = runInNewContext(source + '\nstart;', scope);
  await start('resume');
  assert.equal(scope.lastChoice, 'resume');
  assert.equal(scope.offeredSaved, true);
  await start(scope.lastChoice);
  assert.deepEqual(restored, [saved, saved]);
  assert.deepEqual(errors, ['Could not restore your copy', 'Could not restore your copy']);
});
