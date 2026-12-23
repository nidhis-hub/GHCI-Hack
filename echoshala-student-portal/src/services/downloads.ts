// Saves approved lessons in IndexedDB: the three parts, then any recordings in the student's language.
import { topicById } from '../content/catalogue.ts'
import { learn } from '../learning/record.ts'
import { PARTS, type LessonPart, type LessonRecording } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { settingsStore } from '../state/settings.ts'
import { api } from './api.ts'
import { idb } from './idb.ts'
import { fetchPart } from './lessons.ts'
import { recordingKey } from './recordings.ts'

/** `recordings` is null until the first part says how many there are. */
export interface Download { id: string; version: number; done: number; recordings: LessonRecording[] | null; bytes: number; state: 'downloading' | 'paused' | 'downloaded' | 'failed'; at: string }
export const stepsOf = (d: Download | undefined) => PARTS.length + (d?.recordings?.length ?? 0)
const store = createStore<Record<string, Download>>({})
export const useDownloads = () => useStore(store)
/** A teacher has approved a newer version since this copy was saved. The copy still opens offline. */
export const isOutdated = (d: Download | undefined) => d?.state === 'downloaded' && d.version < (topicById(d.id)?.version ?? 0)

const save = (d: Download) => { store.set((all) => ({ ...all, [d.id]: d })); return idb.put('downloads', d.id, d) }
export async function openDownloads() {
  const all = await idb.all<Download>('downloads').catch(() => [])
  store.set(Object.fromEntries(all.map((d) => [d.id, d.state === 'downloading' ? { ...d, state: 'paused' as const } : d])))
}

/** Resolves to true only when everything is saved. */
export async function download(id: string): Promise<boolean> {
  const old = store.get()[id]
  if (old?.state === 'downloading') return false
  const running = () => store.get()[id]?.state === 'downloading'
  const { version } = topicById(id)!
  const resume = old && old.version === version && old.state !== 'downloaded'
  let d: Download = resume ? { ...old, state: 'downloading' } : { id, version, done: 0, recordings: null, bytes: 0, state: 'downloading', at: new Date().toISOString() }
  // The new version is collected first. The old copy stays usable until every part has arrived.
  const parts: LessonPart[] = resume ? (await idb.get<LessonPart[]>('cache', `new/${id}`).catch(() => undefined)) ?? [] : []
  if (parts.length < Math.min(d.done, PARTS.length)) d = { ...d, done: 0, bytes: 0, recordings: null }
  const next = async (more: Partial<Download>, bytes: number) => { d = { ...d, ...more, done: d.done + 1, bytes: d.bytes + bytes, at: new Date().toISOString() }; if (running()) await save(d) }
  try {
    await save(d)
    while (d.done < PARTS.length) {
      const part = await fetchPart(id, PARTS[d.done])
      if (part.version !== d.version) { d = { ...d, version: part.version, done: 0, bytes: 0, recordings: null }; parts.length = 0; if (part.part !== PARTS[0]) continue }
      parts.push(part)
      await idb.put('cache', `new/${id}`, parts)
      const { language } = settingsStore.get()
      await next(part.part === 'sections' ? { recordings: (part as LessonPart<'sections'>).value.recordings.filter((r) => r.language === language) } : {}, new Blob([JSON.stringify(part)]).size)
      if (!running()) return false
    }
    // Recordings of an older version are of no use to the new one.
    if (d.done === PARTS.length) await idb.deleteUnder('parts', `${id}/audio/`)
    while (d.done < stepsOf(d)) {
      const r = d.recordings![d.done - PARTS.length]
      const file = await api.file(`/audio/${r.id}`)
      await idb.put('parts', recordingKey({ topicId: id, id: r.id }), file)
      await next({}, file.size)
      if (!running()) return false
    }
    await Promise.all(parts.map((p) => idb.put('parts', `${id}/${p.part}`, p)))
    await idb.delete('cache', `new/${id}`)
    await save({ ...d, state: 'downloaded' })
    learn.downloaded({ topicId: id, version: d.version })
    return true
  } catch {
    if (store.get()[id]) store.set((all) => ({ ...all, [id]: { ...d, state: 'failed' } }))
    return false
  }
}
export const pauseDownload = (id: string) => save({ ...store.get()[id], state: 'paused' })
export async function removeDownload(id: string) {
  store.set((all) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== id)))
  await Promise.all([idb.delete('downloads', id), idb.delete('cache', `new/${id}`), idb.deleteUnder('parts', `${id}/`)])
}
