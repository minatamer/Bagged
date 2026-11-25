import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { isElementorEditor } from '../playground/workspace.mjs';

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

test('only a Playground Elementor admin route needs the Preview status probe', () => {
  const native = '/wp-admin/post.php?post=5&action=elementor';
  assert.equal(isElementorEditor(native), true);
  assert.equal(isElementorEditor(`https://wpsandbox.wordpress.net/scope:123${native}`), true);
  assert.equal(isElementorEditor(`https://outside.example${native}`), false);
  assert.equal(isElementorEditor('/wp-admin/post.php?post=5&action=edit'), false);
  assert.equal(isElementorEditor('/?action=elementor'), false);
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
  onMessage({ source: {}, data: 'bagged:elementor:pending-changes', ports });
  onMessage({ source: top, data: 'bagged:unknown', ports });
  onMessage({ source: top, data: 'bagged:elementor:pending-changes', ports: [] });
  assert.deepEqual(replies, []);
  onMessage({ source: top, data: 'bagged:elementor:pending-changes', ports });
  changed = false;
  onMessage({ source: top, data: 'bagged:elementor:pending-changes', ports });
  assert.deepEqual(replies, [true, false]);
});
