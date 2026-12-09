let pending;

function openDatabase() {
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) { reject(new Error('Browser project storage is unavailable.')); return; }
      const request = indexedDB.open('resco-studio-v1:' + new URL('../../', import.meta.url).pathname, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('projects', { keyPath: 'id' });
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); pending = null; };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Another tab is blocking project storage.'));
    }).catch((error) => { pending = null; throw error; });
  }
  return pending;
}

async function transact(mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('projects', mode);
    const query = operation(tx.objectStore('projects'));
    tx.oncomplete = () => resolve(query.result);
    tx.onabort = () => reject(tx.error ?? query.error ?? new Error('Storage transaction was aborted.'));
    tx.onerror = () => reject(tx.error ?? query.error ?? new Error('Storage transaction failed.'));
  });
}

export async function listProjects() {
  const projects = await transact('readonly', (store) => store.getAll());
  return projects.sort((a, b) => b.updated.localeCompare(a.updated));
}

export async function saveProject(project, id, previousRevision = null) {
  const db = await openDatabase();
  const record = { id: id ?? crypto.randomUUID(), revision: crypto.randomUUID(), updated: new Date().toISOString(), project };
  return new Promise((resolve, reject) => {
    const tx = db.transaction('projects', 'readwrite');
    const store = tx.objectStore('projects');
    const read = store.get(record.id);
    let conflict = false;
    read.onsuccess = () => {
      if (id && (read.result?.revision ?? read.result?.updated) !== previousRevision) {
        conflict = true;
        tx.abort();
      } else store.put(record);
    };
    tx.oncomplete = () => resolve(record);
    tx.onabort = () => reject(new Error(conflict
      ? 'This project changed in another tab. Save a copy or reopen the latest version.'
      : tx.error?.message ?? 'Save was interrupted.'));
    tx.onerror = () => reject(tx.error ?? new Error('Browser storage failed.'));
  });
}

export function deleteProject(id) { return transact('readwrite', (store) => store.delete(id)); }
