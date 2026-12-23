// The learning record: the student's events, added up by the same rules the server uses.
// What the student sees = what the server has confirmed + what still waits to be sent.
import type { Lesson, LessonRef, Question } from '../content/types.ts'
import { idb } from '../services/idb.ts'
import { newId } from '../services/ids.ts'
import { applyEvent, emptyRecord, type Action, type AnswerContext, type FeedbackKind, type Format, type LearningRecord, type LessonProgress, type RescueSession, type ServerEvent, type StudentEvent, type SyncResult } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'

interface Confirmed { record: LearningRecord; cursor: number }
interface Waiting { key: string; event: StudentEvent; sent: boolean }
let confirmed: Confirmed | null = null
let waiting: Waiting[] = []
const store = createStore<LearningRecord | null>(null)
/** How many things this device has not finished sending. */
const pending = createStore(0)
export const useMaybeRecord = () => useStore(store)
export const useRecord = () => useMaybeRecord()!
export const getRecord = () => store.get()!
export const usePending = () => useStore(pending)
export const getPending = () => pending.get()
export const onPending = pending.subscribe

/** Storage can be full or blocked. The record then lasts for this visit, and still reaches the server. */
const quietly = (work: Promise<unknown>) => void work.catch(() => {})
const show = () => { store.set(waiting.map((w) => w.event).reduce(applyEvent, confirmed!.record)); pending.set(waiting.length) }

/** Resolves to false if this device knew nothing about the student before. */
export async function openRecord(studentId: string): Promise<boolean> {
  const [saved, queue] = await Promise.all([idb.get<Confirmed>('progress', studentId).catch(() => undefined), idb.all<Waiting>('outbox', `${studentId}/`).catch(() => [])])
  // A second opening must not replace what has been learned since the first.
  if (store.get()?.studentId !== studentId) {
    confirmed = saved ?? { record: emptyRecord(studentId), cursor: 0 }
    waiting = queue.map((w) => ({ ...w, sent: false }))
    show()
  }
  return saved !== undefined
}
export function closeRecord() { confirmed = null; waiting = []; store.set(null); pending.set(0) }
/** Removes this student's record from the device. The server keeps what it has received. */
export const forgetRecord = (studentId: string) => Promise.all([idb.delete('progress', studentId), idb.deleteUnder('outbox', `${studentId}/`), idb.delete('cache', `questions/${studentId}`)])

let count = 0
function add(action: Action) {
  if (!confirmed) return
  const event = { ...action, id: newId(), at: new Date().toISOString() } as StudentEvent
  const { studentId } = confirmed.record
  // Keys sort in the order things happened, also after a restart.
  const w: Waiting = { key: `${studentId}/${String(Date.now()).padStart(15, '0')}-${String(count++).padStart(6, '0')}`, event, sent: false }
  waiting = [...waiting, w]
  quietly(idb.put('outbox', w.key, w))
  store.set((r) => applyEvent(r!, event))
  pending.set(waiting.length)
}

// ---- Used by services/sync.ts ----
export const cursorNow = () => confirmed?.cursor ?? 0
export const unsent = () => waiting.filter((w) => !w.sent).map((w) => w.event)
/** Refused events are dropped, or they would be sent again for ever. Returns how many there were. */
export function settle(results: SyncResult[]): number {
  const status = new Map(results.map((r) => [r.id, r.status]))
  const refused = waiting.filter((w) => status.get(w.event.id) === 'rejected')
  for (const w of refused) quietly(idb.delete('outbox', w.key))
  waiting = waiting.filter((w) => !refused.includes(w)).map((w) => (status.has(w.event.id) ? { ...w, sent: true } : w))
  if (refused.length) show()
  return refused.length
}
/** An event leaves the waiting list only when it comes back from the server, so it is never counted twice or lost. */
export function confirm(events: (StudentEvent | ServerEvent)[], cursor: number) {
  if (!confirmed || cursor <= confirmed.cursor) return
  confirmed = { record: events.reduce(applyEvent, confirmed.record), cursor }
  const back = new Set(events.map((e) => e.id))
  const { studentId } = confirmed.record
  const gone = waiting.filter((w) => back.has(w.event.id))
  waiting = waiting.filter((w) => !back.has(w.event.id))
  quietly(idb.put('progress', studentId, confirmed).then(() => Promise.all(gone.map((w) => idb.delete('outbox', w.key)))))
  show()
}

