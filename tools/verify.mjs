import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { Uint8ArrayReader, ZipReader } from '@zip.js/zip.js';
import { assetReferences } from './public-assets.mjs';
import { archiveInputs, guideFiles, landingInputs } from './release-inputs.mjs';

const origin = process.env.BAGGED_GUIDE_ORIGIN || 'http://localhost:46235';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const fixtures = JSON.parse(await readFile(new URL('../fixtures/bakery.json', import.meta.url)));
const release = JSON.parse(await readFile(join(root, 'release.json')));
const get = (path, options = {}) => fetch(new URL(path, origin), {
  redirect: 'manual', signal: AbortSignal.timeout(8000), ...options,
});

const start = (props = {}) => get('/editor/start', {
  method: 'POST',
  headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: 'bagged-local-test' }),
  ...props,
});

async function files(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    assert(entry.isDirectory() || entry.isFile(), `Unsupported output type at ${path}`);
    if (entry.isDirectory()) result.push(...await files(path));
    else result.push(path);
  }
  return result;
}

const expectedFiles = (await files(root)).map(path => relative(root, path).split(sep).join('/')).sort();
assert.deepEqual(expectedFiles, [...Object.keys(release.files), 'release.json'].sort());
for (const asset of ['background-video.min.js', 'text-editor.min.js']) {
  assert(release.files['bakery/wp-content/plugins/elementor/assets/js/chunks/' + asset]);
}
assert(!release.files['bakery/wp-content/plugins/elementor/assets/js/editor.js']);
for (const [name, inputs] of archiveInputs(fixtures)) {
  const archive = await readFile(join(root, 'portfolio-demo', 'releases', release.release, name));
  const reader = new ZipReader(new Uint8ArrayReader(new Uint8Array(archive)));
  try {
    const entries = (await reader.getEntries()).map(entry => entry.filename).sort();
    assert.deepEqual(entries, inputs.map(([path]) => path).sort(), name);
  } finally {
    await reader.close();
  }
}
for (const [path, entry] of Object.entries(release.files)) {
  assert.doesNotMatch(path, /(^|\/)(?:\.git|\.env|wp-admin|wp-config\.php)(?:\/|$)|\.(?:sqlite|db|log|php)$/i);
  const bytes = await readFile(join(root, path));
  assert.equal(bytes.length, entry.bytes, path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, path);
  if (/^(?:product\/|portfolio-demo\/[^/]+$|bakery\/wp-content\/themes\/food-site\/)/.test(path) &&
      /\.(?:html|css|m?js)$/.test(path)) {
    assert.doesNotMatch(bytes.toString('utf8'), /prefers-reduced-motion/i, `${path} must ship the same motion for every viewer`);
  }
  if (path.startsWith('bakery/') && /\.(?:html|css|m?js)$/.test(path)) {
    for (const dependency of assetReferences(bytes.toString('utf8'), path.slice(7))) {
      assert(release.files['bakery/' + dependency], `${path} references absent public asset ${dependency}`);
    }
  }
}

