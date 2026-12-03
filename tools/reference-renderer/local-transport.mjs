import { execFile, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createReferenceRenderer, referenceRenderLimits } from '../reference-import-renderer.mjs';

const image = 'bagged-reference-renderer:bag-196-local';
const profileName = 'bag196-playwright-seccomp-v1.64.1.json';
const profileHash = 'cc3e61cabda6bbc1e53e54d27ba4d55a9d3be829b6dd1a596f4a7b31b1cc7849';
const dockerHost = process.platform === 'win32' ? 'npipe:////./pipe/dockerDesktopLinuxEngine' : 'unix:///var/run/docker.sock';

async function verifyProfile(path) {
  const bytes = await readFile(path);
  if (createHash('sha256').update(bytes).digest('hex') !== profileHash) throw new Error('The local renderer security profile changed');
}

function runDocker(spawnDocker, args, options, body, signal) {
  return new Promise((done, reject) => {
    const child = spawnDocker('docker', args, { ...options, stdio: ['pipe', 'pipe', 'ignore'] });
    const chunks = [];
    let size = 0;
    let failure;
    function stop(error) {
      if (failure) return;
      failure = error;
      child.kill();
    }
    const abort = () => stop(signal.reason);
    child.stdout.on('data', chunk => {
      if (failure) return;
      size += chunk.length;
      if (size > referenceRenderLimits.responseBytes) stop(new Error('The local renderer response was too large'));
      else chunks.push(chunk);
    });
    child.stdin.on('error', stop);
    child.once('error', error => { failure ??= error; });
    child.once('close', code => {
      signal.removeEventListener('abort', abort);
      if (failure || code !== 0) reject(failure ?? new Error('The local renderer was unavailable'));
      else done(new Response(Buffer.concat(chunks, size), { headers: { 'content-type': 'application/json' } }));
    });
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    else child.stdin.end(body);
  });
}

function removeContainer(execDocker, args, options) {
  return new Promise(done => execDocker('docker', args, { ...options, timeout: 2_000 }, () => done()));
}

export function createLocalReferenceRenderer({ root = process.cwd(), spawnDocker = spawn, execDocker = execFile,
  checkProfile = verifyProfile } = {}) {
  const profile = resolve(root, '.local', profileName);
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => /^(?:path|systemroot|windir|temp|tmp)$/i.test(name)));
  const options = { cwd: root, env, windowsHide: true };
  let active = false;
  return createReferenceRenderer(async (body, signal) => {
    if (active) throw new Error('A local render is already running');
    if (Buffer.byteLength(body) > referenceRenderLimits.requestBytes) throw new Error('The local render request was too large');
    active = true;
    let config;
    try {
      await checkProfile(profile);
      signal.throwIfAborted();
      // An empty client configuration avoids importing Docker contexts, registry credentials or proxy settings.
      config = await mkdtemp(join(tmpdir(), 'bagged-renderer-docker-'));
      signal.throwIfAborted();
      const name = `bagged-reference-${randomUUID()}`;
      const cli = ['--host', dockerHost, '--config', config];
      try {
        return await runDocker(spawnDocker, [...cli, 'run', '--rm', '--name', name, '-i', '--init', '--network', 'none',
          '--pull', 'never', '--cpus', '2', '--memory', '1g', '--memory-swap', '1g', '--pids-limit', '256',
          '--security-opt', `seccomp=${profile}`, '--entrypoint', 'node', image,
          'tools/reference-renderer/local-render.mjs'], options, body, signal);
      } catch (error) {
        await removeContainer(execDocker, [...cli, 'rm', '-f', name], options);
        throw error;
      }
    } finally {
      if (config) await rmdir(config).catch(() => {});
      active = false;
    }
  });
}
