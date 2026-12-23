// Drafts EchoMaps in the background. Jobs are stored, so a restart loses nothing.
import { createHash, randomUUID } from 'node:crypto'
import type { Reference } from '../shared/echomap.ts'
import type { DraftJob, Language, Teacher } from '../shared/portal.ts'
import { draftContent, tryVerify, type Calls, type Lesson } from './ai/pipeline.ts'
import type { AiProvider } from './ai/provider.ts'
import type { Database } from './db/database.ts'
import { HttpError } from './errors.ts'
import { createMap } from './maps.ts'
import { log, notify, teacherIds } from './repositories/activity.ts'
import { addMap } from './repositories/maps.ts'
import { addAttempts, addReport } from './repositories/review.ts'
import { TEACHER_COLUMNS, toTeacher, type TeacherRow } from './repositories/teachers.ts'
import { Worker } from './worker.ts'

export const AI_FAILED = 'The AI service did not return a usable draft. Nothing was changed. Please try again.'
const MAX_ACTIVE = 3
const MAX_STARTS = 3
/** A job still marked as running after this long belonged to a server that stopped. */
const LEASE = "interval '15 minutes'"

interface Claimed { id: string; teacher_id: string; reference: Reference; passage: string; languages: Language[]; attempts: number }

export class DraftJobs extends Worker {
  #db: Database
  #ai: AiProvider
  #checker: AiProvider
  #running = new Map<string, number>()
  #attempts: number
  constructor(db: Database, ai: AiProvider, checker: AiProvider, attempts: number) {
    super('Drafting', 2)
    this.#db = db
    this.#ai = ai
    this.#checker = checker
    this.#attempts = attempts
  }

  /** Returns the job id. Asking again for a draft that is still being made returns the same job. */
  async add(teacher: Teacher, { reference, passage, languages }: Lesson): Promise<string> {
    const hash = createHash('sha256').update(JSON.stringify([reference, passage, languages])).digest('hex')
    const id = await this.#db.tx(async (sql) => {
      await sql.query('select 1 from teachers where id = $1 for update', [teacher.id])
      const active = await sql.query<{ id: string; input_hash: string }>("select id, input_hash from generation_jobs where teacher_id = $1 and status in ('queued', 'running')", [teacher.id])
      const same = active.find((j) => j.input_hash === hash)
      if (same) return same.id
      if (active.length >= MAX_ACTIVE) throw new HttpError(429, 'Three of your drafts are still being made. Wait for one to finish.')
      const id = randomUUID()
      await sql.query('insert into generation_jobs (id, teacher_id, input_hash, reference, passage, languages) values ($1, $2, $3, $4, $5, $6)', [id, teacher.id, hash, JSON.stringify(reference), passage, languages])
      return id
    })
    this.wake()
    return id
  }

  /** Hands unfinished jobs back, so the next server to start picks them up. */
  async close() {
    this.stop()
    for (const [id, attempts] of this.#running) {
      await this.#db.query("update generation_jobs set status = 'queued', attempts = attempts - 1 where id = $1 and status = 'running' and attempts = $2", [id, attempts])
    }
  }

  protected async next(): Promise<boolean> {
    const [job] = await this.#db.query<Claimed>(
      `update generation_jobs set status = 'running', attempts = attempts + 1, started_at = now()
       where id = (select id from generation_jobs where status = 'queued' or (status = 'running' and started_at < now() - ${LEASE}) order by created_at limit 1 for update skip locked)
       returning id, teacher_id, reference, passage, languages, attempts`)
    if (!job) return false
    this.#running.set(job.id, job.attempts)
    const calls: Calls = { attempts: this.#attempts, record: [] }
    try {
      if (job.attempts > MAX_STARTS) throw new Error('Interrupted too many times')
      await this.#draft(job, calls)
    } catch (error) {
      if (this.closed) return false
      console.error('AI drafting failed:', error instanceof Error ? error.message : error)
      await this.#db.tx(async (sql) => {
        const mine = await sql.query("update generation_jobs set status = 'failed', error = $3, finished_at = now() where id = $1 and status = 'running' and attempts = $2 returning id", [job.id, job.attempts, AI_FAILED])
        if (mine.length) await notify(sql, [job.teacher_id], 'ai', `The AI could not draft ${job.reference.topic}`, '/echomaps/new')
      })
    } finally {
      this.#running.delete(job.id)
      if (!this.closed) await addAttempts(this.#db, calls.record, { jobId: job.id })
    }
    return true
  }

  async #draft(job: Claimed, calls: Calls) {
    const lesson: Lesson = { reference: job.reference, passage: job.passage, languages: job.languages }
    const content = await draftContent(this.#ai, lesson, calls)
    const { flags, status } = await tryVerify(this.#checker, lesson, content, calls)
    if (this.closed) return
    const map = createMap({ ...lesson, content, aiFlags: flags ?? [], generator: { provider: this.#ai.name, model: this.#ai.model, mode: 'live', checker: this.#checker.model } })
    await this.#db.tx(async (sql) => {
      // If this job was handed to another server in the meantime, this result is not used.
      const mine = await sql.query("select 1 from generation_jobs where id = $1 and status = 'running' and attempts = $2 for update", [job.id, job.attempts])
      if (!mine.length) return
      const [row] = await sql.query<TeacherRow>(`select ${TEACHER_COLUMNS} from teachers t where id = $1`, [job.teacher_id])
      const teacher = toTeacher(row)
      await addMap(sql, map, teacher.id)
      await addReport(sql, map, 'EchoShala', status, this.#checker.model)
      await sql.query("update generation_jobs set status = 'succeeded', map_id = $2, finished_at = now() where id = $1", [job.id, map.id])
      const { topic } = job.reference
      await notify(sql, [teacher.id], 'ai', `The AI finished drafting ${topic}`, `/echomaps/${map.id}`)
      await notify(sql, await teacherIds(sql), 'echomaps', `${topic} is waiting for verification`, `/echomaps/${map.id}`)
      await log(sql, teacher, 'echomaps', 'Draft created', map.id, status === 'checked' ? 'Drafted and checked by AI' : 'Drafted by AI. The AI check failed.')
    })
  }
}

export async function findJob(db: Database, teacher: Teacher, id: string): Promise<DraftJob | null> {
  const [job] = await db.query<{ id: string; status: DraftJob['status']; map_id: string | null; error: string | null }>(
    'select id, status, map_id, error from generation_jobs where id = $1 and teacher_id = $2', [id, teacher.id])
  return job ? { id: job.id, status: job.status, mapId: job.map_id, error: job.error } : null
}
