import { createPublicKey, verify } from 'node:crypto';

const assertionHeader = 'x-goog-iap-jwt-assertion';
const keyEndpoint = 'https://www.gstatic.com/iap/verify/public_key-jwk';
const issuer = 'https://cloud.google.com/iap';
const serviceAudience = /^\/projects\/[1-9]\d{0,19}\/locations\/[a-z][a-z0-9-]{0,62}\/services\/[a-z][a-z0-9-]{0,62}$/;
const keyId = /^[A-Za-z0-9_-]{1,128}$/;
const tokenPart = /^[A-Za-z0-9_-]+$/;
const maxTokenLength = 8_192;
const maxKeySetBytes = 32_768;
const clockSkew = 30;
const maxTokenLifetime = 10 * 60 + 2 * clockSkew;
const refreshCooldown = 10_000;
const keysTimeout = 4_000;
const defaultCacheSeconds = 300;
const maxCacheSeconds = 3_600;

function decodePart(part) {
  if (!tokenPart.test(part)) throw new Error('Invalid assertion encoding');
  const bytes = Buffer.from(part, 'base64url');
  if (bytes.toString('base64url') !== part) throw new Error('Invalid assertion encoding');
  return bytes;
}

function assertionParts(value) {
  if (typeof value !== 'string' || value.length > maxTokenLength) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const signature = decodePart(encodedSignature);
  if (signature.length !== 64) return null;
  const header = JSON.parse(decodePart(encodedHeader));
  const payload = JSON.parse(decodePart(encodedPayload));
  if (header?.alg !== 'ES256' || typeof header.kid !== 'string' || !keyId.test(header.kid) ||
      (header.typ !== undefined && header.typ !== 'JWT') ||
      Object.keys(header).some(name => !['alg', 'kid', 'typ'].includes(name))) return null;
  return { kid: header.kid, payload, signature, data: Buffer.from(`${encodedHeader}.${encodedPayload}`, 'ascii') };
}

function validClaims(payload, audience, time) {
  if (!Number.isFinite(time) || payload?.iss !== issuer || payload.aud !== audience ||
      typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 400 ||
      /[\x00-\x20\x7f]/.test(payload.sub)) return false;
  const { iat, exp, nbf } = payload;
  const current = Math.floor(time / 1_000);
  return Number.isSafeInteger(iat) && Number.isSafeInteger(exp) && iat > 0 && exp > iat &&
    exp - iat <= maxTokenLifetime && iat <= current + clockSkew && exp > current - clockSkew &&
    (nbf === undefined || Number.isSafeInteger(nbf) && nbf <= current + clockSkew && nbf <= exp);
}

async function readKeySet(response) {
  const contentType = response.headers.get('content-type') ?? '';
  if (response.status !== 200 || response.redirected || (response.url && response.url !== keyEndpoint) ||
      !/^application\/json(?:\s*;|$)/i.test(contentType) || !response.body ||
      Number(response.headers.get('content-length')) > maxKeySetBytes) {
    void response.body?.cancel().catch(() => {});
    throw new Error('Invalid IAP key response');
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxKeySetBytes) throw new Error('IAP key response exceeded its limit');
      chunks.push(value);
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const { keys } = JSON.parse(Buffer.concat(chunks, size));
  if (!Array.isArray(keys) || keys.length > 32) throw new Error('Invalid IAP key set');
  return keys;
}

function keyMap(entries) {
  const keys = new Map();
  for (const entry of entries) {
    if (entry?.kty !== 'EC' || entry.crv !== 'P-256' || typeof entry.kid !== 'string' || !keyId.test(entry.kid) ||
        (entry.alg !== undefined && entry.alg !== 'ES256') || (entry.use !== undefined && entry.use !== 'sig') ||
        typeof entry.x !== 'string' || typeof entry.y !== 'string' || entry.x.length !== 43 || entry.y.length !== 43) continue;
    if (keys.has(entry.kid)) throw new Error('Duplicate IAP key ID');
    const { kty, crv, x, y } = entry;
    if (decodePart(x).length !== 32 || decodePart(y).length !== 32) throw new Error('Invalid IAP key');
    keys.set(entry.kid, createPublicKey({ key: { kty, crv, x, y }, format: 'jwk' }));
  }
  if (!keys.size) throw new Error('No IAP signing keys');
  return keys;
}

function cacheSeconds(cacheControl) {
  if (/(?:^|,)\s*(?:no-cache|no-store)\b/i.test(cacheControl)) return 0;
  const maxAge = cacheControl.match(/(?:^|,)\s*max-age\s*=\s*(\d+)/i)?.[1];
  return maxAge === undefined ? defaultCacheSeconds : Math.min(Number(maxAge), maxCacheSeconds);
}

/** Verify direct Cloud Run IAP assertions. IAP authorizes membership; the app trusts only the signed subject. */
export function createCandidateIapVerifier({ audience, fetchKeys = globalThis.fetch, now = Date.now } = {}) {
  if (typeof audience !== 'string' || !serviceAudience.test(audience)) {
    throw new Error('Configure the exact Cloud Run IAP audience');
  }
  let cached;
  let inFlight;
  let nextRefresh = 0;

  async function signingKey(kid) {
    const time = now();
    if (cached?.expiresAt > time && cached.keys.has(kid)) return cached.keys.get(kid);
    if (!inFlight && time >= nextRefresh) {
      nextRefresh = time + refreshCooldown;
      inFlight = (async () => {
        const response = await fetchKeys(keyEndpoint, { redirect: 'error', credentials: 'omit',
          headers: { accept: 'application/json' }, signal: AbortSignal.timeout(keysTimeout) });
        const keys = keyMap(await readKeySet(response));
        const ttl = cacheSeconds(response.headers.get('cache-control') ?? '');
        cached = ttl > 0 ? { keys, expiresAt: now() + ttl * 1_000 } : undefined;
        return keys;
      })().catch(() => null).finally(() => { inFlight = undefined; });
    }
    const keys = await inFlight;
    return keys?.get(kid);
  }

  return async function verifyIapHeaders(headers) {
    try {
      const value = typeof headers?.get === 'function' ? headers.get(assertionHeader) : headers?.[assertionHeader];
      const assertion = assertionParts(value);
      if (!assertion || !validClaims(assertion.payload, audience, now())) return null;
      const key = await signingKey(assertion.kid);
      if (!key || !validClaims(assertion.payload, audience, now()) || !verify('sha256', assertion.data,
        { key, dsaEncoding: 'ieee-p1363' }, assertion.signature)) return null;
      return { subject: assertion.payload.sub };
    } catch {
      return null;
    }
  };
}
