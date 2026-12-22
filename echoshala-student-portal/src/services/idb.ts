// Larger data lives in IndexedDB: downloaded lessons and the learning record.
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('echoshala-student', 1)
  request.onupgradeneeded = () => { for (const name of ['parts', 'downloads', 'progress']) request.result.createObjectStore(name) }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
type StoreName = 'parts' | 'downloads' | 'progress'
const run = async <T>(name: StoreName, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode)
    const request = work(tx.objectStore(name))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
}
export const idb = {
  get: <T>(name: StoreName, key: string) => run<T | undefined>(name, 'readonly', (s) => s.get(key)),
  all: <T>(name: StoreName) => run<T[]>(name, 'readonly', (s) => s.getAll()),
  put: (name: StoreName, key: string, value: unknown) => run(name, 'readwrite', (s) => s.put(value, key)),
  delete: (name: StoreName, key: string) => run(name, 'readwrite', (s) => s.delete(key)),
}
