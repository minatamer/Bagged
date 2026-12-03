import { WorkspaceArchiveLimit } from './workspace.mjs';

export const workspaceStorageName = globalThis.document?.body?.dataset.referenceFixtureCopy === 'yes'
  ? 'bagged-workspace-reference-fixture' : 'bagged-workspace';
const MAX_ARCHIVE_SIZE = 50 * 1024 * 1024;
const MAX_COPY_STORAGE = 100 * 1024 * 1024;
const MAX_UNDO_VERSIONS = 4;
export const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;
export const CONTENT_ARCHIVE_FORMAT = 'content-v1';
const validRelease = release => typeof release === 'string' && /^[a-f0-9]{16}$/.test(release);
const validStarter = starter => starter === 'bakery' || starter === 'scratch';
const validChangeId = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export class InvalidSavedCopy extends Error {
  constructor(revision) {
    super('The saved copy could not be read.');
    this.revision = revision;
  }
}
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
    const request = indexedDB.open(workspaceStorageName, 1);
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

function boundedHistory(entries, archive) {
  const history = [];
  let bytes = archive.size;
  for (const entry of entries) {
    if (!entry || !hasArchive(entry) || !validChangeId(entry.changeId)) continue;
    bytes += entry.archive.size;
    if (bytes > MAX_COPY_STORAGE || history.length === MAX_UNDO_VERSIONS) break;
    history.push({
      release: entry.release, changeId: entry.changeId, archive: entry.archive, format: entry.format,
      undoState: entry.undoState, explicit: entry.explicit,
    });
  }
  return history;
}

const historyOf = record => boundedHistory(Array.isArray(record.history) ? record.history : [], record.archive);

function automaticDraftChange(checkpoint, earlier) {
  const pending = checkpoint?.undoState;
  const baseline = earlier?.undoState;
  if (!pending?.drafts || !baseline?.drafts || checkpoint.explicit || checkpoint.release !== earlier.release ||
      !pending.base || pending.base !== baseline.base) return null;
  const changed = Object.entries(pending.drafts).filter(([id, draft]) => draft.revision !== baseline.drafts[id]?.revision);
  if (changed.length !== 1 || Object.keys(baseline.drafts).some(id => !Object.hasOwn(pending.drafts, id))) return null;
  return changed[0];
}

function addUndoCheckpoint(history, previous, current) {
  const pending = previous.release === current.release && automaticDraftChange(previous, history[0]);
  if (!pending) {
    history.unshift(previous);
    return;
  }
  const [id, draft] = pending;
  const next = automaticDraftChange(current, previous);
  const beforePublish = previous.undoState.documents?.[draft.parent];
  const afterPublish = current.undoState?.documents?.[draft.parent];
  // Elementor may finish the same document before its next native autosave.
  const published = current.undoState?.drafts && !Object.hasOwn(current.undoState.drafts, id) &&
    validChangeId(draft.content) && validChangeId(beforePublish) && validChangeId(afterPublish) && beforePublish !== afterPublish;
  if (next?.[0] !== id && !published) {
    history.unshift(previous);
    return;
  }
  // Keep the latest native draft recoverable and bound the automatic series to one Undo step.
  while (history[0]?.release === current.release && automaticDraftChange(history[0], history[1])?.[0] === id) {
    history.shift();
  }
}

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
    throw new InvalidSavedCopy(copyRevision(record));
  }
  return record && { ...record, history: historyOf(record) };
}

export async function readCopyRevision(signal) {
  let revision = null;
  await withStore('readwrite', store => readLatest(store, saved => {
    if (isExpired(saved, Date.now())) store.delete('latest');
    else revision = copyRevision(saved);
  }), signal);
  return revision;
}

async function writeCopy(signal, expectedRevision, makeRecord) {
  let record;
  let previousRevision = null;
  let expired = false;
  try {
    await withStore('readwrite', store => readLatest(store, saved => {
      const now = Date.now();
      if (isExpired(saved, now)) store.delete('latest');
      else previousRevision = copyRevision(saved);
      if (previousRevision !== expectedRevision) return;
      record = makeRecord(previousRevision === null ? null : saved);
      if (!record) return;
      expired = now >= record.expiresAt;
      if (expired) return;
      const write = store.put(record, 'latest');
      write.onsuccess = () => {
        expired = Date.now() >= record.expiresAt;
        if (expired) store.transaction.abort();
      };
    }), signal);
  } catch (error) {
    if (expired) throw new ExpiredSavedCopy();
    throw error;
  }
  if (expired) throw new ExpiredSavedCopy();
  if (!record) throw new SavedCopyConflict(previousRevision);
  return record;
}

export async function saveCopy(release, bytes, signal, starter, expectedRevision, createdAt, changeId, format,
  retainPrevious = true, { undoState, explicit = false } = {}) {
  if (!validRelease(release) || !validStarter(starter) || !bytes.byteLength) {
    throw new Error('The workspace checkpoint metadata is invalid.');
  }
  if (bytes.byteLength > MAX_ARCHIVE_SIZE) throw new WorkspaceArchiveLimit();
  const expiresAt = expiryFor(createdAt);
  if (expiresAt === null) throw new RangeError('The workspace deadline is unavailable.');
  const archive = new Blob([bytes], { type: 'application/zip' });
  return writeCopy(signal, expectedRevision, previous => {
    let history = [];
    if (previous && hasArchive(previous) && previous.createdAt === createdAt && (previous.starter || 'bakery') === starter) {
      history = historyOf(previous);
      if (retainPrevious && validChangeId(previous.changeId) && changeId !== previous.changeId) {
        addUndoCheckpoint(history, previous, { release, undoState, explicit });
      }
      if (changeId === previous.changeId) explicit ||= previous.explicit;
    }
    return {
      release, archive, starter, revision: crypto.randomUUID(), createdAt, expiresAt, changeId, format,
      history: boundedHistory(history, archive), undoState, explicit,
    };
  });
}

export function restorePreviousCopy(expectedRevision, signal) {
  return writeCopy(signal, expectedRevision, current => {
    if (!current || !hasArchive(current) || !hasDeadline(current)) return null;
    const [previous, ...history] = historyOf(current);
    if (!previous) return null;
    return {
      ...current, ...previous, revision: crypto.randomUUID(),
      history: boundedHistory(history, previous.archive),
    };
  });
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
