// Approved lessons in the shape students receive. Everything here is worked out from the approved
// EchoMap by fixed rules. Teachers' notes, source quotes and reviews are left out.
import type { EchoMapContent } from '../../shared/echomap.ts'
import { PARTS, type Catalogue, type Idea, type LessonConcept, type LessonPart, type LessonParts, type LessonQuestion, type LessonRecording, type PartName, type Text } from '../../shared/student.ts'
import { countAtoms } from '../checker.ts'
import { asStudent, iso, type Database, type Sql } from '../db/database.ts'

export interface Published { mapId: string; topicId: string; version: number; title: string; approvedAt: string; demo: boolean; content: EchoMapContent }

const same = (s: string): Text => ({ en: s, mr: s, hi: s })
/** A language the teacher left out falls back to English, never to nothing. */
const text = (en: string, mr: string, hi: string): Text => ({ en, mr: mr.trim() || en, hi: hi.trim() || en })
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

type RawConcept = EchoMapContent['concepts']['items'][number]
const named = (c: RawConcept, name: string) => [c.name, c.keyTerm, c.nameMr, c.nameHi].some((n) => plain(n) !== '' && plain(n) === plain(name))
/** Stands for the whole topic, for questions that name no single concept. */
export const wholeTopic = (mapId: string) => `${mapId}.topic`

/** The concept a question tests: the one it names. See docs/STUDENT_BACKEND.md. */
export function conceptOf(p: Published, q: EchoMapContent['learning']['questions'][number]): string {
  const { items } = p.content.concepts
  const mentions = (where: string, c: RawConcept) => [c.name, c.keyTerm].some((n) => plain(n) !== '' && ` ${plain(where)} `.includes(` ${plain(n)} `))
  for (const where of [q.question, q.options[q.answer] ?? '', q.explanation]) {
    const found = items.filter((c) => mentions(where, c))
    if (found.length === 1) return `${p.mapId}.${found[0].id}`
  }
  return items.length === 1 ? `${p.mapId}.${items[0].id}` : wholeTopic(p.mapId)
}

const toQuestion = (p: Published, q: EchoMapContent['learning']['questions'][number]): LessonQuestion => ({
  id: `${p.mapId}.${q.id}`, conceptId: conceptOf(p, q), topicId: p.topicId, version: p.version, kind: q.kind, question: q.question, options: q.options, answer: q.answer, explanation: q.explanation,
})
const toConcept = (p: Published, c: RawConcept): LessonConcept => {
  const say = (k: 'short' | 'detailed' | 'example') => text(c.text.en[k], c.text.mr[k], c.text.hi[k])
  return { id: `${p.mapId}.${c.id}`, name: text(c.name, c.nameMr, c.nameHi), term: c.keyTerm, value: c.value, unit: c.unit, short: say('short'), detailed: say('detailed'), example: say('example') }
}

function atomsOf(expression: string) {
  const sides = expression.split(/->|→|=/)
  const [left, right] = sides.length === 2 ? sides.map((s) => countAtoms(s.trim())) : []
  if (!left || !right) return null
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].map((element) => ({ element, left: left[element] ?? 0, right: right[element] ?? 0 }))
}
function activitiesOf({ mapId, content: c }: Published): LessonParts['activities'] {
  return {
    diagrams: c.diagrams.items.map((d) => ({
      id: `${mapId}.${d.id}`, title: d.title, introduction: d.introduction,
      parts: [...d.parts].sort((a, b) => a.order - b.order).map((p) => ({ id: p.id, label: p.label, labelMr: p.labelMr, function: p.function, position: p.position, region: p.region, vibration: p.vibration })),
      relationships: d.relationships.map((r) => ({ id: r.id, from: r.from, to: r.to, text: r.description.trim() || `${r.from} ${r.relation} ${r.to}.` })),
    })),
    graphs: c.graphs.items.filter((g) => g.points.length > 1).map((g) => ({ id: `${mapId}.${g.id}`, title: g.title, xLabel: g.xLabel, xUnit: g.xUnit, yLabel: g.yLabel, yUnit: g.yUnit, points: [...g.points].sort((a, b) => a.x - b.x), pattern: g.pattern, minHz: g.minPitchHz, maxHz: g.maxPitchHz })),
    equations: c.equations.items.map((e) => ({ id: `${mapId}.${e.id}`, title: e.title, kind: e.kind, expression: e.expression, spoken: e.spoken, operators: e.operators, example: e.example, symbols: e.symbols, atoms: e.kind === 'chemical' ? atomsOf(e.expression) : null })),
    tables: c.tables.items.map((t) => ({ id: `${mapId}.${t.id}`, title: t.title, headings: t.headings, rows: t.rows, pattern: t.pattern })),
  }
}
export const countActivities = (a: LessonParts['activities']) => a.diagrams.length + a.graphs.length + a.equations.length + a.tables.length

