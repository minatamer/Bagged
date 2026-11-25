import { clearCopy, CONTENT_ARCHIVE_FORMAT, copyRevision, loadCopy, restorePreviousCopy, saveCopy, SavedCopyConflict } from './storage.mjs';

const status = document.querySelector('#status');
const list = document.querySelector('#results');
const buttons = [...document.querySelectorAll('[data-starter]')];

function check(condition, detail) {
  if (!condition) throw new Error(detail);
}

async function get(url, body) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Test artifact unavailable: ${url}`);
  return response[body]();
}

async function digest(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
}

async function verifyBakerySizedHistory(release, signal) {
  const createdAt = Date.now();
  const bytes = new Uint8Array(18 * 1024 * 1024);
  let revision = null;
  for (let version = 1; version <= 3; version++) {
    bytes[0] = version;
    const changeId = String(version).repeat(64);
    const saved = await saveCopy(release, bytes, signal, 'bakery', revision, createdAt, changeId, CONTENT_ARCHIVE_FORMAT);
    revision = copyRevision(saved);
  }
  const reopened = await loadCopy();
  check(reopened.history.length === 2, 'A Bakery-sized native autosave displaced the pre-edit checkpoint.');
  for (const value of [2, 1]) {
    const undone = await restorePreviousCopy(revision, signal);
    const restored = await loadCopy();
    const marker = new Uint8Array(await restored.archive.slice(0, 1).arrayBuffer())[0];
    check(marker === value && restored.changeId === String(value).repeat(64), 'Undo restored the wrong Bakery-sized archive.');
    check(restored.createdAt === createdAt, 'Bakery history changed the session deadline.');
    revision = copyRevision(undone);
  }
  await clearCopy(revision);
  const item = document.createElement('li');
  item.textContent = 'Three Bakery-sized archives reopened and retained both Undo steps';
  list.append(item);
}

async function verifyElementorPromotion(release, signal) {
  const hash = letter => letter.repeat(64);
  const nativeDraft = { parent: '7', content: hash('b'), revision: hash('d') };
  const unrelated = { parent: '9', content: hash('c'), revision: hash('e') };
  const baseline = { base: hash('1'), documents: { 7: hash('a') }, drafts: { 36: unrelated } };
  const draft = { ...baseline, drafts: { ...baseline.drafts, 34: nativeDraft } };
  const published = { base: hash('2'), documents: { 7: hash('b') }, drafts: baseline.drafts };
  const writer = createdAt => (marker, previous, undoState, explicit = false) => saveCopy(release, Uint8Array.of(marker),
    signal, 'bakery', copyRevision(previous), createdAt, hash(String(marker)), CONTENT_ARCHIVE_FORMAT, true,
    { undoState, explicit });
  const cases = [
    ['Promoted autosave', draft, published, false, 1],
    ['Explicit Bagged save', draft, published, true, 2],
    ['Autosave with another change', { ...draft, base: hash('3') }, published, false, 2],
    ['Autosave with a second new draft', { ...draft, drafts: { ...draft.drafts, 38: unrelated } }, published, false, 2],
    ['Publish finishes editing the same document after its last autosave', draft, { ...published, documents: { 7: hash('f') } }, false, 1],
    ['Publish a different document and retain the open draft', draft, { ...draft, documents: { ...baseline.documents, 9: hash('f') } }, false, 2],
    ['Remove the draft without publishing its document', draft, baseline, false, 2],
    ['Remove the draft during an unrelated publish', draft, { ...baseline, documents: { ...baseline.documents, 9: hash('f') } }, false, 2],
    ['Legacy archive', undefined, published, false, 2],
  ];
  for (const [name, middle, last, explicit, expected] of cases) {
    const createdAt = Date.now();
    const write = writer(createdAt);
    const original = await write(1, null, baseline);
    let pending = await write(2, original, middle);
    if (explicit) pending = await write(2, pending, middle, true);
    const reopened = await loadCopy();
    check(reopened.changeId === pending.changeId, `${name}: lost recoverable autosave before Publish.`);
    const committed = await write(3, reopened, last);
    const undone = await restorePreviousCopy(copyRevision(committed), signal);
    const restored = await loadCopy();
    check(restored.changeId === hash(String(expected)), `${name}: restored the wrong checkpoint.`);
    check(new Uint8Array(await restored.archive.arrayBuffer())[0] === expected, `${name}: restored the wrong archive.`);
    check(restored.undoState?.drafts?.['36']?.revision === unrelated.revision || !middle,
      `${name}: lost an independent draft.`);
    check(restored.createdAt === createdAt, `${name}: Undo changed the session start.`);
    await clearCopy(copyRevision(undone));
  }
  for (const boundary of ['automatic', 'explicit', 'independent']) {
    const write = writer(Date.now());
    let pending = await write(1, null, baseline);
    for (let marker = 2; marker <= 8; marker++) {
      const state = {
        ...draft,
        base: boundary === 'independent' && marker >= 4 ? hash('3') : baseline.base,
        drafts: { ...draft.drafts, 34: { ...nativeDraft, revision: hash(String(marker)),
          content: marker === 8 ? nativeDraft.content : hash(String(marker)) } },
      };
      pending = await write(marker, pending, state, boundary === 'explicit' && marker === 4);
    }
    const reopened = await loadCopy();
    check(reopened.changeId === pending.changeId, `${boundary}: failed to reopen the latest native draft.`);
    const expected = boundary === 'automatic' ? 1 : 4;
    check(reopened.history[0]?.changeId === hash(String(expected)), `${boundary}: lost the start of the draft series.`);
    const saved = await write(9, reopened, published);
    const undone = await restorePreviousCopy(copyRevision(saved), signal);
    const restored = await loadCopy();
    const bytes = new Uint8Array(await restored.archive.arrayBuffer());
    check(bytes[0] === expected, `${boundary}: Undo restored the wrong archive in the draft series.`);
    check(restored.undoState?.drafts?.['36']?.revision === unrelated.revision, `${boundary}: lost an unrelated draft.`);
    await clearCopy(copyRevision(undone));
  }
  const item = document.createElement('li');
  item.textContent = 'Elementor Publish groups matching autosave series and preserves independent and explicit checkpoints';
  list.append(item);
}

async function verify(starter) {
  const root = `/checkpoints/${starter}/`;
  const { release, history } = await get(`${root}index.json`, 'json');
  check(history.length > 1, 'The test needs a baseline and at least one edit.');
  const createdAt = Date.now();
  const signal = AbortSignal.timeout(180_000);
  await clearCopy();
  const baseline = history[0];
  const firstBytes = await get(root + baseline.file, 'arrayBuffer');
  const write = (record, bytes, revision) => saveCopy(release, bytes, signal, starter, revision, createdAt, record.changeId, CONTENT_ARCHIVE_FORMAT);
  let previous = await write(baseline, firstBytes, null);
  let previousHash = await digest(firstBytes);
  for (const edit of history.slice(1)) {
    status.textContent = `Checking ${edit.key}…`;
    const bytes = await get(root + edit.file, 'arrayBuffer');
    const saved = await write(edit, bytes, copyRevision(previous));
    const opened = await loadCopy();
    const currentHash = await digest(bytes);
    check(opened?.changeId === edit.changeId && await digest(await opened.archive.arrayBuffer()) === currentHash,
      `Reload lost the ${edit.key} change or archive.`);
    try {
      await restorePreviousCopy(copyRevision(previous), signal);
      throw new Error('A stale browser tab was allowed to undo the current edit.');
    } catch (error) {
      if (!(error instanceof SavedCopyConflict)) throw error;
    }
    const undone = await restorePreviousCopy(copyRevision(saved), signal);
    const restored = await loadCopy();
    check(restored?.changeId === previous.changeId && await digest(await restored.archive.arrayBuffer()) === previousHash,
      `Undo restored the wrong version before ${edit.key}.`);
    check(restored.createdAt === createdAt && restored.expiresAt === saved.expiresAt, 'Undo changed the session deadline.');
    previous = await write(edit, bytes, copyRevision(undone));
    previousHash = currentHash;
    const item = document.createElement('li');
    item.textContent = `${edit.key}: checkpoint reopened and Undo restored the previous archive`;
    list.append(item);
  }
  await clearCopy(copyRevision(previous));
  if (starter === 'bakery') {
    await verifyBakerySizedHistory(release, signal);
    await verifyElementorPromotion(release, signal);
  }
  status.textContent = `${starter}: ${history.length - 1} checkpoint and Undo cases passed.`;
}

for (const button of buttons) button.addEventListener('click', async () => {
  for (const option of buttons) option.disabled = true;
  list.replaceChildren();
  status.textContent = 'Opening browser test storage…';
  try {
    await verify(button.dataset.starter);
  } catch (error) {
    status.textContent = `Failed: ${error.message}`;
  } finally {
    for (const option of buttons) option.disabled = false;
  }
});
