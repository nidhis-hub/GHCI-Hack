// Turns an approved lesson from the server into what the screens show. It rearranges approved
// words and never adds facts of its own.
import { countFormula } from '../learning/chemistry.ts'
import { canSpeakMath, speakMath } from '../learning/spokenMath.ts'
import { axis, isHeart, partByName, type Idea as SharedIdea, type LessonDiagram, type LessonEquation, type LessonParts, type LessonQuestion } from '../shared.ts'
import { E, L, type Activity, type ArtKey, type ChemicalEquation, type Diagram, type EquationSymbol, type Formula, type Idea, type Lesson, type LessonRef, type Question, type Recordings } from './types.ts'

/** Drawings exist for these diagrams. They are used only if every approved part has a shape. */
const drawings: Record<Exclude<ArtKey, 'heart'>, Record<string, string>> = {
  pump: { handle: 'handle', spout: 'spout', piston: 'piston', 'foot valve': 'valve' },
}
const trimmed = (s: string) => s.trim().replace(/[.।]$/, '')

function toDiagram(d: LessonDiagram): Diagram {
  const heart = isHeart(d.parts.map((p) => p.label))
  const drawn = heart ? undefined : (Object.keys(drawings) as (keyof typeof drawings)[]).find((k) => d.parts.length > 0 && d.parts.every((p) => drawings[k][p.label.toLowerCase()]))
  const art: ArtKey | null = heart ? 'heart' : (drawn ?? null)
  return {
    kind: 'diagram', id: d.id, art, title: d.title, intro: d.introduction, links: d.relationships.map((r) => r.text),
    parts: d.parts.map((p) => {
      const inHeart = heart ? partByName(p.label) : undefined
      return {
      id: p.id, name: L(p.label, p.labelMr || p.label, inHeart?.name.hi ?? p.label), position: trimmed(p.position), job: trimmed(p.function), region: p.region, vibration: p.vibration,
      links: d.relationships.filter((r) => r.from === p.label || r.to === p.label).map((r) => r.text), shape: inHeart?.id ?? (drawn ? drawings[drawn][p.label.toLowerCase()] : null), main: !inHeart || inHeart.kind === 'chamber',
      }
    }),
  }
}

export function parseChemical(expression: string): Pick<ChemicalEquation, 'left' | 'right' | 'coefficients'> | null {
  const sides = expression.split(/->|→|=/).map((side) => side.split('+').map((x) => /^\s*(\d*)\s*([A-Za-z0-9()]+)\s*$/.exec(x)))
  if (sides.length !== 2) return null
  const all = sides.flat()
  try { for (const m of all) countFormula(m![2]) } catch { return null }
  const [left, right] = sides.map((s) => s.map((m) => m![2]))
  return { left, right, coefficients: all.map((m) => Number(m![1] || 1)) }
}
function calcOf(expression: string, symbols: EquationSymbol[]): Formula['calc'] {
  const m = /^\s*(\S+)\s*=\s*([^\s/÷×*]+)\s*([/÷×*])\s*([^\s/÷×*]+)\s*$/.exec(expression)
  const [result, a, b] = [m?.[1], m?.[2], m?.[4]].map((x) => symbols.find((s) => s.symbol === x))
  return m && result && a && b ? { op: m[3] === '/' || m[3] === '÷' ? '/' : '×', result, a, b } : null
}
function toEquation(e: LessonEquation): Formula | ChemicalEquation {
  const symbols = e.symbols.map((s) => ({ ...s, meaning: trimmed(s.meaning), unit: trimmed(s.unit) }))
  const shared = { id: e.id, title: e.title, symbols, operators: e.operators, example: e.example }
  const chemical = e.kind === 'chemical' ? parseChemical(e.expression) : null
  if (chemical) return { kind: 'chemical', ...shared, ...chemical, short: e.spoken }
  // Reading the signs aloud follows fixed rules, so Marathi and Hindi do not need a new approved text.
  const read = (l: 'mr' | 'hi') => (e.kind === 'formula' && canSpeakMath(e.expression) ? `${speakMath(e.expression, l)}.` : e.spoken)
  return { kind: 'formula', ...shared, expression: e.expression, short: L(e.spoken, read('mr'), read('hi')), calc: calcOf(e.expression, symbols) }
}

export function toActivities(a: LessonParts['activities']): Activity[] {
  return [
    ...a.diagrams.filter((d) => d.parts.length).map(toDiagram),
    ...a.graphs.map((g): Activity => ({ kind: 'graph', id: g.id, title: g.title, pattern: g.pattern, x: { label: g.xLabel, unit: g.xUnit }, y: { label: g.yLabel, unit: g.yUnit, ...axis(g.points.map((p) => p.y)) }, points: g.points, minHz: g.minHz, maxHz: g.maxHz })),
    ...a.equations.map(toEquation),
    ...a.tables.filter((t) => t.rows.length).map((t): Activity => ({ kind: 'table', id: t.id, title: t.title, pattern: t.pattern, headings: t.headings, rows: t.rows, numeric: t.headings.flatMap((_, c) => (t.rows.every((r) => r[c]?.trim() && Number.isFinite(Number(r[c]))) ? [c] : [])) })),
  ]
}
const toQuestion = (q: LessonQuestion): Question => ({ id: q.id, conceptId: q.conceptId, topicId: q.topicId, version: q.version, question: E(q.question), options: q.options.map(E), answer: q.answer, explain: E(q.explanation) })
const toIdea = (i: SharedIdea): Idea => ({ id: i.id, name: i.name, why: i.why, lesson: i.lesson, practice: i.questions.map(toQuestion) })

export function toLesson(ref: LessonRef, parts: LessonParts): Lesson {
  const { concepts, recordings } = parts.sections
  return {
    ...ref,
    sections: concepts.map((c) => {
      const mine: Recordings = {}
      const prefix = `concept-${c.id.split('.')[1]}/`
      for (const r of recordings) if (r.segment.startsWith(prefix)) (mine[r.language] ??= {})[r.segment.slice(prefix.length) as 'title'] = r.id
      return { id: c.id, title: c.name, term: c.term, short: c.short, detailed: c.detailed, example: c.example, recordings: mine }
    }),
    activities: toActivities(parts.activities), questions: parts.questions.questions.map(toQuestion), ideas: parts.questions.ideas.map(toIdea),
  }
}
