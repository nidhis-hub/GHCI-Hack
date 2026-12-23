// Receives what a student did, once each, and brings the records teachers see up to date.
// The device says what was chosen. The server decides what it meant.
import { z } from 'zod'
import { compareGraphs } from '../../shared/graph.ts'
import { CONTEXTS, FEEDBACK, FORMATS, STEPS, applyEvent, emptyRecord, type LearningRecord, type ServerEvent, type StudentEvent, type SyncResult } from '../../shared/student.ts'
import { iso, type Sql } from '../db/database.ts'
import { updateMastery } from '../repositories/learning.ts'
import { addServerEvent } from './access.ts'
import { approvedVersion, conceptOf, countActivities, wholeTopic, type Library, type Published } from './library.ts'

const uuid = z.uuid()
const item = z.string().min(1).max(120)
const about = { id: uuid, at: z.iso.datetime(), topicId: uuid, version: z.number().int().min(1) }
const n = z.number().int().min(0).max(1000)
/** Unknown fields are dropped, so nothing unexpected is stored. */
export const eventSchema = z.discriminatedUnion('type', [
  z.object({ id: uuid, at: about.at, type: z.literal('chapter_opened'), chapterId: uuid }),
  z.object({ ...about, type: z.literal('topic_opened') }),
  z.object({ ...about, type: z.literal('lesson_started'), sections: n, questions: n, activities: n }),
  z.object({ ...about, type: z.literal('place'), step: z.enum(STEPS), index: n }),
  z.object({ ...about, type: z.literal('audio_played'), key: item, replay: z.boolean() }),
  z.object({ ...about, type: z.literal('section_heard'), key: item }),
  z.object({ ...about, type: z.literal('diagram_part'), diagramId: item, partId: item, how: z.enum(['selected', 'revisited', 'replayed']) }),
  z.object({ ...about, type: z.literal('diagram_answer'), diagramId: item, partId: item, choice: item }),
  z.object({ ...about, type: z.literal('graph_played'), graphId: item, how: z.enum(['whole', 'guided', 'point']) }),
  z.object({ ...about, type: z.literal('graph_drawn'), graphId: item, values: z.array(z.number().finite()).min(1).max(200) }),
  z.object({ ...about, type: z.literal('equation_explored'), equationId: item }),
  z.object({ ...about, type: z.literal('table_explored'), tableId: item }),
  z.object({ ...about, type: z.literal('explored') }),
  z.object({ ...about, type: z.literal('answer'), questionId: item, conceptId: item, choice: n, correct: z.boolean(), context: z.enum(CONTEXTS), via: z.enum(['button', 'voice']) }),
  z.object({ ...about, type: z.literal('passed'), questionId: item }),
  z.object({ ...about, type: z.literal('rescue_started'), rescueId: uuid, ideaId: item, conceptId: item.nullable(), questionId: item.nullable() }),
  z.object({ ...about, type: z.literal('rescue_practised'), rescueId: uuid }),
  z.object({ ...about, type: z.literal('rescue_finished'), rescueId: uuid, resolved: z.boolean() }),
  z.object({ ...about, type: z.literal('format_used'), format: z.enum(FORMATS) }),
  z.object({ id: uuid, at: about.at, type: z.literal('feedback'), kind: z.enum(FEEDBACK), topicId: uuid.nullable() }),
  z.object({ id: uuid, at: about.at, type: z.literal('bookmark'), topicId: uuid, on: z.boolean() }),
  z.object({ ...about, type: z.literal('pack_downloaded') }),
]) satisfies z.ZodType<StudentEvent>

interface Checked { event: StudentEvent; at: string; map: Published | null; concept: string | null; mistake: string | null; extra: object }
class Rejected extends Error { reason: NonNullable<SyncResult['reason']>; constructor(reason: NonNullable<SyncResult['reason']>) { super(reason); this.reason = reason } }

export class Sync {
  readonly #sql: Sql
  readonly #library: Library
  readonly #studentId: string
  readonly #versions = new Map<string, Published | null>()
  constructor(sql: Sql, library: Library, studentId: string) {
    this.#sql = sql
    this.#library = library
    this.#studentId = studentId
  }

