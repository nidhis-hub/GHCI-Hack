// Describes how each part of an EchoMap is shown and edited, so the teacher
// works with labelled fields and never with raw JSON.
import type { SectionKey } from '../../../shared/echomap.ts'
import type { Key } from '../../i18n/en.ts'

export type Item = { id: string } & Record<string, unknown>
export interface FieldSpec {
  path: string
  label: Key
  kind?: 'text' | 'area' | 'number' | 'select' | 'answer'
  options?: string[]
  lang?: 'mr' | 'hi'
  group?: Key
}
export interface ListSpec {
  key: string
  title: Key
  noun: Extract<Key, `noun.${string}`>
  name: (item: Item) => string
  fields: FieldSpec[]
  lists?: ListSpec[]
  /** Special editors for shapes that are not lists of records. */
  extra?: 'table' | 'options'
  preview?: 'diagram' | 'graph'
  create: () => Record<string, unknown>
}

const s = (v: unknown) => String(v ?? '')
const source: FieldSpec = { path: 'sourceQuote', label: 'field.source', kind: 'area' }
const words = (code: 'en' | 'mr' | 'hi', group: Key): FieldSpec[] =>
  (['short', 'detailed', 'example'] as const).map((k) => ({
    path: `text.${code}.${k}`, label: ({ short: 'field.short', detailed: 'field.detailed', example: 'field.villageExample' } as const)[k],
    kind: 'area', group, lang: code === 'en' ? undefined : code,
  }))
const emptyWords = () => ({ short: '', detailed: '', example: '' })

const relationships: ListSpec = {
  key: 'relationships', title: 'list.relationships', noun: 'noun.relationship', name: (r) => `${s(r.from)} ${s(r.relation)} ${s(r.to)}`.trim(),
  fields: [{ path: 'from', label: 'field.from' }, { path: 'relation', label: 'field.relation' }, { path: 'to', label: 'field.to' },
    { path: 'kind', label: 'field.kind', kind: 'select', options: ['structural', 'functional', 'dependency', 'cause'] }, { path: 'direction', label: 'field.direction', kind: 'select', options: ['one-way', 'two-way'] },
    { path: 'description', label: 'field.description', kind: 'area' }, source],
  create: () => ({ from: '', relation: '', to: '', kind: 'functional', direction: 'one-way', description: '', sourceQuote: '' }),
}

