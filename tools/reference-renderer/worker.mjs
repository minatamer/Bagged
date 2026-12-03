import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { handleReferenceRenderRequest } from '../reference-import-renderer.mjs';

const jobTimeout = 20_000;
const browserTimeout = 4_000;
const shutdownTimeout = 8_000;
const requestHeaders = ['authorization', 'x-serverless-authorization', 'content-type', 'content-length'];
const platformHeader = 'x-serverless-authorization';
const workerUrl = 'http://renderer.internal/render';

function statusResponse(status, headers) {
  return new Response(null, { status, headers: { 'cache-control': 'no-store', ...headers } });
}

export function createChromiumLauncher(chromium) {
  return ({ signal }) => {
    signal.throwIfAborted();
    return chromium.launch({
      headless: true,
      chromiumSandbox: true,
      timeout: browserTimeout,
      handleSIGINT: false,
      handleSIGTERM: false,
      handleSIGHUP: false,
      args: ['--host-resolver-rules=MAP * ~NOTFOUND'],
      env: { HOME: '/tmp', TMPDIR: '/tmp', LANG: 'C.UTF-8', PATH: '/usr/bin:/bin' },
    });
  };
}

/** Cloud Run validates the platform credential before invoking this handler. */
export function createReferenceWorker({ token, launchBrowser, timeoutMs = jobTimeout }) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new TypeError('Invalid renderer token');
  const stopping = new AbortController();
  let active;
  return {
    async handle(request) {
      const url = new URL(request.url);
      if (url.pathname !== '/render' || url.search) return statusResponse(404);
      if (request.method !== 'POST') return statusResponse(405, { allow: 'POST' });
      if (!/^Bearer \S+$/i.test(request.headers.get(platformHeader) ?? '')) return statusResponse(401);
      if (request.signal.aborted || stopping.signal.aborted) return statusResponse(503);
      if (active) return statusResponse(429, { 'retry-after': '2' });

      const deadline = AbortSignal.timeout(timeoutMs);
      const signal = AbortSignal.any([request.signal, stopping.signal, deadline]);
      active = handleReferenceRenderRequest(new Request(request, { signal }), { token, launchBrowser });
      try {
        const response = await active;
        return deadline.aborted ? statusResponse(504) : response;
      } finally {
        active = undefined;
      }
    },
    async stop() {
      stopping.abort();
      await active?.catch(() => {});
    },
  };
}

function sendStatus(reply, response) {
  reply.writeHead(response.status, Object.fromEntries(response.headers));
  reply.end();
}

function serveHttp(worker) {
  return createServer({ maxHeaderSize: 8 * 1024, headersTimeout: 4_000, requestTimeout: 24_000,
    connectionsCheckingInterval: 1_000, keepAliveTimeout: 1_000 }, async (incoming, reply) => {
    if (incoming.url !== '/render') return sendStatus(reply, statusResponse(404));
    if (incoming.method !== 'POST') return sendStatus(reply, statusResponse(405, { allow: 'POST' }));
    const disconnected = new AbortController();
    reply.once('close', () => {
      if (!reply.writableEnded) disconnected.abort();
    });
    const headers = new Headers();
    for (const name of requestHeaders) {
      if (typeof incoming.headers[name] === 'string') headers.set(name, incoming.headers[name]);
    }
    try {
      const request = new Request(workerUrl, { method: 'POST', headers, body: Readable.toWeb(incoming),
        signal: disconnected.signal, duplex: 'half' });
      const response = await worker.handle(request);
      const body = response.body ? Buffer.from(await response.arrayBuffer()) : undefined;
      if (reply.destroyed) return;
      if (!incoming.complete) reply.setHeader('connection', 'close');
      reply.writeHead(response.status, Object.fromEntries(response.headers));
      reply.end(body);
    } catch {
      if (!reply.destroyed) sendStatus(reply, statusResponse(503, { connection: 'close' }));
    }
  });
}

async function main() {
  const port = Number(process.env.PORT);
  if (!process.env.K_SERVICE || !process.env.K_REVISION || !(process.getuid?.() > 0) ||
      !Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('Invalid Cloud Run renderer environment');
  const { chromium } = await import('playwright-core');
  const worker = createReferenceWorker({ token: process.env.BAGGED_REFERENCE_RENDERER_TOKEN, launchBrowser: createChromiumLauncher(chromium) });
  const server = serveHttp(worker);
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    const force = setTimeout(() => {
      server.closeAllConnections();
      process.exit(1);
    }, shutdownTimeout).unref();
    await Promise.all([worker.stop(), new Promise(resolve => server.close(resolve))]);
    clearTimeout(force);
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  server.once('error', () => {
    process.stderr.write('The renderer could not start its HTTP service.\n');
    process.exitCode = 1;
    void shutdown();
  });
  server.listen(port, '0.0.0.0');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    process.stderr.write('The isolated renderer could not start.\n');
    process.exitCode = 1;
  });
}
