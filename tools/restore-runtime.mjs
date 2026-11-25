import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from '@zip.js/zip.js';

const wordpressRootFiles = new Set([
  'index.php', 'license.txt', 'readme.html', 'wp-activate.php', 'wp-blog-header.php', 'wp-comments-post.php',
  'wp-config-sample.php', 'wp-cron.php', 'wp-links-opml.php', 'wp-load.php', 'wp-login.php', 'wp-mail.php',
  'wp-settings.php', 'wp-signup.php', 'wp-trackback.php', 'xmlrpc.php',
]);
const timestamp = new Date('2025-01-01T12:00:00Z');
const metadata = { lastModDate: timestamp, extendedTimestamp: false };

export async function bundleRestoreRuntime(core, sqlite, dropIn) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  async function append(bytes, destination) {
    const source = new ZipReader(new Uint8ArrayReader(new Uint8Array(bytes)));
    try {
      for (const entry of await source.getEntries()) {
        if (entry.directory) continue;
        const name = destination(entry.filename);
        if (!name) continue;
        if (name.split('/').some(part => !/^[a-z0-9_.@+ -]+$/i.test(part) || part === '.' || part === '..')) {
          throw new Error('Unexpected restore bundle path ' + name);
        }
        const compressed = await entry.getData(new Uint8ArrayWriter(), { passThrough: true });
        await writer.add(name, new Uint8ArrayReader(compressed), {
          ...metadata, passThrough: true, compressionMethod: entry.compressionMethod,
          signature: entry.signature, uncompressedSize: entry.uncompressedSize,
        });
      }
    } finally {
      await source.close();
    }
  }
  await append(core, name => name.startsWith('wordpress/') &&
    (/^wordpress\/wp-(admin|includes)\//.test(name) || wordpressRootFiles.has(name.slice('wordpress/'.length))) ? name : null);
  await append(sqlite, name => name.startsWith('plugin-sqlite-database-integration/')
    ? 'bagged-runtime/sqlite/' + name.slice('plugin-sqlite-database-integration/'.length) : null);
  await writer.add('bagged-runtime/restore-sqlite.php', new Uint8ArrayReader(new Uint8Array(dropIn)), metadata);
  return writer.close();
}
