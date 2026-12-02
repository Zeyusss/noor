// Tiny IndexedDB wrapper. "api" holds raw API payloads by path, "items" holds the download records.
const DB = "qk-offline";
let dbp: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("api"); r.result.createObjectStore("items", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function run<T>(store: "api" | "items", mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, mode);
    const req = f(tx.objectStore(store));
    tx.oncomplete = () => res(req.result);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
/** Closes the open connection and deletes the whole database (used by "Delete all my data"). */
async function wipe(): Promise<void> {
  try { if (dbp) (await dbp).close(); } catch { /* it was never opened */ }
  dbp = null;
  await new Promise<void>((res) => { const r = indexedDB.deleteDatabase(DB); r.onsuccess = () => res(); r.onerror = () => res(); r.onblocked = () => res(); });
}
export const idb = {
  wipe,
  getApi: <T,>(path: string) => run<T | undefined>("api", "readonly", (s) => s.get(path)),
  putApi: (path: string, v: unknown) => run("api", "readwrite", (s) => s.put(v, path)),
  delApi: (path: string) => run("api", "readwrite", (s) => s.delete(path)),
  allItems: <T,>() => run<T[]>("items", "readonly", (s) => s.getAll()),
  putItem: (v: unknown) => run("items", "readwrite", (s) => s.put(v)),
  delItem: (id: string) => run("items", "readwrite", (s) => s.delete(id)),
};
