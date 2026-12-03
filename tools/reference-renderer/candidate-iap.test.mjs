import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { createCandidateIapVerifier } from './candidate-iap.mjs';

const assertionHeader = 'x-goog-iap-jwt-assertion';
const issuer = 'https://cloud.google.com/iap';
const endpoint = 'https://www.gstatic.com/iap/verify/public_key-jwk';
const audience = '/projects/123456789012/locations/europe-west1/services/private-reference-candidate';
const subject = 'accounts.google.com:123456789012345678901';
const time = 1_800_000_000_000;

function fixtureKey(kid) {
  const pair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { jwk: { ...pair.publicKey.export({ format: 'jwk' }), kid, use: 'sig', alg: 'ES256' }, privateKey: pair.privateKey };
}

const first = fixtureKey('fixture-key-1');
const second = fixtureKey('fixture-key-2');

function jwt({ key = first, header = {}, claims = {} } = {}) {
  const encode = object => Buffer.from(JSON.stringify(object)).toString('base64url');
  const metadata = encode({ alg: 'ES256', typ: 'JWT', kid: key.jwk.kid, ...header });
  const payload = encode({ iss: issuer, aud: audience, sub: subject, email: 'fixture@example.invalid',
    iat: time / 1_000, exp: time / 1_000 + 600, ...claims });
  const input = Buffer.from(`${metadata}.${payload}`, 'ascii');
  const signature = sign('sha256', input, { key: key.privateKey, dsaEncoding: 'ieee-p1363' });
  return `${input.toString('ascii')}.${signature.toString('base64url')}`;
}

function jwks(jwkList, cacheControl = 'max-age=300') {
  return Response.json({ keys: jwkList }, { headers: { 'cache-control': cacheControl } });
}

test('uses the fixed Google endpoint and returns only the verified subject', async () => {
  let fetches = 0;
  const authenticate = createCandidateIapVerifier({ audience, now: () => time, async fetchKeys(url, options) {
    fetches++;
    assert.equal(url, endpoint);
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(options.headers, { accept: 'application/json' });
    assert.equal(options.signal.aborted, false);
    return jwks([first.jwk]);
  } });
  const token = jwt();
  assert.deepEqual(await authenticate(new Headers({ [assertionHeader]: token,
    'x-goog-authenticated-user-email': 'unsigned@example.invalid' })), { subject });
  assert.deepEqual(await authenticate({ [assertionHeader]: token }), { subject });
  assert.equal(fetches, 1);
});

test('rejects unsigned headers, invalid direct Cloud Run audiences and malformed claims before fetching keys', async () => {
  for (const bad of ['', 'https://private.run.app', '/projects/123/global/backendServices/456',
    audience + '?extra=1', audience.replace('123456789012', 'kindred')]) {
    assert.throws(() => createCandidateIapVerifier({ audience: bad }), /exact Cloud Run IAP audience/);
  }
  let fetches = 0;
  const authenticate = createCandidateIapVerifier({ audience, now: () => time, async fetchKeys() {
    fetches++;
    return jwks([first.jwk]);
  } });
  const malformed = [
    jwt({ header: { alg: 'none' } }),
    jwt({ header: { kid: '/private/keys' } }),
    jwt({ header: { jku: 'https://untrusted.example.invalid/jwk' } }),
    jwt({ claims: { iss: 'https://accounts.google.com' } }),
    jwt({ claims: { aud: '/projects/9/locations/europe-west1/services/private-reference-candidate' } }),
    jwt({ claims: { aud: [audience] } }),
    jwt({ claims: { sub: null } }),
    jwt({ claims: { sub: 'two subjects' } }),
    jwt({ claims: { iat: time / 1_000 + 31 } }),
    jwt({ claims: { iat: time / 1_000 - 630, exp: time / 1_000 - 30 } }),
    jwt({ claims: { exp: time / 1_000 + 661 } }),
    jwt({ claims: { exp: String(time / 1_000 + 600) } }),
    jwt({ claims: { nbf: time / 1_000 + 31 } }),
    jwt() + ', ' + jwt(),
    jwt() + '=',
    'a'.repeat(8_193),
  ];
  assert.equal(await authenticate({ 'x-goog-authenticated-user-id': subject }), null);
  assert.equal(await authenticate({ [assertionHeader]: [jwt()] }), null);
  for (const invalid of malformed) assert.equal(await authenticate({ [assertionHeader]: invalid }), null);
  assert.equal(fetches, 0);
});

test('cannot authenticate a correctly shaped token signed with the wrong key', async () => {
  const authenticate = createCandidateIapVerifier({ audience, now: () => time, fetchKeys: async () => jwks([first.jwk]) });
  const unknown = jwt({ key: second, header: { kid: first.jwk.kid } });
  assert.equal(await authenticate({ [assertionHeader]: unknown }), null);
  assert.deepEqual(await authenticate({ [assertionHeader]: jwt() }), { subject });
});

test('deduplicates refreshing keys, handles an unknown rotated key and denies expired keys on outage', async () => {
  let now = time;
  const initial = Promise.withResolvers();
  let fetches = 0;
  const authenticate = createCandidateIapVerifier({ audience, now: () => now, async fetchKeys() {
    fetches++;
    if (fetches === 1) return initial.promise;
    if (fetches === 2) return jwks([second.jwk], 'public, max-age=30');
    throw new Error('fixture failure');
  } });
  const firstHeaders = { [assertionHeader]: jwt() };
  const attempts = Array.from({ length: 12 }, () => authenticate(firstHeaders));
  assert.equal(fetches, 1);
  initial.resolve(jwks([first.jwk]));
  assert.deepEqual(await Promise.all(attempts), Array.from({ length: 12 }, () => ({ subject })));

  const secondHeaders = { [assertionHeader]: jwt({ key: second }) };
  assert.equal(await authenticate(secondHeaders), null);
  assert.equal(fetches, 1);
  now += 11_000;
  assert.deepEqual(await authenticate(secondHeaders), { subject });
  assert.equal(await authenticate(firstHeaders), null);
  assert.equal(fetches, 2);
  now += 31_000;
  assert.equal(await authenticate(secondHeaders), null);
  assert.equal(await authenticate(secondHeaders), null);
  assert.equal(fetches, 3);
});

test('rejects redirects, oversized key responses and malformed key sets without disclosing failure detail', async () => {
  const responses = [
    () => Response.redirect('https://untrusted.example.invalid/keys'),
    () => Response.json({ keys: [first.jwk] }, { headers: { 'content-length': '32769' } }),
    () => Response.json({ keys: [first.jwk], extra: 'x'.repeat(33_000) }),
    () => jwks([first.jwk, first.jwk]),
    () => jwks([{ ...first.jwk, x: 'A'.repeat(43), y: 'A'.repeat(43) }]),
    () => jwks([{ ...first.jwk, alg: 'RS256' }]),
    () => new Response('error', { status: 503 }),
  ];
  for (const fetchKeys of responses) {
    const authenticate = createCandidateIapVerifier({ audience, now: () => time, fetchKeys });
    assert.equal(await authenticate({ [assertionHeader]: jwt() }), null);
  }
});

test('rechecks assertion expiry after resolving keys', async () => {
  let now = time;
  const authenticate = createCandidateIapVerifier({ audience, now: () => now, async fetchKeys() {
    now += 631_000;
    return jwks([first.jwk]);
  } });
  assert.equal(await authenticate({ [assertionHeader]: jwt() }), null);
});
