const content = '/wordpress/wp-content';
const database = `${content}/database/`;
const uploads = `${content}/uploads`;
const generatedUploads = [`${uploads}/elementor/css`, `${uploads}/elementor/google-fonts`];
const sqliteFile = /^(?:[^/]+\.sqlite|\.ht\.[a-f0-9]{32})(?:-wal)?$/i;

function tracksPath(path, operation, nodeType) {
  if (typeof path !== 'string') return false;
  if (path.startsWith(database)) {
    // WordPress keeps its SQLite data here. The rollback journal, shared-memory
    // file and lock files can also change on a read and are not site changes.
    const name = path.split('/').at(-1).toLowerCase();
    return nodeType !== 'directory' && sqliteFile.test(name) && (!name.endsWith('-wal') || operation === 'WRITE' || operation === 'RENAME');
  }
  if (path !== uploads && !path.startsWith(`${uploads}/`)) return false;
  if (generatedUploads.some(directory => path === directory || path.startsWith(`${directory}/`))) return false;
  return nodeType !== 'directory' || operation === 'DELETE' || operation === 'RENAME';
}

function tracksOperation(entry) {
  if (!entry || !['WRITE', 'CREATE', 'DELETE', 'RENAME'].includes(entry.operation)) return false;
  return tracksPath(entry.path, entry.operation, entry.nodeType) ||
    (entry.operation === 'RENAME' && tracksPath(entry.toPath, entry.operation, entry.nodeType));
}

export const noSessionObserver = () => {};

export async function observeSessionChanges(client, onChange) {
  if (typeof client?.journalFSEvents !== 'function') return noSessionObserver;

  let listening = true;
  let unbind;
  try {
    unbind = await client.journalFSEvents(content, entry => {
      if (listening && tracksOperation(entry)) onChange();
    });
  } catch {
    listening = false;
    return noSessionObserver;
  }

  return async () => {
    if (!listening) return;
    listening = false;
    try {
      await unbind?.();
    } catch {
      // The remote iframe may have been retired with the observer.
    }
  };
}
