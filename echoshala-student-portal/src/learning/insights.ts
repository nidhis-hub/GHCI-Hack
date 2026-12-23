// Turns recorded answers into strengths, gaps and next steps. Every statement
// here comes from the record, and each recommendation carries its reason.
import { conceptById, getCatalogue, topicById, topicsOfSubject } from '../content/catalogue.ts'
import { L, type Concept, type Text } from '../content/types.ts'
import { FORMATS, hasImproved, isGap, isStrength, percent, statusOf, type Attempt, type Format, type LearningRecord } from '../shared.ts'

export interface Recommendation { id: string; title: Text; reason: Text; to: string; kind: 'rescue' | 'continue' | 'next' | 'revise' }

export const tested = (r: LearningRecord, conceptId: string) => r.attempts.filter((a) => a.conceptId === conceptId)

export interface Insight { concept: Concept; right: number; total: number }
const collect = (r: LearningRecord, keep: (a: Attempt[]) => boolean): Insight[] =>
  getCatalogue().concepts.map((concept) => ({ concept, attempts: tested(r, concept.id) })).filter((x) => keep(x.attempts)).map(({ concept, attempts }) => ({ concept, right: attempts.filter((a) => a.correct).length, total: attempts.length }))
export const gaps = (r: LearningRecord) => collect(r, isGap)
export const strengths = (r: LearningRecord) => collect(r, isStrength)
export const improvements = (r: LearningRecord) => collect(r, hasImproved)

/** Earlier ideas behind a difficulty. Ones already shown to be known are left out, unless that leaves none. */
export function missingFor(conceptId: string, r: LearningRecord): Concept[] {
  const needs = (conceptById(conceptId)?.needs ?? []).map(conceptById).filter((c) => c !== undefined)
  const unknown = needs.filter((c) => !isStrength(tested(r, c.id)) && !tested(r, c.id).at(-1)?.correct)
  return unknown.length ? unknown : needs
}

const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0)
export const overall = (r: LearningRecord) => average(getCatalogue().topics.map((t) => percent(r.lessons[t.id])))
export const subjectPercent = (r: LearningRecord, id: string) => average(topicsOfSubject(id).map((t) => percent(r.lessons[t.id])))
export const averageOf = (r: LearningRecord, ids: string[]) => average(ids.map((id) => percent(r.lessons[id])))

export const lastLesson = (r: LearningRecord) => {
  const open = Object.entries(r.lessons).filter(([id, p]) => statusOf(p) === 'ongoing' && topicById(id)).sort((a, b) => b[1].lastAt.localeCompare(a[1].lastAt))[0]
  return open ? topicById(open[0])! : null
}

export function recommend(r: LearningRecord): Recommendation[] {
  const out: Recommendation[] = []
  for (const { concept, right, total } of gaps(r)) {
    const wrong = total - right
    const first = missingFor(concept.id, r)[0]
    const lesson = topicById(concept.topicId)
    if (first) out.push({ id: `rescue-${concept.id}`, kind: 'rescue', title: first.name, to: `/rescue/${first.id}?for=${concept.id}`,
      reason: L(`You missed ${wrong} of ${total} questions on “${concept.name.en}”. This idea comes before it.`, `“${concept.name.mr}” यावरील ${total} पैकी ${wrong} प्रश्न चुकले. ही त्याआधीची कल्पना आहे.`, `“${concept.name.hi}” के ${total} में से ${wrong} प्रश्न गलत हुए। यह उससे पहले की बात है।`) })
    else if (lesson) out.push({ id: `revise-${concept.id}`, kind: 'revise', title: lesson.title, to: `/lesson/${lesson.id}?step=listen`,
      reason: L(`You missed ${wrong} of ${total} questions on “${concept.name.en}”. Listening again can help.`, `“${concept.name.mr}” यावरील ${total} पैकी ${wrong} प्रश्न चुकले. पुन्हा ऐकल्याने मदत होईल.`, `“${concept.name.hi}” के ${total} में से ${wrong} प्रश्न गलत हुए। दोबारा सुनने से मदद मिलेगी।`) })
  }
  const last = lastLesson(r)
  if (last) out.push({ id: `continue-${last.id}`, kind: 'continue', title: last.title, to: `/lesson/${last.id}`,
    reason: L(`You have finished ${percent(r.lessons[last.id])}% of it.`, `याचा ${percent(r.lessons[last.id])}% भाग झाला आहे.`, `इसका ${percent(r.lessons[last.id])}% पूरा हो चुका है।`) })
  const next = getCatalogue().topics.find((t) => !r.lessons[t.id])
  if (next) out.push({ id: `next-${next.id}`, kind: 'next', title: next.title, to: `/lesson/${next.id}`, reason: L('You have not started it yet.', 'हा अजून सुरू केलेला नाही.', 'इसे अभी शुरू नहीं किया है।') })
  // Two difficulties can rest on the same earlier idea.
  return out.filter((x, i) => out.findIndex((y) => y.to.split('?')[0] === x.to.split('?')[0]) === i)
}

/** Which formats this student has used. Null until there is enough to go on. */
export function formatUse(r: LearningRecord): { counts: Record<Format, number>; most: Format | null } {
  const counts = Object.fromEntries(FORMATS.map((f) => [f, r.usage[f]])) as Record<Format, number>
  const total = FORMATS.reduce((n, f) => n + counts[f], 0)
  const top = [...FORMATS].sort((a, b) => counts[b] - counts[a])[0]
  return { counts, most: total >= 8 && counts[top] / total >= 0.4 ? top : null }
}
