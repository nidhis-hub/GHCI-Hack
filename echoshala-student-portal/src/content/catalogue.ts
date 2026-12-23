// Subjects, chapters and topics, as the server last sent them. Only approved lessons are ever listed.
import type { Catalogue as Sent } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { titleOf } from './titles.ts'
import type { Chapter, Concept, Subject, Topic } from './types.ts'

export interface Catalogue { subjects: Subject[]; chapters: Chapter[]; topics: Topic[]; concepts: Concept[] }
const store = createStore<Catalogue>({ subjects: [], chapters: [], topics: [], concepts: [] })
/** Redraws the screen when a teacher approves something new. */
export const useCatalogue = () => useStore(store)
export const getCatalogue = () => store.get()
export const setCatalogue = (c: Sent) => store.set({
  subjects: c.subjects.map((s) => ({ ...s, title: titleOf(s.title) })), chapters: c.chapters.map((x) => ({ ...x, title: titleOf(x.title) })), topics: c.topics.map((x) => ({ ...x, title: titleOf(x.title) })),
  // A concept that stands for a whole topic carries the topic's own name.
  concepts: c.concepts.map((x) => (x.name.en === x.name.mr ? { ...x, name: titleOf(x.name.en) } : x)),
})

export const topicById = (id: string | null | undefined) => store.get().topics.find((t) => t.id === id)
export const chapterById = (id: string | undefined) => store.get().chapters.find((c) => c.id === id)
export const subjectById = (id: string | undefined) => store.get().subjects.find((s) => s.id === id)
export const conceptById = (id: string | null | undefined) => store.get().concepts.find((c) => c.id === id)
export const topicsIn = (chapterId: string) => store.get().topics.filter((t) => t.chapterId === chapterId)
export const chaptersIn = (subjectId: string) => store.get().chapters.filter((c) => c.subjectId === subjectId)
export const topicsOfSubject = (subjectId: string) => chaptersIn(subjectId).flatMap((c) => topicsIn(c.id))
