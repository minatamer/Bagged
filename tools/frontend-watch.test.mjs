import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const client = readFileSync(new URL('frontend-watch-client.mjs', import.meta.url), 'utf8')
  .replace('import.meta.url', JSON.stringify('http://127.0.0.1:46235/__bagged_frontend/client.mjs?since=1'));

test('a queued script reload preserves the startup recovery until the workspace chooser is idle', () => {
  const workspace = { hidden: true };
  const launch = { dataset: { state: 'busy' } };
  let receive, changed;
  let reloads = 0;
  runInNewContext(client, {
    URL,
    EventSource: class { addEventListener(_event, handler) { receive = handler; } },
    MutationObserver: class { constructor(callback) { changed = callback; } observe() {} },
    document: {
      getElementById: id => id === 'workspace' ? workspace : launch,
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    location: { reload: () => { reloads++; } },
  });

  receive({ data: '{"/demo/guide.mjs":2}' });
  assert.equal(reloads, 0);
  launch.dataset.state = 'error';
  changed();
  assert.equal(reloads, 0);
  launch.dataset.state = 'idle';
  workspace.hidden = false;
  changed();
  assert.equal(reloads, 0);
  workspace.hidden = true;
  changed();
  assert.equal(reloads, 1);
  changed();
  assert.equal(reloads, 1);
});
