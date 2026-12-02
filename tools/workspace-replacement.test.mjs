import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { copyRevision, InvalidSavedCopy, SavedCopyConflict } from '../playground/storage.mjs';

const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');
const section = (from, to) => guide.slice(guide.indexOf(from), guide.indexOf(to));
const old = { starter: 'scratch', revision: 'old', createdAt: 1, history: [{}] };
const newBakery = { starter: 'bakery', revision: 'bakery', createdAt: 2, history: [] };

test('only explicit starter links replace a saved copy, including the same starter', async () => {
  for (const [search, intent, expected] of [
    ['', null, 'resume'], ['?starter=bakery', null, 'resume'],
    ['?starter=bakery&new=1', 'bakery', 'bakery'], ['?starter=scratch&new=1', 'scratch', 'scratch'],
    ['?starter=bakery&new=1', null, 'chooser'], ['?starter=bakery&new=1', 'scratch', 'chooser'],
  ]) {
    let choice;
    await runInNewContext(section('async function openSavedSession()', 'void openSavedSession();') + '\nopenSavedSession()', {
      URLSearchParams, location: { search }, saved: null, savedInvalid: false, unreadableRevision: undefined,
      checkingStorage: true, offeredSaved: true, hasStorage: true, InvalidSavedCopy,
      loadCopy: async () => old, requestedStarter: () => new URLSearchParams(search).get('starter'),
      start(value) { choice = value; }, replaceStarterHint() {}, welcome() { choice = 'chooser'; },
      sessionStorage: { getItem: () => intent, removeItem() {} },
    });
    assert.equal(choice, expected, search);
  }
});

test('a prepared copy claims the current slot and a competing starter cannot overwrite the winner', async () => {
  for (const storageBefore of [old, newBakery]) {
    let stored = storageBefore;
    const launch = { starter: 'bakery', createdAt: 3, abort: new AbortController() };
    let notified = false;
    const forgotten = [];
    const claim = runInNewContext(section('function sameWorkspace(', 'function openCurrentCopy(') + '\nclaimFreshCopy', {
      active: launch, savedInvalid: false, copyRevision, InvalidSavedCopy, SavedCopyConflict,
      loadCopy: async () => stored,
      async captureCopy(owner, _signal, revision) {
        assert.equal(revision, stored.revision);
        stored = owner.savedCopy = { starter: owner.starter, createdAt: owner.createdAt, history: [] };
      },
      assistant: { forgetHistory: copy => forgotten.push(copy) },
      copyUpdates: { postMessage() { notified = true; } },
    });
    if (storageBefore === old) {
      await claim(launch, old);
      assert.deepEqual(stored, { starter: 'bakery', createdAt: 3, history: [] });
      assert.deepEqual(forgotten, [old]);
      assert(notified);
    } else {
      await assert.rejects(claim(launch, old), SavedCopyConflict);
      assert.equal(stored, newBakery);
      assert(!notified);
    }
  }
});

test('a failed or canceled startup leaves the saved copy before the browser claim', async () => {
  for (const failure of ['error', 'cancel']) {
    let claims = 0;
    const scope = {
      active: null, saved: old, offeredSaved: true, hasStorage: true, checkingStorage: false, resetting: false,
      lastChoice: undefined, requestedStarter: () => 'bakery', replaceStarterHint() {},
      byId: () => ({}), cancelButton: { focus() {} }, setStage() {},
      AbortController, SavedCopyConflict, admittedStart: async () => ({ blueprint: '/demo/releases/0123456789abcdef/blueprint.json' }),
      mount() {
        if (failure === 'error') throw new Error('Startup failed');
        scope.active.abort.abort();
        scope.active = null;
      },
      timed: async operation => operation, claimFreshCopy() { claims++; }, launchError() {},
    };
    await runInNewContext(section('async function start(choice,', 'async function update(') + "\nstart('bakery')", scope);
    assert.equal(claims, 0);
    assert.equal(scope.saved, old);
  }
});

test('older tabs forget their chat and retire when the single slot belongs to the new starter', async () => {
  const active = { ...old, savedCopy: old };
  const calls = [];
  const scope = {
    active, saved: old, loadCopy: async () => newBakery,
    assistant: { forgetHistory: launch => calls.push(['forget', launch.starter]) },
    retire() { calls.push(['retire']); }, clearView() {}, replaceStarterHint() {},
    welcome: (_focus, message) => calls.push(['welcome', message]),
  };
  const prefix = section('function sameWorkspace(', 'async function claimFreshCopy(');
  await runInNewContext(prefix + section('function openCurrentCopy(', 'copyUpdates?.addEventListener') + '\ncheckOpenCopy(active)', scope);
  assert.equal(scope.saved, newBakery);
  assert.deepEqual(calls, [['forget', 'scratch'], ['retire'],
    ['welcome', 'A new copy was started in another tab. Resume it here.']]);
});

test('Save and Reset in a stale tab both leave the new workspace in the recovery slot', async () => {
  const starter = { ...old, savedCopy: old, snapshot: null };
  const signal = new AbortController().signal;
  const calls = [];
  let onReset;
  let askReset;
  let save;
  const scope = {
    active: starter, saved: old, savedInvalid: false, hasStorage: true, resetting: false,
    resetTarget: null, unreadableRevision: undefined,
    dialog: { returnValue: '', showModal() {}, addEventListener(_type, handler) { onReset = handler; } },
    byId: () => ({ addEventListener(_type, handler) { askReset = handler; } }),
    clearButton: { addEventListener() {} },
    workspace: { dataset: { navigation: 'closed' } },
    update(_label, action) { save = action(starter, signal); },
    showSaveToast() {}, setBusy() {}, showEditorMessage() {}, launchButtons: [],
    loadCopy: async () => newBakery,
    sameWorkspace: (left, right) => left?.createdAt === right?.createdAt,
    openCurrentCopy: (_launch, latest) => calls.push(latest),
    clearCopy() { assert.fail('A stale tab must not clear storage.'); },
    captureCopy() { assert.fail('A stale tab must not write to storage.'); },
  };
  runInNewContext(section('function saveCurrentCopy(', "saveCopyButton.addEventListener('click'") +
    section('const askReset = () => {', "window.addEventListener('pagehide'") +
    '\nsaveCurrentCopy();', scope);
  await save;
  askReset();
  scope.dialog.returnValue = 'reset';
  await onReset();
  assert.deepEqual(calls, [newBakery, newBakery]);
});

test('an open Reset confirmation cannot clear the replacement after its tab retires', async () => {
  const starter = { ...old, savedCopy: old };
  let askReset, onClose;
  const scope = {
    active: starter, saved: old, savedInvalid: false, resetting: false, resetTarget: null,
    unreadableRevision: undefined,
    dialog: { returnValue: '', showModal() {}, addEventListener(_type, handler) { onClose = handler; } },
    byId: () => ({ addEventListener(_type, handler) { askReset = handler; } }),
    clearButton: { addEventListener() {} },
    clearCopy() { assert.fail('The retired dialog must never clear the replacement.'); },
  };
  runInNewContext(section('const askReset = () => {', "window.addEventListener('pagehide'"), scope);
  askReset();
  scope.active = null;
  scope.saved = newBakery;
  scope.dialog.returnValue = 'reset';
  await onClose();
  assert.equal(scope.saved, newBakery);
  assert.equal(scope.resetting, false);
});
