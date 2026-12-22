// Where lessons come from. A shared server can replace the two URLs later.
import { approvedVersion, topicById } from '../content/catalogue.ts'
import type { Lesson } from '../content/types.ts'
import { idb } from './idb.ts'

export const PARTS = ['sections', 'activity', 'questions'] as const
export type Part = (typeof PARTS)[number]
export class NotAvailableOffline extends Error {}

export async function fetchPart(id: string, part: Part): Promise<{ version: number; value: unknown }> {
  const response = await fetch(`/content/${id}/${part}.json`).catch(() => { throw new NotAvailableOffline() })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error(`Lesson file missing: ${id}/${part}`)
  return response.json()
}
/** Saved copy first, then the network. Refuses anything that is not the approved version. */
export async function loadLesson(id: string): Promise<Lesson> {
  const topic = topicById(id)
  const version = topic && approvedVersion(topic)?.version
  if (!version) throw new Error('This lesson is not approved')
  const parts = await Promise.all(PARTS.map(async (part) => {
    const saved = await idb.get<{ version: number; value: unknown }>('parts', `${id}/${part}`).catch(() => undefined)
    return saved?.version === version ? saved : fetchPart(id, part)
  }))
  if (parts.some((p) => p.version !== version)) throw new Error('This lesson is not the approved version')
  const [sections, activity, questions] = parts.map((p) => p.value)
  return { id, version, sections, activity, questions } as Lesson
}