/** Every approved lesson that students have now, and how their ideas build on each other. */
export class Library {
  readonly maps: Published[]
  readonly #ideas = new Map<string, Omit<Idea, 'neededFor'>>()
  /** Which earlier ideas each concept needs, as the approved EchoMaps say. */
  readonly #needs = new Map<string, string[]>()
  constructor(maps: Published[]) {
    this.maps = maps
    for (const p of maps) this.#link(p)
  }

  byTopic(topicId: string): Published | undefined { return this.maps.find((p) => p.topicId === topicId) }

  /** The approved concept with exactly this name. The EchoMap's own concepts are looked at first. */
  #find(name: string, near: Published): { p: Published; c: RawConcept } | null {
    for (const p of [near, ...this.maps.filter((m) => m !== near)]) {
      const c = p.content.concepts.items.find((x) => named(x, name))
      if (c) return { p, c }
    }
    return null
  }

  #link(p: Published) {
    const { concepts, prerequisites } = p.content
    for (const need of prerequisites.items) {
      const found = this.#find(need.concept, p)
      const id = found ? `${found.p.mapId}.${found.c.id}` : `${p.mapId}.${need.id}`
      if (!this.#ideas.has(id)) {
        const lesson = found && toConcept(found.p, found.c)
        this.#ideas.set(id, {
          id, name: lesson?.name ?? same(need.concept), why: need.why, needs: [],
          lesson: lesson && { topicId: found.p.topicId, version: found.p.version, short: lesson.short, detailed: lesson.detailed, example: lesson.example },
          questions: found ? found.p.content.learning.questions.map((q) => toQuestion(found.p, q)).filter((q) => q.conceptId === id) : [],
        })
      }
      // If the name after "needed for" fits no concept, the idea is needed for the whole lesson.
      const targets = concepts.items.filter((c) => named(c, need.neededFor))
      for (const c of targets.length ? targets : concepts.items) {
        const target = `${p.mapId}.${c.id}`
        const known = this.#needs.get(target) ?? []
        if (target !== id && !known.includes(id)) this.#needs.set(target, [...known, id])
      }
    }
  }
  needsOf(id: string): string[] { return this.#needs.get(id) ?? [] }

  /** Everything a lesson's concepts rest on, basics first. A loop in the EchoMaps cannot trap this. */
  ideasFor(p: Published): Idea[] {
    const order: string[] = []
    const neededFor = new Map<string, string[]>()
    const visit = (id: string, path: string[]) => {
      for (const need of this.needsOf(id)) {
        if (path.includes(need)) continue
        neededFor.set(need, [...new Set([...(neededFor.get(need) ?? []), id])])
        if (!order.includes(need)) { visit(need, [...path, need]); order.push(need) }
      }
    }
    for (const c of p.content.concepts.items) visit(`${p.mapId}.${c.id}`, [`${p.mapId}.${c.id}`])
    return [...new Set(order)].map((id) => ({ ...this.#ideas.get(id)!, needs: this.needsOf(id), neededFor: neededFor.get(id)! }))
  }

  part<K extends PartName>(p: Published, part: K, recordings: LessonRecording[] = []): LessonPart<K> {
    const make: { [P in PartName]: () => LessonParts[P] } = {
      sections: () => ({ concepts: p.content.concepts.items.map((c) => toConcept(p, c)), recordings }),
      activities: () => activitiesOf(p),
      questions: () => ({ questions: p.content.learning.questions.map((q) => toQuestion(p, q)), mistakes: p.content.learning.mistakes.map(({ mistake, correction }) => ({ mistake, correction })), ideas: this.ideasFor(p) }),
    }
    return { topicId: p.topicId, mapId: p.mapId, version: p.version, part, value: make[part]() }
  }

  concepts(): Catalogue['concepts'] {
    const list: Catalogue['concepts'] = []
    const add = (id: string, topicId: string, name: Text, questions: number) => { if (!list.some((c) => c.id === id)) list.push({ id, topicId, name, needs: this.needsOf(id), questions }) }
    for (const p of this.maps) {
      const asked = p.content.learning.questions.map((q) => conceptOf(p, q))
      const count = (id: string) => asked.filter((a) => a === id).length
      for (const c of p.content.concepts.items) add(`${p.mapId}.${c.id}`, p.topicId, text(c.name, c.nameMr, c.nameHi), count(`${p.mapId}.${c.id}`))
      if (count(wholeTopic(p.mapId))) add(wholeTopic(p.mapId), p.topicId, same(p.title), count(wholeTopic(p.mapId)))
    }
    for (const p of this.maps) for (const i of this.ideasFor(p)) if (!i.lesson) add(i.id, p.topicId, i.name, 0)
    return list
  }
}

interface MapRow { map_id: string; topic_id: string; version: number; topic: string; approved_at: Date; synthetic: boolean; content: EchoMapContent }
/** Keeps the approved lessons in memory. Approved versions never change, so only new approvals are read. */
export class Libraries {
  #key = ''
  #library = new Library([])

  /** Call as the student. The database itself shows this role approved versions only. */
  async current(sql: Sql): Promise<Library> {
    // If two approved EchoMaps teach the same topic, students get the one approved last.
    const chosen = await sql.query<{ map_id: string; version: number }>(
      `select distinct on (m.topic_id) v.map_id, v.version
       from echomaps m join lateral (select map_id, version, approved_at from echomap_versions x where x.map_id = m.id and x.status = 'Approved' order by x.version desc limit 1) v on true
       where m.topic_id is not null order by m.topic_id, v.approved_at desc, v.map_id`)
    const key = chosen.map((c) => `${c.map_id}:${c.version}`).sort().join('|')
    if (key === this.#key) return this.#library
    const rows = await sql.query<MapRow>(
      `select v.map_id, m.topic_id, v.version, t.title as topic, v.approved_at, m.synthetic, v.content
       from echomap_versions v join echomaps m on m.id = v.map_id join topics t on t.id = m.topic_id join chapters c on c.id = t.chapter_id
       where (v.map_id, v.version) in (select * from unnest($1::uuid[], $2::int[])) and v.status = 'Approved' order by c.position, t.position`, [chosen.map((c) => c.map_id), chosen.map((c) => c.version)])
    this.#library = new Library(rows.map((r) => ({ mapId: r.map_id, topicId: r.topic_id, version: r.version, title: r.topic, approvedAt: iso(r.approved_at), demo: r.synthetic, content: r.content })))
    this.#key = key
    return this.#library
  }
}

const slug = (subject: string) => (/^math/i.test(subject) ? 'maths' : plain(subject).replace(/ /g, '-'))
export async function catalogueFor(sql: Sql, library: Library): Promise<Catalogue> {
  const rows = await sql.query<{ id: string; subject: string; number: number | null; name: string; topics: string[] }>(
    `select c.id, c.subject, c.number, c.name, array(select t.id::text from topics t where t.chapter_id = c.id order by t.position) as topics from chapters c order by c.position`)
  const chapters = rows.filter((c) => c.topics.some((t) => library.byTopic(t)))
  return {
    subjects: [...new Map(chapters.map((c) => [slug(c.subject), { id: slug(c.subject), title: c.subject }])).values()],
    chapters: chapters.map((c) => ({ id: c.id, subjectId: slug(c.subject), number: c.number, title: c.name, preparing: c.topics.filter((t) => !library.byTopic(t)).length })),
    topics: library.maps.map((p) => {
      const a = activitiesOf(p)
      return {
        id: p.topicId, chapterId: rows.find((c) => c.topics.includes(p.topicId))!.id, mapId: p.mapId, title: p.title, version: p.version, approvedAt: p.approvedAt, demo: p.demo,
        bytes: PARTS.reduce((n, part) => n + Buffer.byteLength(JSON.stringify(library.part(p, part))), 0),
        activities: [...(a.diagrams.length ? ['diagram' as const] : []), ...(a.graphs.length ? ['graph' as const] : []), ...(a.equations.length ? ['equation' as const] : []), ...(a.tables.length ? ['table' as const] : [])],
      }
    }),
    concepts: library.concepts(),
  }
}

export const recordingsOf = (sql: Sql, p: Published): Promise<LessonRecording[]> => sql.query<LessonRecording>(
  "select id, lesson_language as language, segment, mime, bytes from audio_assets where map_id = $1 and version = $2 and status = 'ready' order by lesson_language, position", [p.mapId, p.version])

/** An approved version that may no longer be the newest: a student can be working from a saved copy. */
export async function approvedVersion(sql: Sql, topicId: string, version: number): Promise<Published | null> {
  const [r] = await sql.query<MapRow>(
    `select v.map_id, m.topic_id, v.version, v.topic, v.approved_at, m.synthetic, v.content from echomap_versions v join echomaps m on m.id = v.map_id
     where m.topic_id = $1 and v.version = $2 and v.status = 'Approved' order by v.approved_at desc limit 1`, [topicId, version])
  return r ? { mapId: r.map_id, topicId: r.topic_id, version: r.version, title: r.topic, approvedAt: iso(r.approved_at), demo: r.synthetic, content: r.content } : null
}

/** Runs one request's work as the student, with the lessons they may see. */
export const forStudent = <T>(db: Database, libraries: Libraries, studentId: string, run: (sql: Sql, library: Library) => Promise<T>): Promise<T> =>
  db.tx((sql) => asStudent(sql, studentId, async () => run(sql, await libraries.current(sql))))
