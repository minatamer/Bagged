import assert from 'node:assert/strict';
import test from 'node:test';
import { commitReferenceCopy, isReferenceImageReady, planReferencePages, stageReferenceCopy } from '../playground/reference-replacement.mjs';
import { CONTENT_ARCHIVE_FORMAT, SavedCopyConflict } from '../playground/storage.mjs';
import { WorkspaceArchiveLimit } from '../playground/workspace.mjs';

const before = 'a'.repeat(64);
const bytes = Uint8Array.of(1, 2, 3);

function fixture({ after = before, archiveStatus = 200, checkpoint } = {}) {
  const calls = [];
  return { calls, async run({ body }) {
    const { action, target } = JSON.parse(new TextDecoder().decode(body));
    calls.push(action);
    if (action === 'checkpoint') {
      checkpoint?.();
      return { httpStatusCode: archiveStatus, exitCode: 0, headers: { 'content-type': 'application/zip' }, bytes };
    }
    assert.equal(action, 'change-id');
    return { exitCode: 0, json: { data: target?.includeUndo ? { changeId: before, undoState: { documents: {} } } : { changeId: after } } };
  } };
}

const options = (signal = new AbortController().signal) => ({ release: 'b'.repeat(16), expectedRevision: 'old-copy',
  createdAt: 1800000000000, signal, report() {}, wait: operation => operation });

test('replacement submits one complete Scratch archive with the approved revision and no old history', async () => {
  const client = fixture();
  const config = options();
  const progress = [];
  config.report = event => progress.push(event);
  const record = await commitReferenceCopy(client, config, (...args) => {
    assert.deepEqual(progress.map(event => [event.stage, Boolean(event.committing)]), [['save', false], ['save', true]]);
    assert.deepEqual(args, [config.release, bytes, config.signal, 'scratch', config.expectedRevision, config.createdAt,
      before, CONTENT_ARCHIVE_FORMAT, false, { undoState: { documents: {} }, explicit: true }]);
    return 'committed';
  });
  assert.equal(record, 'committed');
  assert.deepEqual(client.calls, ['change-id', 'checkpoint', 'change-id']);
});

test('archive failure, altered drafts and cancellation all stop before the storage write', async () => {
  const mustNotPersist = () => assert.fail('Storage was reached before the new copy was verified.');
  await assert.rejects(commitReferenceCopy(fixture({ archiveStatus: 413 }), options(), mustNotPersist), WorkspaceArchiveLimit);
  await assert.rejects(commitReferenceCopy(fixture({ after: 'c'.repeat(64) }), options(), mustNotPersist), /changed while it was being saved/);
  const abort = new AbortController();
  await assert.rejects(commitReferenceCopy(fixture({ checkpoint: () => abort.abort() }), options(abort.signal), mustNotPersist),
    { name: 'AbortError' });
  const cancelBeforeWrite = new AbortController();
  await assert.rejects(commitReferenceCopy(fixture(), { ...options(cancelBeforeWrite.signal), report(event) {
    if (event.committing) cancelBeforeWrite.abort();
  } }, mustNotPersist), { name: 'AbortError' });
});

test('a competing-tab conflict or refused storage write is surfaced without a second attempt', async () => {
  for (const error of [new SavedCopyConflict('another-copy'), new DOMException('Storage full', 'QuotaExceededError')]) {
    let writes = 0;
    await assert.rejects(commitReferenceCopy(fixture(), options(), () => { writes++; throw error; }), error);
    assert.equal(writes, 1);
  }
});

test('draft planning keeps previous pages and fills the available batch in discovered route order', () => {
  const pages = Array.from({ length: 53 }, (_, index) => ({ id: `page-${index}`, title: `Draft ${index}`, sections: [] }));
  const [first, second, third, ...later] = pages;
  const startingReview = { pages: [second, third], routes: [third, first, second, { id: 'excluded' }] };
  const previous = planReferencePages(startingReview);
  assert.deepEqual(previous, [third.id, second.id]);

  const routes = [{ id: 'excluded' }, first, ...pages.slice(3, 51), second, third, first];
  const continued = planReferencePages({ pages: [third, ...later.toReversed(), first, second], routes }, ['missing', ...previous]);
  assert.deepEqual(continued, [...previous, first.id, ...later.slice(0, 45).map(page => page.id)]);
  assert.equal(continued.length, 48);
  assert.deepEqual(planReferencePages({ pages: [first, second, third], routes: [second] }), [second.id, first.id, third.id]);
  assert.deepEqual(planReferencePages({ pages: [first, second] }, [second.id]), [second.id, first.id]);
});

