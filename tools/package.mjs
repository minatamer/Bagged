import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } from '@zip.js/zip.js';
import { assetReferences, migrateSamplePaths } from './public-assets.mjs';
import { archiveInputs, guideFiles, guideSource, landingInputs } from './release-inputs.mjs';
import { readPinnedArchive } from './pinned-archive.mjs';
import { bundleRestoreRuntime } from './restore-runtime.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const local = join(root, '.local');
const pins = JSON.parse(await readFile(join(root, 'tools/wordpress-versions.json')));
const bakery = JSON.parse(await readFile(join(root, 'fixtures/bakery.json')));
const seasons = JSON.parse(await readFile(join(root, 'fixtures/bakery-seasons.json')));
const manifest = JSON.parse(await readFile(join(root, 'package.json')));
const clientVersion = manifest.devDependencies['@wp-playground/client'];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const toUrlPath = path => path.split(sep).join('/');

async function exists(path) {
  return lstat(path).then(info => info.isDirectory(), error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
}

async function walk(directory) {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) paths.push(...await walk(path));
    else if (entry.isFile()) paths.push(path);
    else throw new Error(`Unsupported filesystem entry in ${directory}`);
  }
  return paths.sort();
}

async function zip(entries) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  const date = new Date('2025-01-01T12:00:00Z');
  for (const [name, source] of entries) {
    await writer.add(name, new Uint8ArrayReader(new Uint8Array(await readFile(source))), {
      lastModDate: date, creationDate: date, lastAccessDate: date, extendedTimestamp: false,
    });
  }
  return writer.close();
}

