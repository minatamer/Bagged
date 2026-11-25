import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export async function readPinnedArchive(path, release) {
  const check = bytes => {
    if (createHash('sha256').update(bytes).digest('hex') !== release.sha256) {
      throw new Error('Archive checksum failed for ' + path);
    }
    return bytes;
  };
  try {
    return check(await readFile(path));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const response = await fetch(release.url, { redirect: 'error', signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`Download failed for ${path} (HTTP ${response.status})`);
  const bytes = check(Buffer.from(await response.arrayBuffer()));
  try {
    await writeFile(path, bytes, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return check(await readFile(path));
  }
  return bytes;
}
