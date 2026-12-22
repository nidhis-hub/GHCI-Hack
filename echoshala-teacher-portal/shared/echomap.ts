// The EchoMap format. This is the single definition used by the AI pipeline,
// the server and the portal. Future student surfaces should import it too.
import { z } from 'zod'

export const SECTION_KEYS = [
  'concepts',
  'diagrams',
  'graphs',
  'equations',
  'tables',
  'prerequisites',
  'learning',
] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export const SECTION_LABELS: Record<SectionKey, string> = {
  concepts: 'Concepts',
  diagrams: 'Diagrams',
  graphs: 'Graphs',
  equations: 'Equations',
  tables: 'Tables',
  prerequisites: 'Prerequisites',
  learning: 'Mistakes and questions',
}

const id = z.string().describe('Short unique id, e.g. c1')
const sourceQuote = z
  .string()
  .describe('Exact words copied from the supplied passage that support this item. Empty if the passage does not support it.')

const explanation = z.object({
  short: z.string().describe('One simple sentence'),
  detailed: z.string().describe('Two or three simple sentences'),
  example: z.string().describe('An everyday example from village life, or a very short story'),
})

export const relationshipSchema = z.object({
  id,
  from: z.string().describe('Name of the first concept or part'),
  relation: z.string().describe('e.g. prevents backflow into'),
  to: z.string().describe('Name of the second concept or part'),
  sourceQuote,
})

export const conceptSchema = z.object({
  id,
  kind: z.enum(['concept', 'part', 'value', 'term']),
  name: z.string(),
  nameMr: z.string().describe('Marathi name'),
  nameHi: z.string().describe('Hindi name'),
  keyTerm: z.string().describe('English key term the student should learn'),
  value: z.string().describe('Numeric value, or empty'),
  unit: z.string().describe('Unit, or empty'),
  text: z.object({ en: explanation, mr: explanation, hi: explanation }),
  sourceQuote,
})

export const diagramPartSchema = z.object({
  id,
  label: z.string(),
  labelMr: z.string(),
  function: z.string(),
  position: z.string().describe('Position in words, e.g. lower left'),
  region: z
    .object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
    .describe('Simplified touch region as percentages (0 to 100) of the diagram'),
  vibration: z.enum(['short', 'double', 'long']),
  sourceQuote,
})

export const diagramSchema = z.object({
  id,
  title: z.string(),
  type: z.enum(['biological', 'scientific', 'geographical']),
  introduction: z.string().describe('Spoken overview before exploring'),
  parts: z.array(diagramPartSchema),
  relationships: z.array(relationshipSchema),
})

export const graphSchema = z.object({
  id,
  title: z.string(),
  type: z.enum(['line', 'bar', 'scatter']),
  xLabel: z.string(),
  xUnit: z.string(),
  yLabel: z.string(),
  yUnit: z.string(),
  points: z.array(z.object({ x: z.number(), y: z.number() })),
  pattern: z.string().describe('What the shape means, in words'),
  minPitchHz: z.number().describe('Pitch of the lowest value, normally 200'),
  maxPitchHz: z.number().describe('Pitch of the highest value, normally 1000'),
  sourceQuote,
})

export const equationSchema = z.object({
  id,
  title: z.string(),
  kind: z.enum(['formula', 'chemical']),
  expression: z.string().describe('e.g. P = F / A, or 2H2 + O2 -> 2H2O'),
  spoken: z.string().describe('How to read it aloud'),
  operators: z.string().describe('What the operators mean here'),
  symbols: z.array(z.object({ symbol: z.string(), meaning: z.string(), unit: z.string() })),
  example: z.string().describe('Worked example, or empty'),
  sourceQuote,
})

export const tableSchema = z.object({
  id,
  title: z.string(),
  headings: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  pattern: z.string().describe('The pattern to hear before the rows'),
  sourceQuote,
})

export const prerequisiteSchema = z.object({
  id,
  concept: z.string().describe('Earlier idea the student needs first'),
  neededFor: z.string().describe('Which concept in this map depends on it'),
  why: z.string(),
  sourceQuote,
})

export const mistakeSchema = z.object({
  id,
  mistake: z.string().describe('A predicted misunderstanding, not an observed one'),
  why: z.string().describe('Why a student might think this'),
  correction: z.string(),
  teachingTip: z.string(),
  sourceQuote,
})

export const questionSchema = z.object({
  id,
  kind: z.enum(['diagnostic', 'practice']),
  question: z.string(),
  options: z.array(z.string()).describe('Three or four options for keypad answers'),
  answer: z.number().int().describe('Zero-based index of the right option'),
  explanation: z.string(),
  sourceQuote,
})

export const sectionSchemas = {
  concepts: z.object({ items: z.array(conceptSchema), relationships: z.array(relationshipSchema) }),
  diagrams: z.object({ items: z.array(diagramSchema) }),
  graphs: z.object({ items: z.array(graphSchema) }),
  equations: z.object({ items: z.array(equationSchema) }),
  tables: z.object({ items: z.array(tableSchema) }),
  prerequisites: z.object({ items: z.array(prerequisiteSchema) }),
  learning: z.object({ mistakes: z.array(mistakeSchema), questions: z.array(questionSchema) }),
}

export const contentSchema = z.object(sectionSchemas)
export type EchoMapContent = z.infer<typeof contentSchema>
export type Concept = z.infer<typeof conceptSchema>
export type Diagram = z.infer<typeof diagramSchema>
export type Graph = z.infer<typeof graphSchema>

const required = z.string().trim().min(1).max(200)
export const referenceSchema = z.object({
  subject: required,
  chapterNumber: z.number().int().min(1).max(99),
  chapterName: required,
  topic: required,
  textbook: required,
  page: z.string().trim().min(1).max(40),
})
export type Reference = z.infer<typeof referenceSchema>

export const STATUSES = ['Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected'] as const
export type MapStatus = (typeof STATUSES)[number]

export interface Flag {
  id: string
  section: SectionKey
  itemId: string
  itemName: string
  kind: 'unsupported' | 'missing' | 'inconsistent' | 'doubtful'
  message: string
  origin: 'rule' | 'ai'
  dismissed: { by: string; at: string } | null
}

export interface SectionReview {
  state: 'unreviewed' | 'verified' | 'changes'
  comment: string
  by: string | null
  at: string | null
}

export interface MapVersion {
  version: number
  status: MapStatus
  reference: Reference
  passage: string
  content: EchoMapContent
  flags: Flag[]
  reviews: Record<SectionKey, SectionReview>
  generator: { provider: string; model: string; mode: 'live' | 'sample' }
  generatedAt: string
  updatedAt: string
  verifiedBy: string | null
  approvedAt: string | null
  rejectionReason: string | null
}

export interface EchoMap {
  id: string
  synthetic: boolean
  versions: MapVersion[]
}
