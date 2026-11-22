const databaseName = 'bagged-workspace';
const MAX_ARCHIVE_SIZE = 50 * 1024 * 1024;
const validRelease = release => typeof release === 'string' && /^[a-f0-9]{16}$/.test(release);
const validStarter = starter => starter === 'bakery' || starter === 'scratch';
export class InvalidSavedCopy extends Error {}
export class SavedCopyConflict extends Error {
  constructor(revision) {
    super('The saved copy changed.');
    this.revision = revision;
  }
}

export function copyRevision(record) {
  if (record == null) return null;
  return typeof record.revision === 'string' ? record.revision : 'legacy';
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    const deadline = setTimeout(() => fail(), 3000);
    let expired = false;
    function fail() {
      expired = true;
      clearTimeout(deadline);
      reject(new Error('Browser storage was unavailable.'));
    }
    request.onupgradeneeded = () => request.result.createObjectStore('copies');
    request.onerror = fail;
    request.onblocked = fail;
    request.onsuccess = () => {
      clearTimeout(deadline);
      if (expired) request.result.close();
      else resolve(request.result);
    };
  });
}

async function withStore(mode, operation, signal) {
  const db = await openDatabase();
  try {
    signal?.throwIfAborted();
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('copies', mode);
      const request = operation(transaction.objectStore('copies'));
      const abort = () => {
        try { transaction.abort(); } catch { /* A finished transaction will report its result. */ }
      };
      const timer = setTimeout(abort, 6500);
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
      };
      signal?.addEventListener('abort', abort, { once: true });
      transaction.oncomplete = () => { cleanup(); resolve(request.result); };
      transaction.onabort = () => {
        cleanup();
        reject(transaction.error || new Error('Browser storage stopped.'));
      };
    });
  } finally {
    db.close();
  }
}

export async function loadCopy() {
  const record = await withStore('readonly', store => store.get('latest'));
  if (!record) return null;
  if (!validRelease(record.release) || (record.starter !== undefined && !validStarter(record.starter)) || !(record.archive instanceof Blob) ||
      !record.archive.size || record.archive.size > MAX_ARCHIVE_SIZE) {
    throw new InvalidSavedCopy('The saved copy could not be read.');
  }
  return record;
}

export async function readCopyRevision(signal) {
  return copyRevision(await withStore('readonly', store => store.get('latest'), signal));
}

export async function saveCopy(release, bytes, signal, starter, expectedRevision) {
  if (!validRelease(release) || !validStarter(starter) || !bytes.byteLength || bytes.byteLength > MAX_ARCHIVE_SIZE) {
    throw new RangeError('This copy is too large to save. Remove unused photos in Media and try again.');
  }
  const archive = new Blob([bytes], { type: 'application/zip' });
  const record = { release, archive, starter, revision: crypto.randomUUID() };
  const previous = await withStore('readwrite', store => {
    const read = store.get('latest');
    read.onsuccess = () => {
      const revision = copyRevision(read.result);
      if (revision === null || revision === expectedRevision) store.put(record, 'latest');
    };
    return read;
  }, signal);
  const previousRevision = copyRevision(previous);
  if (previousRevision !== null && previousRevision !== expectedRevision) {
    throw new SavedCopyConflict(previousRevision);
  }
  return record;
}

export async function clearCopy() {
  await withStore('readwrite', store => store.delete('latest'));
}
