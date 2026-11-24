import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../wp-content/themes/food-site/assets/inspect-admin.js', import.meta.url), 'utf8');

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
