import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { runtimeConfig } from '../runtime-config.mjs';

const root = new URL('../../', import.meta.url);
const source = (path) => readFile(new URL(path, root), 'utf8');
const lines = (content) => content.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));

for (const context of [
  { dockerfile: 'Dockerfile', ignore: '.dockerignore', directory: 'dist/',
    required: ['tools/serve.mjs', 'tools/runtime-config.mjs', 'tools/reference-import-renderer.mjs', 'tools/reference-source-snapshot.mjs'],
    allowedEnvironment: ['NODE_ENV', 'PORT', 'BAGGED_CONTAINER'] },
  { dockerfile: 'Dockerfile.reference-renderer', ignore: 'Dockerfile.reference-renderer.dockerignore',
    required: ['tools/reference-import-renderer.mjs', 'tools/reference-source-snapshot.mjs', 'tools/reference-renderer/worker.mjs',
      'tools/reference-renderer/local-render.mjs',
      'tools/reference-renderer/package.json', 'tools/reference-renderer/package-lock.json'],
    allowedEnvironment: ['NODE_ENV'] },
]) {
  test(`${context.dockerfile} exposes only declared context inputs and runtime markers`, async () => {
    const [recipe, ignore] = await Promise.all([source(context.dockerfile), source(context.ignore)]);
    const instructions = lines(recipe);
    const inputs = instructions.filter(line => /^COPY\s/i.test(line)).flatMap(line =>
      line.split(/\s+/).slice(1, -1).filter(token => token !== '--chown=node:node'));
    for (const required of context.required) assert.ok(inputs.includes(required), `Missing runtime input ${required}`);

    const allow = new Set();
    for (const path of inputs) {
      if (path === context.directory) {
        allow.add(`!${path}`);
        allow.add(`!${path}**`);
        continue;
      }
      assert.match(path, /^(?:tools\/(?:[a-z0-9-]+\/)*[a-z0-9][a-z0-9-]*\.(?:mjs|json)|package(?:-lock)?\.json)$/);
      assert.equal((await stat(new URL(path, root))).isFile(), true, `Missing input ${path}`);
      const parts = path.split('/');
      for (let count = 1; count < parts.length; count++) allow.add(`!${parts.slice(0, count).join('/')}/`);
      allow.add(`!${path}`);
    }
    const [exclude, ...exceptions] = lines(ignore);
    assert.equal(exclude, '**');
    assert.deepEqual(exceptions.sort(), [...allow].sort());
    assert.equal(instructions.some(line => /^(?:ADD|ARG)\s/i.test(line)), false);
    const variables = instructions.filter(line => /^ENV\s/i.test(line)).flatMap(line =>
      line.split(/\s+/).slice(1).map(item => item.split('=', 1)[0]));
    assert.deepEqual(variables.sort(), [...context.allowedEnvironment].sort());
  });
}

test('managed service and main image cannot activate research import with worker settings', () => {
  const config = markers => runtimeConfig({
    environment: { ...markers, FRONTEND_ORIGIN: 'https://candidate.example',
      BAGGED_REFERENCE_RENDERER_URL: 'https://renderer.run.app/render', BAGGED_REFERENCE_RENDERER_TOKEN: 'a'.repeat(32) },
    args: ['--local', '--public-site-import-research', '--reference-import-disposable-copy'],
    read: () => assert.fail('Container configuration attempted to read a local environment file'),
  });
  for (const candidate of [config({ K_SERVICE: 'candidate', K_REVISION: 'candidate-0001' }), config({ BAGGED_CONTAINER: '1' })]) {
    assert.equal(candidate.container, true);
    assert.equal(candidate.publicSiteImport, false);
  }
});
