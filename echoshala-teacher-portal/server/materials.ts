import type { EchoMapContent } from '../shared/echomap.ts'
import type { Language, TopicMaterials } from '../shared/portal.ts'

/** Checks that each visual in a lesson has the words a blind student needs in its place. */
export function describeMaterials(content: EchoMapContent): TopicMaterials['items'] {
  const missing = (checks: [string, boolean][]) => checks.filter(([, ok]) => !ok).map(([gap]) => gap)
  const has = (text: string) => text.trim() !== ''
  return [
    ...content.diagrams.items.map((d) => ({
      name: `Diagram: ${d.title}`,
      gaps: missing([
        ['no spoken introduction', has(d.introduction)],
        ['no parts to explore', d.parts.length > 0],
        ['some parts have no function or position', d.parts.every((p) => has(p.function) && has(p.position))],
      ]),
    })),
    ...content.graphs.items.map((g) => ({
      name: `Graph: ${g.title}`,
      gaps: missing([['the shape is not explained', has(g.pattern)], ['axis names or units are missing', [g.xLabel, g.xUnit, g.yLabel, g.yUnit].every(has)]]),
    })),
    ...content.equations.items.map((e) => ({ name: `Equation: ${e.title}`, gaps: missing([['no spoken form', has(e.spoken)]]) })),
    ...content.tables.items.map((t) => ({ name: `Table: ${t.title}`, gaps: missing([['the pattern is not explained', has(t.pattern)], ['headings are missing', t.headings.length > 0 && t.headings.every(has)]]) })),
  ]
}

export const explainedIn = (content: EchoMapContent, language: Language) =>
  content.concepts.items.length > 0 && content.concepts.items.every((c) => c.text[language].short.trim() && c.text[language].detailed.trim())
