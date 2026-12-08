// Banco local (IndexedDB). Funciona sem internet.
// Store "records": todos os registros, com _table e _dirty (alteração ainda não enviada).
// Store "meta": configurações, listas de opções, data da última sincronização.

const DB_NAME = 'local-crime';
const DB_VERSION = 1;
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('records')) {
        const s = db.createObjectStore('records', { keyPath: 'id' });
        s.createIndex('table', '_table');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const nowIso = () => new Date().toISOString();

export async function get(id) {
  return tx('records', 'readonly', (s) => reqP(s.get(id)));
}

export async function all(table, { includeDeleted = false } = {}) {
  const rows = await tx('records', 'readonly', (s) => reqP(s.index('table').getAll(table)));
  return includeDeleted ? rows : rows.filter((r) => r.deleted !== '1');
}

export async function children(table, parentKey, parentId) {
  return (await all(table)).filter((r) => r[parentKey] === parentId);
}

// Grava alteração do usuário: marca como pendente de envio.
export async function save(rec) {
  rec.updated_at = nowIso();
  if (!rec.created_at) rec.created_at = rec.updated_at;
  rec._dirty = 1;
  await tx('records', 'readwrite', (s) => reqP(s.put(rec)));
  return rec;
}

// Grava registro vindo da planilha (já sincronizado).
export async function putClean(rec) {
  rec._dirty = 0;
  rec._synced = 1;
  return tx('records', 'readwrite', (s) => reqP(s.put(rec)));
}

export async function remove(id) {
  return tx('records', 'readwrite', (s) => reqP(s.delete(id)));
}

export async function create(table, fields = {}) {
  const rec = { id: uuid(), _table: table, deleted: '0', ...fields };
  return save(rec);
}

export async function softDelete(rec) {
  rec.deleted = '1';
  return save(rec);
}

export async function dirty() {
  const rows = await tx('records', 'readonly', (s) => reqP(s.getAll()));
  return rows.filter((r) => r._dirty);
}

export async function everything() {
  return tx('records', 'readonly', (s) => reqP(s.getAll()));
}

export async function getMeta(key, def = null) {
  const v = await tx('meta', 'readonly', (s) => reqP(s.get(key)));
  return v === undefined ? def : v;
}

export async function setMeta(key, value) {
  return tx('meta', 'readwrite', (s) => reqP(s.put(value, key)));
}

// Pede ao navegador para não apagar os dados em caso de pouco espaço.
export async function persist() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* ignora */ }
  return false;
}
