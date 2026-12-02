import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guideFiles, guideSource, landingInputs } from './release-inputs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const prefix = '/__bagged_frontend';
const clientPath = prefix + '/client.mjs';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
};

export function watchFrontend(origin, renderGuide) {
  const host = new URL(origin).host;
  const routes = [
    ...landingInputs.map(([path, source]) => [path === 'index.html' ? '/' : '/landing/' + path, source]),
    ...guideFiles.map(path => [path === 'index.html' ? '/demo/' : '/demo/' + path, guideSource(path)]),
  ].filter(([, source]) => Object.hasOwn(types, extname(source)) && !source.startsWith('node_modules/'));
  const assets = new Map(routes);
  const directories = new Map();
  for (const [path, source] of routes) {
    const directory = dirname(source);
    const files = directories.get(directory) ?? new Map();
    files.set(source.slice(directory.length + 1), path);
    directories.set(directory, files);
  }

  const clients = new Set();
  const versions = new Map();
  const pending = new Set();
  let timer;
  let version = Date.now();
  const snapshot = () => 'data: ' + JSON.stringify(Object.fromEntries(versions)) + '\n\n';
  const watchers = [...directories].map(([directory, files]) =>
    watch(join(root, directory), { persistent: false }, (_event, filename) => {
      const path = files.get(filename);
      if (!path) return;
      pending.add(path);
      clearTimeout(timer);
      timer = setTimeout(() => {
        version = Math.max(Date.now(), version + 1);
        for (const pendingPath of pending) versions.set(pendingPath, version);
        pending.clear();
        const data = snapshot();
        for (const client of clients) client.write(data);
      }, 80);
    }));

  return {
    async serve(request, response, path) {
      if (request.headers.host !== host) return false;
      if (path === prefix + '/events') {
        if (request.method !== 'GET' || (request.headers.origin && request.headers.origin !== origin)) return false;
        response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' });
        clients.add(response);
        response.once('close', () => clients.delete(response));
        response.write(snapshot());
        return true;
      }

      const source = path === clientPath ? 'tools/frontend-watch-client.mjs' : assets.get(path);
      if (!source) return false;
      const type = types[extname(source)];
      const htmlRequest = type === types['.html'];
      if (htmlRequest) version = Math.max(version, Date.now());
      const requestedAt = version;
      let body = await readFile(join(root, source));
      if (htmlRequest) {
        let html = body.toString('utf8');
        if (path === '/demo/') html = renderGuide(html);
        body = Buffer.from(html.replace('</head>', `<script type="module" src="${clientPath}?since=${requestedAt}"></script>\n</head>`));
      }
      response.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : body);
      return true;
    },
    close() {
      clearTimeout(timer);
      for (const watcher of watchers) watcher.close();
      for (const client of clients) client.end();
    },
  };
}
