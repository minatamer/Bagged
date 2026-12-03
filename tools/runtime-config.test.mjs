import assert from 'node:assert/strict';
import test from 'node:test';
import { runtimeConfig } from './runtime-config.mjs';

const pair = { TURNSTILE_SITE_KEY: 'qa_site', TURNSTILE_SECRET_KEY: 'qa_secret' };
const local = (settings = {}, keys = pair, environment = {}, flags = []) => runtimeConfig({
  environment, args: ['--local', ...flags], read: name => name === '.env' ? settings : keys,
});

test('local mode uses the paired backend file and identifies the exact hostname without leaking keys', () => {
  const config = local({ FRONTEND_ORIGIN: 'http://127.0.0.1:46235', FAKE_MODE: 'false' });
  assert.equal(config.alternateHost, 'localhost:46235');
  assert.equal(config.summary.demoUrl, 'http://127.0.0.1:46235/demo/');
  assert.equal(config.summary.expectedHostname, '127.0.0.1');
  assert.equal(config.summary.expectedAction, 'editor_start');
  assert.deepEqual(config.summary.keySources,
    { TURNSTILE_SITE_KEY: '.env.local', TURNSTILE_SECRET_KEY: '.env.local' });
  assert.equal(config.summary.turnstile, 'configured, live proof pending');
  for (const value of Object.values(pair)) assert(!JSON.stringify(config.summary).includes(value));
  assert.deepEqual(config.summary.problems, []);
  assert.equal(local().summary.demoUrl, config.summary.demoUrl);
  const localhost = local({ FRONTEND_ORIGIN: 'http://localhost:46235' });
  assert.equal(localhost.summary.expectedHostname, 'localhost');
  assert.equal(localhost.alternateHost, '127.0.0.1:46235');
});

test('preflight reports duplicate sources, legacy precedence and keys in the wrong file', () => {
  const config = local({ TURNSTILE_SITE_KEY: 'old_file', OPENAI_API_KEY: 'misplaced' }, pair, {
    TURNSTILE_SITE_KEY: 'shell_site', BAGGED_TURNSTILE_SITE_KEY: 'old_alias',
  });
  assert.equal(config.sitekey, 'shell_site');
  assert.equal(config.summary.keySources.TURNSTILE_SITE_KEY, 'process');
  assert.deepEqual(config.summary.warnings, [
    'TURNSTILE_SITE_KEY overrides BAGGED_TURNSTILE_SITE_KEY',
    'TURNSTILE_SITE_KEY is set in multiple sources (using process)',
    'move TURNSTILE_SITE_KEY from .env to .env.local',
    'move OPENAI_API_KEY from .env to .env.local',
  ]);
});

test('preflight blocks incomplete or dummy live configuration while allowing explicit local fixture mode', () => {
  const missing = local({}, { TURNSTILE_SITE_KEY: pair.TURNSTILE_SITE_KEY });
  assert.deepEqual(missing.summary.problems, ['missing TURNSTILE_SECRET_KEY']);
  const testPair = { TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
    TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA' };
  assert.deepEqual(local({}, testPair).summary.problems,
    ['test credential in live TURNSTILE_SITE_KEY', 'test credential in live TURNSTILE_SECRET_KEY']);
  assert.equal(local({}, {}, {}, ['--turnstile-fixture']).summary.turnstile, 'fixture');
  assert.equal(local({ FAKE_MODE: 'true' }, {}).summary.turnstile, 'fixture');
});

test('invalid origins and modes fail closed and hosted launch never reads local env or accepts fixture mode', () => {
  assert.equal(local({ FRONTEND_ORIGIN: 'http://localhost:46236' }).summary.demoUrl, null);
  assert(local({ FRONTEND_ORIGIN: 'http://invalid.example' }).fatal.length);
  assert(local({ FAKE_MODE: 'TRUE' }).fatal.length);
  assert(local({ FAKE_MODE: 'true', PAID_DEMO_ENABLED: 'true' }).fatal.length);
  const hosted = runtimeConfig({
    environment: { K_SERVICE: 'bagged', FRONTEND_ORIGIN: 'https://bagged.example', ...pair },
    args: ['--local', '--turnstile-fixture'], read: () => assert.fail('hosted env must come from the process'),
  });
  assert.equal(hosted.fixture, false);
  assert.equal(hosted.alternateHost, null);
  assert.equal(hosted.summary.mode, 'hosted');
  assert.deepEqual(hosted.summary.problems, []);
});

test('assistant availability is reported independently from Turnstile setup', () => {
  const settings = { PAID_DEMO_ENABLED: 'true', AI_PROVIDER: 'openai' };
  assert.equal(local(settings).summary.assistant, 'OpenAI configuration incomplete');
  assert.equal(local(settings).summary.turnstile, 'configured, live proof pending');
  assert.equal(local(settings, { ...pair, OPENAI_API_KEY: 'qa_openai' }).summary.assistant, 'OpenAI configured');
  assert.equal(local({ ...settings, AI_PROVIDER: 'custom' }).summary.assistant, 'unsupported provider');
});

test('editable public-site import is available on a valid standalone local server only', () => {
  const research = ['--public-site-import-research'];
  assert.equal(local().publicSiteImport, true);
  assert.equal(local({}, {}, {}, ['--turnstile-fixture']).publicSiteImport, true);
  assert.equal(local({}, pair, {}, research).publicSiteImport, true);
  assert.equal(local({ FRONTEND_ORIGIN: 'http://outside.example:46235' }).publicSiteImport, false);
  assert.equal(local({}, pair, { BAGGED_CONTAINER: '1' }, research).publicSiteImport, false);
  assert.equal(local({}, pair, { K_SERVICE: 'bagged' }, research).publicSiteImport, false);
  const standalone = runtimeConfig({ environment: { FRONTEND_ORIGIN: 'https://bagged.example', ...pair },
    args: research, read: () => assert.fail('non-local server must not read local configuration') });
  assert.equal(standalone.publicSiteImport, false);
  assert.equal(local().legacySiteCapture, false);
  assert.equal(local({}, pair, {}, research).legacySiteCapture, true);
});

test('the disposable copy requires a standalone local fixture and explicit opt-in', () => {
  const dispose = ['--reference-import-disposable-copy'];
  const fixture = ['--turnstile-fixture', ...dispose];
  assert.equal(local().referenceFixtureCopy, false);
  assert.equal(local({}, pair, {}, dispose).referenceFixtureCopy, false);
  assert.equal(local({}, pair, {}, fixture.slice(0, 1)).referenceFixtureCopy, false);
  assert.equal(local({}, pair, {}, fixture).referenceFixtureCopy, true);
  assert.equal(local({ FAKE_MODE: 'true' }, pair, {}, dispose).referenceFixtureCopy, true);
  assert.equal(local({}, pair, { BAGGED_CONTAINER: '1' }, fixture).referenceFixtureCopy, false);
});