function lintHtml(buffer, file) {
  const html = buffer.toString('utf8');
  const headPattern = /<head\b[^>]*>[\s\S]*?<\/head\s*>/i;
  if (!headPattern.test(html) || !/<main\s[^>]*id=["']content["']/i.test(html) ||
      /id=["']wpadminbar|playground_auto_login|wp-login\.php/i.test(html)) {
    throw new Error(`Unexpected public markup in ${file}`);
  }
  return html
    .replace(/<link\b[^>]*rel=["'](?:alternate|https:\/\/api\.w\.org\/|EditURI|pingback|shortlink)["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*wp-json[^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*name=["'](?:generator|robots)["'][^>]*>\s*/gi, '')
    // The public sample shares the product hostname. Older exports may have no icon.
    .replace(headPattern, head => head
      .replace(/<link\b[^>]*\srel\s*=\s*(["'])(?:icon|shortcut\s+icon|apple-touch-icon(?:-precomposed)?|mask-icon)\1[^>]*>\s*/gi, '')
      .replace(/<\/head\s*>$/i, '  <link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">\n</head>'));
}

function addSamplePresentation(html) {
  const layer = '<div id="bagged-cloth-breeze" aria-hidden="true"></div>';
  const classes = /\sclass\s*=\s*(["'])(.*?)\1/i;
  const withStyles = html
    .replace(/<html\b[^>]*>/i, tag => classes.test(tag)
      ? tag.replace(classes, (attribute, quote, value) => value.split(/\s+/).includes('bagged-scrollbars')
        ? attribute : ` class=${quote}${value} bagged-scrollbars${quote}`)
      : tag.replace(/^<html/i, '$& class="bagged-scrollbars"'))
    .replace(/<link\b[^>]*\bid=["']food-site-(?:cloth-breeze|scrollbars)-css["'][^>]*>\s*/gi, '')
    .replace(/<\/head\s*>/i, '  <link rel="stylesheet" href="/landing/cloth-breeze.css">\n  <link rel="stylesheet" href="/landing/scrollbars.css">\n</head>');
  return withStyles.includes(layer) ? withStyles : withStyles.replace(/<body\b[^>]*>/i, body => body + '\n' + layer);
}

function addSampleNavigation(html) {
  return html
    .replace(/<\/head\s*>/i, '  <link rel="stylesheet" href="/landing/linen.css">\n  <link rel="stylesheet" href="/landing/sample-editor-cta.css">\n  <script type="module" src="/landing/landing.mjs"></script>\n</head>')
    .replace(/<\/body\s*>/i, `
<nav class="sample-editor-cta" aria-label="Bagged demo">
  <a class="sample-editor-cta__link" href="/demo" data-demo-starter="bakery" referrerpolicy="same-origin">
    Edit the Bakery
  </a>
  <a class="sample-editor-cta__home" href="/">Back to Home</a>
</nav>
</body>`);
}

async function staticRelease(source, destination) {
  const additional = (await readdir(join(source, 'specials'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name))
    .map(entry => `specials/${entry.name}/index.html`);
  const expected = ['index.html', 'menu/index.html', 'visit/index.html', 'about/index.html', 'specials/index.html', '404.html', ...additional];
  const assets = new Set();
  for (const path of expected) {
    const html = addSamplePresentation(migrateSamplePaths(lintHtml(await readFile(join(source, path)), path)));
    for (const asset of assetReferences(html, path)) assets.add(asset);
    await mkdir(dirname(join(destination, path)), { recursive: true });
    await writeFile(join(destination, path), path === '404.html' ? html : addSampleNavigation(html));
  }
  // Elementor's browser loader composes these names at runtime.
  const loader = 'wp-content/plugins/elementor/assets/js/';
  if (assets.has(loader + 'frontend.min.js')) {
    const chunks = loader + 'chunks/';
    for (const entry of await readdir(join(local, 'site', chunks), { withFileTypes: true })) {
      if (entry.isFile() && /^[a-z0-9-]+\.min\.js$/.test(entry.name)) assets.add(chunks + entry.name);
    }
  }
  // A Set iterator processes dependencies appended while reading public CSS and JavaScript.
  for (const key of assets) {
    let bytes;
    try {
      const assetRoot = key.startsWith('wp-content/themes/food-site/assets/') ? root : source;
      bytes = await readFile(join(assetRoot, key));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      // Some WordPress modules expose their dependency path only in inline settings.
      bytes = await readFile(join(local, 'site', key)).catch(() => {
        throw new Error(`A required public asset was missing from WordPress: ${key}`);
      });
    }
    if (/\.(?:css|m?js)$/.test(key)) {
      const content = migrateSamplePaths(bytes.toString('utf8'));
      for (const dependency of assetReferences(content, key)) assets.add(dependency);
      bytes = Buffer.from(content);
    }
    await mkdir(dirname(join(destination, key)), { recursive: true });
    await writeFile(join(destination, key), bytes);
  }
  return [...expected].map(path => path === '404.html' ? '/404.html' : '/' + path.slice(0, -10)).sort();
}

function createBlueprint(release, starter = 'bakery') {
  const scratch = starter === 'scratch';
  const seed = scratch ? 'seed-scratch.php' : 'seed-site.php';
  const item = name => ({
    resource: 'url',
    url: `__BAGGED_ORIGIN__/demo/releases/${release}/${name}`,
  });
  return {
    preferredVersions: { php: pins.php, wp: pins.wordpress },
    constants: { AUTOSAVE_INTERVAL: 10, ...(!scratch && { BAGGED_INLINE_FIXTURE_PHOTOS: true }) },
    landingPage: '/wp-admin/',
    features: { networking: false },
    steps: [
      {
        step: 'installTheme', themeData: item('food-site.zip'),
        options: { activate: true },
      },
      {
        step: 'installPlugin', pluginData: item('food-site-core.zip'),
        options: { activate: true },
      },
      {
        step: 'installPlugin', pluginData: item('elementor.zip'),
        options: { activate: true },
      },
      { step: 'unzip', zipFile: item('bakery-fixtures.zip'), extractToPath: '/' },
      {
        step: 'runPHP',
        code: `<?php require "/bagged-layouts/${seed}"; update_user_meta(1, "show_admin_bar_front", "false");`,
        progress: { caption: scratch ? 'Preparing your blank site' : 'Seeding the Bakery' },
      },
      { step: 'login' },
    ],
  };
}

const exportRoot = resolve((await readFile(join(local, 'latest-export.txt'), 'utf8')).trim());
if (!/^export-[a-zA-Z0-9]+$/.test(relative(local, exportRoot)) || await realpath(exportRoot) !== exportRoot) {
  throw new Error('Expected a current owned Simply Static export under .local.');
}
const bundleInputs = archiveInputs(bakery, seasons);
const sources = [
  ...bundleInputs.flatMap(([, entries]) => entries),
  ...guideFiles.map(file => ['guide/' + file, guideSource(file)]),
  ...landingInputs.map(([key, source]) => ['product/' + key, source]),
  ['runtime.json', 'tools/wordpress-versions.json'],
  ['release-packager.mjs', 'tools/package.mjs'],
  ['restore-runtime.mjs', 'tools/restore-runtime.mjs'],
  ['restore-sqlite.php', 'tools/workspace-restore-sqlite.php'],
  ['pinned-archive.mjs', 'tools/pinned-archive.mjs'],
  ['release-server.mjs', 'tools/serve.mjs'],
  ['runtime-config.mjs', 'tools/runtime-config.mjs'],
  ['assistant-server.mjs', 'tools/assistant.mjs'],
  ['assistant-provider.mjs', 'tools/assistant-provider.mjs'],
  ['public-capture.mjs', 'tools/public-capture.mjs'],
  ['migration-capture.mjs', 'tools/migration-capture.mjs'],
  ['reference-import-discovery.mjs', 'tools/reference-import-discovery.mjs'],
  ['reference-import-renderer.mjs', 'tools/reference-import-renderer.mjs'],
  ['reference-local-transport.mjs', 'tools/reference-renderer/local-transport.mjs'],
  ['reference-local-worker.mjs', 'tools/reference-renderer/local-render.mjs'],
  ['reference-import-vision.mjs', 'tools/reference-import-vision.mjs'],
  ['reference-inspiration.mjs', 'tools/reference-inspiration.mjs'],
  ['reference-rebuild.mjs', 'tools/reference-rebuild.mjs'],
  ['reference-review-sessions.mjs', 'tools/reference-review-sessions.mjs'],
  ['reference-source-snapshot.mjs', 'tools/reference-source-snapshot.mjs'],
  ['public-assets.mjs', 'tools/public-assets.mjs'],
  ['release-inputs.mjs', 'tools/release-inputs.mjs'],
  ['package-lock.json', 'package-lock.json'],
];
const hashes = await Promise.all(sources.map(async ([name, relativePath]) => {
  const path = join(root, relativePath);
  if (!(await lstat(path)).isFile() || await realpath(path) !== path) {
    throw new Error(`Invalid release input ${relativePath}.`);
  }
  return [name, digest(await readFile(path))];
}));
const sourceRevision = digest(JSON.stringify(hashes));
const release = sourceRevision.slice(0, 16);
const candidate = await mkdtemp(join(local, 'release-'));
const bakeryRoot = join(candidate, 'bakery');
const editorRoot = join(candidate, 'portfolio-demo');
const landingRoot = join(candidate, 'product');
const resources = join(editorRoot, 'releases', release);
const sdk = join(root, 'node_modules', '@wp-playground', 'client');
const sdkRoot = join(resources, 'client');
await mkdir(sdkRoot, { recursive: true });

const routes = await staticRelease(exportRoot, bakeryRoot);
for (const file of guideFiles) await cp(join(root, guideSource(file)), join(editorRoot, file));
await mkdir(landingRoot);
for (const [key, source] of landingInputs) await cp(join(root, source), join(landingRoot, key));
for (const name of await readdir(sdk)) {
  if (name.endsWith('.js') || name === 'LICENSE') await cp(join(sdk, name), join(sdkRoot, name));
}
const elementor = await readFile(join(local, 'packages', `elementor.${pins.plugins.elementor.version}.zip`));
if (digest(elementor) !== pins.plugins.elementor.sha256) throw new Error('Elementor package had an unexpected hash.');
await writeFile(join(resources, 'elementor.zip'), elementor);
const [core, sqlite, dropIn] = await Promise.all([
  readPinnedArchive(join(local, 'packages', `wordpress.${pins.wordpress}.zip`), pins.wordpressArchive),
  readFile(join(root, 'node_modules', '@wp-playground', 'cli', 'sqlite-database-integration.zip')),
  readFile(join(root, 'tools', 'workspace-restore-sqlite.php')),
]);
if (digest(sqlite) !== pins.sqliteArchiveSha256) throw new Error('SQLite integration archive had an unexpected hash.');
await writeFile(join(resources, 'restore-runtime.zip'), await bundleRestoreRuntime(core, sqlite, dropIn));
for (const [filename, inputs] of bundleInputs) {
  await writeFile(join(resources, filename), await zip(inputs.map(([name, path]) => [name, join(root, path)])));
}
await writeFile(join(resources, 'blueprint.json'), JSON.stringify(createBlueprint(release)));
await writeFile(join(resources, 'scratch-blueprint.json'), JSON.stringify(createBlueprint(release, 'scratch')));

const binaries = await Promise.all((await walk(candidate)).map(async path => {
  const buffer = await readFile(path);
  if (buffer.length >= 32 * 1024 * 1024) throw new Error(`${path} exceeds 32 MiB.`);
  return [toUrlPath(relative(candidate, path)), { bytes: buffer.length, sha256: digest(buffer) }];
}));
await writeFile(join(candidate, 'release.json'), JSON.stringify({
  release, sourceRevision, routes, clientVersion, files: Object.fromEntries(binaries),
}, null, 2) + '\n');

const dist = join(root, 'dist');
let previous;
if (await exists(dist)) {
  if (await realpath(dist) !== dist) throw new Error('Refusing a redirected release output.');
  previous = join(await mkdtemp(join(local, 'previous-')), 'dist');
  await rename(dist, previous);
}
try {
  await rename(candidate, dist);
} catch (publishError) {
  if (previous) {
    try {
      await rename(previous, dist);
    } catch (restoreError) {
      throw new AggregateError([publishError, restoreError], `Previous release kept at ${previous}`);
    }
  }
  throw publishError;
}
console.log(`Built Bagged landing, Bakery and workspace release ${release} with ${routes.length} Bakery routes.`);
