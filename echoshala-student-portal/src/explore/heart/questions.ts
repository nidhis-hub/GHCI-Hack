import type { Stage } from './logic.ts'
import type { LessonRef, Question, Text } from '../../content/types.ts'
import { HEART_QUESTIONS, partById, type HeartOption } from '../../../../echoshala-teacher-portal/shared/heart.ts'

const each = (make: (l: keyof Text) => string): Text => ({ en: make('en'), mr: make('mr'), hi: make('hi') })
const END: Text = { en: '.', mr: '.', hi: '।' }
/** Why a part is not the answer: what it does instead. */
const about = (id: string) => { const p = partById(id)!; return each((l) => `${p.name[l]}: ${p.short[l]}${END[l]}`) }
export const heartQuestions = ({ topicId, version }: LessonRef): Question[] => HEART_QUESTIONS.map((q) => ({
  id: q.id, conceptId: '', topicId, version, question: q.ask, answer: q.answer, explain: q.explain,
  options: q.options.map((o) => ('part' in o ? partById(o.part)!.name : o.text)), why: q.options.map((o) => ('part' in o ? about(o.part) : o.why)),
}))
/** Which picture goes with a question. */
export const stageOf = (id: string): Stage => HEART_QUESTIONS.find((q) => q.id === id)!.layer ?? 'extra'
/** The parts a question's options stand for, or null if the options are sentences. */
export const partsAsked = (id: string): string[] | null => { const o: HeartOption[] = HEART_QUESTIONS.find((q) => q.id === id)!.options; const ids = o.flatMap((x) => ('part' in x ? [x.part] : [])); return ids.length === o.length ? ids : null }
