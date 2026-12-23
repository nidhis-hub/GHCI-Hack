// What the server and the Student Portal agree on: the shape of a lesson, the events a
// student's work is made of, and the rules that turn events into progress.
// This file uses no packages, so the Student Portal imports it as it is.
export type Language = 'en' | 'mr' | 'hi'
export type Text = Record<Language, string>

// ---- Lessons. Every id names its EchoMap: "<map id>.<item id>". ----
export interface LessonConcept { id: string; name: Text; term: string; value: string; unit: string; short: Text; detailed: Text; example: Text }
/** A finished recording. `segment` is the key used by shared/lesson.ts, such as "concept-c1/short". */
export interface LessonRecording { id: string; language: Language; segment: string; mime: string; bytes: number }
export interface LessonDiagram {
  id: string; title: string; introduction: string
  parts: { id: string; label: string; labelMr: string; function: string; position: string; region: { x: number; y: number; width: number; height: number }; vibration: 'short' | 'double' | 'long' }[]
  relationships: { id: string; from: string; to: string; text: string }[]
}
export interface Point { x: number; y: number }
export interface LessonGraph { id: string; title: string; xLabel: string; xUnit: string; yLabel: string; yUnit: string; points: Point[]; pattern: string; minHz: number; maxHz: number }
export interface LessonEquation {
  id: string; title: string; kind: 'formula' | 'chemical'; expression: string; spoken: string; operators: string; example: string
  symbols: { symbol: string; meaning: string; unit: string }[]
  /** Counted by code. Null for a formula, or if the equation cannot be read. */
  atoms: { element: string; left: number; right: number }[] | null
}
export interface LessonTable { id: string; title: string; headings: string[]; rows: string[][]; pattern: string }
export interface LessonQuestion { id: string; conceptId: string; topicId: string; version: number; kind: 'diagnostic' | 'practice'; question: string; options: string[]; answer: number; explanation: string }
/** An earlier idea that a concept rests on. `lesson` is null if no approved EchoMap explains it yet. */
export interface Idea {
  id: string; name: Text; why: string; neededFor: string[]; needs: string[]
  lesson: { topicId: string; version: number; short: Text; detailed: Text; example: Text } | null
  questions: LessonQuestion[]
}
export interface LessonParts {
  sections: { concepts: LessonConcept[]; recordings: LessonRecording[] }
  activities: { diagrams: LessonDiagram[]; graphs: LessonGraph[]; equations: LessonEquation[]; tables: LessonTable[] }
  questions: { questions: LessonQuestion[]; mistakes: { mistake: string; correction: string }[]; ideas: Idea[] }
}
export const PARTS = ['sections', 'activities', 'questions'] as const
export type PartName = (typeof PARTS)[number]
export interface LessonPart<K extends PartName = PartName> { topicId: string; mapId: string; version: number; part: K; value: LessonParts[K] }

export interface Catalogue {
  subjects: { id: string; title: string }[]
  /** `preparing` counts topics whose lesson no teacher has approved yet. */
  chapters: { id: string; subjectId: string; number: number | null; title: string; preparing: number }[]
  topics: { id: string; chapterId: string; mapId: string; title: string; version: number; approvedAt: string; bytes: number; demo: boolean; activities: ('diagram' | 'graph' | 'equation' | 'table')[] }[]
  concepts: { id: string; topicId: string; name: Text; needs: string[]; questions: number }[]
}

// ---- The student ----
export interface StudentPreferences {
  mode?: 'reader' | 'voice' | 'visual'
  guidance?: boolean; speakFocus?: boolean; guidanceRate?: number; lessonRate?: number; detail?: 'short' | 'detailed'
  haptics?: boolean; theme?: 'system' | 'light' | 'dark'; textSize?: 'normal' | 'large' | 'largest'; reduceMotion?: boolean
}
export interface StudentMe {
  id: string; code: string; name: string; language: Language; grade: string | null; accessibility: 'Blind' | 'Non-blind' | null; demo: boolean
  preferences: StudentPreferences; createdAt: string; updatedAt: string
}
export interface AskedQuestion {
  id: string; question: string; topicId: string | null; askedAt: string
  /** approved: answered from approved text. declined: not about this lesson. teacher: sent to the teacher. */
  route: 'approved' | 'declined' | 'teacher'
  status: 'Open' | 'Answered' | 'Resolved'
  answer: Text[]; replies: { text: string; by: string; at: string }[]
  /** True until the student has opened the newest reply. */
  unread: boolean
}

