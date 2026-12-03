import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { ExpiredSavedCopy, SavedCopyConflict } from '../playground/storage.mjs';
import { currentPreviewPath, undoEditorView, WorkspaceArchiveLimit } from '../playground/workspace.mjs';

const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');
const useFunction = (name, next) => guide.slice(guide.indexOf(name), guide.indexOf(next));
const code = useFunction('function scheduleCheckpoint(', 'async function wordpressChangeId(') +
  useFunction('async function checkpoint(', 'function saveCurrentCopy(');
const undoStartup = useFunction('async function withWorkspaceFrame(', 'async function mount(') +
  useFunction('async function bootPreviousFrame(', 'async function openPreviousVersion(');
const undoRestore = useFunction('async function openPreviousVersion(', 'function undoLastChange(');
const undoConfirmation = useFunction('function undoLastChange(', 'const askReset');
const previewSwitch = useFunction('function changePreviewMode(', 'function openWordPressControl(');

test('following an imported menu link selects the visible draft as the editor target', () => {
  const pageSelect = { value: '/?page_id=10&preview=true' };
  const launch = { mode: 'customer', previewMode: 'preview', previewPath: pageSelect.value, previewId: 10,
    content: { previewPages: [{ path: pageSelect.value, id: 10, draft: true }, { path: '/?page_id=11&preview=true', id: 11, draft: true }] } };
  let notify;
  launch.client = { async onNavigation(listener) { notify = listener; } };
  const shown = [];
  const watch = vm.runInNewContext(useFunction('function setPreviewPage(', 'function showMode(') + '\nwatchWorkspaceNavigation;',
    { active: launch, currentPreviewPath, pageSelect,
      showMode(copy, mode) { shown.push([copy.previewId, mode]); } });
  watch(launch);
  notify('https://wpsandbox.wordpress.net/scope:test/?page_id=11&preview=true&bagged_reference_preview=1#gallery');
  assert.equal(pageSelect.value, '/?page_id=11&preview=true');
  assert.equal(launch.previewId, 11);
  assert.deepEqual(shown, [[11, 'customer']]);
  notify('https://untrusted.example/?page_id=10&preview=true&bagged_reference_preview=1');
  assert.equal(launch.previewId, 11);
});

function undoDialogFixture(localStorage = new Map()) {
  const listeners = {};
  const checkbox = { checked: false };
  const button = { disabled: false, addEventListener: (_name, fn) => { listeners.click = fn; } };
  const dialog = { open: false, returnValue: '', showModal() { this.open = true; },
    addEventListener: (_name, fn) => { listeners.close = fn; } };
  const updates = [];
  vm.runInNewContext(undoConfirmation, {
    active: {}, undoButton: button, undoDialog: dialog, skipUndoConfirmation: checkbox, skipUndoKey: 'test',
    localStorage: { getItem: key => localStorage.get(key), setItem: (key, value) => localStorage.set(key, value) },
    update: label => updates.push(label),
  });
  return { checkbox, button, dialog, updates, click: () => listeners.click(), close(value) {
    dialog.open = false;
    dialog.returnValue = value;
    listeners.close();
  } };
}

test('only confirming a checked Undo skips later confirmations in the same browser', () => {
  const preferences = new Map();
  const current = undoDialogFixture(preferences);
  for (const cancel of ['cancel', '']) {
    current.click();
    assert(current.dialog.open);
    assert.equal(current.checkbox.checked, false);
    current.checkbox.checked = true;
    current.close(cancel);
  }
  assert.equal(current.updates.length, 0);
  current.click();
  current.close('undo');
  current.click();
  assert(current.dialog.open);
  current.checkbox.checked = true;
  current.close('undo');
  assert.equal(current.updates.length, 2);

  const refreshed = undoDialogFixture(preferences);
  refreshed.click();
  assert.equal(refreshed.dialog.open, false);
  assert.deepEqual(refreshed.updates, ['Restoring your last saved change.']);
  refreshed.button.disabled = true;
  refreshed.click();
  assert.equal(refreshed.updates.length, 1);
});

test('Undo still works when the browser blocks preference storage', () => {
  const blocked = () => { throw new Error('Storage is unavailable'); };
  const current = undoDialogFixture({ get: blocked, set: blocked });
  current.click();
  assert(current.dialog.open);
  current.checkbox.checked = true;
  current.close('undo');
  assert.equal(current.updates.length, 1);
  current.click();
  assert(current.dialog.open);
  assert.equal(current.checkbox.checked, false);
});

