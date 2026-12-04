import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';

export class CaptureError extends Error {}

const nonPublic = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) nonPublic.addSubnet(network, prefix);
for (const [network, prefix] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) {
  nonPublic.addSubnet(network, prefix, 'ipv6');
}
const globallyRoutedV6 = new BlockList();
globallyRoutedV6.addSubnet('2000::', 3, 'ipv6');

export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !nonPublic.check(address);
  return family === 6 && globallyRoutedV6.check(address, 'ipv6') && !nonPublic.check(address, 'ipv6');
}

export function normalizePublicUrl(input, base) {
  if (typeof input !== 'string' || input.length > 600 || /[\u0000-\u0020\\]/.test(input)) throw new CaptureError('url');
  let url;
  try { url = new URL(input, base); } catch { throw new CaptureError('url'); }
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion|home|lan)$/.test(host) ||
      isIP(host) || (base && url.origin !== new URL(base).origin)) throw new CaptureError('url');
  url.hash = '';
  return url;
}

function abortable(promise, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

async function securePeer(host, signal, resolve, triedPeers) {
  signal.throwIfAborted();
  let peers;
  try {
    peers = await abortable(resolve(host, { all: true }), signal);
  } catch {
    signal.throwIfAborted();
    throw new CaptureError('network');
  }
  if (!peers.length || peers.length > 32 || peers.some(peer =>
    isIP(peer.address) !== peer.family || !isPublicAddress(peer.address))) throw new CaptureError('destination');
  const preferred = peers.find(peer => peer.family === 4) || peers[0];
  if (!triedPeers) return preferred;
  const untried = peers.filter(peer => !triedPeers.has(peer.address));
  const peer = untried.find(peer => peer.family === 4) || untried[0] || preferred;
  triedPeers.add(peer.address);
  return peer;
}

function getPinned(url, peer, signal, accept) {
  return new Promise((resolve, reject) => {
    const req = request(url, {
      family: peer.family, servername: url.hostname, rejectUnauthorized: true, agent: false, signal,
      headers: { Accept: accept, 'Accept-Encoding': 'identity', 'User-Agent': 'Bagged public restaurant import' },
      lookup: (_hostname, options, done) => options.all ? done(null, [peer]) : done(null, peer.address, peer.family),
    }, resolve);
    req.once('error', reject);
    req.once('socket', socket => socket.once('secureConnect', () => {
      const type = peer.family === 6 ? 'ipv6' : 'ipv4';
      const expected = new BlockList();
      expected.addAddress(peer.address, type);
      if (!socket.remoteAddress || !expected.check(socket.remoteAddress, type)) req.destroy(new CaptureError('destination'));
    }));
    req.end();
  });
}

export async function fetchPublicDocument(input, { signal, accept = 'text/html', max = 400_000,
  resolve = lookup, get = getPinned, base, allowUrl, timeoutMs = 6500, triedPeers } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const budget = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let url = normalizePublicUrl(input, base);
  const original = url;
  for (let redirects = 0; redirects <= 2; redirects++) {
    if (allowUrl && allowUrl(new URL(url)) !== true) throw new CaptureError('destination');
    const peer = await securePeer(url.hostname, budget, resolve, triedPeers);
    budget.throwIfAborted();
    const response = await get(url, peer, budget, accept);
    const { statusCode, headers } = response;
    if ([301, 302, 303, 307, 308].includes(statusCode)) {
      response.destroy();
      if (!headers.location || redirects === 2) throw new CaptureError('redirect');
      url = normalizePublicUrl(headers.location, url);
      if (url.origin !== original.origin) throw new CaptureError('redirect');
      continue;
    }
    const type = headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
    if (statusCode !== 200 || !accept.split(',').includes(type) ||
        (headers['content-encoding'] && headers['content-encoding'] !== 'identity')) {
      response.destroy();
      const error = new CaptureError(statusCode === 200 ? 'format' : 'network');
      error.statusCode = statusCode;
      throw error;
    }
    if (Number(headers['content-length']) > max) {
      response.destroy();
      throw new CaptureError('size');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response) {
      size += chunk.length;
      if (size > max) {
        response.destroy();
        throw new CaptureError('size');
      }
      chunks.push(chunk);
    }
    return { url, type, bytes: Buffer.concat(chunks, size) };
  }
  throw new CaptureError('redirect');
}