const checks = new Map([
  ['/bakery/', fixtures.hero.headline],
  ['/bakery/menu/', 'Citrus Morning Bun'],
  ['/bakery/about/', fixtures.about.craftTitle],
  ['/bakery/visit/', 'Tuesday to Friday'],
  ['/bakery/specials/', 'Pear and almond weekend'],
  ...fixtures.specials.map(item => [`/bakery/specials/${item.slug}/`, item.title]),
]);
for (const [path, marker] of checks) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  const body = await response.text();
  assert(body.includes(marker), `${path} must include ${marker}`);
  assert.doesNotMatch(body, /<\w+[^>]*\b(?:src|href)=["']https?:\/\/(?:localhost|127\.0\.0\.1)|id=["']wpadminbar|id=["']wp-login/i);
  assert.match(body, /href=["']\/bakery\/about\//, path);
  assert.match(body, /href=["']\/bakery\/wp-content\/themes\/food-site\/assets\/motion\.css/, path);
  assert.match(body, /src=["']\/bakery\/wp-content\/themes\/food-site\/assets\/motion\.js/, path);
  assert.match(body, /src=["']\/bakery\/wp-content\/themes\/food-site\/assets\/section-scroll\.js/, path);
  if (path === '/bakery/menu/') {
    const prices = fixtures.menu.flatMap(category => category.items.map(item => item[1]));
    for (const price of prices) assert(body.includes(price), price);
    assert.equal((body.match(/class="[^"]*\bbagged-price\b/g) || []).length, prices.length);
    assert.match(body, /(?:href|src)=["']\/bakery\/wp-content\/themes\/food-site\/assets\/menu\.(?:css|js)/);
  }
}
for (const [from, to] of [
  ['/bakery', '/bakery/'], ['/bakery/menu', '/bakery/menu/'],
  ['/menu?from=portfolio', '/bakery/menu/?from=portfolio'], ['/visit/', '/bakery/visit/'],
]) {
  const redirect = await get(from);
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), to);
}
const missing = await get('/missing-bagged-route/');
assert.equal(missing.status, 404);
assert.match(await missing.text(), /off the menu/);
assert.equal((await get('/bakery/404.html')).status, 404);
assert.equal((await get('/wp-admin/')).status, 404);
assert.equal((await get('/wp-config.php')).status, 404);
for (const path of ['/', '/bakery/menu/', '/editor/']) {
  const response = await get(path, { method: 'HEAD' });
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /text\/html/, path);
  assert.equal(await response.text(), '', path);
  const denied = await get(path, { method: 'POST' });
  assert.equal(denied.status, 405, path);
  assert.equal(denied.headers.get('allow'), 'GET, HEAD', path);
}
const menuScript = await get('/bakery/wp-content/themes/food-site/assets/menu.js');
assert.equal(menuScript.status, 200);
assert.match(menuScript.headers.get('content-type'), /javascript/);
const menuControls = await menuScript.text();
assert.match(menuControls, /aria-current/);
assert.match(menuControls, /dataset\.scrollTo/);

const landing = await get('/');
assert.equal(landing.status, 200);
assert.equal(landing.headers.get('x-robots-tag'), null);
assert.doesNotMatch(landing.headers.get('content-security-policy'), /playground\.wordpress\.net/);
const landingBody = await landing.text();
assert.match(landingBody, /href=["']\/editor\//);
assert.match(landingBody, /href=["']\/bakery\//);
assert.doesNotMatch(landingBody, /href=["'](?:[^"']*\/)?#/);
for (const id of ['hero-title', 'features', 'feature-menu', 'feature-pages', 'feature-photos', 'how-it-works', 'start-title']) {
  assert(landingBody.includes(`id="${id}"`), `Landing section ${id} is missing`);
}
for (const [key] of landingInputs) {
  if (key === 'index.html') continue;
  const asset = await get('/landing/' + key, { method: 'HEAD' });
  assert.equal(asset.status, 200, key);
  assert.equal(Number(asset.headers.get('content-length')), release.files['product/' + key].bytes);
}
for (const path of ['/landing/index.html', '/landing/missing.js', '/editor/workspace.php', '/bakery/wp-admin/']) {
  assert.equal((await get(path)).status, 404, path);
}

const guide = await get('/editor/');
assert.equal(guide.status, 200);
assert.match(guide.headers.get('x-robots-tag'), /noindex/);
assert.match(guide.headers.get('content-security-policy'), /https:\/\/playground\.wordpress\.net/);
const guideBody = await guide.text();
assert.match(guideBody, /WordPress/);
assert.doesNotMatch(guideBody, /href=["'](?:[^"']*\/)?#/);
for (const [starter, id] of [['bakery', 'fresh'], ['scratch', 'scratch']]) {
  assert(landingBody.includes(`href="/editor/?starter=${starter}"`) && guideBody.includes(`id="${id}"`), `Missing landing link to ${id}`);
}
for (const key of guideFiles.filter(file => file !== 'index.html')) {
  assert.equal((await get('/editor/' + key, { method: 'HEAD' })).status, 200, key);
}
assert.equal((await get('/editor/start')).status, 405);
assert.equal((await start({ headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' } })).status, 403);
assert.equal((await start({ headers: { Origin: origin, 'Content-Type': 'text/plain' } })).status, 415);
assert.equal((await start({ body: '{' })).status, 400);
assert.equal((await start({ body: JSON.stringify({ token: 'invalid' }) })).status, 403);
assert.equal((await start({ body: JSON.stringify({ token: 'x'.repeat(3500) }) })).status, 413);
for (const starter of ['other', null]) {
  const invalid = await start({ body: JSON.stringify({ token: 'bagged-local-test', starter }) });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'starter' });
}

const archives = new Set();
for (const [starter, filename, seed] of [[undefined, 'blueprint.json', 'seed-site.php'], ['scratch', 'scratch-blueprint.json', 'seed-scratch.php']]) {
  const admitted = await start({ body: JSON.stringify({ token: 'bagged-local-test', starter }) });
  assert.equal(admitted.status, 200);
  assert.equal(admitted.headers.get('cache-control'), 'no-store');
  const launch = await admitted.json();
  assert.equal(launch.blueprint, `/editor/releases/${release.release}/${filename}`);
  const fallback = new URL(launch.fallback);
  assert.equal(fallback.origin, 'https://playground.wordpress.net');
  assert.equal(fallback.searchParams.get('storage'), 'temp');
  assert.equal(fallback.searchParams.get('can-save'), 'no');
  assert.equal(fallback.searchParams.get('blueprint-url'), origin + launch.blueprint);
  const recipe = await get(launch.blueprint, { headers: { Origin: fallback.origin } });
  assert.equal(recipe.status, 200);
  assert.equal(recipe.headers.get('access-control-allow-origin'), fallback.origin);
  assert.equal((await get(launch.blueprint, { headers: { Origin: 'https://other.example' } })).headers.get('access-control-allow-origin'), null);
  assert.match(recipe.headers.get('cache-control'), /immutable/);
  const blueprint = await recipe.json();
  assert.equal(blueprint.features.networking, false);
  assert.equal(blueprint.steps.at(-1).step, 'login');
  assert(blueprint.steps.find(step => step.step === 'runPHP')?.code.includes(`/bagged-layouts/${seed}`), filename);
  assert.equal((await get(launch.client, { method: 'HEAD' })).status, 200);
  for (const step of blueprint.steps) {
    const archiveUrl = (step.themeData || step.pluginData || step.zipFile)?.url;
    if (!archiveUrl) continue;
    assert.equal(new URL(archiveUrl).origin, origin);
    archives.add(archiveUrl);
  }
}
for (const archiveUrl of archives) {
  const archive = await get(archiveUrl, { method: 'HEAD' });
  assert.equal(archive.status, 200);
  assert.equal(archive.headers.get('content-type'), 'application/zip');
  assert(Number(archive.headers.get('content-length')) < 32 * 1024 * 1024);
}
console.log(`Verified landing, ${checks.size} Bakery pages, route redirects, HTTP 404, both starter Blueprints and fallbacks, editor resources, bounded Start and ${expectedFiles.length} packaged files.`);