test('the planned prefix fits actual staged bytes after failed uploads and avoids writing an oversized batch', async () => {
  const image = { type: 'image', mediaId: 'roast', width: 540, height: 700, alt: 'Bag of fresh coffee' };
  const text = { type: 'text', text: 'é'.repeat(595) };
  const chapters = Array.from({ length: 6 }, (_, index) => ({ id: `page-${index}`, title: `Menu chapter ${index}`,
    sections: [image, ...Array(70).fill(text)] }));
  const catalog = { id: 'catalog', title: 'Coffee catalog', sections: [{ type: 'products', items: Array.from({ length: 50 }, (_, index) => ({
    name: `Roast ${index}`, description: 'A coffee roasted in our shop. '.repeat(2) + 'Fresh.', currency: 'EGP', price: '175.00 EGP', image,
  })) }] };
  const pages = [...chapters, catalog];
  const uploaded = { id: 'roast', mime: 'image/png', data: 'AQID' };
  const unavailable = { ...uploaded, mime: 'image/gif', reason: 'Unavailable.' };
  const review = { purpose: 'migration', identity: { title: 'Coffee studio', logo: image }, pages, routes: pages,
    navigation: { header: [{ label: 'Coffee catalog', pageId: 'catalog' }] }, assets: [uploaded] };
  assert.equal(isReferenceImageReady(uploaded), true);
  assert.equal(isReferenceImageReady(unavailable), false);
  assert.equal(isReferenceImageReady(), false);
  assert.equal(planReferencePages({ ...review, assets: [unavailable] }).length, 7);
  const plan = planReferencePages(review);
  assert.deepEqual(plan, chapters.map(page => page.id));

  const signal = options().signal;
  await assert.rejects(stageReferenceCopy({}, review, pages.map(page => page.id), signal, () => {}), /WordPress import limit/);
  const files = new Map();
  let payload;
  const client = {
    async writeFile(path, body) { files.set(path, body); },
    async unlink(path) { assert.ok(files.delete(path)); },
    async run({ body }) {
      const { action, target } = JSON.parse(new TextDecoder().decode(body));
      if (action === 'change-id') return { exitCode: 0, json: { data: { changeId: before } } };
      if (action === 'assistant-upload') return { exitCode: 0, json: { data: { media: { id: 0 } } } };
      assert.equal(action, 'reference-import');
      const staged = files.get(target.manifestFile);
      assert.ok(staged.byteLength > 500 * 1024 && staged.byteLength <= 512 * 1024);
      payload = JSON.parse(new TextDecoder().decode(staged));
      return { exitCode: 0, json: { data: { pages: Object.fromEntries(plan.map((id, index) => [id, index + 1])) } } };
    },
  };
  const result = await stageReferenceCopy(client, review, plan, signal, () => {});
  assert.deepEqual(payload.pages.map(page => page.id), plan);
  assert.deepEqual(payload.navigation.header, []);
  assert.equal(payload.identity.logo.reason, 'WordPress could not read this image. Add a replacement.');
  assert.deepEqual(result.media, { received: 1, attached: 0 });
  assert.equal(files.size, 0);
});

test('a migration uses one approved local attachment for a shared logo and page image', async () => {
  const files = new Map();
  let staged;
  let uploads = 0;
  const client = {
    async writeFile(path, body) { files.set(path, body); },
    async unlink(path) { assert.ok(files.delete(path)); },
    async run({ body }) {
      const { action, target } = JSON.parse(new TextDecoder().decode(body));
      let data;
      if (action === 'assistant-upload') {
        uploads++;
        assert.ok(files.has('/tmp/' + target.archive));
        data = { media: { id: 17 } };
      } else if (action === 'reference-import') {
        staged = JSON.parse(new TextDecoder().decode(files.get(target.manifestFile)));
        data = { pages: { home: 18 }, draftIds: [18] };
      } else {
        assert.equal(action, 'change-id');
        data = { changeId: before };
      }
      return { exitCode: 0, json: { data } };
    },
  };
  const image = { type: 'image', mediaId: 'mark', width: 480, height: 200, alt: 'Coffee studio mark' };
  const missing = { ...image, mediaId: 'shop', alt: 'Shop frontage' };
  const review = { purpose: 'migration', identity: { title: 'Coffee studio', logo: image },
    pages: [{ id: 'home', title: 'Home', sections: [image, missing] }],
    assets: [{ id: 'shop', reason: 'The source image is unavailable.' }, { id: 'mark', mime: 'image/png', data: 'AQID' }],
    navigation: {} };
  const signal = options().signal;
  const progress = [];
  const result = await stageReferenceCopy(client, review, ['home'], signal, event => progress.push(event));
  assert.equal(uploads, 1);
  assert.deepEqual(result.media, { received: 2, attached: 1 });
  assert.deepEqual(progress.filter(event => event.detail.startsWith('Adding image')), [
    { stage: 'drafts', completed: 0, total: 1, detail: 'Adding image 1 of 1 to WordPress.' },
  ]);
  assert.equal(staged.identity.logo.attachmentId, 17);
  assert.equal(staged.pages[0].sections[0].attachmentId, 17);
  assert.equal(staged.pages[0].sections[1].reason, 'The source image is unavailable.');
  assert.equal(files.size, 0);

  await stageReferenceCopy(client, { ...review, assets: [{ id: 'mark', reason: 'Left out during review' }] }, ['home'], signal, () => {});
  assert.equal(uploads, 1);
  assert.equal(staged.identity.logo.attachmentId, undefined);
  assert.equal(staged.identity.logo.width, 480);
  assert.equal(staged.identity.logo.reason, 'Left out during review');

  await stageReferenceCopy(client, { ...review, purpose: 'inspiration', assets: [],
    pages: [{ id: 'home', title: 'Home', sections: [] }] }, ['home'], signal, () => {});
  assert.equal(staged.identity, undefined);
  assert.equal(uploads, 1);
});