export const SECTION_LISTS: Record<SectionKey, ListSpec[]> = {
  concepts: [
    {
      key: 'items', title: 'list.concepts', noun: 'noun.concept', name: (c) => s(c.name),
      fields: [
        { path: 'name', label: 'field.name' }, { path: 'kind', label: 'field.type', kind: 'select', options: ['concept', 'part', 'value', 'term'] },
        { path: 'nameMr', label: 'field.nameMr', lang: 'mr' }, { path: 'nameHi', label: 'field.nameHi', lang: 'hi' },
        { path: 'keyTerm', label: 'field.keyTerm' }, { path: 'value', label: 'field.value' }, { path: 'unit', label: 'field.unit' },
        ...words('en', 'group.en'), ...words('mr', 'group.mr'), ...words('hi', 'group.hi'), source,
      ],
      create: () => ({ kind: 'concept', name: '', nameMr: '', nameHi: '', keyTerm: '', value: '', unit: '', text: { en: emptyWords(), mr: emptyWords(), hi: emptyWords() }, sourceQuote: '' }),
    },
    relationships,
  ],
  diagrams: [{
    key: 'items', title: 'list.diagrams', noun: 'noun.diagram', name: (d) => s(d.title), preview: 'diagram',
    fields: [{ path: 'title', label: 'field.title' }, { path: 'type', label: 'field.type', kind: 'select', options: ['biological', 'scientific', 'geographical'] }, { path: 'introduction', label: 'field.introduction', kind: 'area' }],
    lists: [
      {
        key: 'parts', title: 'list.parts', noun: 'noun.part', name: (p) => s(p.label),
        fields: [
          { path: 'label', label: 'field.label' }, { path: 'labelMr', label: 'field.labelMr', lang: 'mr' }, { path: 'function', label: 'field.function', kind: 'area' }, { path: 'position', label: 'field.position' },
          { path: 'region.x', label: 'field.left', kind: 'number' }, { path: 'region.y', label: 'field.top', kind: 'number' }, { path: 'region.width', label: 'field.width', kind: 'number' }, { path: 'region.height', label: 'field.height', kind: 'number' },
          { path: 'vibration', label: 'field.vibration', kind: 'select', options: ['short', 'double', 'long'] }, { path: 'order', label: 'field.order', kind: 'number' }, source,
        ],
        create: () => ({ label: '', labelMr: '', function: '', position: '', region: { x: 35, y: 35, width: 30, height: 30 }, vibration: 'short', order: 0, sourceQuote: '' }),
      },
      relationships,
    ],
    create: () => ({ title: '', type: 'scientific', introduction: '', parts: [], relationships: [] }),
  }],
  graphs: [{
    key: 'items', title: 'list.graphs', noun: 'noun.graph', name: (g) => s(g.title), preview: 'graph',
    fields: [
      { path: 'title', label: 'field.title' }, { path: 'type', label: 'field.graphType', kind: 'select', options: ['line', 'bar', 'scatter'] },
      { path: 'xLabel', label: 'field.xLabel' }, { path: 'xUnit', label: 'field.xUnit' }, { path: 'yLabel', label: 'field.yLabel' }, { path: 'yUnit', label: 'field.yUnit' },
      { path: 'pattern', label: 'field.shape', kind: 'area' }, { path: 'minPitchHz', label: 'field.minPitch', kind: 'number' }, { path: 'maxPitchHz', label: 'field.maxPitch', kind: 'number' }, source,
    ],
    lists: [{ key: 'points', title: 'list.points', noun: 'noun.value', name: (p) => `${s(p.x)}, ${s(p.y)}`, fields: [{ path: 'x', label: 'field.horizontal', kind: 'number' }, { path: 'y', label: 'field.vertical', kind: 'number' }], create: () => ({ x: 0, y: 0 }) }],
    create: () => ({ title: '', type: 'line', xLabel: '', xUnit: '', yLabel: '', yUnit: '', points: [], pattern: '', minPitchHz: 200, maxPitchHz: 1000, sourceQuote: '' }),
  }],
  equations: [{
    key: 'items', title: 'list.equations', noun: 'noun.equation', name: (e) => s(e.title),
    fields: [
      { path: 'title', label: 'field.title' }, { path: 'kind', label: 'field.type', kind: 'select', options: ['formula', 'chemical'] }, { path: 'expression', label: 'field.equation' },
      { path: 'spoken', label: 'field.spoken', kind: 'area' }, { path: 'operators', label: 'field.operators', kind: 'area' }, { path: 'example', label: 'field.example', kind: 'area' }, source,
    ],
    lists: [{ key: 'symbols', title: 'list.symbols', noun: 'noun.symbol', name: (x) => `${s(x.symbol)}: ${s(x.meaning)}${x.unit ? ` (${s(x.unit)})` : ''}`, fields: [{ path: 'symbol', label: 'field.symbol' }, { path: 'meaning', label: 'field.meaning' }, { path: 'unit', label: 'field.unit' }], create: () => ({ symbol: '', meaning: '', unit: '' }) }],
    create: () => ({ title: '', kind: 'formula', expression: '', spoken: '', operators: '', symbols: [], example: '', sourceQuote: '' }),
  }],
  tables: [{
    key: 'items', title: 'list.tables', noun: 'noun.table', name: (t) => s(t.title), extra: 'table',
    fields: [{ path: 'title', label: 'field.title' }, { path: 'pattern', label: 'field.pattern', kind: 'area' }, source],
    create: () => ({ title: '', headings: ['', ''], rows: [['', '']], pattern: '', sourceQuote: '' }),
  }],
  prerequisites: [{
    key: 'items', title: 'list.prerequisites', noun: 'noun.prerequisite', name: (p) => s(p.concept),
    fields: [{ path: 'concept', label: 'field.concept' }, { path: 'neededFor', label: 'field.neededFor' }, { path: 'why', label: 'field.why', kind: 'area' }, source],
    create: () => ({ concept: '', neededFor: '', why: '', sourceQuote: '' }),
  }],
  learning: [
    {
      key: 'mistakes', title: 'list.mistakes', noun: 'noun.mistake', name: (m) => s(m.mistake),
      fields: [{ path: 'mistake', label: 'field.mistake', kind: 'area' }, { path: 'why', label: 'field.whyThink', kind: 'area' }, { path: 'correction', label: 'field.correction', kind: 'area' }, { path: 'teachingTip', label: 'field.tip', kind: 'area' }, source],
      create: () => ({ mistake: '', why: '', correction: '', teachingTip: '', sourceQuote: '' }),
    },
    {
      key: 'questions', title: 'list.questions', noun: 'noun.question', name: (q) => s(q.question), extra: 'options',
      fields: [{ path: 'question', label: 'field.question', kind: 'area' }, { path: 'kind', label: 'field.type', kind: 'select', options: ['diagnostic', 'practice'] }, { path: 'answer', label: 'field.answer', kind: 'answer' }, { path: 'explanation', label: 'field.explanation', kind: 'area' }, source],
      create: () => ({ kind: 'practice', question: '', options: ['', '', ''], answer: 0, explanation: '', sourceQuote: '' }),
    },
  ],
}

export function read(target: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], target)
}

export function write<T>(target: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split('.')
  const current = target as Record<string, unknown>
  return { ...current, [key]: rest.length ? write(current[key], rest.join('.'), value) : value } as T
}

export const newItem = (spec: ListSpec): Item => ({ id: Math.random().toString(36).slice(2, 10), ...spec.create() })
