// Feed this script to Node in the built renderer image with container networking disabled.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createReferenceWorker, createChromiumLauncher } from './tools/reference-renderer/worker.mjs';
import { prepareReferenceRenderPages } from './tools/reference-import-renderer.mjs';
import { prepareReferenceSourceSnapshots } from './tools/reference-source-snapshot.mjs';

const token = 'native-image-smoke-fixture-token-0001';
const fixture = [{ id: 'bread-counter', url: 'https://bread-counter.example/', title: 'Bread counter', html: `
  <!doctype html><html lang="en"><head><style>
  body { margin: 0; color: #2a271b; background: #fcf7e7; }
  main { margin: 16px; } h1 { width: 520px; height: 60px; margin: 0; background: #ffca65; }
  @media (max-width: 600px) { h1 { width: 280px; height: 72px; background: #dce6d0; } }
  </style></head><body><main><h1>Morning coffee and bread</h1>
  <p>Fresh from the neighborhood bakery.</p><img alt="A photo slot" width="480" height="360">
  </main></body></html>` }];
assert(process.getuid() > 0, 'The image must run as its non-root user');
const launch = createChromiumLauncher(chromium);
let launchFailure;
const worker = createReferenceWorker({ token, async launchBrowser(options) {
  try {
    return await launch(options);
  } catch (error) {
    launchFailure = error.message.split('\n').slice(0, 16).join('\n');
    throw error;
  }
} });
const recordedRequest = process.env.BAGGED_NATIVE_RENDER_REQUEST;
const job = recordedRequest ? JSON.parse(await readFile(recordedRequest, 'utf8'))
  : prepareReferenceRenderPages(fixture, { sourceSnapshots: await prepareReferenceSourceSnapshots(fixture) });
const request = authenticated => new Request('http://renderer.invalid/render', {
  method: 'POST', body: JSON.stringify(job),
  headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token,
    ...(authenticated && { 'x-serverless-authorization': 'Bearer offline-fixture' }) },
});
assert.equal((await worker.handle(request(false))).status, 401);
const start = performance.now();
const response = await worker.handle(request(true));
const durationMs = Math.round(performance.now() - start);
assert.equal(response.status, 200, launchFailure ?? 'The native renderer failed');
const shots = await response.json();
assert(shots.every(shot => shot.source === 'sanitized-source' && shot.mime === 'image/jpeg'));
if (recordedRequest) {
  assert.equal(job.length, 3);
  for (const page of job) {
    assert.deepEqual(shots.filter(shot => shot.pageId === page.id && !shot.sectionId).map(shot => shot.viewport), ['desktop', 'phone']);
  }
  assert(shots.some(shot => shot.sectionId), 'The application fixture should also produce section crops');
} else assert.equal(shots.length, 4);
await worker.stop();

const directory = '/ms-playwright';
const browser = await launch({ signal: AbortSignal.timeout(8_000) });
try {
  const context = await browser.newContext({ offline: true, javaScriptEnabled: false, serviceWorkers: 'block' });
  await context.route('**/*', route => route.abort());
  const page = await context.newPage();
  const images = shots.map(shot => `<img src="data:image/jpeg;base64,${shot.bytes}">`).join('');
  await page.setContent(`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:">${images}`,
    { waitUntil: 'load', timeout: 4000 });
  const dimensions = await page.locator('img').evaluateAll(images => images.map(image => [image.naturalWidth, image.naturalHeight]));
  if (recordedRequest) {
    shots.forEach((shot, index) => {
      const [width, height] = dimensions[index];
      const [fullWidth, fullHeight] = shot.viewport === 'desktop' ? [1366, 768] : [390, 844];
      if (shot.sectionId) assert(width > 0 && height > 0 && width <= fullWidth && height <= fullHeight, `Invalid crop ${shot.id}`);
      else assert.deepEqual(dimensions[index], [fullWidth, fullHeight]);
    });
  } else assert.deepEqual(dimensions, [[1366, 768], [520, 60], [390, 844], [280, 72]]);
  const receipt = { user: process.getuid(), chromium: browser.version(), directory, durationMs, decodedViews:
    shots.map(({ id, bytes }, index) => ({ id, width: dimensions[index][0], height: dimensions[index][1],
      bytes: Buffer.from(bytes, 'base64').length })) };
  if (recordedRequest) {
    console.error(JSON.stringify(receipt));
    console.log(JSON.stringify(shots));
  } else console.log(JSON.stringify(receipt, null, 2));
  await context.close();
} finally {
  await browser.close();
}
