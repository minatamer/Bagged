import assert from 'node:assert/strict';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import test from 'node:test';
import { analyzeReferenceScreenshots } from './reference-import-vision.mjs';

const png = 'iVBORw0KGgoAAAANSUhEUgAAABQAAAAMCAIAAADtbgqsAAAAHklEQVR42mNUtw9mwA1OOd7HI8vEQAEY1TyqmbaaAXC2AruHfyYpAAAAAElFTkSuQmCC';
const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAMABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABwAF/8QAGhABAAEFAAAAAAAAAAAAAAAAAAIEBjaCsv/EABUBAQEAAAAAAAAAAAAAAAAAAAQG/8QAHBEAAgICAwAAAAAAAAAAAAAAAAEFNAJxcrHB/9oADAMBAAIRAxEAPwA5I9rY5Sb9yHBHtbHKTfuQc3XW/GNgrGXF9o2EklyrP//Z';
const pages = [
  { id: 'home', url: 'https://example.test/hidden', title: 'Private input must never enter the layout request',
    sections: [{ id: 'welcome', role: 'hero' }, { id: 'hours', role: 'prose' }] },
  { id: 'shop', sections: [{ id: 'coffee', role: 'catalog' }] },
];
const screenshots = [
  { id: 'home-wide', pageId: 'home', viewport: 'desktop', mime: 'image/png', bytes: Buffer.from(png, 'base64') },
  { id: 'hero-tight', pageId: 'home', sectionId: 'welcome', viewport: 'phone', mime: 'image/jpeg',
    source: 'sanitized-source', bytes: Buffer.from(jpeg, 'base64') },
];
const input = { provider: 'openai', pages, screenshots, env: { PAID_DEMO_ENABLED: 'true', OPENAI_API_KEY: 'test-token' } };
const choice = { pages: [{ pageId: 'home', sections: [{ sectionId: 'welcome', pattern: 'split', evidenceId: 'hero-tight' }] }] };
const expected = [
  { pageId: 'home', sections: [{ sectionId: 'welcome', pattern: 'split', evidenceId: 'hero-tight' },
    { sectionId: 'hours', pattern: 'stack', evidenceId: null }] },
  { pageId: 'shop', sections: [{ sectionId: 'coffee', pattern: 'catalog', evidenceId: null }] },
];

const responses = (value = choice) => Response.json({ status: 'completed', output: [{ type: 'message',
  content: [{ type: 'output_text', text: JSON.stringify(value) }] }] });

test('OpenAI sends typed inline images, retains their evidence order, and falls back for uncovered sections', async () => {
  const evidence = [{ ...screenshots[0], source: 'static-reconstruction' }, screenshots[1]];
  const result = await analyzeReferenceScreenshots({ ...input, screenshots: evidence }, { fetchResponse: async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const request = JSON.parse(options.body);
    assert.equal(request.store, false);
    assert.equal(request.tools, undefined);
    assert.equal(request.text.format.name, 'bagged_reference_layout');
    assert.equal(request.text.format.strict, true);
    assert.deepEqual(request.text.format.schema.properties.pages.items.properties.pageId.enum, ['home']);
    const [{ role, content }] = request.input;
    assert.equal(role, 'user');
    assert.deepEqual(content.map(item => item.type), ['input_text', 'input_image', 'input_image']);
    assert.equal(content[1].image_url, 'data:image/png;base64,' + png);
    assert.equal(content[2].image_url, 'data:image/jpeg;base64,' + jpeg);
    const metadata = JSON.parse(content[0].text);
    assert.equal(metadata.screenshots[0].source, 'static-reconstruction');
    assert.equal(metadata.screenshots[1].source, 'sanitized-source');
    assert.match(request.instructions, /static-reconstruction.*Do not infer original spacing/);
    assert.match(request.instructions, /sanitized-source.*Use visible spacing/);
    assert.deepEqual(metadata.screenshots.map(({ id, viewport, width, height }) => ({ id, viewport, width, height })), [
      { id: 'home-wide', viewport: 'desktop', width: 20, height: 12 },
      { id: 'hero-tight', viewport: 'phone', width: 20, height: 12 },
    ]);
    assert.doesNotMatch(content[0].text, /example\.test|Private input/);
    return responses();
  } });
  assert.deepEqual(result, { source: 'openai', reason: null, pages: expected });
});

