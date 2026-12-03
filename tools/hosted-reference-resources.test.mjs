import assert from 'node:assert/strict';
import test from 'node:test';
import { materializeHostedBlueprintResources } from '../playground/hosted-reference-resources.mjs';

const origin = 'https://private-bagged-fixture.run.app';
const release = '/demo/releases/ab86d13752e887ec/';
const blueprintUrl = new URL(release + 'scratch-blueprint.json', origin);
const archive = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]);
const zip = (content = archive, config = {}) => new Response(content, {
  ...config, headers: { 'Content-Type': 'application/zip', ...config.headers },
});
const resource = name => ({ resource: 'url', url: origin + release + name });

test('loads each approved release archive once in the authenticated tab and preserves saved bytes', async () => {
  const saved = new Uint8Array([1, 2, 3]);
  const blueprint = { preferredVersions: { php: '8.3', wp: 'latest' }, landingPage: '/wp-admin/', steps: [
    { step: 'unzip', zipFile: resource('restore-runtime.zip'), extractToPath: '/' },
    { step: 'importWordPressFiles', wordPressFilesZip: { resource: 'literal', name: 'saved.zip', contents: saved } },
    { step: 'installTheme', themeData: resource('food-site.zip'), options: { activate: true } },
    { step: 'installPlugin', pluginData: resource('elementor.zip'), options: { activate: true } },
    { step: 'installPlugin', pluginData: resource('elementor.zip'), options: { activate: false } },
  ] };
  const before = structuredClone(blueprint);
  const loaded = [];
  const progress = [];
  const prepared = await materializeHostedBlueprintResources(blueprint, { blueprintUrl,
    onProgress: update => progress.push(update), fetchResource: async (url, options) => {
      loaded.push(url.href);
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.mode, 'same-origin');
      assert.equal(options.redirect, 'error');
      assert(options.signal instanceof AbortSignal);
      return zip();
    } });
  assert.deepEqual(blueprint, before);
  assert.deepEqual(loaded, ['restore-runtime.zip', 'food-site.zip', 'elementor.zip'].map(name => origin + release + name));
  assert.deepEqual(progress, [1, 2, 3].map(completed => ({ completed, total: 3 })));
  const [restore, savedStep, theme, elementor, repeated] = prepared.steps;
  assert.deepEqual(restore.zipFile, { resource: 'literal', name: 'restore-runtime.zip', contents: archive });
  assert.equal(savedStep.wordPressFilesZip.contents, saved);
  assert.deepEqual(theme.themeData, { resource: 'literal', name: 'food-site.zip', contents: archive });
  assert.equal(repeated.pluginData.contents, elementor.pluginData.contents);
  assert.equal(repeated.options.activate, false);

  // The package uses the browser location at import time. Supply a non-network fixture to check its actual schema in Node.
  const prior = globalThis.location;
  try {
    globalThis.location = new URL(origin);
    const sdk = await import('@wp-playground/client');
    assert.deepEqual(sdk.validateBlueprint(prepared), { valid: true });
    const compiled = await sdk.compileBlueprintV1({ steps: [
      { step: 'writeFile', path: '/tmp/fixture-proof.zip', data: theme.themeData },
    ] });
    const writes = [];
    await compiled.run({ async writeFile(path, bytes) { writes.push([path, bytes]); }, async goTo() {} });
    assert.deepEqual(writes, [['/tmp/fixture-proof.zip', archive]]);
  } finally {
    if (prior === undefined) delete globalThis.location;
    else globalThis.location = prior;
  }
});

test('checks every resource is a pinned same-origin archive before loading any files', async () => {
  const invalid = [
    `https://external.invalid${release}food-site.zip`,
    `${origin}/demo/releases/0123456789abcdef/food-site.zip`,
    `${origin}${release}unknown.zip`,
    `${origin}${release}food-site.zip?token=example`,
    `${origin}${release}food-site.zip#redirect`,
    `${origin}${release}nested/food-site.zip`,
    `https://person@private-bagged-fixture.run.app${release}food-site.zip`,
  ];
  const fetchResource = () => assert.fail('Invalid Blueprints must be rejected before downloads');
  for (const url of invalid) {
    const blueprint = { steps: [{ themeData: resource('food-site.zip') }, { zipFile: { resource: 'url', url } }] };
    await assert.rejects(materializeHostedBlueprintResources(blueprint, { blueprintUrl, fetchResource }), /outside the pinned release/);
  }
  await assert.rejects(materializeHostedBlueprintResources({ steps: [] }, {
    blueprintUrl: 'http://127.0.0.1:46235/demo/releases/ab86d13752e887ec/blueprint.json', fetchResource,
  }), /must identify a hosted release/);
});

test('rejects missing files, sign-in pages, oversized bytes, and responses without a ZIP header', async () => {
  const blueprint = { steps: [{ pluginData: resource('food-site-core.zip') }] };
  let canceled = false;
  const large = new ReadableStream({ start(controller) {
    controller.enqueue(new Uint8Array(1024 * 1024 + 1));
  }, cancel() { canceled = true; } });
  for (const response of [zip(archive, { status: 404 }), new Response('<form>Sign in</form>', {
    headers: { 'Content-Type': 'text/html' },
  }), zip(archive, { headers: { 'Content-Length': String(1024 * 1024 + 1) } }), zip(large), zip(new Uint8Array([0, 1, 2, 3]))]) {
    await assert.rejects(materializeHostedBlueprintResources(blueprint, { blueprintUrl, fetchResource: async () => response }), /private workspace archive food-site-core\.zip/);
  }
  assert.equal(canceled, true);
});

test('cancellation stops the archive sequence without progressing to the next resource', async () => {
  const controller = new AbortController();
  const blueprint = { steps: [{ zipFile: resource('food-site-core.zip') }, { zipFile: resource('elementor.zip') }] };
  let requests = 0;
  await assert.rejects(materializeHostedBlueprintResources(blueprint, { blueprintUrl, signal: controller.signal,
    fetchResource: async () => { requests++; controller.abort(); return zip(); },
    onProgress: () => assert.fail('Canceled resources must not be reported as complete'),
  }), { name: 'AbortError' });
  assert.equal(requests, 1);
});
