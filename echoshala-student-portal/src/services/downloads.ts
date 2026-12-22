// Really saves lessons in IndexedDB, in three parts. Only the waiting time between
// parts is simulated, so that pausing can be shown with such small files.
import { approvedVersion, topicById } from '../content/catalogue.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { idb } from './idb.ts'
import { fetchPart, PARTS } from './lessons.ts'

export interface Download { id: string; version: number; done: number; bytes: number; state: 'downloading' | 'paused' | 'downloaded' | 'failed'; at: string }
const store = createStore<Record<string, Download>>({})
export const useDownloads = () => useStore(store)
export const getDownloads = () => store.get()

const save = (d: Download) => { store.set((all) => ({ ...all, [d.id]: d })); return idb.put('downloads', d.id, d) }
export async function openDownloads() {
  const all = await idb.all<Download>('downloads').catch(() => [])
  store.set(Object.fromEntries(all.map((d) => [d.id, d.state === 'downloading' ? { ...d, state: 'paused' as const } : d])))
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Resolves to true only when every part is saved. */
export async function download(id: string): Promise<boolean> {
  const version = approvedVersion(topicById(id)!)!.version
  const old = store.get()[id]
  if (old?.state === 'downloading') return false
  let d: Download = { id, version, done: old?.version === version ? old.done : 0, bytes: old?.version === version ? old.bytes : 0, state: 'downloading', at: new Date().toISOString() }
  try {
    await save(d)
    while (d.done < PARTS.length) {
      await wait(700)
      if (store.get()[id]?.state !== 'downloading') return false
      const part = await fetchPart(id, PARTS[d.done])
      await idb.put('parts', `${id}/${PARTS[d.done]}`, part)
      if (store.get()[id]?.state !== 'downloading') return false
      d = { ...d, done: d.done + 1, bytes: d.bytes + new Blob([JSON.stringify(part)]).size, at: new Date().toISOString() }
      await save(d)
    }
    await save({ ...d, state: 'downloaded' })
    return true
  } catch {
    store.set((all) => ({ ...all, [id]: { ...d, state: 'failed' } }))
    return false
  }
}
export const pauseDownload = (id: string) => save({ ...store.get()[id], state: 'paused' })
export async function removeDownload(id: string) {
  store.set((all) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== id)))
  await Promise.all([idb.delete('downloads', id), ...PARTS.map((p) => idb.delete('parts', `${id}/${p}`))])
}