function undoFrameFixture(outcomes, compact = false, restoreBundleFailed = false) {
  const frames = [];
  const messages = [];
  const controller = new AbortController();
  const liveFrame = { hidden: false, removed: false };
  const starts = [];
  const budgets = [];
  const blueprintUrl = new URL('https://bagged.example/demo/releases/aaaaaaaaaaaaaaaa/blueprint.json');
  const sdk = {
    async startPlaygroundWeb(options) {
      assert.equal(options.iframe.hidden, true);
      starts.push(options);
      const result = outcomes.shift();
      if (typeof result === 'function') return result(controller);
      if (result instanceof Error) throw result;
      return result;
    },
  };
  const scope = vm.createContext({
    URL, hostedReferenceCandidate: false,
    document: { createElement: () => ({ remove() { this.removed = true; } }) },
    runtime: { append: frame => frames.push(frame) },
    timed: (operation, _signal, budget) => { budgets.push(budget); return operation; },
    showSaveToast: message => messages.push(message),
    undoToastTitles: {},
  });
  vm.runInContext(undoStartup, scope);
  const recipe = { steps: [{ step: 'importWordPressFiles' }] };
  return { frames, messages, liveFrame, starts, budgets,
    open: () => scope.bootPreviousFrame({ sdk, blueprintUrl, restoreBundleFailed }, recipe, controller.signal, compact) };
}

function workspace(outcomes) {
  const launch = { dirty: true, mode: 'customer', abort: new AbortController(), savedCopy: { revision: 'before' } };
  const statuses = [];
  const timers = new Map();
  const scope = vm.createContext({
    active: launch, resetting: false, hasStorage: true,
    ExpiredSavedCopy, SavedCopyConflict, WorkspaceArchiveLimit,
    isExpired: () => false, expireSession() { statuses.push('expired'); }, refreshUndo() {},
    checkOpenCopy: async () => {},
    copyRevision: record => record.revision,
    captureCopy: async (active, _signal, revision) => {
      assert.equal(active.savedCopy.revision, revision);
      const failure = outcomes.shift();
      if (failure) throw failure;
      active.savedCopy = { revision: 'after', history: [active.savedCopy] };
      statuses.push('stored');
    },
    setCopyStatus: (_kind, label) => statuses.push(label),
    setTimeout: (callback, time) => { timers.set(time, callback); return time; },
  });
  vm.runInContext(code, scope);
  return { launch, statuses, timers, checkpoint: () => scope.checkpoint(launch), async tick(time) {
    const callback = timers.get(time);
    assert(callback, `Expected a retry after ${time} ms`);
    timers.delete(time);
    callback();
    await new Promise(resolve => setImmediate(resolve));
  } };
}

function runningUndo({ conflict = false, compatible = true, dirty = false, needsFreshState = false } = {}) {
  const previous = { release: 'release', format: 'content', changeId: 'before', archive: new Blob(['prior']) };
  const current = { ...previous, changeId: 'after', history: [previous] };
  const launch = { mode: 'customer', previewMode: 'inspect', previewPath: '/menu/', previewId: 8, starter: 'bakery',
    release: previous.release, savedCopy: current, savedChangeId: current.changeId, client: {}, dirty, abort: new AbortController() };
  const calls = [];
  const state = { starter: 'bakery', changeId: previous.changeId, previewPages: [{ path: '/menu/', id: 8 }] };
  const replacement = { hidden: true };
  if (!compatible) launch.previewMode = 'preview';
  const scope = vm.createContext({
    active: launch, saved: current, CONTENT_ARCHIVE_FORMAT: previous.format, WorkspaceArchiveLimit, SavedCopyConflict,
    keepPendingEditorOpen: async () => false,
    captureCopy: async () => { calls.push(['capture']); },
    readCopyRevision: async () => current.changeId, copyRevision: record => record.changeId,
    workspace: { dataset: { navigation: 'closed' }, querySelector: () => null },
    byId: () => ({ remove() {} }), timed: async promise => promise,
    restoreWordPressDatabase: async (_client, expected, checkpoint, _signal, view) => {
      calls.push(['database', expected, checkpoint.changeId]);
      if (view) assert.equal(view.reopenPost, undefined);
      return compatible ? { restored: true, state: needsFreshState ? undefined : state } : { restored: false };
    },
    restoredRecipe: () => ({}),
    bootPreviousFrame: async (_launch, blueprint, _signal, compact) => {
      calls.push(['replacement', blueprint.landingPage, compact]);
      return { frame: replacement, client: { getCurrentURL: async () => 'https://wpsandbox.wordpress.net/scope:test/menu/' } };
    },
    askWordPress: async () => { calls.push(['state']); return state; },
    currentPreviewPath, wordpressChangeId: async () => current.changeId, watchWorkspaceNavigation() {}, watchChanges() {},
    validChangeId: value => Boolean(value), restorePreviousCopy: async revision => {
      calls.push(['storage', revision]);
      if (conflict) throw new SavedCopyConflict('another-tab');
      return previous;
    },
    assistant: { invalidate() {} }, refreshControls() {},
    navigateFrame: async (_launch, _client, _frame, path, mode, inspect) => {
      calls.push(['navigate', path, mode, inspect]);
      return 'inspect-token';
    },
    markNativeScreen() {}, showMode() {}, setCopyStatus() {}, showSaveToast() {}, undoToastTitles: {},
  });
  vm.runInContext(undoRestore, scope);
  return { launch, calls, undo: () => scope.openPreviousVersion(launch, launch.abort.signal) };
}