function fakeCodex(t, { unsafe = false } = {}) {
  let directory;
  let runs = 0;
  t.after(async () => {
    assert.equal(runs, 2);
    assert.ok(directory);
    await assert.rejects(stat(directory), { code: 'ENOENT' });
  });
  return {
    locateCodex: async () => 'fixture-codex.exe',
    runChild: async (binary, args, cwd, env, prompt, signal) => {
      runs++;
      assert.equal(binary, 'fixture-codex.exe');
      directory = cwd;
      assert.equal(env.OPENAI_API_KEY, undefined);
      assert.equal(signal.aborted, false);
      if (args[0] === 'login') {
        assert.deepEqual(args, ['login', 'status']);
        return { stdout: 'Logged in using ChatGPT', stderr: '' };
      }
      assert.equal(args[0], 'exec');
      assert.ok(args.includes('--ephemeral'));
      assert.ok(args.includes('read-only'));
      assert.ok(args.includes('web_search="disabled"'));
      assert.deepEqual(args.slice(-2), ['--', '-']);
      const files = args.flatMap((arg, index) => arg === '--image' ? [args[index + 1]] : []);
      assert.deepEqual(files.map(path => basename(path)), ['evidence-1.png', 'evidence-2.jpg']);
      assert.deepEqual(await Promise.all(files.map(path => readFile(path))), screenshots.map(image => image.bytes));
      const evidence = JSON.parse(prompt.split('\n').at(-1)).screenshots;
      assert.deepEqual(evidence.map(item => item.id), ['home-wide', 'hero-tight']);
      assert.equal(evidence[1].source, 'sanitized-source');
      const output = args[args.indexOf('--output-last-message') + 1];
      await writeFile(output, JSON.stringify(choice));
      return { stdout: unsafe ? '{"type":"item.started","item":{"type":"command_execution"}}' : '{"type":"turn.started"}', stderr: '' };
    },
  };
}

test('Codex stages the same screenshots and removes them after the read-only CLI exits', async t => {
  const result = await analyzeReferenceScreenshots({ ...input, provider: 'codex', local: true }, fakeCodex(t));
  assert.deepEqual(result, { source: 'codex', reason: null, pages: expected });
});

test('Codex discards a tool attempt and still cleans up screenshot files', async t => {
  const result = await analyzeReferenceScreenshots({ ...input, provider: 'codex', local: true }, fakeCodex(t, { unsafe: true }));
  assert.equal(result.source, 'fallback');
  assert.equal(result.reason, 'invalid-output');
  assert.equal(result.pages[0].sections[0].evidenceId, null);
});

test('rejects hallucinated and cross-section evidence and ignores unexpected output fields', async () => {
  for (const section of [
    { sectionId: 'hours', pattern: 'split', evidenceId: 'hero-tight' },
    { sectionId: 'welcome', pattern: 'links', evidenceId: 'home-wide' },
    { sectionId: 'welcome', pattern: 'split', evidenceId: 'invented' },
    { sectionId: 'welcome', pattern: 'split', evidenceId: 'home-wide', css: 'url(https://example.test)' },
  ]) {
    const result = await analyzeReferenceScreenshots(input, { fetchResponse: async () => responses({ pages: [{ pageId: 'home', sections: [section] }] }) });
    assert.equal(result.source, 'fallback');
    assert.equal(result.reason, 'invalid-output');
    assert.equal(result.pages[0].sections[0].pattern, 'hero');
  }
});

test('paid and local profile gates skip providers even if evidence was supplied', async () => {
  let calls = 0;
  const countCall = () => { calls++; };
  const dependencies = { fetchResponse: countCall, locateCodex: countCall };
  const off = await analyzeReferenceScreenshots({ ...input, env: { OPENAI_API_KEY: 'test-token' } }, dependencies);
  const hosted = await analyzeReferenceScreenshots({ ...input, provider: 'codex', local: false }, dependencies);
  const fixture = await analyzeReferenceScreenshots({ ...input, env: { ...input.env, AI_PROVIDER: 'fixture' } }, dependencies);
  assert.equal(calls, 0);
  for (const result of [off, hosted, fixture]) {
    assert.equal(result.source, 'fallback');
    assert.equal(result.reason, 'unavailable');
    assert.equal(result.pages[1].sections[0].pattern, 'catalog');
  }
});

test('invalid image bytes and oversized pixel claims do not reach the provider', async () => {
  let called = false;
  const oversized = Buffer.from(png, 'base64');
  oversized.writeUInt32BE(3000, 16);
  const result = await analyzeReferenceScreenshots({ ...input, screenshots: [
    { ...screenshots[0], bytes: Buffer.from('<svg></svg>') }, { ...screenshots[1], mime: 'image/png', bytes: oversized },
  ] }, { fetchResponse: () => { called = true; } });
  assert.equal(called, false);
  assert.equal(result.reason, 'missing-evidence');
  assert.equal(result.pages[0].sections[0].evidenceId, null);
});

test('provider timeout falls back but a cancelled import propagates cancellation', async () => {
  const timed = await analyzeReferenceScreenshots(input, {
    fetchResponse: async () => { throw new DOMException('timed out', 'TimeoutError'); },
  });
  assert.equal(timed.reason, 'timeout');
  const cancel = new AbortController();
  await assert.rejects(analyzeReferenceScreenshots({ ...input, signal: cancel.signal }, { fetchResponse: async () => {
    cancel.abort();
    cancel.signal.throwIfAborted();
  } }), { name: 'AbortError' });
});
