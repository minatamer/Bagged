const databaseName = 'bagged-workspace';
const MAX_ARCHIVE_SIZE = 50 * 1024 * 1024;
export const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;
const validRelease = release => typeof release === 'string' && /^[a-f0-9]{16}$/.test(release);
const validStarter = starter => starter === 'bakery' || starter === 'scratch';
export class InvalidSavedCopy extends Error {}
export class ExpiredSavedCopy extends Error {
  constructor() {
    super('This workspace expired. Start a fresh copy to keep editing.');
  }
}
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

function readLatest(store, onRead) {
  const request = store.get('latest');
  request.onsuccess = () => onRead(request.result ?? null);
  return request;
}

function expiryFor(createdAt) {
  if (!Number.isSafeInteger(createdAt) || createdAt < 0 || createdAt > Number.MAX_SAFE_INTEGER - SESSION_LIFETIME_MS) {
    return null;
  }
  return createdAt + SESSION_LIFETIME_MS;
}

const hasDeadline = record => expiryFor(record.createdAt) === record.expiresAt && record.expiresAt !== null;
const isExpired = (record, now) => record && hasDeadline(record) && now >= record.expiresAt;
const hasArchive = record => validRelease(record.release) &&
  (record.starter === undefined || validStarter(record.starter)) &&
  record.archive instanceof Blob && record.archive.size > 0 && record.archive.size <= MAX_ARCHIVE_SIZE;

export async function loadCopy() {
  let record = null;
  await withStore('readwrite', store => readLatest(store, saved => {
    if (!saved) return;
    const now = Date.now();
    if (isExpired(saved, now)) {
      store.delete('latest');
      return;
    }
    record = saved;
    if (saved.createdAt === undefined && saved.expiresAt === undefined && hasArchive(saved)) {
      // Persist legacy adoption before returning so another tab or refresh cannot restart the clock.
      record = { ...saved, createdAt: now, expiresAt: expiryFor(now) };
      store.put(record, 'latest');
    }
  }));
  if (record && (!hasArchive(record) || !hasDeadline(record))) {
    throw new InvalidSavedCopy('The saved copy could not be read.');
  }
  return record;
}

export async function readCopyRevision(signal) {
  let revision = null;
  await withStore('readwrite', store => readLatest(store, saved => {
    if (isExpired(saved, Date.now())) store.delete('latest');
    else revision = copyRevision(saved);
  }), signal);
  return revision;
}

export async function saveCopy(release, bytes, signal, starter, expectedRevision, createdAt) {
  if (!validRelease(release) || !validStarter(starter) || !bytes.byteLength || bytes.byteLength > MAX_ARCHIVE_SIZE) {
    throw new RangeError('This copy is too large to save. Remove unused photos in Media and try again.');
  }
  const expiresAt = expiryFor(createdAt);
  if (expiresAt === null) throw new RangeError('The workspace deadline is unavailable.');
  const archive = new Blob([bytes], { type: 'application/zip' });
  const record = { release, archive, starter, revision: crypto.randomUUID(), createdAt, expiresAt };
  let previousRevision = null;
  let expired = false;
  try {
    await withStore('readwrite', store => readLatest(store, saved => {
      const now = Date.now();
      if (isExpired(saved, now)) store.delete('latest');
      else previousRevision = copyRevision(saved);
      if (previousRevision !== expectedRevision) return;
      expired = now >= expiresAt;
      if (expired) return;
      const write = store.put(record, 'latest');
      write.onsuccess = () => {
        expired = Date.now() >= expiresAt;
        if (expired) store.transaction.abort();
      };
    }), signal);
  } catch (error) {
    if (expired) throw new ExpiredSavedCopy();
    throw error;
  }
  if (previousRevision !== expectedRevision) throw new SavedCopyConflict(previousRevision);
  if (expired) throw new ExpiredSavedCopy();
  return record;
}

export async function clearCopy(expectedRevision) {
  if (expectedRevision === undefined) {
    await withStore('readwrite', store => store.delete('latest'));
    return true;
  }
  let cleared = false;
  await withStore('readwrite', store => readLatest(store, saved => {
    if (saved && copyRevision(saved) === expectedRevision) {
      store.delete('latest');
      cleared = true;
    }
  }));
  return cleared;
}
