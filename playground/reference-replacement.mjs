import { uploadAssistantImage } from './assistant-media.mjs';
import { CONTENT_ARCHIVE_FORMAT, saveCopy } from './storage.mjs';
import { askWordPress, exportWordPressCopy, WorkspaceMessage } from './workspace.mjs';

const imageMime = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const maxEncodedImage = 4 * 1024 * 1024 * 4 / 3 + 4;
const maxManifestBytes = 512 * 1024;
const maxDraftPages = 48;
const missingImageReason = 'Add an approved replacement photo.';
const uploadFailureReason = 'WordPress could not read this image. Add a replacement.';
const manifestLimitMessage = 'These pages exceed the WordPress import limit. Start the import again to build the pages that fit.';
const encodeManifest = value => new TextEncoder().encode(JSON.stringify(value));

function prepareNavigation(entries, selected) {
  return entries.flatMap(entry => {
    const children = prepareNavigation(entry.children ?? [], selected);
    if (entry.pageId && selected.has(entry.pageId)) return [{ label: entry.label, pageId: entry.pageId, children }];
    if (entry.url && /^https:\/\//i.test(entry.url) && !entry.pageId) return [{ label: entry.label, url: entry.url, children }];
    return children.length ? [{ label: entry.label, children }] : [];
  });
}

function sourceImage(section, asset) {
  const { mediaId, ...details } = section;
  if (asset?.id) return { ...details, attachmentId: asset.id };
  return { ...details, reason: asset?.reason || section.reason || missingImageReason };
}

export function isReferenceImageReady(asset) {
  return typeof asset?.data === 'string' && asset.data.length > 0 &&
    asset.data.length <= maxEncodedImage && Object.hasOwn(imageMime, asset.mime);
}

export function selectReferenceContent(review, pageIds) {
  const available = new Map(review.pages.map(page => [page.id, page]));
  const pages = [...new Set(pageIds)].map(id => available.get(id)).filter(Boolean);
  const selected = new Set(pages.map(page => page.id));
  const images = pages.flatMap(page => page.sections.flatMap(section => {
    if (section.type === 'image') return [section];
    if (section.type === 'products') return section.items.flatMap(item => item.image ? [item.image] : []);
    return [];
  }));
  const mediaIds = new Set(images.map(image => image.mediaId).filter(Boolean));
  const identity = review.purpose === 'migration' ? review.identity : undefined;
  if (identity?.logo?.mediaId) mediaIds.add(identity.logo.mediaId);
  const incoming = (review.assets ?? []).filter(asset => mediaIds.has(asset.id));
  const navigation = {
    header: prepareNavigation(review.navigation?.header ?? [], selected),
    footer: prepareNavigation(review.navigation?.footer ?? [], selected),
  };
  return { pages, images, identity, incoming, navigation };
}

function referenceManifest({ identity, pages, navigation }, mapImage) {
  return {
    ...(identity && { identity: { ...identity, ...(identity.logo && { logo: mapImage(identity.logo) }) } }),
    pages: pages.map(page => ({ id: page.id, title: page.title, sections: page.sections.map(section => {
      if (section.type === 'image') return mapImage(section);
      if (section.type === 'products') return { ...section, items: section.items.map(item => ({
        ...item, ...(item.image && { image: mapImage(item.image) }),
      })) };
      return section;
    }) })),
    navigation,
  };
}

function fitsReferenceManifest(content) {
  const assets = new Map(content.incoming.map(asset => [asset.id, asset]));
  const manifest = referenceManifest(content, image => {
    const asset = assets.get(image.mediaId);
    if (!isReferenceImageReady(asset)) return sourceImage(image, asset && { reason: asset.reason || missingImageReason });
    // Either a confirmed WordPress attachment or a replacement message may be serialized for each slot.
    const failure = sourceImage(image, { reason: uploadFailureReason });
    const success = sourceImage(image, { id: Number.MAX_SAFE_INTEGER });
    return encodeManifest(failure).byteLength >= encodeManifest(success).byteLength ? failure : success;
  });
  return encodeManifest(manifest).byteLength <= maxManifestBytes;
}

export function planReferencePages(review, previousPageIds = []) {
  const available = new Set(review.pages.map(page => page.id));
  const ordered = [...new Set([...previousPageIds, ...(review.routes ?? []).map(route => route.id), ...available])]
    .filter(id => available.has(id)).slice(0, maxDraftPages);
  let fitted = 0;
  let limit = ordered.length;
  while (fitted < limit) {
    const count = Math.ceil((fitted + limit) / 2);
    if (fitsReferenceManifest(selectReferenceContent(review, ordered.slice(0, count)))) fitted = count;
    else limit = count - 1;
  }
  return ordered.slice(0, fitted);
}

export async function stageReferenceCopy(client, review, pageIds, signal, report) {
  signal.throwIfAborted();
  const content = selectReferenceContent(review, pageIds);
  const { pages, incoming } = content;
  if (!pages.length) throw new WorkspaceMessage('No reviewed pages are ready to rebuild.');
  if (pages.length > maxDraftPages || !fitsReferenceManifest(content)) throw new WorkspaceMessage(manifestLimitMessage);
  const assets = new Map();
  const uploadCount = incoming.filter(isReferenceImageReady).length;
  let attempted = 0;
  for (const [index, asset] of incoming.entries()) {
    signal.throwIfAborted();
    if (isReferenceImageReady(asset)) {
      report({ stage: 'drafts', completed: attempted, total: uploadCount, detail: `Adding image ${attempted + 1} of ${uploadCount} to WordPress.` });
      attempted += 1;
      try {
        const bytes = Uint8Array.from(atob(asset.data), character => character.charCodeAt(0));
        const file = new File([bytes], `website-image-${index + 1}.${imageMime[asset.mime]}`, { type: asset.mime });
        const { changeId } = await askWordPress(client, 'change-id');
        signal.throwIfAborted();
        const uploaded = await uploadAssistantImage(client, { file, revision: changeId }, signal);
        if (!Number.isSafeInteger(uploaded.media?.id) || uploaded.media.id < 1) throw new Error('Media could not be confirmed');
        assets.set(asset.id, { id: uploaded.media.id });
      } catch {
        signal.throwIfAborted();
        assets.set(asset.id, { reason: uploadFailureReason });
      }
    } else {
      assets.set(asset.id, { reason: asset.reason || missingImageReason });
    }
  }
  signal.throwIfAborted();
  const manifest = referenceManifest(content, image => sourceImage(image, assets.get(image.mediaId)));
  const name = `/tmp/bagged-reference-import-${crypto.randomUUID().replaceAll('-', '')}.json`;
  const bytes = encodeManifest(manifest);
  if (bytes.byteLength > maxManifestBytes) throw new WorkspaceMessage(manifestLimitMessage);
  report({ stage: 'drafts', detail: `Building ${pages.length} editable WordPress ${pages.length === 1 ? 'draft' : 'drafts'}.` });
  try {
    await client.writeFile(name, bytes);
    const { changeId } = await askWordPress(client, 'change-id');
    signal.throwIfAborted();
    const receipt = await askWordPress(client, 'reference-import', { revision: changeId, manifestFile: name });
    signal.throwIfAborted();
    if (!receipt.pages || pages.some(page => !Number.isInteger(receipt.pages[page.id]))) {
      throw new WorkspaceMessage('Some drafts did not open in WordPress. The saved copy is still available.');
    }
    report({ stage: 'drafts', completed: pages.length, total: pages.length, detail: 'Checking the prepared WordPress copy.' });
    return { receipt, media: { received: incoming.length, attached: [...assets.values()].filter(asset => asset.id).length } };
  } finally {
    await client.unlink(name).catch(() => {});
  }
}

export async function commitReferenceCopy(client, { release, expectedRevision, createdAt, signal, report, wait }, persist = saveCopy) {
  signal.throwIfAborted();
  report({ stage: 'save', detail: 'Packaging the new copy before replacing the one in this browser.' });
  const before = await wait(askWordPress(client, 'change-id', { includeUndo: true }), signal, 12_000);
  const bytes = await wait(exportWordPressCopy(client), signal, 50_000);
  const after = await wait(askWordPress(client, 'change-id'), signal, 12_000);
  if (!/^[a-f0-9]{64}$/.test(before.changeId) || before.changeId !== after.changeId) {
    throw new WorkspaceMessage('The draft changed while it was being saved. Try replacing it again.');
  }
  signal.throwIfAborted();
  report({ stage: 'save', committing: true, detail: 'Writing the new copy to this browser.' });
  signal.throwIfAborted();
  return persist(release, bytes, signal, 'scratch', expectedRevision, createdAt,
    after.changeId, CONTENT_ARCHIVE_FORMAT, false, { undoState: before.undoState, explicit: true });
}