test('in-place Undo commits the revision before refreshing the same Inspect view', async () => {
  const fixture = runningUndo();
  await fixture.undo();
  assert.deepEqual(fixture.calls, [
    ['database', 'after', 'before'], ['storage', 'after'], ['navigate', '/menu/', 'customer', 'inspect'],
  ]);
  assert.equal(fixture.launch.savedChangeId, 'before');
  assert.equal(fixture.launch.inspectToken, 'inspect-token');

  const fresh = runningUndo({ needsFreshState: true });
  await fresh.undo();
  assert.deepEqual(fresh.calls, [
    ['database', 'after', 'before'], ['state'], ['storage', 'after'], ['navigate', '/menu/', 'customer', 'inspect'],
  ]);
});

test('in-place Undo rolls the database back if another tab wins the storage revision', async () => {
  const fixture = runningUndo({ conflict: true });
  await assert.rejects(fixture.undo(), SavedCopyConflict);
  assert.deepEqual(fixture.calls, [
    ['database', 'after', 'before'], ['storage', 'after'], ['database', 'before', 'after'],
  ]);
  assert.equal(fixture.launch.savedChangeId, 'after');
});

test('Undo captures newly saved edits and does not render a replacement already at the right route twice', async () => {
  const fixture = runningUndo({ compatible: false, dirty: true });
  await fixture.undo();
  assert.deepEqual(fixture.calls, [
    ['capture'], ['database', 'after', 'before'], ['replacement', '/menu/', true], ['state'], ['storage', 'after'],
  ]);
});

test('a temporary checkpoint error retries on customer preview and keeps an Undo revision', async () => {
  const fixture = workspace([new Error('Temporary storage failure'), null]);
  await fixture.checkpoint();
  assert.deepEqual(fixture.statuses, ['Retrying browser save…']);
  await fixture.tick(1200);
  assert.deepEqual(fixture.statuses, ['Retrying browser save…', 'stored']);
  assert.equal(fixture.launch.savedCopy.history[0].revision, 'before');
});

test('Undo reconnects once using a fresh frame when WordPress startup cannot fetch', async () => {
  const client = { isReady: async () => {} };
  const fixture = undoFrameFixture([new TypeError('Failed to fetch'), client]);
  const result = await fixture.open();
  assert.equal(result.client, client);
  assert.equal(result.frame, fixture.frames[1]);
  assert.equal(fixture.frames.length, 2);
  assert.equal(fixture.frames[0].removed, true);
  assert.equal(fixture.liveFrame.removed, false);
  assert.equal(fixture.messages.length, 1);
});

test('compact Undo tries the pinned bundle first and removes it before using the standard runtime', async () => {
  const client = { isReady: async () => {} };
  const bundled = undoFrameFixture([client], true);
  await bundled.open();
  assert.equal(bundled.starts.length, 1);
  assert.equal(bundled.starts[0].wordpressInstallMode, 'do-not-attempt-installing');
  assert.match(bundled.starts[0].blueprint.steps[0].zipFile.url, /\/restore-runtime\.zip$/);
  assert.deepEqual(bundled.budgets, [38_000, 15_000]);

  const fallback = undoFrameFixture([new Error('Bundle could not start'), client], true);
  await fallback.open();
  assert.equal(fallback.starts.length, 2);
  assert.equal(fallback.starts[1].wordpressInstallMode, undefined);
  assert.equal(fallback.frames[0].removed, true);
  assert.equal(fallback.frames[1].removed, undefined);

  const unavailable = undoFrameFixture([client], true, true);
  await unavailable.open();
  assert.equal(unavailable.starts.length, 1);
  assert.equal(unavailable.starts[0].wordpressInstallMode, undefined);

  const canceled = undoFrameFixture([controller => {
    controller.abort(new Error('Operation canceled'));
    throw new Error('Bundle canceled');
  }], true);
  await assert.rejects(canceled.open(), /Operation canceled/);
  assert.equal(canceled.starts.length, 1);
  assert.equal(canceled.frames[0].removed, true);
});

