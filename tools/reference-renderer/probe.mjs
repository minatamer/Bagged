import { createServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { createCloudRunRendererIdentity, createRemoteReferenceRenderer } from '../reference-import-renderer.mjs';
import { prepareReferenceSourceSnapshots } from '../reference-source-snapshot.mjs';

const fixtureId = 'renderer-probe-v1';
const cropId = `${fixtureId}-s0`;
const platformHeader = 'x-serverless-authorization';
const fixture = [{ id: fixtureId, title: 'Sample café', url: 'https://probe-fixture.invalid/', html: `<!doctype html><html><head>
<style>
body { margin: 0; } main { margin: 16px; }
.probe-copy { box-sizing: border-box; width: 520px; min-height: 60px; margin: 0; }
@media (max-width: 600px) { .probe-copy { width: 280px; min-height: 72px; } }
</style></head><body>
<header><nav><a>Menu</a><a>Visit</a></nav></header>
<main><h1 class="probe-copy">Fresh bread at sunrise</h1><p>A synthetic fixture for checking responsive captures.</p>
<img alt="Sample bread photo" width="640" height="480"></main>
<footer><a>Contact</a></footer></body></html>` }];
const sizes = { desktop: [1366, 768, 520, 60], phone: [390, 844, 280, 72] };
const expectedViews = Object.entries(sizes).flatMap(([viewport, [width, height, cropWidth, cropMinHeight]]) => [
  { id: `capture-0-${viewport}`, viewport, width, height },
  { id: `capture-0-${viewport}-section`, viewport, width: cropWidth, height: 320, minHeight: cropMinHeight, sectionId: cropId },
]);

function frameDimensions(bytes) {
  const data = Buffer.from(bytes);
  const frames = [0xc0, 0xc1, 0xc2];
  let offset = 2;
  while (offset < data.length - 8 && data[offset] === 0xff) {
    while (data[offset] === 0xff) offset++;
    if (offset + 8 >= data.length) return [];
    const marker = data[offset++];
    if (marker === 0xda || marker === 0xd9) return [];
    const length = data.readUInt16BE(offset);
    if (length < 2 || offset + length > data.length) return [];
    if (frames.includes(marker) && length >= 8) return [data.readUInt16BE(offset + 5), data.readUInt16BE(offset + 3)];
    offset += length;
  }
  return [];
}

function checkOutput(shots) {
  const byId = new Map(shots.map(shot => [shot.id, shot]));
  return expectedViews.flatMap(expected => {
    const shot = byId.get(expected.id);
    if (shot?.pageId !== fixtureId || shot.viewport !== expected.viewport || shot.sectionId !== expected.sectionId ||
      shot.source !== 'sanitized-source') return [];
    const [width, height] = frameDimensions(shot.bytes);
    const matches = expected.sectionId
      ? width === expected.width && height >= expected.minHeight && height <= expected.height
      : width === expected.width && height === expected.height;
    if (!matches) return [];
    return [{ id: shot.id, viewport: shot.viewport, source: shot.source, width, height, bytes: shot.bytes.length,
      ...(shot.sectionId && { sectionId: shot.sectionId }) }];
  });
}

function reply(status, data, headers) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
}

/** A fixed-fixture check for a separately authorized Cloud Run service with Invoker IAM enabled. */
export function createReferenceRendererProbe({ env = process.env, fetchMetadata, fetchRenderer, now = Date.now } = {}) {
  if (env.BAGGED_REFERENCE_PROBE !== fixtureId || !env.K_SERVICE || !env.K_REVISION) {
    throw new Error('The managed renderer probe profile is required');
  }
  const endpoint = env.BAGGED_REFERENCE_RENDERER_URL;
  const getIdentityToken = createCloudRunRendererIdentity({ endpoint, env, fetchMetadata, now });
  const render = createRemoteReferenceRenderer({ endpoint, token: env.BAGGED_REFERENCE_RENDERER_TOKEN,
    getIdentityToken, fetch: fetchRenderer });
  let active = false;

  return async request => {
    const url = new URL(request.url);
    if (url.pathname !== '/probe' || url.search || url.hash) return reply(404, { error: 'route' });
    if (request.method !== 'POST') return reply(405, { error: 'method' }, { allow: 'POST' });
    if (!/^Bearer \S+$/i.test(request.headers.get(platformHeader) ?? '')) return reply(401, { error: 'identity' });
    if (request.body || request.headers.has('transfer-encoding') || ![null, '0'].includes(request.headers.get('content-length'))) {
      return reply(400, { error: 'body-not-supported' });
    }
    if (request.signal.aborted) return reply(503, { error: 'cancelled' });
    if (active) return reply(429, { error: 'busy' }, { 'retry-after': '2' });

    active = true;
    const start = performance.now();
    const receipt = fields => ({ probe: fixtureId, callerRevision: env.K_REVISION, elapsedMs: Math.round(performance.now() - start),
      ...fields });
    try {
      const sourceSnapshots = await prepareReferenceSourceSnapshots(fixture, { signal: request.signal, fetchPage() {
        throw new Error('The fixed probe fixture has no external stylesheets');
      } });
      const views = checkOutput(await render(fixture, request.signal, undefined, { sourceSnapshots }));
      return views.length === expectedViews.length
        ? reply(200, receipt({ views })) : reply(502, receipt({ error: 'incomplete-capture', views }));
    } catch {
      return request.signal.aborted ? reply(503, receipt({ error: 'cancelled' }))
        : reply(502, receipt({ error: 'renderer-unavailable' }));
    } finally {
      active = false;
    }
  };
}

function main() {
  const port = Number(process.env.PORT);
  if (!(process.getuid?.() > 0) || !Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('The managed non-root renderer probe environment is required');
  }
  const probe = createReferenceRendererProbe();
  const shutdown = new AbortController();
  const server = createServer({ maxHeaderSize: 8 * 1024, headersTimeout: 4_000, requestTimeout: 26_000,
    connectionsCheckingInterval: 1_000, keepAliveTimeout: 1_000 }, async (incoming, outgoing) => {
    const disconnected = new AbortController();
    outgoing.once('close', () => {
      if (!outgoing.writableEnded) disconnected.abort();
    });
    try {
      const headers = new Headers();
      for (const name of [platformHeader, 'content-length', 'transfer-encoding']) {
        if (typeof incoming.headers[name] === 'string') headers.set(name, incoming.headers[name]);
      }
      const path = incoming.url === '/probe' ? '/probe' : '/';
      const request = new Request('http://probe.internal' + path, { method: incoming.method, headers,
        signal: AbortSignal.any([shutdown.signal, disconnected.signal]) });
      const response = await probe(request);
      const body = await response.text();
      if (!outgoing.destroyed) {
        if (!incoming.complete) outgoing.setHeader('connection', 'close');
        outgoing.writeHead(response.status, Object.fromEntries(response.headers));
        outgoing.end(body);
      }
    } catch {
      if (!outgoing.destroyed) outgoing.writeHead(400, { connection: 'close' }).end();
    }
  });
  const stop = () => {
    shutdown.abort();
    server.close();
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  server.once('error', () => {
    process.stderr.write('The isolated renderer probe could not listen.\n');
    process.exitCode = 1;
    stop();
  });
  server.listen(port, '0.0.0.0');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch {
    process.stderr.write('The isolated renderer probe could not start.\n');
    process.exitCode = 1;
  }
}
