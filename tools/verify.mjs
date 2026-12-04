import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { Uint8ArrayReader, ZipReader } from '@zip.js/zip.js';
import { assetReferences, migrateSamplePaths, sampleUrlPath } from './public-assets.mjs';
import { archiveInputs, guideFiles, landingInputs } from './release-inputs.mjs';
import { runtimeConfig } from './runtime-config.mjs';

const config = runtimeConfig({ args: [...process.argv, '--local'] });
assert(config.parsedOrigin && !config.fatal.length, config.fatal.join('. ') || 'Configure FRONTEND_ORIGIN for verification.');
const origin = config.parsedOrigin.origin;
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const fixtures = JSON.parse(await readFile(new URL('../fixtures/bakery.json', import.meta.url)));
const release = JSON.parse(await readFile(join(root, 'release.json')));
const get = (path, options = {}) => fetch(new URL(path, origin), {
  redirect: 'manual', signal: AbortSignal.timeout(8000), ...options,
});

const start = (props = {}) => get('/demo/start', {
  method: 'POST',
  headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: 'bagged-local-test' }),
  ...props,
});

function assertFavicon(html, path) {
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i)?.[0] || '';
  const icons = head.match(/<link\b[^>]*\srel\s*=\s*["'](?:icon|shortcut\s+icon|apple-touch-icon(?:-precomposed)?|mask-icon)["'][^>]*>/gi) || [];
  assert.deepEqual(icons, ['<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">'], path);
}

function assertSharedPresentation(html, path) {
  assert.equal((html.match(/href="\/landing\/cloth-breeze\.css"/g) || []).length, 1, path);
  assert.equal((html.match(/id="bagged-cloth-breeze" aria-hidden="true"/g) || []).length, 1, path);
  assert.match(html, /<html\b[^>]*\sclass=(["'])[^"']*\bbagged-scrollbars\b[^"']*\1/i, path);
  assert.equal((html.match(/href="\/landing\/scrollbars\.css"/g) || []).length, 1, path);
}

const actionArrows = /[←-↙➜›‹]|&(?:rarr|larr|uarr|darr);/u;

function assertActionIcons(html, sprite, path) {
  assert.equal((html.match(/href="\/landing\/action-icons\.css"/g) || []).length, 1, path);
  assert.doesNotMatch(html, actionArrows, path);
  for (const [, id] of html.matchAll(/<use href="\/landing\/action-icons\.svg#([\w-]+)"/g)) {
    assert(sprite.includes(`<symbol id="${id}"`), `${path} uses missing action icon ${id}`);
  }
}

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
const seasons = JSON.parse(await readFile(new URL('../fixtures/bakery-seasons.json', import.meta.url)));
for (const [name, inputs] of archiveInputs(fixtures, seasons)) {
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
  [sampleUrlPath, fixtures.hero.headline],
  [sampleUrlPath + 'menu/', 'Citrus Morning Bun'],
  [sampleUrlPath + 'about/', fixtures.about.craftTitle],
  [sampleUrlPath + 'visit/', 'Tuesday to Friday'],
  [sampleUrlPath + 'specials/', 'Pear and almond weekend'],
  ...fixtures.specials.map(item => [`${sampleUrlPath}specials/${item.slug}/`, item.title]),
]);
for (const [path, marker] of checks) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-robots-tag'), null, path);
  assert.doesNotMatch(response.headers.get('content-security-policy'), /playground\.wordpress\.net/, path);
  const body = await response.text();
  assertFavicon(body, path);
  assertSharedPresentation(body, path);
  assert(body.includes(marker), `${path} must include ${marker}`);
  assert.doesNotMatch(body, /<\w+[^>]*\b(?:src|href)=["']https?:\/\/(?:localhost|127\.0\.0\.1)|id=["']wpadminbar|id=["']wp-login/i);
  assert.doesNotMatch(body, /data-bagged-target|bagged-inspect-token|assets\/inspect-/, path);
  assert.equal((body.match(/class="sample-editor-cta"/g) || []).length, 1, path);
  const sampleNav = body.match(/<nav class="sample-editor-cta" aria-label="Bagged demo">([\s\S]*?)<\/nav>/);
  assert(sampleNav, `${path} must have visible Bagged navigation`);
  assert.match(sampleNav[1], /class="sample-editor-cta__link" href="\/demo" data-demo-starter="bakery" referrerpolicy="same-origin"/, path);
  assert.match(sampleNav[1], />\s*Edit the Bakery\s*<\/a>/, path);
  assert.match(sampleNav[1], /class="sample-editor-cta__home" href="\/">Back to Home<\/a>/, path);
  assert.doesNotMatch(sampleNav[1], /<button\b|\shidden(?:\s|=|>)/, path);
  assert.doesNotMatch(sampleNav[1], actionArrows, path);
  assert.doesNotMatch(body, /sample-editor-cta\.mjs/, path);
  assert.equal(migrateSamplePaths(body), body, `${path} contains legacy sample paths`);
  assert.match(body, /href=["']\/demo\/sample\/about\//, path);
  assert.match(body, /href=["']\/demo\/sample\/wp-content\/themes\/food-site\/assets\/motion\.css/, path);
  assert.match(body, /href=["']\/demo\/sample\/wp-content\/themes\/food-site\/assets\/design\.css/, path);
  assert.match(body, /\bbagged-layout-counter\b/, path);
  assert.match(body, /src=["']\/demo\/sample\/wp-content\/themes\/food-site\/assets\/motion\.js/, path);
  assert.match(body, /src=["']\/demo\/sample\/wp-content\/themes\/food-site\/assets\/section-scroll\.js/, path);
  if (path === sampleUrlPath + 'menu/') {
    const prices = fixtures.menu.flatMap(category => category.items.map(item => item[1]));
    for (const price of prices) assert(body.includes(price), price);
    assert.equal((body.match(/class="[^"]*\bbagged-price\b/g) || []).length, prices.length);
    assert.match(body, /(?:href|src)=["']\/demo\/sample\/wp-content\/themes\/food-site\/assets\/menu\.(?:css|js)/);
  }
}
for (const [from, to] of [
  ['/demo?starter=scratch', '/demo'], ['/demo/?starter=bakery&new=1', '/demo'], ['/demo/?starter=invalid', '/demo'],
  ['/demo/sample?from=portfolio', '/demo/sample/?from=portfolio'],
  ['/demo/sample/menu?from=portfolio', '/demo/sample/menu/?from=portfolio'],
  ['/editor', '/demo'], ['/editor/?starter=bakery&from=portfolio', '/demo'],
  ['/editor/guide.css?v=1', '/demo/guide.css?v=1'],
  ['/bakery', '/demo/sample/'], ['/bakery/menu?from=portfolio', '/demo/sample/menu/?from=portfolio'],
  ['/bakery/specials/the-autumn-loaf/', '/demo/sample/specials/the-autumn-loaf/'],
  ['/bakery/wp-content/themes/food-site/assets/menu.js?v=1', '/demo/sample/wp-content/themes/food-site/assets/menu.js?v=1'],
  ['/menu?from=portfolio', '/demo/sample/menu/?from=portfolio'], ['/visit/', '/demo/sample/visit/'],
]) {
  const redirect = await get(from);
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), to);
}
for (const path of ['/missing-bagged-route/', '/bakery/missing-bagged-route/', sampleUrlPath + 'missing-bagged-route/', sampleUrlPath + '404.html']) {
  const missing = await get(path);
  assert.equal(missing.status, 404, path);
  const body = await missing.text();
  assert.match(body, /off the menu/);
  assert.doesNotMatch(body, /sample-editor-cta/, path);
  assertFavicon(body, path);
  assertSharedPresentation(body, path);
  assert.doesNotMatch(body, /data-bagged-target|bagged-inspect-token|assets\/inspect-/, path);
}
assert.equal((await get('/wp-admin/')).status, 404);
assert.equal((await get('/wp-config.php')).status, 404);
for (const path of ['/', sampleUrlPath + 'menu/', '/demo', '/demo/']) {
  const response = await get(path, { method: 'HEAD' });
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /text\/html/, path);
  assert.equal(await response.text(), '', path);
  const denied = await get(path, { method: 'POST' });
  assert.equal(denied.status, 405, path);
  assert.equal(denied.headers.get('allow'), 'GET, HEAD', path);
}
const menuScript = await get(sampleUrlPath + 'wp-content/themes/food-site/assets/menu.js');
assert.equal(menuScript.status, 200);
assert.match(menuScript.headers.get('content-type'), /javascript/);
const menuControls = await menuScript.text();
assert.match(menuControls, /aria-current/);
assert.match(menuControls, /dataset\.scrollTo/);

const landing = await get('/');
assert.equal(landing.status, 200);
assert.equal(landing.headers.get('x-robots-tag'), null);
assert.doesNotMatch(landing.headers.get('content-security-policy'), /playground\.wordpress\.net/);
assert.match(landing.headers.get('content-security-policy'), /media-src 'self'/);
const landingBody = await landing.text();
assert.doesNotMatch(landingBody, /sample-editor-cta/);
assertFavicon(landingBody, '/');
assertSharedPresentation(landingBody, '/');
const actionSprite = await (await get('/landing/action-icons.svg')).text();
assertActionIcons(landingBody, actionSprite, '/');
assert.match(landingBody, /href=["']\/demo\//);
assert.match(landingBody, /href=["']\/demo\/sample\//);
assert.doesNotMatch(landingBody, /href=["']\/(?:editor|bakery)\//);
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
const film = '/landing/hero-film.mp4';
assert.match(landingBody, /<video[^>]+id="hero-film"[^>]+muted playsinline loop/);
assert.doesNotMatch(landingBody, /film-control/);
const filmRange = await get(film, { headers: { Range: 'bytes=0-31' } });
assert.equal(filmRange.status, 206);
assert.equal(filmRange.headers.get('content-type'), 'video/mp4');
assert.equal(filmRange.headers.get('content-range'), `bytes 0-31/${release.files['product/hero-film.mp4'].bytes}`);
assert.equal(Buffer.from(await filmRange.arrayBuffer()).toString('ascii', 4, 8), 'ftyp');
assert.equal((await get(film, { headers: { Range: 'bytes=99999999-' } })).status, 416);
assert(release.files['product/hero-film.mp4'].bytes < 2.5 * 1024 * 1024);
const favicon = await get('/favicon.png', { headers: { 'User-Agent': 'Googlebot-Image/1.0' } });
assert.equal(favicon.status, 200);
assert.equal(favicon.headers.get('content-type'), 'image/png');
assert.equal(favicon.headers.get('x-robots-tag'), null);
const faviconBytes = Buffer.from(await favicon.arrayBuffer());
assert.deepEqual(faviconBytes, await readFile(join(root, 'product', 'favicon.png')));
assert.equal(faviconBytes.toString('hex', 0, 8), '89504e470d0a1a0a');
assert.deepEqual([faviconBytes.readUInt32BE(16), faviconBytes.readUInt32BE(20)], [96, 96]);
for (const path of ['/landing/index.html', '/landing/missing.js', '/landing/sample-editor-cta.mjs', '/demo/workspace.php', '/editor/unknown', `${sampleUrlPath}wp-admin/`]) {
  assert.equal((await get(path)).status, 404, path);
}

const guide = await get('/demo');
const configuredOrigin = new URL(origin);
if (['127.0.0.1', 'localhost'].includes(configuredOrigin.hostname)) {
  const alternate = new URL(origin);
  alternate.hostname = configuredOrigin.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
  const alias = new URL('/demo/?starter=scratch', alternate);
  for (const method of ['GET', 'HEAD']) {
    const redirect = await get(alias, { method });
    assert.equal(redirect.status, 307);
    assert.equal(redirect.headers.get('location'), origin + '/demo');
    assert.equal(redirect.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await start({ headers: { Origin: alternate.origin, 'Content-Type': 'application/json' } })).status, 403);
}
assert.equal(guide.status, 200);
assert.match(guide.headers.get('x-robots-tag'), /noindex/);
assert.match(guide.headers.get('content-security-policy'), /https:\/\/playground\.wordpress\.net/);
const guideBody = await guide.text();
const compatibilityGuide = await get('/demo/');
assert.equal(compatibilityGuide.status, 200);
assert.equal(await compatibilityGuide.text(), guideBody);
assert.doesNotMatch(guideBody, /sample-editor-cta/);
assertFavicon(guideBody, '/demo/');
assertSharedPresentation(guideBody, '/demo/');
assertActionIcons(guideBody, actionSprite, '/demo/');
assert.match(guideBody, /WordPress/);
assert.match(guideBody, /id="workspace-nav"/);
assert(guideBody.includes(`data-reference-fixture-copy="${config.referenceFixtureCopy ? 'yes' : 'no'}"`));
assert.match(guideBody, /<progress id="progress" class="visually-hidden" aria-labelledby="status"><\/progress>/);
assert.match(guideBody, /class="launch-progress-track" aria-hidden="true"/);
assert.match(guideBody, /data-native="design"/);
assert.match(guideBody, /id="preview-draft"/);
assert.match(guideBody, /data-preview-mode="preview" aria-pressed="true"/);
assert.match(guideBody, /data-preview-mode="inspect" aria-pressed="false"/);
assert.match(guideBody, /id="assistant-followups"[^>]+hidden><\/div>\s*<form id="assistant-form"/);
assert.doesNotMatch(guideBody, /assistant-provider-note/);
assert.doesNotMatch(guideBody, /id="(?:design-form|page-template|menu-edit|photo-edit)"/);
assert.doesNotMatch(guideBody, /(?:href|src)=["']\/(?:editor|bakery)\//);
assert.doesNotMatch(guideBody, /href=["'](?:[^"']*\/)?#/);
for (const [starter, id] of [['bakery', 'fresh'], ['scratch', 'scratch']]) {
  assert(landingBody.includes(`href="/demo" data-demo-starter="${starter}" referrerpolicy="same-origin"`) &&
    guideBody.includes(`id="${id}"`), `Missing explicit fresh starter link to ${id}`);
}
for (const key of guideFiles.filter(file => file !== 'index.html')) {
  assert.equal((await get('/demo/' + key, { method: 'HEAD' })).status, 200, key);
}
const startMethod = await get('/demo/start');
assert.equal(startMethod.status, 405);
assert.equal(startMethod.headers.get('allow'), 'POST');
const assistantMethod = await get('/demo/assistant');
assert.equal(assistantMethod.status, 405);
assert.equal(assistantMethod.headers.get('cache-control'), 'no-store');
assert.equal((await get('/demo/assistant', { method: 'POST', headers: { Origin: 'https://other.example' } })).status, 403);
const invalidAssistantSession = await get('/demo/assistant', {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: '{}',
});
assert([403, 503].includes(invalidAssistantSession.status));
const captureHeaders = { Origin: origin, 'Content-Type': 'application/json' };
for (const [path, enabled] of [['/demo/capture', config.legacySiteCapture], ['/demo/reference-import', config.publicSiteImport]]) {
  const method = await get(path);
  assert.equal(method.status, enabled ? 405 : 404);
  assert.equal(method.headers.get('cache-control'), 'no-store');
  assert.equal((await get(path, { method: 'POST', headers: { ...captureHeaders, Origin: 'https://other.example' },
    body: '{}' })).status, enabled ? 403 : 404);
  for (const [url, status] of [['https://www.iana.org/', 403], ['https://127.0.0.1/', 400]]) {
    assert.equal((await get(path, {
      method: 'POST', headers: captureHeaders, body: JSON.stringify({ url, purpose: 'inspiration' }),
    })).status, enabled ? status : 404);
  }
}
assert.equal((await get('/demo/reference-fixture/')).status, config.referenceFixtureCopy ? 200 : 404);
const legacyStart = await get('/editor/start?from=legacy', { method: 'POST' });
assert.equal(legacyStart.status, 308);
assert.equal(legacyStart.headers.get('location'), '/demo/start?from=legacy');
assert.equal(legacyStart.headers.get('cache-control'), 'no-store');
assert.equal((await start({ headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' } })).status, 403);
assert.equal((await start({ headers: { Origin: origin, 'Content-Type': 'text/plain' } })).status, 415);
assert.equal((await start({ body: '{' })).status, 400);
assert.equal((await start({ body: JSON.stringify({ token: 'invalid' }) })).status, 403);
assert.equal((await start({ body: JSON.stringify({ token: 'x'.repeat(3500) }) })).status, 413);
const unverified = await start({ body: '{}' });
assert.equal(unverified.status, 428);
assert.deepEqual(await unverified.json(), { error: 'proof_required' });
assert.equal(unverified.headers.has('set-cookie'), false);
for (const starter of ['other', null]) {
  const invalid = await start({ body: JSON.stringify({ token: 'bagged-local-test', starter }) });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'starter' });
}

const archives = new Set();
let admissionHeaders;
let firstAccess;
for (const [starter, filename, seed] of [[undefined, 'blueprint.json', 'seed-site.php'], ['scratch', 'scratch-blueprint.json', 'seed-scratch.php']]) {
  const admitted = await start(admissionHeaders ? { headers: admissionHeaders, body: JSON.stringify({ starter }) }
    : { body: JSON.stringify({ token: 'bagged-local-test', starter }) });
  assert.equal(admitted.status, 200);
  assert.equal(admitted.headers.get('cache-control'), 'no-store');
  const launch = await admitted.json();
  assert.equal(Boolean(launch.assistant.captureToken), config.publicSiteImport);
  const receipt = admitted.headers.get('set-cookie');
  if (admissionHeaders) {
    assert.equal(receipt, null);
    assert.deepEqual(launch.assistant, firstAccess);
  } else {
    assert.match(receipt, /^bagged-admission=[\w-]{32}; Path=\/demo\/start; HttpOnly; SameSite=Strict; Expires=/);
    assert.doesNotMatch(receipt, /; Domain=/i);
    admissionHeaders = { ...captureHeaders, Cookie: receipt.split(';', 1)[0] };
    firstAccess = launch.assistant;
    assert.equal((await start({ headers: admissionHeaders, body: JSON.stringify({ token: 'invalid' }) })).status, 403);
  }
  assert.equal(launch.blueprint, `/demo/releases/${release.release}/${filename}`);
  assert.equal(launch.client, `/demo/releases/${release.release}/client/index.js`);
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
  const legacyRecipe = await get(`/editor/releases/${release.release}/${filename}?v=1`, { headers: { Origin: fallback.origin } });
  assert.equal(legacyRecipe.status, 308);
  assert.equal(legacyRecipe.headers.get('location'), launch.blueprint + '?v=1');
  assert.equal(legacyRecipe.headers.get('access-control-allow-origin'), fallback.origin);
  const blueprint = await recipe.json();
  assert.equal(blueprint.features.networking, false);
  assert.equal(blueprint.steps.at(-1).step, 'login');
  archives.add(new URL('restore-runtime.zip', origin + launch.blueprint).href);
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
const elementorKey = `releases/${release.release}/elementor.zip`;
const elementorDownload = await get('/demo/' + elementorKey);
const elementorReceipt = release.files['portfolio-demo/' + elementorKey];
assert.equal(elementorDownload.status, 200);
assert.equal(elementorDownload.headers.get('etag'), `"${elementorReceipt.sha256}"`);
const elementorBytes = Buffer.from(await elementorDownload.arrayBuffer());
assert.equal(elementorBytes.length, elementorReceipt.bytes);
assert.equal(createHash('sha256').update(elementorBytes).digest('hex'), elementorReceipt.sha256);
console.log(`Verified landing, ${checks.size} Bakery pages, route redirects, HTTP 404, both starter Blueprints and fallbacks, editor resources, bounded Start and ${expectedFiles.length} packaged files.`);