// ---- What the screens report ----
const about = ({ topicId, version }: LessonRef): LessonRef => ({ topicId, version })
const progressOf = (l: LessonRef) => { const p = getRecord().lessons[l.topicId]; return p?.mapVersion === l.version ? p : undefined }
export const learn = {
  chapter: (chapterId: string) => add({ type: 'chapter_opened', chapterId }),
  open: (l: Lesson) => {
    add({ type: 'topic_opened', ...about(l) })
    const old = getRecord().lessons[l.topicId]
    if (!old || old.mapVersion < l.version) add({ type: 'lesson_started', ...about(l), sections: l.sections.length, questions: l.questions.length, activities: l.activities.length })
  },
  place: (l: LessonRef, step: LessonProgress['step'], index: number) => { const p = progressOf(l); if (p && (p.step !== step || p.index !== index)) add({ type: 'place', ...about(l), step, index }) },
  audio: (l: LessonRef, key: string) => add({ type: 'audio_played', ...about(l), key, replay: progressOf(l)?.heard.includes(key) ?? false }),
  heard: (l: LessonRef, key: string) => { if (!progressOf(l)?.heard.includes(key)) add({ type: 'section_heard', ...about(l), key }) },
  explored: (l: LessonRef) => { if (!progressOf(l)?.explored) add({ type: 'explored', ...about(l) }) },
  passed: (l: LessonRef, questionId: string) => { if (!progressOf(l)?.passed.includes(questionId)) add({ type: 'passed', ...about(l), questionId }) },
  answer: (q: Question, choice: number, context: AnswerContext, via: 'button' | 'voice') => add({ type: 'answer', ...about(q), questionId: q.id, conceptId: q.conceptId, choice, correct: choice === q.answer, context, via }),
  used: (l: LessonRef, format: Format) => add({ type: 'format_used', ...about(l), format }),
  part: (l: LessonRef, diagramId: string, partId: string, how: 'selected' | 'revisited' | 'replayed') => { add({ type: 'diagram_part', ...about(l), diagramId, partId, how }); learn.used(l, 'touch') },
  partAnswer: (l: LessonRef, diagramId: string, partId: string, choice: string) => add({ type: 'diagram_answer', ...about(l), diagramId, partId, choice }),
  graph: (l: LessonRef, graphId: string, how: 'whole' | 'guided' | 'point') => { add({ type: 'graph_played', ...about(l), graphId, how }); learn.used(l, 'sound') },
  drew: (l: LessonRef, graphId: string, values: number[]) => add({ type: 'graph_drawn', ...about(l), graphId, values }),
  equation: (l: LessonRef, equationId: string) => { add({ type: 'equation_explored', ...about(l), equationId }); learn.used(l, 'audio') },
  table: (l: LessonRef, tableId: string) => { add({ type: 'table_explored', ...about(l), tableId }); learn.used(l, 'audio') },
  feedback: (topicId: string | null, kind: FeedbackKind) => add({ type: 'feedback', topicId, kind }),
  bookmark: (topicId: string) => add({ type: 'bookmark', topicId, on: !getRecord().bookmarks.includes(topicId) }),
  downloaded: (l: LessonRef) => add({ type: 'pack_downloaded', ...about(l) }),
  /** Opens a rescue, or carries on with an unfinished one for the same difficulty. */
  startRescue: (l: LessonRef, s: Pick<RescueSession, 'ideaId' | 'conceptId' | 'questionId'>): string => {
    const open = getRecord().rescues.find((x) => x.ideaId === s.ideaId && x.conceptId === s.conceptId && x.lessonId === l.topicId && x.questionId === s.questionId && !x.finishedAt)
    if (open) return open.id
    const rescueId = newId()
    add({ type: 'rescue_started', ...about(l), rescueId, ...s })
    return rescueId
  },
  practised: (l: LessonRef, rescueId: string) => { if (getRecord().rescues.find((x) => x.id === rescueId)?.outcome === 'learning') add({ type: 'rescue_practised', ...about(l), rescueId }) },
  /** The original question was asked again after a rescue. */
  rechecked: (l: LessonRef, questionId: string, resolved: boolean) => {
    for (const x of getRecord().rescues) if (x.lessonId === l.topicId && x.questionId === questionId && (x.outcome === 'practised' || x.outcome === 'learning')) add({ type: 'rescue_finished', ...about(l), rescueId: x.id, resolved })
  },
}
