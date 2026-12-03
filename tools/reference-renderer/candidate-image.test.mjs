import assert from 'node:assert/strict';
import { lstat, readFile } from 'node:fs/promises';
import test from 'node:test';
import { referenceImportFixtureAssetFiles } from '../reference-import-fixture.mjs';

const root = new URL('../../', import.meta.url);
const source = path => readFile(new URL(path, root), 'utf8');
const lines = content => content.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
const candidateRuntime = [
  'tools/reference-import-fixture.mjs',
  'tools/reference-import-fixture-preview.mjs',
  'tools/reference-renderer/candidate-entry.mjs',
  'tools/reference-renderer/candidate-iap.mjs',
  'tools/reference-renderer/candidate-profile.mjs',
];

function copyPaths(recipe) {
  const copied = new Map();
  for (const line of lines(recipe).filter(line => line.startsWith('COPY '))) {
    const files = line.replace(/^COPY (?:--chown=node:node )?/, '').split(' ');
    const destination = files.pop();
    for (const path of files) {
      assert(!copied.has(path), `Duplicate COPY input ${path}`);
      const filename = path.split('/').pop();
      copied.set(path, destination === './' ? filename : path === 'dist/' ? destination : destination + filename);
    }
  }
  return copied;
}

test('private candidate image adds only its runtime and the packaged fixture assets', async () => {
  const [recipe, ignore, mainRecipe, mainIgnore, workerIgnore] = await Promise.all([
    source('Dockerfile.reference-candidate'), source('Dockerfile.reference-candidate.dockerignore'),
    source('Dockerfile'), source('.dockerignore'), source('Dockerfile.reference-renderer.dockerignore'),
  ]);
  const inputs = copyPaths(recipe);
  const main = copyPaths(mainRecipe);
  const fixture = new Set(referenceImportFixtureAssetFiles);
  const additional = [...candidateRuntime, ...fixture];
  assert.deepEqual([...inputs.keys()].sort(), [...main.keys(), ...additional].sort());
  assert.equal(fixture.size, 10);
  assert([...fixture].every(path =>
    path === 'wp-content/themes/food-site/assets/favicon.png' || /^fixtures\/media\/preview\/[a-z0-9-]+\.jpg$/.test(path)));

  const admitted = new Set();
  for (const [path, dest] of inputs) {
    assert.equal(dest, path, `Copy ${path} to its expected relative location`);
    if (path === 'dist/') {
      admitted.add('!dist/');
      admitted.add('!dist/**');
      continue;
    }
    assert((await lstat(new URL(path, root))).isFile(), `Missing copy input ${path}`);
    const parts = path.split('/');
    for (let count = 1; count < parts.length; count++) admitted.add(`!${parts.slice(0, count).join('/')}/`);
    admitted.add(`!${path}`);
  }
  const [defaultPattern, ...exceptions] = lines(ignore);
  assert.equal(defaultPattern, '**');
  assert.deepEqual(exceptions.sort(), [...admitted].sort());
  for (const path of additional) {
    assert(!main.has(path), `Candidate-only file reached main image: ${path}`);
    assert(!lines(mainIgnore).includes('!' + path), `Candidate-only file reached main context: ${path}`);
    assert(!lines(workerIgnore).includes('!' + path), `Candidate-only file reached renderer context: ${path}`);
  }
});

test('private candidate uses a dedicated non-root entry point with runtime values supplied on launch', async () => {
  const [recipe, mainRecipe] = await Promise.all([source('Dockerfile.reference-candidate'), source('Dockerfile')]);
  const instructions = lines(recipe);
  assert.equal(instructions[0], lines(mainRecipe)[0]);
  assert.deepEqual(instructions.filter(line => /^(?:ENV|RUN|USER|EXPOSE) /.test(line)), [
    'ENV NODE_ENV=production PORT=8080 BAGGED_CONTAINER=1',
    'RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund',
    'USER node',
    'EXPOSE 8080',
  ]);
  assert.deepEqual(instructions.filter(line => /^(?:CMD|ENTRYPOINT) /.test(line)), [
    'CMD ["node", "tools/reference-renderer/candidate-entry.mjs"]',
  ]);
  assert.doesNotMatch(recipe, /^(?:ARG|ADD|ONBUILD)\s|(?:TOKEN|KEY|SECRET)=/im);
});
