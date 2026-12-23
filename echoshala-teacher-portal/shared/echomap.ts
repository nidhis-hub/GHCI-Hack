// The EchoMap format. This is the single definition used by the AI pipeline,
// the server and the portal. Future student surfaces should import it too.
import { z } from 'zod'
import { LANGUAGES } from './portal.ts'

/** Raise this when the shape of the content changes. It is stored with every version. */
export const SCHEMA_VERSION = 2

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

export const RELATIONSHIP_KINDS = ['structural', 'functional', 'dependency', 'cause'] as const

export const relationshipSchema = z.object({
  id,
  from: z.string().describe('Name of the first concept or part'),
  relation: z.string().describe('e.g. prevents backflow into'),
  to: z.string().describe('Name of the second concept or part'),
  kind: z.enum(RELATIONSHIP_KINDS).describe('structural: how parts are joined. functional: what one does to the other. dependency: one needs the other. cause: one makes the other happen'),
  direction: z.enum(['one-way', 'two-way']).describe('one-way: from acts on to. two-way: each acts on the other'),
  description: z.string().describe('The relationship as one simple sentence. Empty if the passage says nothing more'),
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
  order: z.number().int().describe('Place in guided exploration, starting at 1. Each part has its own number'),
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

/** English is always kept, because students learn the English key terms. */
export const mapLanguagesSchema = z.array(z.enum(LANGUAGES)).refine((l) => l.includes('en') && new Set(l).size === l.length)

export const STATUSES = ['Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected'] as const
export type MapStatus = (typeof STATUSES)[number]

const when = z.string().describe('ISO 8601 date and time')

export const flagSchema = z.object({
  id: z.string(),
  section: z.enum(SECTION_KEYS),
  itemId: z.string(),
  itemName: z.string(),
  kind: z.enum(['unsupported', 'missing', 'inconsistent', 'doubtful']),
  message: z.string(),
  origin: z.enum(['rule', 'ai']),
  dismissed: z.object({ by: z.string(), at: when }).nullable(),
})
export type Flag = z.infer<typeof flagSchema>

export const sectionReviewSchema = z.object({
  state: z.enum(['unreviewed', 'verified', 'changes']),
  comment: z.string(),
  by: z.string().nullable(),
  at: when.nullable(),
})
export type SectionReview = z.infer<typeof sectionReviewSchema>

/** manual: a teacher started from an empty draft. */
export const MODES = ['live', 'sample', 'manual'] as const

export const mapVersionSchema = z.object({
  version: z.number().int(),
  schemaVersion: z.number().int(),
  status: z.enum(STATUSES),
  reference: referenceSchema,
  passage: z.string(),
  languages: z.array(z.enum(LANGUAGES)).describe('The languages this lesson must be written in'),
  content: contentSchema,
  flags: z.array(flagSchema),
  reviews: z.record(z.enum(SECTION_KEYS), sectionReviewSchema),
  generator: z.object({ provider: z.string(), model: z.string(), mode: z.enum(MODES), checker: z.string().optional() }),
  generatedAt: when,
  updatedAt: when,
  submittedBy: z.string().nullable(),
  submittedAt: when.nullable(),
  verifiedBy: z.string().nullable(),
  approvedAt: when.nullable(),
  rejectionReason: z.string().nullable(),
})
export type MapVersion = z.infer<typeof mapVersionSchema>

export const echoMapSchema = z.object({ id: z.string(), synthetic: z.boolean(), versions: z.array(mapVersionSchema) })
export type EchoMap = z.infer<typeof echoMapSchema>

/** What a verification report looks at, in the order shown. */
export const CHECKS = ['schema', 'sources', 'missing', 'values', 'diagrams', 'equations', 'graphs', 'prerequisites', 'translations', 'mistakes', 'reference', 'ai'] as const
export const reportSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  at: when,
  by: z.string(),
  aiStatus: z.enum(['checked', 'not set up', 'failed']),
  checker: z.string().nullable(),
  checks: z.array(z.object({ key: z.enum(CHECKS), result: z.enum(['passed', 'attention', 'not needed', 'not checked']), count: z.number().int().describe('How many problems were found') })),
  flags: z.number().int().describe('Flags open when this report was made'),
  current: z.boolean().describe('False if the EchoMap has changed since'),
})
export type VerificationReport = z.infer<typeof reportSchema>

/** One changed field. For an added or removed item, field is empty and the whole item is given. */
export const contentChangeSchema = z.object({
  section: z.enum(SECTION_KEYS),
  itemId: z.string(),
  itemName: z.string(),
  change: z.enum(['added', 'changed', 'removed']),
  field: z.string(),
  before: z.unknown(),
  after: z.unknown(),
})
export type ContentChange = z.infer<typeof contentChangeSchema>
export const editSchema = contentChangeSchema.extend({ id: z.string(), version: z.number().int(), by: z.string(), origin: z.enum(['teacher', 'ai']), at: when })
export type Edit = z.infer<typeof editSchema>

export const decisionSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  decision: z.enum(['Submitted', 'Approved', 'Rejected', 'Changes requested']),
  sections: z.array(z.object({ section: z.enum(SECTION_KEYS), comment: z.string() })),
  reason: z.string(),
  by: z.string(),
  at: when,
})
export type Decision = z.infer<typeof decisionSchema>