// ---- Events ----
export const STEPS = ['listen', 'explore', 'check'] as const
export type Step = (typeof STEPS)[number]
export const FORMATS = ['touch', 'sound', 'audio', 'story'] as const
export type Format = (typeof FORMATS)[number]
export const FEEDBACK = ['understood', 'again', 'helpful', 'diagram-hard', 'practise'] as const
export type FeedbackKind = (typeof FEEDBACK)[number]
export const CONTEXTS = ['check', 'diagnostic', 'rescue', 'recheck'] as const
export type AnswerContext = (typeof CONTEXTS)[number]

interface About { topicId: string; version: number }
/** `conceptId` and `correct` are worked out again by the server, which trusts only the choice. */
export type Action =
  | { type: 'chapter_opened'; chapterId: string }
  | About & { type: 'topic_opened' }
  | About & { type: 'lesson_started'; sections: number; questions: number; activities: number }
  | About & { type: 'place'; step: Step; index: number }
  | About & { type: 'audio_played'; key: string; replay: boolean }
  | About & { type: 'section_heard'; key: string }
  | About & { type: 'diagram_part'; diagramId: string; partId: string; how: 'selected' | 'revisited' | 'replayed' }
  | About & { type: 'diagram_answer'; diagramId: string; partId: string; choice: string }
  | About & { type: 'graph_played'; graphId: string; how: 'whole' | 'guided' | 'point' }
  | About & { type: 'graph_drawn'; graphId: string; values: number[] }
  | About & { type: 'equation_explored'; equationId: string }
  | About & { type: 'table_explored'; tableId: string }
  | About & { type: 'explored' }
  | About & { type: 'answer'; questionId: string; conceptId: string; choice: number; correct: boolean; context: AnswerContext; via: 'button' | 'voice' }
  | About & { type: 'passed'; questionId: string }
  | About & { type: 'rescue_started'; rescueId: string; ideaId: string; conceptId: string | null; questionId: string | null }
  | About & { type: 'rescue_practised'; rescueId: string }
  | About & { type: 'rescue_finished'; rescueId: string; resolved: boolean }
  | About & { type: 'format_used'; format: Format }
  | { type: 'feedback'; kind: FeedbackKind; topicId: string | null }
  | { type: 'bookmark'; topicId: string; on: boolean }
  | About & { type: 'pack_downloaded' }
export type StudentEvent = Action & { id: string; at: string }
/** Written only by the server. */
export interface ServerEvent { id: string; at: string; type: 'signed_in' | 'lesson_completed' | 'question_asked'; topicId?: string }

export const REJECTIONS = ['not_valid', 'no_such_lesson', 'no_such_item'] as const
export interface SyncResult { id: string; status: 'saved' | 'duplicate' | 'rejected'; reason?: (typeof REJECTIONS)[number] }

// ---- The learning record: what the events add up to ----
export interface LessonProgress {
  mapVersion: number; step: Step
  /** Place inside the step: which section, or which question. */
  index: number
  heard: string[]; explored: boolean; passed: string[]
  totals: { sections: number; questions: number; activities: number }
  startedAt: string; lastAt: string; completedAt: string | null
}
export interface Attempt { at: string; questionId: string; conceptId: string; lessonId: string; choice: number; correct: boolean; context: AnswerContext }
export interface RescueSession { id: string; ideaId: string; conceptId: string | null; lessonId: string; questionId: string | null; startedAt: string; finishedAt: string | null; outcome: 'learning' | 'practised' | 'resolved' | 'still-hard' }
export interface LearningRecord {
  studentId: string
  lessons: Record<string, LessonProgress>
  bookmarks: string[]; attempts: Attempt[]; rescues: RescueSession[]
  usage: Record<Format, number>
  feedback: { at: string; lessonId: string | null; kind: FeedbackKind }[]
}
export const emptyRecord = (studentId: string): LearningRecord => ({ studentId, lessons: {}, bookmarks: [], attempts: [], rescues: [], usage: { touch: 0, sound: 0, audio: 0, story: 0 }, feedback: [] })

