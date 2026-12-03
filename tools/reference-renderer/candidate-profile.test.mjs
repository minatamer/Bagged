import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { Readable, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import test from 'node:test';
import { createHostedReferenceCandidate } from './candidate-profile.mjs';
import { createReferenceWorker } from './worker.mjs';
import { referenceImportFixtureOrigin } from '../reference-import-fixture.mjs';

const service = 'bagged-reference-fixture';
const host = service + '-123.europe-west1.run.app';
const origin = 'https://' + host;
const workerEndpoint = 'https://reference-worker-123.europe-west1.run.app/render';
const workerAudience = new URL(workerEndpoint).origin;
const audience = '/projects/123456789012/locations/europe-west1/services/' + service;
const token = 'candidate-fixture-worker-token-00000';
const configured = { K_SERVICE: service, K_REVISION: service + '-00001-fixture', BAGGED_CONTAINER: '1', PORT: '8080',
  FRONTEND_ORIGIN: origin, BAGGED_REFERENCE_CANDIDATE: 'workspace-v1', BAGGED_REFERENCE_CANDIDATE_IAP_AUDIENCE: audience,
  BAGGED_REFERENCE_RENDERER_URL: workerEndpoint, BAGGED_REFERENCE_RENDERER_TOKEN: token, PAID_DEMO_ENABLED: 'false' };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const subjectOne = 'accounts.google.com:fixture-one';
const subjectTwo = 'accounts.google.com:fixture-two';

function signedIap(subject, aud = audience, key) {
  const iat = Math.floor(Date.now() / 1000);
  const signed = Buffer.from(`${encode({ alg: 'ES256', kid: 'fixture-key' })}.${encode({
    iss: 'https://cloud.google.com/iap', aud, sub: subject, iat, exp: iat + 600,
  })}`);
  const signature = sign('sha256', signed, { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${signed.toString()}.${signature}`;
}

function jpegFrame(width, height) {
  const bytes = Buffer.from('ffd8ffc0000b080001000101011100fffe000600000000ffd9', 'hex');
  bytes.writeUInt16BE(height, 7);
  bytes.writeUInt16BE(width, 9);
  return bytes;
}

async function call(handler, path, { method = 'GET', auth, body, headers = {} } = {}) {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  request.url = path;
  request.method = method;
  request.headers = { host, ...(method === 'POST' && { origin, 'content-type': 'application/json' }),
    ...(auth && { 'x-goog-iap-jwt-assertion': auth }), ...headers };
  const data = [];
  const result = { headers: {} };
  const response = new Writable({ write(chunk, _encoding, callback) { data.push(chunk); callback(); } });
  response.setHeader = (name, value) => { result.headers[name.toLowerCase()] = value; };
  response.writeHead = (status, fields = {}) => {
    result.status = status;
    for (const [name, value] of Object.entries(fields)) response.setHeader(name, value);
    Object.defineProperty(response, 'headersSent', { value: true });
    return response;
  };
  const complete = finished(response);
  await handler(request, response);
  await complete;
  return { ...result, text: Buffer.concat(data).toString('utf8') };
}

test('candidate refuses ordinary runtime, provider credentials, mismatched service and unsafe endpoint configuration', () => {
  for (const delta of [
    { BAGGED_REFERENCE_CANDIDATE: undefined }, { BAGGED_CONTAINER: undefined }, { K_SERVICE: undefined },
    { K_REVISION: 'other-service-00001-fixture' }, { PAID_DEMO_ENABLED: 'true' }, { FAKE_MODE: 'true' },
    { OPENAI_API_KEY: 'fixture-secret' }, { TURNSTILE_SECRET_KEY: 'fixture-secret' },
    { FRONTEND_ORIGIN: 'https://example.org' }, { BAGGED_REFERENCE_RENDERER_URL: origin + '/render' },
    { BAGGED_REFERENCE_CANDIDATE_IAP_AUDIENCE: audience + '-wrong' },
  ]) assert.throws(() => createHostedReferenceCandidate({ env: { ...configured, ...delta } }));
});

test('serves only the signed-in fixed fixture and calls the real renderer protocol through managed identity', async t => {
  const previousEnv = process.env;
  process.env = configured;
  t.after(() => { process.env = previousEnv; });
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const authorized = signedIap(subjectOne, audience, privateKey);
  const anotherUser = signedIap(subjectTwo, audience, privateKey);
  const wrongAudience = signedIap(subjectOne, audience + '-wrong', privateKey);
  const workerVisits = [];
  const renders = [];
  const worker = createReferenceWorker({ token, async launchBrowser() {
    return { async close() {}, async newContext(options) {
      assert.equal(options.javaScriptEnabled, false);
      assert.equal(options.offline, true);
      const { viewport } = options;
      return { async close() {}, async route() {}, async routeWebSocket() {}, async newPage() {
        return {
          async setContent(html) { renders.push(html); },
          locator() { return { async boundingBox() { return { x: 8, y: 80, width: 180, height: 50 }; } }; },
          async screenshot({ clip }) { return jpegFrame(clip?.width ?? viewport.width, clip?.height ?? viewport.height); },
        };
      } };
    } };
  } });
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    const url = new URL(address);
    if (url.hostname === 'www.gstatic.com') {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'fixture-key' }] });
    }
    if (url.hostname === 'metadata.google.internal') {
      assert.equal(url.searchParams.get('audience'), workerAudience);
      assert.equal(options.headers['Metadata-Flavor'], 'Google');
      const exp = Math.floor(Date.now() / 1000) + 3600;
      return new Response(`fixture-head.${encode({ aud: workerAudience, exp })}.fixture-signature`,
        { headers: { 'Metadata-Flavor': 'Google' } });
    }
    assert.equal(url.href, workerEndpoint);
    workerVisits.push(url.href);
    assert.equal(options.headers.authorization, 'Bearer ' + token);
    assert.match(options.headers['x-serverless-authorization'], /^Bearer fixture-head\./);
    assert.doesNotMatch(JSON.stringify(options.headers), /x-goog-iap-jwt-assertion|accounts\.google\.com/);
    return worker.handle(new Request(url, options));
  });

  const { handleBaggedRequest: normal } = await import('../serve.mjs');
  const { handleBaggedRequest: privateWorkspace } = await import('../serve.mjs?profile=hosted-reference');
  const production = await call(normal, '/demo/reference-import', { method: 'POST', auth: authorized, body: {} });
  assert.equal(production.status, 404);
  assert.match((await call(normal, '/demo/')).text, /data-hosted-reference-candidate="no"/);
  for (const path of ['/demo/', '/demo/start', '/demo/reference-import', '/demo/reference-fixture/', '/demo/releases/private.zip']) {
    assert.equal((await call(privateWorkspace, path)).status, 401);
  }
  assert.equal((await call(privateWorkspace, '/demo/', { auth: wrongAudience })).status, 401);
  assert.equal((await call(privateWorkspace, '/demo/', { auth: authorized, headers: { host: 'other.run.app' } })).status, 401);
  const guide = await call(privateWorkspace, '/demo/', { auth: authorized });
  assert.equal(guide.status, 200);
  assert.match(guide.text, /data-hosted-reference-candidate="yes"/);
  assert.match(guide.text, /data-reference-fixture-copy="yes"/);
  assert.equal(guide.headers['cache-control'], 'private, no-store');
  const open = await call(privateWorkspace, '/demo/start', { method: 'POST', auth: authorized,
    body: { starter: 'scratch', token: 'bagged-local-test' } });
  const session = JSON.parse(open.text);
  assert.equal(open.status, 200);
  assert.equal(session.fallback, undefined);
  assert.equal(session.assistant.mode, 'unavailable');
  assert.equal(session.assistant.token, undefined);
  assert.match(open.headers['set-cookie'], /^__Secure-bagged-admission=/);
  const anotherWithCookie = await call(privateWorkspace, '/demo/start', { method: 'POST', auth: anotherUser,
    headers: { cookie: open.headers['set-cookie'].split(';')[0] }, body: { starter: 'scratch' } });
  assert.equal(anotherWithCookie.status, 428);
  const blueprint = await call(privateWorkspace, session.blueprint, { auth: authorized });
  assert.equal(blueprint.status, 200);
  assert.equal(blueprint.headers['cache-control'], 'private, no-store');
  const settings = JSON.parse(blueprint.text);
  assert.ok(settings.steps.filter(step => step.themeData || step.pluginData || step.zipFile).every(step =>
    (step.themeData || step.pluginData || step.zipFile).url.startsWith(origin + '/demo/releases/')));
  assert.equal(blueprint.headers['access-control-allow-origin'], undefined);
  const runImport = (auth, source) => call(privateWorkspace, '/demo/reference-import', { method: 'POST', auth,
    body: { token: session.assistant.captureToken, url: source, purpose: 'migration' } });
  assert.equal((await runImport(authorized, 'https://other.example/')).status, 400);
  assert.equal((await runImport(authorized, referenceImportFixtureOrigin + '/story')).status, 400);
  assert.equal((await runImport(anotherUser, referenceImportFixtureOrigin)).status, 403);
  assert.equal((await call(privateWorkspace, '/demo/capture', { method: 'POST', auth: authorized, body: {} })).status, 404);
  assert.equal((await call(privateWorkspace, '/demo/assistant', { method: 'POST', auth: authorized, body: {} })).status, 405);
  assert.deepEqual(workerVisits, []);
  const imported = await runImport(authorized, referenceImportFixtureOrigin);
  assert.equal(imported.status, 200);
  const stream = imported.text.trim().split('\n').map(line => JSON.parse(line));
  assert(stream.some(event => event.type === 'progress' && event.stage === 'capture'));
  const { review } = stream.at(-1);
  assert.equal(review.pages.length, 25);
  assert.equal(review.evidenceSummary.mediaRecovered, 10);
  assert.equal(review.evidenceSummary.responsiveSourcePages, 3);
  assert.equal(review.layoutReason, 'unavailable');
  assert.equal(workerVisits.length, 1);
  assert.equal(renders.length, 6);
  assert(renders.every(html => html.includes("default-src 'none'") && html.includes('@media')));
});
