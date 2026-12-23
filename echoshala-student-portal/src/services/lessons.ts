// Where lessons come from: the copy saved on the device, or the server.
import { toLesson } from '../content/adapt.ts'
import { topicById } from '../content/catalogue.ts'
import type { Lesson } from '../content/types.ts'
import { PARTS, type LessonPart, type LessonParts, type PartName } from '../shared.ts'
import { api, isNetwork } from './api.ts'
import { idb } from './idb.ts'

export class NotAvailableOffline extends Error {}
export const fetchPart = (id: string, part: PartName) => api.get<LessonPart>(`/lessons/${id}/${part}`)

const join = (id: string, parts: LessonPart[]): Lesson | null =>
  parts.every((p) => p.version === parts[0].version) ? toLesson({ topicId: id, version: parts[0].version }, Object.fromEntries(parts.map((p) => [p.part, p.value])) as unknown as LessonParts) : null

async function savedLesson(id: string): Promise<Lesson | null> {
  const parts = await Promise.all(PARTS.map((p) => idb.get<LessonPart>('parts', `${id}/${p}`))).catch(() => [])
  const found = parts.flatMap((p) => (p ? [p] : []))
  return found.length === PARTS.length ? join(id, found) : null
}
/** The saved copy if it is the newest approved version, else the server's. Without internet, an older saved copy still opens. */
export async function loadLesson(id: string): Promise<Lesson> {
  const saved = await savedLesson(id)
  if (saved && saved.version === topicById(id)?.version) return saved
  try {
    // A teacher can approve a new version while the parts are arriving. The second try then gets one version.
    for (let i = 0; i < 2; i++) {
      const lesson = join(id, await Promise.all(PARTS.map((p) => fetchPart(id, p))))
      if (lesson) return lesson
    }
    throw new Error('The parts of this lesson do not belong together')
  } catch (error) {
    if (!isNetwork(error)) throw error
    if (saved) return saved
    throw new NotAvailableOffline()
  }
}