const adding = <T>(list: T[], x: T) => (list.includes(x) ? list : [...list, x])
const byTime = (a: { at: string }, b: { at: string }) => a.at.localeCompare(b.at)

/** The one place where an event changes the record. The device and the server both use it. */
export function applyEvent(r: LearningRecord, e: StudentEvent | ServerEvent): LearningRecord {
  const lesson = (edit: (p: LessonProgress) => Partial<LessonProgress>): LearningRecord => {
    if (!('topicId' in e) || !('version' in e) || !e.topicId) return r
    const p = r.lessons[e.topicId]
    // Work on a version that has since been replaced no longer moves this lesson forward.
    if (!p || p.mapVersion !== e.version) return r
    const next = { ...p, ...edit(p), lastAt: e.at > p.lastAt ? e.at : p.lastAt }
    const { totals } = next
    if (!next.completedAt && next.heard.length >= totals.sections && (next.explored || !totals.activities) && next.passed.length >= totals.questions) next.completedAt = e.at
    return { ...r, lessons: { ...r.lessons, [e.topicId]: next } }
  }
  const rescue = (id: string, change: Partial<RescueSession>): LearningRecord => ({ ...r, rescues: r.rescues.map((x) => (x.id === id ? { ...x, ...change } : x)) })
  switch (e.type) {
    case 'lesson_started': {
      const old = r.lessons[e.topicId]
      if (old && old.mapVersion >= e.version) return r
      // A new version starts afresh. A lesson finished before stays finished.
      const fresh: LessonProgress = {
        mapVersion: e.version, step: 'listen', index: 0, heard: [], explored: false, passed: [], totals: { sections: e.sections, questions: e.questions, activities: e.activities },
        startedAt: old?.startedAt ?? e.at, lastAt: e.at, completedAt: old?.completedAt ?? null,
      }
      return { ...r, lessons: { ...r.lessons, [e.topicId]: fresh } }
    }
    case 'place': return lesson((p) => (e.at >= p.lastAt ? { step: e.step, index: e.index } : {}))
    case 'section_heard': return lesson((p) => ({ heard: adding(p.heard, e.key) }))
    case 'explored': return lesson(() => ({ explored: true }))
    case 'passed': return lesson((p) => ({ passed: adding(p.passed, e.questionId) }))
    case 'answer': {
      const attempt: Attempt = { at: e.at, questionId: e.questionId, conceptId: e.conceptId, lessonId: e.topicId, choice: e.choice, correct: e.correct, context: e.context }
      return { ...r, attempts: [...r.attempts, attempt].sort(byTime) }
    }
    case 'rescue_started':
      if (r.rescues.some((x) => x.id === e.rescueId)) return r
      return { ...r, rescues: [...r.rescues, { id: e.rescueId, ideaId: e.ideaId, conceptId: e.conceptId, lessonId: e.topicId, questionId: e.questionId, startedAt: e.at, finishedAt: null, outcome: 'learning' }] }
    case 'rescue_practised': return rescue(e.rescueId, { finishedAt: e.at, outcome: 'practised' })
    case 'rescue_finished': return rescue(e.rescueId, { finishedAt: e.at, outcome: e.resolved ? 'resolved' : 'still-hard' })
    case 'format_used': return { ...r, usage: { ...r.usage, [e.format]: r.usage[e.format] + 1 } }
    case 'feedback': return { ...r, feedback: [...r.feedback, { at: e.at, lessonId: e.topicId, kind: e.kind }] }
    case 'bookmark': return { ...r, bookmarks: e.on ? adding(r.bookmarks, e.topicId) : r.bookmarks.filter((b) => b !== e.topicId) }
    default: return r
  }
}

