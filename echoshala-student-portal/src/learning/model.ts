// The learning record. Its shapes are ready to be sent to a shared server later.
import type { Text } from '../content/types.ts'

export type Step = 'listen' | 'explore' | 'check'
export const STEPS: Step[] = ['listen', 'explore', 'check']
export interface LessonProgress {
  mapVersion: number
  step: Step
  /** Place inside the step: which section, or which question. */
  index: number
  heard: string[]
  explored: boolean
  passed: string[]
  totals: { sections: number; questions: number }
  startedAt: string
  lastAt: string
  completedAt: string | null
}
export interface Attempt { at: string; questionId: string; conceptId: string; lessonId: string; correct: boolean; context: 'check' | 'diagnostic' | 'rescue' | 'recheck' | 'activity' }
export interface RescueSession { id: string; conceptId: string; lessonId: string | null; questionId: string | null; startedAt: string; finishedAt: string | null; outcome: 'learning' | 'practised' | 'resolved' | 'still-hard' }
export const FORMATS = ['touch', 'sound', 'audio', 'story'] as const
export type Format = (typeof FORMATS)[number]
export interface Usage { at: string; format: Format; lessonId: string }
export const FEEDBACK = ['understood', 'again', 'helpful', 'diagram-hard', 'practise'] as const
export type FeedbackKind = (typeof FEEDBACK)[number]
export interface Feedback { at: string; lessonId: string | null; kind: FeedbackKind }

export interface LearningRecord {
  studentId: string
  /** True while the record still contains made-up history for the demonstration. */
  sample: boolean
  lessons: Record<string, LessonProgress>
  bookmarks: string[]
  attempts: Attempt[]
  rescues: RescueSession[]
  usage: Usage[]
  feedback: Feedback[]
}
export const emptyRecord = (studentId: string): LearningRecord => ({ studentId, sample: false, lessons: {}, bookmarks: [], attempts: [], rescues: [], usage: [], feedback: [] })

export function percent(p: LessonProgress | undefined): number {
  if (!p) return 0
  if (p.completedAt) return 100
  const share = (n: number, of: number) => (of ? Math.min(1, n / of) : 0)
  return Math.min(99, Math.round(((share(p.heard.length, p.totals.sections) + (p.explored ? 1 : 0) + share(p.passed.length, p.totals.questions)) / 3) * 100))
}
export type Status = 'completed' | 'ongoing' | 'new'
export const statusOf = (p: LessonProgress | undefined): Status => (!p ? 'new' : p.completedAt ? 'completed' : 'ongoing')

/** What waits to be sent once a shared server exists. */
export const waitingToSync = (r: LearningRecord) => r.attempts.length + r.rescues.length + r.feedback.length + Object.keys(r.lessons).length
export interface Recommendation { id: string; title: Text; reason: Text; to: string; kind: 'rescue' | 'continue' | 'next' | 'revise' }
