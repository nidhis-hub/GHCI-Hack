// Turns an approved EchoMap into the script a student hears, in order. The preview shows
// it, and the recordings are made from it, so both always say the same.
// Only concepts are written in three languages. The rest is read in English until
// translations are part of the EchoMap format; nothing is translated without a teacher.
import type { EchoMapContent, Reference } from './echomap.ts'
import type { Language } from './portal.ts'

export interface LessonLine { key: string; text: string }
export interface LessonStep { key: string; spoken: Language; title: string; lines: LessonLine[] }

const line = (key: string, text: string): LessonLine => ({ key, text: text.trim() })
const sentence = (s: string) => (/[.!?।]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`)

export function compileLesson(content: EchoMapContent, { topic }: Pick<Reference, 'topic'>, language: Language): LessonStep[] {
  const english = (key: string, title: string, lines: LessonLine[]): LessonStep => ({ key, spoken: 'en', title, lines })
  const steps: LessonStep[] = [
    english('introduction', topic, []),
    ...content.concepts.items.map((c): LessonStep => {
      const name = { en: c.name, mr: c.nameMr, hi: c.nameHi }[language]
      const { short, detailed, example } = c.text[language]
      return { key: `concept-${c.id}`, spoken: language, title: language !== 'en' && c.keyTerm ? `${name} (${c.keyTerm})` : name, lines: [line('short', short), line('detailed', detailed), line('example', example)] }
    }),
    ...content.diagrams.items.map((d) => english(`diagram-${d.id}`, `Explore: ${d.title}`, [
      line('introduction', d.introduction),
      ...[...d.parts].sort((a, b) => a.order - b.order).map((p) => line(`part-${p.id}`, [p.label, p.position, p.function].filter((x) => x.trim()).map(sentence).join(' '))),
      ...d.relationships.map((r) => line(`relationship-${r.id}`, sentence(r.description.trim() || `${r.from} ${r.relation} ${r.to}`))),
    ])),
    ...content.graphs.items.map((g) => english(`graph-${g.id}`, `Listen: ${g.title}`, [line('axes', `${g.xLabel} in ${g.xUnit}, against ${g.yLabel} in ${g.yUnit}.`), line('pattern', g.pattern)])),
    ...content.equations.items.map((e) => english(`equation-${e.id}`, `Equation: ${e.title}`, [
      line('spoken', e.spoken), line('operators', e.operators),
      ...e.symbols.map((s, i) => line(`symbol-${i + 1}`, `${s.symbol} is ${s.meaning}${s.unit ? `, in ${s.unit}` : ''}.`)), line('example', e.example),
    ])),
    ...content.tables.items.map((t) => english(`table-${t.id}`, `Table: ${t.title}`, [
      line('headings', `Headings: ${t.headings.join(', ')}.`), line('pattern', t.pattern), ...t.rows.map((r, i) => line(`row-${i + 1}`, `${r.join(', ')}.`)),
    ])),
    ...content.learning.questions.map((q) => english(`question-${q.id}`, 'Question', [line('question', q.question), ...q.options.map((o, i) => line(`option-${i + 1}`, `Press ${i + 1} for ${sentence(o)}`)), line('explanation', q.explanation)])),
  ]
  return steps.map((s) => ({ ...s, lines: s.lines.filter((l) => l.text) }))
}

export interface Segment { segment: string; spoken: Language; text: string }
/** Speech services accept about 2,500 characters at once, so longer text is cut between sentences. */
export function segmentsOf(steps: LessonStep[], limit = 2000): Segment[] {
  const cut = (text: string): string[] => {
    const parts: string[] = []
    for (const piece of text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]) {
      if (parts.length && parts.at(-1)!.length + piece.length <= limit) parts[parts.length - 1] += piece
      else for (let i = 0; i < piece.length; i += limit) parts.push(piece.slice(i, i + limit))
    }
    return parts.map((p) => p.trim()).filter(Boolean)
  }
  return steps.flatMap((s) => [line('title', s.title), ...s.lines].filter((l) => l.text).flatMap((l) =>
    cut(l.text).map((text, i) => ({ segment: `${s.key}/${l.key}${i ? `/${i + 1}` : ''}`, spoken: s.spoken, text }))))
}