export function percent(p: LessonProgress | undefined): number {
  if (!p) return 0
  if (p.completedAt) return 100
  const { totals } = p
  const shares = [
    ...(totals.sections ? [Math.min(1, p.heard.length / totals.sections)] : []),
    ...(totals.activities ? [p.explored ? 1 : 0] : []),
    ...(totals.questions ? [Math.min(1, p.passed.length / totals.questions)] : []),
  ]
  return shares.length ? Math.min(99, Math.round((shares.reduce((a, b) => a + b, 0) / shares.length) * 100)) : 0
}
export type Status = 'completed' | 'ongoing' | 'new'
export const statusOf = (p: LessonProgress | undefined): Status => (!p ? 'new' : p.completedAt ? 'completed' : 'ongoing')

// ---- Reading the answers. Each function takes one concept's answers, oldest first. ----
type Mark = Pick<Attempt, 'correct'>
/** A gap: the last answer was wrong, or mistakes were repeated without two right answers since. */
export function isGap(answers: Mark[]): boolean {
  if (!answers.length) return false
  if (!answers.at(-1)!.correct) return true
  const lastWrong = answers.findLastIndex((a) => !a.correct)
  return answers.filter((a) => !a.correct).length >= 2 && answers.length - 1 - lastWrong < 2
}
export const isStrength = (answers: Mark[]) => answers.length >= 2 && answers.slice(-3).every((a) => a.correct)
export const hasImproved = (answers: Mark[]) => isStrength(answers.slice(-2)) && answers.some((a) => !a.correct)

/**
 * When Concept Rescue is offered: a wrong answer in a quick check, the same wrong option
 * chosen twice, or two wrong answers without two right ones since.
 */
export function rescueReason(answers: Attempt[]): 'diagnostic' | 'same-mistake' | 'two-wrong' | null {
  const last = answers.at(-1)
  if (!last || last.correct) return null
  if (last.context === 'diagnostic') return 'diagnostic'
  if (answers.slice(0, -1).some((a) => !a.correct && a.questionId === last.questionId && a.choice === last.choice)) return 'same-mistake'
  return isGap(answers) && answers.filter((a) => !a.correct).length >= 2 ? 'two-wrong' : null
}
/** The percent right among the last answers on a concept. The server uses the same rule (repositories/learning.ts). */
export function mastery(answers: Mark[], window = 10): number | null {
  const counted = answers.slice(-window)
  return counted.length ? Math.round((100 * counted.filter((a) => a.correct).length) / counted.length) : null
}

// ---- Spoken answers ----
const NUMBERS: string[][] = [
  ['1', '१', 'one', 'first', 'एक', 'पहिला', 'पहिले', 'पहला', 'पहले'], ['2', '२', 'two', 'second', 'दोन', 'दुसरा', 'दुसरे', 'दो', 'दूसरा'],
  ['3', '३', 'three', 'third', 'तीन', 'तिसरा', 'तिसरे', 'तीसरा'], ['4', '४', 'four', 'fourth', 'चार', 'चौथा', 'चौथे'],
]
const plain = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
/** The option a sentence names, or null if it fits none or more than one. Then the student is asked again. */
export function matchOption(heard: string, options: string[]): number | null {
  const said = ` ${plain(heard)} `
  if (!said.trim()) return null
  const exact = options.findIndex((o) => plain(o) === said.trim())
  if (exact >= 0) return exact
  const inside = options.flatMap((o, i) => (plain(o) && said.includes(` ${plain(o)} `) ? [i] : []))
  if (inside.length) return inside.length === 1 ? inside[0] : null
  // Numbers count only in short answers such as "option two", not inside a sentence about minutes.
  if (said.trim().split(' ').length > 3) return null
  const numbers = options.flatMap((_, i) => (NUMBERS[i]?.some((n) => said.includes(` ${n} `)) ? [i] : []))
  return numbers.length === 1 ? numbers[0] : null
}
