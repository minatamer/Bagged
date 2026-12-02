import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { archiveInputs } from './release-inputs.mjs';

test('the WordPress theme archive includes the dialog script enqueued by the Customizer', () => {
  const [, files] = archiveInputs({ media: {} }).find(([name]) => name === 'food-site.zip');
  assert.deepEqual(files.find(([entry]) => entry === 'food-site/assets/workspace-dialogs.js'),
    ['food-site/assets/workspace-dialogs.js', 'wp-content/themes/food-site/assets/workspace-dialogs.js']);
});

test('native media and editor dialogs report only while visible, including across navigation', () => {
  const source = readFileSync(new URL('../wp-content/themes/food-site/assets/workspace-dialogs.js', import.meta.url), 'utf8');
  const origin = 'http://127.0.0.1:46235';
  const events = {};
  const messages = [];
  let refresh;
  function dialog() {
    return {
      hidden: false, visibility: 'visible', rendered: false,
      closest: () => null, getClientRects() { return this.rendered ? [{}] : []; },
    };
  }
  const mediaPicker = dialog();
  const editorDialog = dialog();
  const top = { postMessage(message, recipient) { messages.push([message.type, message.open, recipient]); } };
  const window = { top, baggedWorkspaceDialogOrigin: origin, getComputedStyle: node => node,
    addEventListener: (name, handler) => { events[name] = handler; } };
  runInNewContext(source, {
    window,
    document: { body: {}, querySelectorAll(selector) {
      assert.match(selector, /\.media-modal/);
      return [mediaPicker, editorDialog];
    } },
    MutationObserver: class {
      constructor(callback) { refresh = callback; }
      observe() {}
    },
  });
  const state = open => ['bagged:editor-dialog:state', open, origin];
  assert.deepEqual(messages, [state(false)]);
  mediaPicker.rendered = true;
  refresh();
  editorDialog.rendered = true;
  mediaPicker.rendered = false;
  refresh();
  assert.deepEqual(messages, [state(false), state(true)]);
  editorDialog.visibility = 'hidden';
  refresh();
  assert.deepEqual(messages.pop(), state(false));
  events.message({ source: top, origin: 'https://outside.example', data: 'bagged:editor-dialog:read' });
  assert.deepEqual(messages, [state(false), state(true)]);
  events.message({ source: top, origin, data: 'bagged:editor-dialog:read' });
  assert.deepEqual(messages.pop(), state(false));
  editorDialog.visibility = 'visible';
  refresh();
  events.pagehide();
  assert.deepEqual(messages.pop(), state(false));
  events.pageshow();
  assert.deepEqual(messages.pop(), state(true));
});

test('the workspace suspends the dock only for reports from its active WordPress editor', () => {
  const guide = readFileSync(new URL('../playground/guide.mjs', import.meta.url), 'utf8');
  const start = guide.indexOf("window.addEventListener('message', event =>");
  const end = guide.indexOf('function confirmReplacement', start);
  const dataChanges = [];
  const origin = 'https://wpsandbox.wordpress.net';
  const frame = { frames: [] };
  const editor = { parent: frame };
  frame.frames = [editor];
  const launch = { mode: 'admin', content: { siteOrigin: origin + '/scope:workspace/' } };
  let dispatch;
  runInNewContext(guide.slice(start, end), {
    active: launch, playgroundOrigins: new Set([origin, 'https://playground.wordpress.net']), URL,
    byId: () => ({ contentWindow: frame }), window: { addEventListener: (_name, handler) => { dispatch = handler; } },
    workspace: { toggleAttribute: (...entry) => dataChanges.push(entry) },
  });
  const report = (open, options) => dispatch({ source: editor, origin, data: { type: 'bagged:editor-dialog:state', open }, ...options });
  report(true, { source: { parent: frame } });
  report(true, { origin: 'https://playground.wordpress.net' });
  report('true');
  report(true);
  report(false);
  launch.mode = 'customer';
  report(true);
  assert.deepEqual(dataChanges, [['data-editor-dialog', true], ['data-editor-dialog', false]]);
});
