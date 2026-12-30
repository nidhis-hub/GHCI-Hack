// Deterministic checks. These run on every draft and after every edit,
// whether or not an AI provider is configured.
import type { EchoMapContent, Flag, SectionKey } from '../shared/echomap.ts'
import { isHeart } from '../shared/heart.ts'
import { LANGUAGES, type Language } from '../shared/portal.ts'

const normalise = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()

const numbersIn = (s: string): number[] => (s.replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number)

/** Counts atoms in one side of a chemical equation, or returns null if it cannot be read. */
export function countAtoms(side: string): Record<string, number> | null {
  const total: Record<string, number> = {}
  for (const raw of side.split(/\s*\+\s*/)) {
    const term = raw.replace(/\((?:s|l|g|aq)\)/g, '').replace(/\s/g, '')
    const match = /^(\d*)(.+)$/.exec(term)
    if (!match) return null
    const stack: Record<string, number>[] = [{}]
    const tokens = match[2].match(/[A-Z][a-z]?\d*|\(|\)\d*/g)
    if (!tokens || tokens.join('') !== match[2]) return null
    for (const token of tokens) {
      if (token === '(') stack.push({})
      else if (token.startsWith(')')) {
        const group = stack.pop()
        const parent = stack.at(-1)
        if (!group || !parent) return null
        for (const [el, n] of Object.entries(group)) parent[el] = (parent[el] ?? 0) + n * Number(token.slice(1) || 1)
      } else {
        const [, el, n] = /^([A-Z][a-z]?)(\d*)$/.exec(token)!
        const top = stack.at(-1)!
        top[el] = (top[el] ?? 0) + Number(n || 1)
      }
    }
    if (stack.length !== 1) return null
    for (const [el, n] of Object.entries(stack[0])) total[el] = (total[el] ?? 0) + n * Number(match[1] || 1)
  }
  return total
}

export function checkBalance(expression: string): string | null {
  const sides = expression.split(/->|→|=/)
  if (sides.length !== 2) return 'The equation needs one arrow with something on each side.'
  const [left, right] = sides.map((s) => countAtoms(s.trim()))
  if (!left || !right) return 'The equation could not be read, so its atoms were not counted.'
  const wrong = [...new Set([...Object.keys(left), ...Object.keys(right)])].filter((el) => (left[el] ?? 0) !== (right[el] ?? 0))
  if (!wrong.length) return null
  return `Not balanced: ${wrong.map((el) => `${el} is ${left[el] ?? 0} on the left and ${right[el] ?? 0} on the right`).join('; ')}.`
}