  async #lesson(topicId: string, version: number): Promise<Published> {
    const key = `${topicId}:${version}`
    if (!this.#versions.has(key)) {
      const now = this.#library.byTopic(topicId)
      this.#versions.set(key, now?.version === version ? now : await approvedVersion(this.#sql, topicId, version))
    }
    const found = this.#versions.get(key)
    // Not approved, or never existed. The two look the same from outside.
    if (!found) throw new Rejected('no_such_lesson')
    return found
  }

  #nameOf(id: string | null, near: Published): string {
    for (const p of [near, ...this.#library.maps]) {
      const c = p.content.concepts.items.find((x) => `${p.mapId}.${x.id}` === id)
      if (c) return c.name
      const need = p.content.prerequisites.items.find((x) => `${p.mapId}.${x.id}` === id)
      if (need) return need.concept
    }
    return near.title
  }

  /** Replaces everything the device worked out for itself with what the approved lesson says. */
  async #check(event: StudentEvent): Promise<Checked> {
    // A clock that runs ahead must not put today's work in the future.
    const at = iso(new Date(Math.min(Date.parse(event.at), Date.now())))
    const done = (over: Partial<Checked> = {}): Checked => ({ event, at, map: null, concept: null, mistake: null, extra: {}, ...over })
    if (event.type === 'chapter_opened') {
      if (!(await this.#sql.query('select 1 from chapters where id = $1', [event.chapterId])).length) throw new Rejected('no_such_item')
      return done()
    }
    if (event.type === 'feedback' || event.type === 'bookmark') {
      if (event.topicId && !(await this.#sql.query('select 1 from topics where id = $1', [event.topicId])).length) throw new Rejected('no_such_item')
      return done()
    }
    const map = await this.#lesson(event.topicId, event.version)
    const { content, mapId } = map
    const pick = <T extends { id: string }>(items: T[], id: string): T => {
      const found = items.find((x) => `${mapId}.${x.id}` === id)
      if (!found) throw new Rejected('no_such_item')
      return found
    }
    switch (event.type) {
      case 'lesson_started': {
        const totals = { sections: content.concepts.items.length, questions: content.learning.questions.length, activities: countActivities(this.#library.part(map, 'activities').value) }
        return done({ map, event: { ...event, ...totals } })
      }
      case 'section_heard': pick(content.concepts.items, event.key); break
      case 'diagram_part': case 'diagram_answer': if (!pick(content.diagrams.items, event.diagramId).parts.some((p) => p.id === event.partId)) throw new Rejected('no_such_item'); break
      case 'graph_played': pick(content.graphs.items, event.graphId); break
      case 'equation_explored': pick(content.equations.items, event.equationId); break
      case 'table_explored': pick(content.tables.items, event.tableId); break
      case 'passed': pick(content.learning.questions, event.questionId); break
      case 'graph_drawn': {
        const { points } = pick(content.graphs.items, event.graphId)
        if (points.length !== event.values.length) throw new Rejected('not_valid')
        return done({ map, extra: { report: compareGraphs([...points].sort((a, b) => a.x - b.x), event.values) } })
      }
      case 'answer': {
        const q = pick(content.learning.questions, event.questionId)
        if (event.choice >= q.options.length) throw new Rejected('not_valid')
        const conceptId = conceptOf(map, q)
        const correct = event.choice === q.answer
        const concept = conceptId === wholeTopic(mapId) ? map.title : this.#nameOf(conceptId, map)
        return done({ map, event: { ...event, conceptId, correct }, concept, mistake: correct ? null : `${q.question} → ${q.options[event.choice]}` })
      }
      case 'rescue_started': return done({ map, concept: this.#nameOf(event.conceptId, map), extra: { gap: this.#nameOf(event.ideaId, map) } })
      default:
    }
    return done({ map })
  }

  /** Every event gets its own answer. One that is refused does not stop the others. */
  async receive(given: unknown[], deviceId: string): Promise<SyncResult[]> {
    // Two devices sending at the same moment take turns.
    await this.#sql.query("select pg_advisory_xact_lock(hashtext('student'), hashtext($1))", [this.#studentId])
    const results: SyncResult[] = []
    const saved: Checked[] = []
    for (const raw of given) {
      const id = String((raw as { id?: unknown } | null)?.id ?? '')
      const parsed = eventSchema.safeParse(raw)
      if (!parsed.success) { results.push({ id, status: 'rejected', reason: 'not_valid' }); continue }
      try {
        const c = await this.#check(parsed.data)
        const { id: eventId, at: clientAt, ...payload } = c.event
        const topicId = 'topicId' in c.event ? c.event.topicId : null
        const added = await this.#sql.query(
          `insert into student_events (student_id, id, type, topic_id, map_id, version, concept, payload, device_id, client_at, happened_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, least($11::timestamptz, now())) on conflict (student_id, id) do nothing returning id`,
          [this.#studentId, eventId, c.event.type, topicId, c.map?.mapId ?? null, c.map?.version ?? null, c.concept, JSON.stringify({ ...payload, ...c.extra }), deviceId, clientAt, c.at])
        results.push({ id: eventId, status: added.length ? 'saved' : 'duplicate' })
        if (added.length) saved.push(c)
      } catch (error) {
        if (!(error instanceof Rejected)) throw error
        results.push({ id, status: 'rejected', reason: error.reason })
      }
    }
    await this.#project(saved.sort((a, b) => a.at.localeCompare(b.at)))
    return results
  }

  /** Work with less than half an hour between two actions belongs to one session. */
  async #session(topicId: string, kind: 'lesson' | 'practice', at: string): Promise<string> {
    const [open] = await this.#sql.query<{ id: string }>(
      `select id from learning_sessions where student_id = $1 and topic_id = $2 and kind = $3 and started_at <= $4::timestamptz and coalesce(ended_at, started_at) >= $4::timestamptz - interval '30 minutes'
       order by started_at desc limit 1`, [this.#studentId, topicId, kind, at])
    if (open) {
      await this.#sql.query('update learning_sessions set ended_at = greatest(coalesce(ended_at, started_at), $2::timestamptz) where id = $1', [open.id, at])
      return open.id
    }
    const [added] = await this.#sql.query<{ id: string }>('insert into learning_sessions (student_id, topic_id, kind, started_at, ended_at) values ($1, $2, $3, $4, $4) returning id', [this.#studentId, topicId, kind, at])
    return added.id
  }

  async #project(events: Checked[]) {
    const sql = this.#sql
    const me = this.#studentId
    const touched = new Map<string, [string, string]>()
    const moved = new Set<string>()
    for (const { event: e, at, concept, mistake, extra } of events) {
      switch (e.type) {
        case 'answer': {
          const session = await this.#session(e.topicId, 'practice', at)
          await sql.query('insert into progress_events (student_id, session_id, topic_id, concept, correct, mistake, answered_at) values ($1, $2, $3, $4, $5, $6, $7)', [me, session, e.topicId, concept, e.correct, mistake, at])
          touched.set(`${e.topicId}|${concept}`, [e.topicId, concept!])
          break
        }
        // The teacher sees the gap from the moment help was needed, and sees it close later.
        case 'rescue_started':
          await sql.query("insert into learning_sessions (id, student_id, topic_id, kind, started_at, concept, gap, resolved) values ($1, $2, $3, 'rescue', $4, $5, $6, false) on conflict (id) do nothing",
            [e.rescueId, me, e.topicId, at, concept, (extra as { gap: string }).gap])
          break
        case 'rescue_practised': case 'rescue_finished':
          await sql.query("update learning_sessions set ended_at = greatest(started_at, $2::timestamptz), resolved = resolved or $3 where id = $1 and kind = 'rescue'", [e.rescueId, at, e.type === 'rescue_finished' && e.resolved])
          break
        case 'section_heard': case 'explored': case 'lesson_started': case 'passed':
          if (e.type !== 'passed') await this.#session(e.topicId, 'lesson', at)
          moved.add(e.topicId)
          break
        case 'audio_played': case 'diagram_part': case 'graph_played': case 'graph_drawn': case 'equation_explored': case 'table_explored':
          await this.#session(e.topicId, 'lesson', at)
          break
        default:
      }
    }
    for (const [topicId, concept] of touched.values()) await updateMastery(sql, me, topicId, concept)
    for (const topicId of moved) await this.#complete(topicId)
  }

  /** A topic is finished when the events themselves say so. */
  async #complete(topicId: string) {
    const record = await recordOf(this.#sql, this.#studentId, topicId)
    const finished = record.lessons[topicId]?.completedAt
    if (!finished) return
    const added = await this.#sql.query('insert into topic_completions (student_id, topic_id, completed_at) values ($1, $2, $3) on conflict do nothing returning topic_id', [this.#studentId, topicId, finished])
    if (added.length) await addServerEvent(this.#sql, this.#studentId, 'lesson_completed', topicId, new Date(finished))
  }
}

interface EventRow { id: string; seq: string; type: string; topic_id: string | null; payload: object; happened_at: Date }
const toEvent = (r: EventRow) => ({ ...r.payload, id: r.id, at: iso(r.happened_at), type: r.type, ...(r.topic_id && { topicId: r.topic_id }) }) as StudentEvent | ServerEvent

export async function eventsAfter(sql: Sql, studentId: string, after: number, limit: number) {
  const rows = await sql.query<EventRow>('select id, seq, type, topic_id, payload, happened_at from student_events where student_id = $1 and seq > $2 order by seq limit $3', [studentId, after, limit + 1])
  const page = rows.slice(0, limit)
  return { events: page.map(toEvent), cursor: page.length ? Number(page.at(-1)!.seq) : after, more: rows.length > limit }
}

/** The same record the device keeps, worked out from the stored events in the order they happened. */
export async function recordOf(sql: Sql, studentId: string, topicId: string | null = null): Promise<LearningRecord> {
  const rows = await sql.query<EventRow>('select id, seq, type, topic_id, payload, happened_at from student_events where student_id = $1 and ($2::uuid is null or topic_id = $2) order by happened_at, seq', [studentId, topicId])
  return rows.map(toEvent).reduce(applyEvent, emptyRecord(studentId))
}
