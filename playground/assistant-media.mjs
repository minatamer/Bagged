import { askWordPress, WorkspaceMessage } from './workspace.mjs';

export const ASSISTANT_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp';
const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maxImageBytes = 4 * 1024 * 1024;

export function validateAssistantImage(file) {
  if (!file || typeof file.arrayBuffer !== 'function' || typeof file.name !== 'string') {
    throw new WorkspaceMessage('Choose an image to upload.');
  }
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > maxImageBytes) {
    throw new WorkspaceMessage('Choose an image between 1 byte and 4 MB.');
  }
  if (!/\.(?:jpe?g|png|webp)$/i.test(file.name) || /[/\\\u0000-\u001f]/.test(file.name) ||
      new TextEncoder().encode(file.name).byteLength > 180 ||
      (file.type && file.type !== 'application/octet-stream' && !acceptedTypes.has(file.type))) {
    throw new WorkspaceMessage('Choose a JPG, PNG or WebP image with a shorter filename.');
  }
}

export async function uploadAssistantImage(client, { file, revision }, signal) {
  validateAssistantImage(file);
  signal.throwIfAborted();
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  if (bytes.length !== file.size) throw new WorkspaceMessage('The file changed. Choose the image again.');
  const archive = `bagged-assistant-media-${crypto.randomUUID().replaceAll('-', '')}`;
  const path = `/tmp/${archive}`;

  try {
    await client.writeFile(path, bytes);
    signal.throwIfAborted();
    return await askWordPress(client, 'assistant-upload', { archive, name: file.name, revision });
  } finally {
    await client.unlink(path).catch(() => {});
  }
}