/** Text is required only in the languages chosen for the lesson. */
export function runRules(content: EchoMapContent, passage: string, languages: readonly Language[] = LANGUAGES): Flag[] {
  const flags: Flag[] = []
  const text = normalise(passage)
  const known = new Set(numbersIn(passage))

  const add = (section: SectionKey, itemId: string, itemName: string, kind: Flag['kind'], message: string) => {
    const id = `rule:${section}:${itemId}:${message}`
    if (!flags.some((f) => f.id === id)) flags.push({ id, section, itemId, itemName: itemName || 'Untitled item', kind, message, origin: 'rule', dismissed: null })
  }
  const source = (section: SectionKey, itemId: string, name: string, quote: string) => {
    if (!quote.trim()) add(section, itemId, name, 'unsupported', 'No source in the passage. Confirm this fact or remove it.')
    else if (!text.includes(normalise(quote))) add(section, itemId, name, 'unsupported', 'The quoted source is not in the passage.')
  }
  const need = (section: SectionKey, itemId: string, name: string, fields: Record<string, string>) => {
    const missing = Object.entries(fields).filter(([, v]) => !v.trim()).map(([k]) => k)
    if (missing.length) add(section, itemId, name, 'missing', `Missing: ${missing.join(', ')}.`)
  }
  const numbers = (section: SectionKey, itemId: string, name: string, values: number[]) => {
    const unknown = [...new Set(values.filter((n) => !known.has(n)))]
    if (unknown.length) add(section, itemId, name, 'inconsistent', `Not in the passage: ${unknown.join(', ')}. Check the value.`)
  }

  for (const c of content.concepts.items) {
    source('concepts', c.id, c.name, c.sourceQuote)
    need('concepts', c.id, c.name, {
      name: c.name, 'key term': c.keyTerm, 'English explanation': c.text.en.short, 'English example': c.text.en.example,
      ...(languages.includes('mr') && { 'Marathi name': c.nameMr, 'Marathi explanation': c.text.mr.short, 'Marathi example': c.text.mr.example }),
      ...(languages.includes('hi') && { 'Hindi name': c.nameHi, 'Hindi explanation': c.text.hi.short, 'Hindi example': c.text.hi.example }),
    })
    // A counted value such as "4 chambers" is often written as a word in the passage.
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
    numbers('concepts', c.id, c.name, numbersIn(c.value).filter((n) => !(words[n] && new RegExp(`\\b${words[n]}\\b`).test(text))))
  }
  for (const r of content.concepts.relationships) {
    source('concepts', r.id, `${r.from} → ${r.to}`, r.sourceQuote)
    need('concepts', r.id, `${r.from} → ${r.to}`, { from: r.from, relation: r.relation, to: r.to })
  }
  for (const d of content.diagrams.items) {
    need('diagrams', d.id, d.title, { title: d.title, introduction: d.introduction })
    if (!d.parts.length) add('diagrams', d.id, d.title, 'missing', 'The diagram has no parts.')
    const labels = new Set(d.parts.map((p) => normalise(p.label)))
    const drawn = isHeart(d.parts.map((p) => p.label))
    if (d.parts.some((p, i) => p.order < 1 || d.parts.findIndex((o) => o.order === p.order) !== i)) add('diagrams', d.id, d.title, 'inconsistent', 'Give every part its own place in the exploring order, starting at 1.')
    for (const p of d.parts) {
      const itemId = `${d.id}/${p.id}`
      source('diagrams', itemId, p.label, p.sourceQuote)
      need('diagrams', itemId, p.label, { label: p.label, ...(languages.includes('mr') && { 'Marathi label': p.labelMr }), function: p.function, position: p.position })
      const { x, y, width, height } = p.region
      if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 100 || y + height > 100) add('diagrams', itemId, p.label, 'inconsistent', 'The touch region goes outside the diagram.')
      // A diagram with its own drawing is felt by its shapes, not by these boxes.
      else if (!drawn && (width < 14 || height < 10)) add('diagrams', itemId, p.label, 'doubtful', 'The touch region may be too small to find by finger.')
    }
    for (const r of d.relationships) {
      const itemId = `${d.id}/${r.id}`
      source('diagrams', itemId, `${r.from} → ${r.to}`, r.sourceQuote)
      const unknown = [r.from, r.to].filter((n) => !labels.has(normalise(n)))
      if (unknown.length) add('diagrams', itemId, `${r.from} → ${r.to}`, 'inconsistent', `Not a part of this diagram: ${unknown.join(', ')}.`)
    }
  }
  for (const g of content.graphs.items) {
    source('graphs', g.id, g.title, g.sourceQuote)
    need('graphs', g.id, g.title, { title: g.title, 'horizontal label': g.xLabel, 'vertical label': g.yLabel, 'horizontal unit': g.xUnit, 'vertical unit': g.yUnit, pattern: g.pattern })
    if (g.points.length < 2) add('graphs', g.id, g.title, 'missing', 'A graph needs at least two points.')
    if (g.type === 'line' && g.points.some((p, i) => i > 0 && p.x <= g.points[i - 1].x)) add('graphs', g.id, g.title, 'inconsistent', 'Horizontal values must increase from one point to the next.')
    if (g.minPitchHz >= g.maxPitchHz) add('graphs', g.id, g.title, 'inconsistent', 'The lowest pitch must be below the highest pitch.')
    numbers('graphs', g.id, g.title, g.points.flatMap((p) => [p.x, p.y]))
  }
  for (const e of content.equations.items) {
    source('equations', e.id, e.title, e.sourceQuote)
    need('equations', e.id, e.title, { title: e.title, expression: e.expression, 'spoken form': e.spoken })
    if (!e.symbols.length || e.symbols.some((s) => !s.symbol.trim() || !s.meaning.trim())) add('equations', e.id, e.title, 'missing', 'Every symbol needs a meaning.')
    if (e.kind === 'chemical' && e.expression.trim()) {
      const problem = checkBalance(e.expression)
      if (problem) add('equations', e.id, e.title, 'inconsistent', problem)
    }
    numbers('equations', e.id, e.title, numbersIn(e.example))
  }
  for (const t of content.tables.items) {
    source('tables', t.id, t.title, t.sourceQuote)
    need('tables', t.id, t.title, { title: t.title, pattern: t.pattern })
    if (t.headings.length === 0 || t.rows.length === 0) add('tables', t.id, t.title, 'missing', 'The table needs headings and rows.')
    if (t.rows.some((r) => r.length !== t.headings.length)) add('tables', t.id, t.title, 'inconsistent', 'Some rows do not match the headings.')
    if ([...t.headings, ...t.rows.flat()].some((cell) => !cell.trim())) add('tables', t.id, t.title, 'missing', 'Some cells are empty.')
    numbers('tables', t.id, t.title, t.rows.flat().flatMap(numbersIn))
  }
  for (const p of content.prerequisites.items) {
    source('prerequisites', p.id, p.concept, p.sourceQuote)
    need('prerequisites', p.id, p.concept, { concept: p.concept, 'needed for': p.neededFor, why: p.why })
  }
  for (const m of content.learning.mistakes) {
    source('learning', m.id, m.mistake, m.sourceQuote)
    need('learning', m.id, m.mistake, { mistake: m.mistake, reason: m.why, correction: m.correction })
  }
  for (const q of content.learning.questions) {
    source('learning', q.id, q.question, q.sourceQuote)
    need('learning', q.id, q.question, { question: q.question, explanation: q.explanation })
    if (q.options.length < 2 || q.options.some((o) => !o.trim())) add('learning', q.id, q.question, 'missing', 'Give at least two answer options, with no blanks.')
    if (q.answer < 0 || q.answer >= q.options.length) add('learning', q.id, q.question, 'inconsistent', 'The right answer is not one of the options.')
  }
  return flags
}

/** Re-runs the rules, keeping AI flags and any decisions the teacher already made. */
export function refreshFlags(content: EchoMapContent, passage: string, previous: Flag[], languages: readonly Language[]): Flag[] {
  const dismissed = new Map(previous.map((f) => [f.id, f.dismissed]))
  const rules = runRules(content, passage, languages).map((f) => ({ ...f, dismissed: dismissed.get(f.id) ?? null }))
  return [...rules, ...previous.filter((f) => f.origin === 'ai')]
}
