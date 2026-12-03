import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { referenceRenderLimits } from '../reference-import-renderer.mjs';
import { createLocalReferenceRenderer } from './local-transport.mjs';

const routes = [{ id: 'home', title: 'The Test Cafe',
  html: '<main><h1>Beans &amp; bread</h1><img src="https://example.test/raw"><script>doNotRun()</script></main>' }];
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJCIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAMABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABwAF/8QAGhABAAEFAAAAAAAAAAAAAAAAAAIEBjaCsv/EABUBAQEAAAAAAAAAAAAAAAAAAAQG/8QAHBEAAgICAwAAAAAAAAAAAAAAAAEFNAJxcrHB/9oADAMBAAIRAxEAPwA5I9rY5Sb9yHBHtbHKTfuQc3XW/GNgrGXF9o2EklyrP//Z', 'base64');
const response = JSON.stringify([{ id: 'capture-0-desktop', pageId: 'home', viewport: 'desktop',
  source: 'static-reconstruction', mime: 'image/jpeg', bytes: jpeg.toString('base64') }]);

function fakeDocker() {
  const events = new EventEmitter();
  const processes = [];
  const removals = [];
  return {
    events, processes, removals,
    async checkProfile() {},
    spawnDocker(cmd, args, options) {
      const child = new EventEmitter();
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      const proc = { cmd, args, options, child,
        finish(data) {
          child.stdout.end(data);
          child.emit('close', 0);
        },
      };
      child.kill = () => {
        proc.killed = true;
        queueMicrotask(() => child.emit('close', null));
      };
      const chunks = [];
      child.stdin.on('data', chunk => chunks.push(chunk));
      child.stdin.once('end', () => {
        proc.body = Buffer.concat(chunks).toString('utf8');
        events.emit('submitted', proc);
      });
      processes.push(proc);
      return child;
    },
    execDocker(cmd, args, options, callback) {
      removals.push({ cmd, args, options });
      queueMicrotask(callback);
    },
  };
}

test('local capture sends a resource-bounded render job to an offline, portless Docker container', async () => {
  const docker = fakeDocker();
  const render = createLocalReferenceRenderer(docker);
  const submitted = once(docker.events, 'submitted');
  const thumbnailProgress = [];
  const rendered = render(routes, undefined, status => thumbnailProgress.push(status));
  const [job] = await submitted;
  const call = job.args;
  assert.equal(job.cmd, 'docker');
  assert.deepEqual(call.slice(0, 1), ['--host']);
  assert.match(call[1], /^(?:npipe:\/\/\/\/\.\/pipe\/dockerDesktopLinuxEngine|unix:\/\/\/var\/run\/docker\.sock)$/);
  assert.deepEqual(call.slice(call.indexOf('--network'), call.indexOf('--network') + 4), ['--network', 'none', '--pull', 'never']);
  for (const [flag, value] of [['--cpus', '2'], ['--memory', '1g'], ['--memory-swap', '1g'], ['--pids-limit', '256']]) {
    assert.equal(call[call.indexOf(flag) + 1], value);
  }
  assert.match(call[call.indexOf('--security-opt') + 1], /^seccomp=.*bag196-playwright-seccomp-v1\.64\.1\.json$/);
  assert.deepEqual(call.slice(-4), ['--entrypoint', 'node', 'bagged-reference-renderer:bag-196-local',
    'tools/reference-renderer/local-render.mjs']);
  assert.equal(call.some(arg => /^(?:-p|--publish|-e|--env|--env-file|-v|--mount|--privileged)$/.test(arg)), false);
  assert(Object.keys(job.options.env).every(key => /^(?:path|systemroot|windir|temp|tmp)$/i.test(key)));
  assert.doesNotMatch(job.body, /example\.test|doNotRun/);
  assert.deepEqual(JSON.parse(job.body)[0].sections[0], { id: 'home-s0', tag: 'h1', text: 'Beans & bread', image: null });
  job.finish(response);
  assert.deepEqual((await rendered)[0].bytes, jpeg);
  assert.match(thumbnailProgress[0].detail, /reconstructed views/);
  assert.equal(docker.removals.length, 0);
});

test('cancellation removes only the named render container and releases its single job slot', async () => {
  const docker = fakeDocker();
  const render = createLocalReferenceRenderer(docker);
  const cancelled = new AbortController();
  const submitted = once(docker.events, 'submitted');
  const first = render(routes, cancelled.signal);
  const [job] = await submitted;
  await assert.rejects(render(routes), /already running/);
  cancelled.abort();
  await assert.rejects(first, { name: 'AbortError' });
  assert.equal(job.killed, true);
  assert.equal(docker.removals.length, 1);
  const name = job.args[job.args.indexOf('--name') + 1];
  assert.match(name, /^bagged-reference-[a-f\d-]{36}$/);
  assert.deepEqual(docker.removals[0].args, [...job.args.slice(0, 4), 'rm', '-f', name]);
  const againSubmitted = once(docker.events, 'submitted');
  const again = render(routes);
  const [next] = await againSubmitted;
  next.finish(response);
  assert.equal((await again).length, 1);
});

test('an unavailable profile never starts Docker and an oversized reply cancels the container', async () => {
  const absent = fakeDocker();
  const disabled = createLocalReferenceRenderer({ ...absent, checkProfile: async () => { throw new Error('Missing profile'); } });
  await assert.rejects(disabled(routes), /Missing profile/);
  assert.equal(absent.processes.length, 0);

  const docker = fakeDocker();
  const render = createLocalReferenceRenderer(docker);
  const submitted = once(docker.events, 'submitted');
  const rendered = render(routes);
  const [job] = await submitted;
  job.child.stdout.write(Buffer.alloc(referenceRenderLimits.responseBytes + 1));
  await assert.rejects(rendered, /response was too large/);
  assert.equal(docker.removals.length, 1);
});