test('switching to Inspect falls back to the stored page after a slow probe and honors cancellation', async () => {
  const controller = new AbortController();
  const active = { mode: 'customer', previewMode: 'preview', previewPath: '/menu/', client: {
    getCurrentURL: async () => 'https://wpsandbox.wordpress.net/scope:fixture/visit/',
  } };
  const destinations = [];
  let operation;
  let probe = 'responsive';
  const scope = vm.createContext({
    active, currentPreviewPath, notice: {},
    update: (_label, run) => { operation = run(active, controller.signal); },
    timed: async (request, signal, budget) => {
      assert.equal(signal, controller.signal);
      assert.equal(budget, 1500);
      if (probe === 'canceled') controller.abort();
      if (probe !== 'responsive') throw new Error('Probe unavailable');
      return request;
    },
    goTo: async (_launch, path, mode, _signal, view) => destinations.push([path, mode, view]),
  });
  vm.runInContext(previewSwitch, scope);
  for (const condition of ['responsive', 'slow', 'canceled']) {
    probe = condition;
    scope.changePreviewMode('inspect');
    if (condition === 'canceled') await assert.rejects(operation, { name: 'AbortError' });
    else await operation;
  }
  assert.deepEqual(destinations, [['/visit/', 'customer', 'inspect'], ['/menu/', 'customer', 'inspect']]);
});

test('Undo stays in the same editor or Customizer control and drops action nonces', () => {
  const origin = 'https://playground.wordpress.net/scope:private/wp-admin/';
  assert.deepEqual(undoEditorView(origin + 'post.php?post=42&action=elementor&bagged_widget=123abc&bagged_focus=image&_wpnonce=example'), {
    path: '/wp-admin/post.php?post=42&action=elementor&bagged_focus=image&bagged_widget=123abc', post: 42,
  });
  assert.deepEqual(undoEditorView(origin + 'customize.php?autofocus%5Bsection%5D=bagged_storefront&changeset_uuid=old'), {
    path: '/wp-admin/customize.php?autofocus%5Bsection%5D=bagged_storefront',
  });
  assert.deepEqual(undoEditorView(origin + 'post.php?post=42&action=trash'), { path: '/wp-admin/edit.php?post_type=page' });
  assert.deepEqual(undoEditorView('https://example.net/wp-admin/index.php'), { path: '/wp-admin/' });
});

test('two failed Undo startups clean up both candidate frames and keep the current copy', async () => {
  const fixture = undoFrameFixture([new TypeError('Failed to fetch'), new TypeError('Failed to fetch')]);
  await assert.rejects(fixture.open(), /Failed to fetch/);
  assert.equal(fixture.frames.length, 2);
  assert(fixture.frames.every(frame => frame.removed));
  assert.equal(fixture.liveFrame.removed, false);
});

test('Undo startup errors outside the fetch retry and canceled starts leave one cleaned-up candidate', async () => {
  const unrelated = undoFrameFixture([new Error('Invalid WordPress archive')]);
  await assert.rejects(unrelated.open(), /Invalid WordPress archive/);
  const canceled = undoFrameFixture([controller => {
    controller.abort(new Error('Operation canceled'));
    throw new TypeError('Failed to fetch');
  }]);
  await assert.rejects(canceled.open(), /Operation canceled/);
  for (const fixture of [unrelated, canceled]) {
    assert.equal(fixture.frames.length, 1);
    assert.equal(fixture.frames[0].removed, true);
    assert.equal(fixture.messages.length, 0);
  }
});

test('two consecutive retry failures stop and leave the earlier checkpoint available', async () => {
  const fixture = workspace(Array.from({ length: 3 }, () => new Error('Unavailable storage')));
  await fixture.checkpoint();
  await fixture.tick(1200);
  await fixture.tick(2400);
  assert.equal(fixture.statuses.at(-1), 'Auto-save interrupted');
  assert.equal(fixture.launch.savedCopy.revision, 'before');
  assert.equal(fixture.timers.size, 0);
});

test('conflicts, oversized checkpoints and expired sessions never retry', async () => {
  for (const [error, label] of [
    [new SavedCopyConflict(null), 'The saved copy changed in another tab'],
    [new WorkspaceArchiveLimit(), 'Copy is too large to save'],
    [new ExpiredSavedCopy(), 'expired'],
  ]) {
    const fixture = workspace([error]);
    await fixture.checkpoint();
    assert.deepEqual(fixture.statuses, [label]);
    assert.equal(fixture.timers.size, 0);
  }
});
