// Larger data lives in IndexedDB: downloaded lessons, the learning record, and work not sent yet.
const STORES = ['parts', 'downloads', 'progress', 'outbox', 'cache'] as const
type StoreName = (typeof STORES)[number]

const open = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('echoshala-student', 2)
  // Version 1 held built-in demonstration lessons and made-up students. Neither fits the server's lessons.
  request.onupgradeneeded = () => {
    for (const name of [...request.result.objectStoreNames]) request.result.deleteObjectStore(name)
    for (const name of STORES) request.result.createObjectStore(name)
  }
  request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result) }
  request.onerror = () => reject(request.error)
})
open.catch(() => { /* Each use below reports this for itself. */ })

const run = async <T>(name: StoreName, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode)
    const request = work(tx.objectStore(name))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
}
const under = (prefix: string) => IDBKeyRange.bound(prefix, `${prefix}\uffff`)
export const idb = {
  get: <T>(name: StoreName, key: string) => run<T | undefined>(name, 'readonly', (s) => s.get(key)),
  /** Everything in a store, or only what is filed under a prefix, in order of key. */
  all: <T>(name: StoreName, prefix?: string) => run<T[]>(name, 'readonly', (s) => s.getAll(prefix === undefined ? undefined : under(prefix))),
  put: (name: StoreName, key: string, value: unknown) => run(name, 'readwrite', (s) => s.put(value, key)),
  delete: (name: StoreName, key: string) => run(name, 'readwrite', (s) => s.delete(key)),
  deleteUnder: (name: StoreName, prefix: string) => run(name, 'readwrite', (s) => s.delete(under(prefix))),
}
