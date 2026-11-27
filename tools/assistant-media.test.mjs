import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { uploadAssistantImage, validateAssistantImage } from '../playground/assistant-media.mjs';

const fixture = new File(['local image bytes'], 'plate.jpg', { type: 'image/jpeg' });
const revision = 'a'.repeat(64);

test('assistant media validates formats and size before staging a file', () => {
  assert.doesNotThrow(() => validateAssistantImage(fixture));
  assert.doesNotThrow(() => validateAssistantImage(new File(['png'], 'Loaf.PNG')));
  assert.throws(() => validateAssistantImage(new File(['svg'], 'loaf.svg', { type: 'image/svg+xml' })), /JPG, PNG or WebP/);
  assert.throws(() => validateAssistantImage(new File(['jpg'], '../hidden.jpg')), /filename/);
  assert.throws(() => validateAssistantImage(new File([], 'empty.jpg')), /4 MB/);
  assert.throws(() => validateAssistantImage({ name: 'large.jpg', size: 4194305, arrayBuffer() {} }), /4 MB/);
});

test('assistant media sends bytes to the private Playground filesystem and only file metadata to WordPress', async () => {
  const events = [];
  const media = { id: 22 };
  const client = {
    async writeFile(path, bytes) {
      assert.match(path, /^\/tmp\/bagged-assistant-media-[a-f0-9]{32}$/);
      assert.equal(new TextDecoder().decode(bytes), 'local image bytes');
      events.push(path);
    },
    async run(options) {
      assert.equal(options.scriptPath, '/bagged-layouts/workspace.php');
      assert.equal(options.usePrimaryPhp, true);
      assert.deepEqual(JSON.parse(new TextDecoder().decode(options.body)), {
        action: 'assistant-upload', target: { revision, archive: events[0].split('/').at(-1), name: fixture.name },
      });
      return { exitCode: 0, json: { data: { media } } };
    },
    async unlink(path) { assert.equal(path, events[0]); events.push('cleaned'); },
  };
  assert.deepEqual(await uploadAssistantImage(client, { file: fixture, revision }, new AbortController().signal), { media });
  assert.equal(events.at(-1), 'cleaned');
});

test('assistant media cleans staging after cancellation or a WordPress rejection', async () => {
  for (const canceled of [true, false]) {
    const abort = new AbortController();
    let staged;
    let cleanup;
    const client = {
      async writeFile(path) { staged = path; if (canceled) abort.abort(); },
      async run() {
        assert.equal(canceled, false, 'Canceled uploads must not invoke WordPress');
        return { exitCode: 0, json: { error: 'Rejected by WordPress' } };
      },
      async unlink(path) { cleanup = path; },
    };
    await assert.rejects(uploadAssistantImage(client, { file: fixture, revision }, abort.signal),
      canceled ? { name: 'AbortError' } : /Rejected by WordPress/);
    assert.equal(cleanup, staged);
    assert(staged);
  }
});

test('attachment guides focus the exact native metadata control', () => {
  const script = readFileSync(new URL('../wp-content/themes/food-site/assets/inspect-admin.js', import.meta.url), 'utf8');
  for (const [name, expected] of Object.entries({ title: '#title', alt: '#attachment_alt',
    caption: '#attachment_caption', description: '#attachment_content' })) {
    const matched = [];
    const document = {
      readyState: 'complete', getElementById: () => null, querySelector: () => null, addEventListener() {},
      querySelectorAll(selector) {
        if (selector !== expected) return [];
        return [{ ownerDocument: this, getClientRects: () => [{}], matches: () => true,
          setAttribute: attribute => matched.push(attribute), scrollIntoView() {}, focus: () => matched.push(expected) }];
      },
    };
    const window = { location: { pathname: '/wp-admin/post.php', search: '?bagged_focus=media-' + name }, setTimeout() {} };
    runInNewContext(script, { window, document, URLSearchParams, AbortController });
    assert.deepEqual(matched, ['data-bagged-focus-highlight', expected]);
  }
});
