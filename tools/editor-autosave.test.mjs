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
