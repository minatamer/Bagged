const mebibyte = 1024 * 1024;
const downloadLimits = new Map([
  ['food-site.zip', 4 * mebibyte],
  ['food-site-core.zip', mebibyte],
  ['bakery-fixtures.zip', 12 * mebibyte],
  ['elementor.zip', 32 * mebibyte],
  ['restore-runtime.zip', 32 * mebibyte],
]);
const blueprintPath = /^(\/demo\/releases\/[a-f0-9]{16}\/)(?:scratch-)?blueprint\.json$/;

async function readZip(url, name, signal, fetchResource) {
  const response = await fetchResource(url, { signal, mode: 'same-origin', credentials: 'same-origin', redirect: 'error' });
  const limit = downloadLimits.get(name);
  const unusable = () => new Error(`Could not load the private workspace archive ${name}.`);
  if (response.status !== 200 || !/^application\/zip(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '') ||
    Number(response.headers.get('content-length')) > limit || !response.body) {
    await response.body?.cancel().catch(() => {});
    throw unusable();
  }

  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw unusable();
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }

  const data = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (![0x50, 0x4b, 0x03, 0x04].every((value, index) => data[index] === value)) throw unusable();
  return data;
}

/** Load candidate archives in Bagged's authenticated context before handing the Blueprint to Playground. */
export async function materializeHostedBlueprintResources(blueprint, { blueprintUrl, signal, fetchResource = fetch, onProgress }) {
  const location = new URL(blueprintUrl);
  const prefix = blueprintPath.exec(location.pathname)?.[1];
  if (!prefix || location.protocol !== 'https:' || location.username || location.password || location.search || location.hash) {
    throw new Error('The private workspace Blueprint must identify a hosted release.');
  }

  const archives = new Map();
  function prepare(value) {
    if (Array.isArray(value)) return value.map(prepare);
    if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return value;
    if (value.resource !== 'url') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, prepare(item)]));

    const url = typeof value.url === 'string' ? URL.parse(value.url, location) : null;
    const name = url?.pathname.slice(prefix.length);
    if (!url || url.origin !== location.origin || url.username || url.password || url.search || url.hash ||
      url.pathname !== prefix + name || !downloadLimits.has(name)) {
      throw new Error('A private workspace archive is outside the pinned release.');
    }
    const literal = { resource: 'literal', name };
    const references = archives.get(name) ?? [];
    if (!references.length) archives.set(name, references);
    references.push(literal);
    return literal;
  }

  const prepared = prepare(blueprint);
  const timeout = AbortSignal.timeout(65_000);
  const loading = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let completed = 0;
  loading.throwIfAborted();
  for (const [name, references] of archives) {
    const data = await readZip(new URL(prefix + name, location), name, loading, fetchResource);
    loading.throwIfAborted();
    for (const reference of references) reference.contents = data;
    onProgress?.({ completed: ++completed, total: archives.size });
  }
  return prepared;
}
