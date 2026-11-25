import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { ExpiredSavedCopy, SavedCopyConflict } from '../playground/storage.mjs';
import { WorkspaceArchiveLimit } from '../playground/workspace.mjs';

const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');
const useFunction = (name, next) => guide.slice(guide.indexOf(name), guide.indexOf(next));
const code = useFunction('function scheduleCheckpoint(', 'async function wordpressChangeId(') +
  useFunction('async function checkpoint(', 'function saveCurrentCopy(');
const undoStartup = useFunction('async function bootPreviousFrame(', 'async function openPreviousVersion(');

function undoFrameFixture(outcomes) {
  const frames = [];
  const messages = [];
  const controller = new AbortController();
  const liveFrame = { hidden: false, removed: false };
  const loader = { textContent: 'Restoring your previous version…' };
  const scope = vm.createContext({
    document: { createElement: () => ({ remove() { this.removed = true; } }) },
    runtime: { append: frame => frames.push(frame) },
    bootPlayground: async (_sdk, frame) => {
      assert.equal(frame.hidden, true);
      const result = outcomes.shift();
      if (typeof result === 'function') return result(controller);
      if (result instanceof Error) throw result;
      return result;
    },
    timed: operation => operation,
    previewLoadingTitle: loader,
    showSaveToast: message => messages.push(message),
    undoToastTitles: {},
  });
  vm.runInContext(undoStartup, scope);
  return { frames, loader, messages, liveFrame, open: () => scope.bootPreviousFrame({ frame: liveFrame }, {}, controller.signal) };
}

function workspace(outcomes) {
  const launch = { dirty: true, mode: 'customer', abort: new AbortController(), savedCopy: { revision: 'before' } };
  const statuses = [];
  const timers = new Map();
  const scope = vm.createContext({
    active: launch, resetting: false, hasStorage: true,
    ExpiredSavedCopy, SavedCopyConflict, WorkspaceArchiveLimit,
    isExpired: () => false, expireSession() { statuses.push('expired'); }, refreshUndo() {},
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

test('a temporary checkpoint error retries on customer preview and keeps an Undo revision', async () => {
  const fixture = workspace([new Error('Temporary storage failure'), null]);
  await fixture.checkpoint();
  assert.deepEqual(fixture.statuses, ['Retrying browser save…']);
  await fixture.tick(1200);
  assert.deepEqual(fixture.statuses, ['Retrying browser save…', 'stored']);
  assert.equal(fixture.launch.savedCopy.history[0].revision, 'before');
});

test('Undo reconnects once using a fresh frame when WordPress startup cannot fetch', async () => {
  const client = {};
  const fixture = undoFrameFixture([new TypeError('Failed to fetch'), client]);
  const result = await fixture.open();
  assert.equal(result.client, client);
  assert.equal(result.frame, fixture.frames[1]);
  assert.equal(fixture.frames.length, 2);
  assert.equal(fixture.frames[0].removed, true);
  assert.equal(fixture.liveFrame.removed, false);
  assert.equal(fixture.loader.textContent, 'Reconnecting to WordPress…');
  assert.equal(fixture.messages.length, 1);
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
    [new SavedCopyConflict(null), 'The saved copy was cleared'],
    [new WorkspaceArchiveLimit(), 'Copy is too large to save'],
    [new ExpiredSavedCopy(), 'expired'],
  ]) {
    const fixture = workspace([error]);
    await fixture.checkpoint();
    assert.deepEqual(fixture.statuses, [label]);
    assert.equal(fixture.timers.size, 0);
  }
});
