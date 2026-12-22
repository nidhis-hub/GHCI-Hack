import { useSyncExternalStore } from 'react'
import { createStore } from '../state/createStore.ts'
import { idb } from '../services/idb.ts'
import { sampleRecord } from '../content/students.ts'
import { emptyRecord, STEPS, type Attempt, type Feedback, type Format, type LearningRecord, type LessonProgress, type RescueSession } from './model.ts'
import type { Lesson } from '../content/types.ts'

const store = createStore<LearningRecord | null>(null, (r) => { if (r) void idb.put('progress', r.studentId, r).catch(() => { /* Kept in memory for this visit. */ }) })
export const useMaybeRecord = () => useSyncExternalStore(store.subscribe, store.get)
export const useRecord = () => useMaybeRecord()!
export const getRecord = () => store.get()!

export async function openRecord(studentId: string) {
  const saved = await idb.get<LearningRecord>('progress', studentId).catch(() => undefined)
  // A second opening must not replace what has been learned since the first.
  if (store.get()?.studentId !== studentId) store.set(saved ?? sampleRecord(studentId) ?? emptyRecord(studentId))
}
export const closeRecord = () => store.set(null)
/** Resolves once the old record is really gone from the device. */
export async function clearHistory() {
  const { studentId } = getRecord()
  store.set(emptyRecord(studentId))
  await idb.put('progress', studentId, emptyRecord(studentId))
}

const now = () => new Date().toISOString()
const change = (edit: (r: LearningRecord) => Partial<LearningRecord>) => store.set((r) => (r ? { ...r, ...edit(r) } : r))
const changeLesson = (id: string, edit: (p: LessonProgress) => Partial<LessonProgress>) => change((r) => {
  const p = r.lessons[id]
  if (!p) return {}
  const next = { ...p, ...edit(p), lastAt: now() }
  if (!next.completedAt && next.heard.length >= next.totals.sections && next.explored && next.passed.length >= next.totals.questions) next.completedAt = now()
  return { lessons: { ...r.lessons, [id]: next } }
})

export const learn = {
  open: (lesson: Lesson) => change((r) => (r.lessons[lesson.id] ? {} : { lessons: { ...r.lessons, [lesson.id]: { mapVersion: lesson.version, step: STEPS[0], index: 0, heard: [], explored: false, passed: [], totals: { sections: lesson.sections.length, questions: lesson.questions.length }, startedAt: now(), lastAt: now(), completedAt: null } } })),
  place: (id: string, step: LessonProgress['step'], index: number) => changeLesson(id, () => ({ step, index })),
  heard: (id: string, sectionId: string) => changeLesson(id, (p) => ({ heard: [...new Set([...p.heard, sectionId])] })),
  explored: (id: string) => changeLesson(id, () => ({ explored: true })),
  passed: (id: string, questionId: string) => changeLesson(id, (p) => ({ passed: [...new Set([...p.passed, questionId])] })),
  attempt: (a: Omit<Attempt, 'at'>) => change((r) => ({ attempts: [...r.attempts, { ...a, at: now() }] })),
  used: (format: Format, lessonId: string) => change((r) => ({ usage: [...r.usage, { at: now(), format, lessonId }] })),
  feedback: (f: Omit<Feedback, 'at'>) => change((r) => ({ feedback: [...r.feedback, { ...f, at: now() }] })),
  bookmark: (id: string) => change((r) => ({ bookmarks: r.bookmarks.includes(id) ? r.bookmarks.filter((b) => b !== id) : [...r.bookmarks, id] })),
  /** Opens a rescue, or carries on with an unfinished one for the same difficulty. */
  startRescue: (s: Pick<RescueSession, 'conceptId' | 'lessonId' | 'questionId'>) => {
    const open = getRecord().rescues.find((x) => x.conceptId === s.conceptId && x.lessonId === s.lessonId && x.questionId === s.questionId && !x.finishedAt)
    if (!open) change((r) => ({ rescues: [...r.rescues, { ...s, id: `r${r.rescues.length + 1}`, startedAt: now(), finishedAt: null, outcome: 'learning' }] }))
  },
  practised: (conceptId: string) => change((r) => ({ rescues: r.rescues.map((x) => (x.conceptId === conceptId && !x.finishedAt ? { ...x, finishedAt: now(), outcome: 'practised' } : x)) })),
  /** The original question was asked again after a rescue. */
  rechecked: (lessonId: string, questionId: string, correct: boolean) => change((r) => ({ rescues: r.rescues.map((x) => (x.lessonId === lessonId && x.questionId === questionId && x.outcome === 'practised' ? { ...x, outcome: correct ? 'resolved' : 'still-hard' } : x)) })),
}
