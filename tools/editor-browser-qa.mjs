import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

const evidence = await realpath(process.argv[2] || '.local');
const local = await realpath('.local');
if (dirname(evidence) !== local || !/^editor-regression-[\w-]+$/.test(basename(evidence))) {
  throw new Error('Pass the .local/editor-regression-* directory printed by npm run verify:editor.');
}
const port = Number(process.argv[3] || 46395);
const workspace = resolve('playground');
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const homepage = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Bagged editor storage QA</title>
<main><h1>Bagged editor checkpoint and Undo validation</h1>
<p>Run only on this disposable local test server. It replaces the test origin’s browser copy.</p>
<button type="button" data-starter="bakery">Verify Bakery</button>
<button type="button" data-starter="scratch">Verify scratch</button>
<p role="status" id="status">Choose a starter.</p><ol id="results"></ol></main>
<script type="module" src="/editor-browser-storage.mjs"></script></html>`;

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  function send(type, value) {
    response.writeHead(200, { ...headers, 'Content-Type': type }).end(value);
  }
  try {
    if (request.method === 'GET') {
      if (path === '/') return send('text/html; charset=utf-8', homepage);
      if (path === '/editor-browser-storage.mjs') return send('text/javascript', await readFile(new URL('./editor-browser-storage.mjs', import.meta.url)));
      if (path === '/storage.mjs' || path === '/workspace.mjs') return send('text/javascript', await readFile(join(workspace, path.slice(1))));
      const checkpoint = /^\/checkpoints\/(bakery|scratch)\/(index\.json|[a-z-]+\.zip)$/.exec(path);
      if (checkpoint) {
        const [, starter, file] = checkpoint;
        return send(file.endsWith('.json') ? 'application/json' : 'application/zip', await readFile(join(evidence, starter, 'checkpoints', file)));
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error.message);
  }
  response.writeHead(404, headers).end();
}).listen(port, '127.0.0.1', () => console.log(`Bagged browser Undo validation is ready on http://localhost:${port}/`));
