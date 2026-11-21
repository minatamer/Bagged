import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer, Server } from 'node:net';
import { dirname, join, relative, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { runCLI } from '@wp-playground/cli';
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const local = join(root, '.local');
const site = join(local, 'site');
const content = join(site, 'wp-content');
const downloads = join(local, 'packages');
const runtime = JSON.parse(await readFile(new URL('./wordpress-versions.json', import.meta.url)));
const loopback = '127.0.0.1';

async function statOrMissing(path) {
  return lstat(path).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
}

async function ensureDirectory(path) {
  const info = await statOrMissing(path);
  if (info && !info.isDirectory()) throw new Error(`Expected an owned directory at ${path}`);
  if (!info) await mkdir(path, { recursive: true });
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function installPinned(slug, release) {
  const pluginDirectory = join(content, 'plugins', slug);
  const existing = await statOrMissing(pluginDirectory);
  if (existing) {
    if (!existing.isDirectory()) throw new Error(`Unexpected plugin target ${pluginDirectory}`);
    const header = (await readFile(join(pluginDirectory, `${slug}.php`), 'utf8')).slice(0, 8192);
    if (header.match(/^[ \t*]*Version:[ \t]*([^\s]+)/im)?.[1] !== release.version) {
      throw new Error(`Existing ${slug} does not match the pinned version ${release.version}`);
    }
    return;
  }
  const zipPath = join(downloads, `${slug}.${release.version}.zip`);
  let buffer = await readFile(zipPath).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!buffer) {
    const response = await fetch(release.url, { redirect: 'error', signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw new Error(`Download failed for ${slug} (HTTP ${response.status})`);
    buffer = Buffer.from(await response.arrayBuffer());
    if (digest(buffer) !== release.sha256) throw new Error(`Archive checksum failed for ${slug}`);
    await writeFile(zipPath, buffer, { flag: 'wx' });
  }
  if (digest(buffer) !== release.sha256) throw new Error(`Archive checksum failed for ${slug}`);
  const temporary = await mkdtemp(join(content, 'plugins', '.bagged-unpack-'));
  const zip = new ZipReader(new Uint8ArrayReader(new Uint8Array(buffer)));
  try {
    for (const entry of await zip.getEntries()) {
      const parts = entry.filename.replace(/\/$/, '').split('/');
      if (parts[0] !== slug || parts.some(part => !/^[a-z0-9_.@+ -]+$/i.test(part) ||
        part === '..' || part === '.')) {
        throw new Error(`Unexpected archive path in ${slug}`);
      }
      const destination = join(temporary, ...parts);
      if (entry.directory) {
        await mkdir(destination, { recursive: true });
      } else {
        await mkdir(dirname(destination), { recursive: true });
        await writeFile(destination, await entry.getData(new Uint8ArrayWriter()), { flag: 'wx' });
      }
    }
    await rename(join(temporary, slug), pluginDirectory);
  } finally {
    await zip.close();
  }
}

async function sync() {
  for (const path of [local, site, content, downloads, join(content, 'plugins'), join(content, 'themes')]) {
    await ensureDirectory(path);
  }
  for (const [slug, release] of Object.entries(runtime.plugins)) {
    await installPinned(slug, release);
  }
  const directories = ['plugins/food-site-core', 'themes/food-site'];
  for (const directory of directories) {
    const source = join(root, 'wp-content', directory);
    if (!(await statOrMissing(source))) continue;
    const destination = join(content, directory);
    await ensureDirectory(destination);
    await cp(source, destination, { recursive: true, verbatimSymlinks: true });
  }
}

function probePort(port) {
  return new Promise((resolve, reject) => {
    const socket = createServer();
    socket.once('error', reject);
    socket.listen(port, loopback, () => socket.close(error => error ? reject(error) : resolve()));
  });
}

async function serve(port, blueprint, exportPath) {
  const url = `http://${loopback}:${port}`;
  const installed = await statOrMissing(join(site, 'wp-load.php'));
  const listen = Server.prototype.listen;
  // The pinned CLI binds by port alone. Scope its bind to one loopback listener.
  Server.prototype.listen = function (requestedPort, ...args) {
    return requestedPort === port
      ? Reflect.apply(listen, this, [port, loopback, ...args])
      : Reflect.apply(listen, this, [requestedPort, ...args]);
  };
  try {
    return await runCLI({
      command: 'server',
      wp: runtime.wordpress,
      php: runtime.php,
      port,
      'site-url': url,
      workers: 6,
      wordpressInstallMode: installed ? 'install-from-existing-files-if-needed' : 'download-and-install',
      ...(exportPath ? { 'define-bool': { PLAYGROUND_AUTO_LOGIN_AS_USER: false } } : {}),
      'mount-before-install': [
        { hostPath: site, vfsPath: '/wordpress' },
        { hostPath: join(root, 'fixtures'), vfsPath: '/bagged-fixtures' },
        { hostPath: join(root, 'elementor'), vfsPath: '/bagged-layouts' },
        { hostPath: join(root, 'design'), vfsPath: '/bagged-design' },
        ...(exportPath ? [{ hostPath: exportPath, vfsPath: '/bagged-static' }] : []),
      ],
      blueprint,
    });
  } finally {
    Server.prototype.listen = listen;
  }
}

async function runExport(instance, path, resume) {
  if (!resume) {
    const home = new URL('/', instance.serverUrl);
    for (let attempt = 0; attempt < 3; ++attempt) {
      let response;
      try {
        response = await fetch(home, {
          redirect: 'manual',
          headers: { Cookie: 'playground_auto_login_already_happened=1' },
          signal: AbortSignal.timeout(20_000),
        });
      } catch (error) {
        if (error.name !== 'TimeoutError') throw error;
        if (attempt === 2) throw new Error('The anonymous WordPress homepage did not respond during export warm-up.');
        console.log('The WordPress homepage is warming up. Retrying the anonymous check.');
        continue;
      }
      await response.body?.cancel();
      if (response.ok) break;
      const selfRedirect = response.status === 302 && ['/', home.href].includes(response.headers.get('location'));
      if (!selfRedirect || attempt === 2) {
        throw new Error(`Anonymous loopback warm-up returned HTTP ${response.status}.`);
      }
    }
    const code = await readFile(new URL('./export-site.php', import.meta.url), 'utf8');
    const start = await instance.playground.run({ code }).catch(error => {
      const safe = error.message.match(/The anonymous homepage preflight failed with HTTP \d+(?: \(redirect path [^)<\r\n]+\))?\./i)?.[0];
      if (safe) throw new Error(safe);
      throw error;
    });
    if (start.exitCode || !start.text.includes('Bagged export started.')) {
      throw new Error('Simply Static Free failed to start. Inspect the local export log.');
    }
  }
  console.log('Simply Static Free is exporting the Bakery.');
  const until = Date.now() + 8 * 60_000;
  while (Date.now() < until) {
    const status = await instance.playground.run({
      code: `<?php
        require "/wordpress/wp-load.php";
        $plugin = \\Simply_Static\\Plugin::instance();
        $job = $plugin->get_archive_creation_job();
        $job->handle_cron_healthcheck();
        echo $plugin->is_export_active() ? "active" : "idle";
      `,
    });
    if (status.exitCode) throw new Error('Could not read the local Simply Static export status.');
    if (status.text.trim() === 'idle') {
      for (const file of ['index.html', '404.html', 'menu/index.html', 'visit/index.html', 'about/index.html', 'specials/index.html']) {
        if (!(await statOrMissing(join(path, file)))?.size) {
          throw new Error(`The export ended without ${file}. Inspect the local export log.`);
        }
      }
      await writeFile(join(local, 'latest-export.txt'), path);
      console.log(`Export complete at ${path}`);
      return;
    }
    await delay(3500);
  }
  throw new Error('The export did not finish within eight minutes. Inspect Simply Static in the authoring copy.');
}

async function getExportPath(resume) {
  const journal = join(local, 'pending-export.txt');
  if (!resume) {
    const path = await mkdtemp(join(local, 'export-'));
    await writeFile(journal, path);
    return path;
  }
  const path = resolve((await readFile(journal, 'utf8')).trim());
  if (!/^export-[a-zA-Z0-9]+$/.test(relative(local, path)) || !(await statOrMissing(path))?.isDirectory()) {
    throw new Error('There is no owned Bagged export to resume.');
  }
  return path;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const flags = new Set(args.filter(value => !value.startsWith('--port=')));
  const port = Number(args.find(value => value.startsWith('--port='))?.slice(7) ?? 46233);
  const allowed = { start: ['--editor'], seed: ['--restore'], sync: [], export: ['--resume'] };
  if (!Object.hasOwn(allowed, command) || [...flags].some(flag => !allowed[command].includes(flag)) ||
      !Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('Usage: node tools/wordpress.mjs start [--editor] | seed [--restore] | sync | export [--resume] (optional --port=46233)');
  }
  if (command !== 'sync') await probePort(port);
  await sync();
  if (command === 'sync') {
    console.log('Bagged WordPress source synced to .local/site/wp-content.');
    return;
  }
  const steps = [
    { step: 'activatePlugin', pluginPath: 'food-site-core/food-site-core.php' },
    { step: 'activatePlugin', pluginPath: 'elementor/elementor.php' },
    { step: 'activatePlugin', pluginPath: 'simply-static/simply-static.php' },
  ];
  if (command === 'seed') {
    if (await statOrMissing(join(content, 'themes', 'food-site', 'style.css'))) {
      steps.push({ step: 'activateTheme', themeFolderName: 'food-site' });
    }
    const source = await readFile(new URL('./seed-site.php', import.meta.url), 'utf8');
    const code = flags.has('--restore')
      ? source.replace('<?php', '<?php\ndefine("BAGGED_RESTORE_FIXTURES", true);')
      : source;
    steps.push({ step: 'runPHP', code });
  }
  if (flags.has('--editor')) steps.push({ step: 'login' });
  const exportPath = command === 'export' ? await getExportPath(flags.has('--resume')) : undefined;
  const instance = await serve(port, { steps }, exportPath);
  if (exportPath) {
    try {
      await runExport(instance, exportPath, flags.has('--resume'));
    } finally {
      await instance[Symbol.asyncDispose]();
    }
    return;
  }
  if (command === 'seed') {
    await instance[Symbol.asyncDispose]();
    console.log('Bakery fixtures seeded. Existing owned records are preserved by default.');
    return;
  }
  console.log(`Bagged local WordPress at ${instance.serverUrl}`);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      await instance[Symbol.asyncDispose]();
    });
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
