// After an approval: writes the lesson scripts and makes the recordings, in the background.
// The approval itself is never touched here, so a failed recording needs no new approval.
import { createHash, randomUUID } from 'node:crypto'
import type { EchoMap, EchoMapContent } from '../shared/echomap.ts'
import { compileLesson, segmentsOf, type LessonStep } from '../shared/lesson.ts'
import type { Language, LessonAudio } from '../shared/portal.ts'
import type { Database, Sql } from './db/database.ts'
import type { Recording, SpeechProvider } from './speech.ts'
import type { AudioStore } from './storage.ts'
import { Worker } from './worker.ts'

const VOICE = 'standard'
const AT_ONCE = 3
const MAX_STARTS = 3
/** After this many failures in a row the service is taken to be down, and the rest are not tried. */
const GIVE_UP = 4
const LEASE = "interval '15 minutes'"
export const NO_SPEECH = 'No speech service is set up yet.'
export const NO_RECORDING = 'The speech service did not return this recording.'
const SOME_FAILED = 'Some recordings could not be made. You can try again. The lesson stays approved.'
const NOT_BUILT = 'The lesson could not be built. You can try again. It stays approved.'

/** Call this in the same transaction as the approval, so the two are saved together or not at all. */
export async function queueLesson(sql: Sql, map: EchoMap): Promise<void> {
  const v = map.versions.at(-1)!
  await sql.query('insert into lesson_compilations (id, map_id, version) values ($1, $2, $3) on conflict (map_id, version) do nothing', [randomUUID(), map.id, v.version])
  for (const q of v.content.learning.questions) {
    await sql.query(
      `insert into practice_questions (map_id, version, question_key, topic_id, kind, question, options, answer, explanation)
       values ($1, $2, $3, (select topic_id from echomaps where id = $1), $4, $5, $6, $7, $8) on conflict do nothing`, [map.id, v.version, q.id, q.kind, q.question, q.options, q.answer, q.explanation])
  }
}

type Scripts = Partial<Record<Language, LessonStep[]>>
interface Claimed { map_id: string; version: number; attempts: number; topic: string; content: EchoMapContent; languages: Language[] }
interface Waiting { id: string; spoken_language: Language; lesson_language: Language; segment: string }

export class LessonJobs extends Worker {
  #db: Database
  #speech: SpeechProvider[]
  #store: AudioStore
  constructor(db: Database, speech: SpeechProvider[], store: AudioStore) {
    super('Lesson building', 1)
    this.#db = db
    this.#speech = speech
    this.#store = store
  }

  get provider(): string | null { return this.#speech[0]?.name ?? null }

  /** Stops after the recordings being made now, and hands the rest to the next server to start. */
  async close() {
    this.stop()
    await this.idle()
  }

  protected async next(): Promise<boolean> {
    const [job] = await this.#db.query<Claimed>(
      `update lesson_compilations c set status = 'running', attempts = attempts + 1, started_at = now(), error = null
       from echomap_versions v
       where v.map_id = c.map_id and v.version = c.version and v.status = 'Approved'
         and c.id = (select id from lesson_compilations where status = 'queued' or (status = 'running' and started_at < now() - ${LEASE}) order by created_at limit 1 for update skip locked)
       returning c.map_id, c.version, c.attempts, v.topic, v.content, v.languages`)
    if (!job) return false
    const finish = (status: string, error: string | null = null) => this.#db.query(
      `update lesson_compilations set status = $3, error = $4, finished_at = case when $3 in ('complete', 'failed') then now() end, attempts = case when $3 = 'queued' then attempts - 1 else attempts end
       where map_id = $1 and version = $2 and attempts = $5`, [job.map_id, job.version, status, error, job.attempts])
    try {
      if (job.attempts > MAX_STARTS) throw new Error('Interrupted too many times')
      await this.#build(job)
      const [{ failed, pending }] = await this.#db.query<{ failed: number; pending: number }>(
        "select count(*) filter (where status = 'failed')::int as failed, count(*) filter (where status = 'pending')::int as pending from audio_assets where map_id = $1 and version = $2", [job.map_id, job.version])
      if (pending) await finish('queued')
      else await finish(failed ? 'failed' : 'complete', failed ? SOME_FAILED : null)
    } catch (error) {
      console.error('Lesson building failed:', error instanceof Error ? error.message : error)
      await finish('failed', NOT_BUILT)
    }
    return true
  }

  async #build({ map_id, version, topic, content, languages }: Claimed) {
    const scripts: Scripts = Object.fromEntries(languages.map((l) => [l, compileLesson(content, { topic }, l)]))
    const texts = new Map<string, string>()
    await this.#db.tx(async (sql) => {
      await sql.query('update lesson_compilations set scripts = $3 where map_id = $1 and version = $2', [map_id, version, JSON.stringify(scripts)])
      for (const l of languages) {
        for (const [i, s] of segmentsOf(scripts[l]!).entries()) {
          texts.set(`${l}|${s.segment}`, s.text)
          await sql.query('insert into audio_assets (map_id, version, lesson_language, segment, position, spoken_language, voice) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing', [map_id, version, l, s.segment, i + 1, s.spoken, VOICE])
        }
      }
    })
    if (!this.#speech.length) {
      await this.#db.query("update audio_assets set status = 'unavailable', error = $3 where map_id = $1 and version = $2 and status <> 'ready'", [map_id, version, NO_SPEECH])
      return
    }
    const waiting = await this.#db.query<Waiting>("select id, spoken_language, lesson_language, segment from audio_assets where map_id = $1 and version = $2 and status <> 'ready' order by lesson_language, position", [map_id, version])
    // The same words in the same language are recorded once, even if two lessons use them.
    const groups = new Map<string, { text: string; language: Language; ids: string[] }>()
    for (const a of waiting) {
      const text = texts.get(`${a.lesson_language}|${a.segment}`)!
      const name = `${map_id}/v${version}/${a.spoken_language}-${VOICE}-${createHash('sha256').update(text).digest('hex').slice(0, 32)}`
      groups.set(name, { text, language: a.spoken_language, ids: [...(groups.get(name)?.ids ?? []), a.id] })
    }
    const queue = [...groups]
    let failures = 0
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let job = queue.shift(); job && !this.closed; job = queue.shift()) {
        failures = await this.#record(...job, { map_id, version }) ? 0 : failures + 1
        if (failures < GIVE_UP) continue
        const skipped = queue.splice(0).flatMap(([, { ids }]) => ids)
        await this.#db.query("update audio_assets set status = 'failed', provider = $2, error = $3 where id = any($1::uuid[])", [skipped, this.provider, NO_RECORDING])
      }
    }))
  }

  async #record(name: string, { text, language, ids }: { text: string; language: Language; ids: string[] }, { map_id, version }: { map_id: string; version: number }): Promise<boolean> {
    const save = (values: { status: string; provider?: string; path?: string; mime?: string; bytes?: number; error?: string }) => this.#db.query(
      'update audio_assets set status = $2, provider = $3, path = $4, mime = $5, bytes = $6, error = $7, attempts = attempts + 1 where id = any($1::uuid[])',
      [ids, values.status, values.provider ?? null, values.path ?? null, values.mime ?? null, values.bytes ?? null, values.error ?? null])
    const [made] = await this.#db.query<{ provider: string; path: string; mime: string; bytes: number }>(
      "select provider, path, mime, bytes from audio_assets where map_id = $1 and version = $2 and status = 'ready' and path like $3 || '.%' limit 1", [map_id, version, name])
    if (made) {
      await save({ status: 'ready', ...made })
      return true
    }
    try {
      const { provider, recording } = await this.#speak(text, language)
      const path = `${name}.${recording.mime === 'audio/wav' ? 'wav' : 'mp3'}`
      await this.#store.put(path, recording.bytes, recording.mime)
      await save({ status: 'ready', provider, path, mime: recording.mime, bytes: recording.bytes.length })
      return true
    } catch (error) {
      console.error('Recording failed:', error instanceof Error ? error.message : error)
      await save({ status: 'failed', provider: this.provider!, error: NO_RECORDING })
      return false
    }
  }

  async #speak(text: string, language: Language): Promise<{ provider: string; recording: Recording }> {
    let last: unknown
    for (const provider of this.#speech) {
      try {
        return { provider: provider.name, recording: await provider.speak(text, language) }
      } catch (error) {
        last = error
        console.error(`${provider.name} could not speak:`, error instanceof Error ? error.message : error)
      }
    }
    throw last
  }

  /** Asks again for every recording that is missing. Does nothing if none is, or if they are being made now. */
  async retry(mapId: string, version: number): Promise<void> {
    await this.#db.tx(async (sql) => {
      const [job] = await sql.query<{ status: string }>('select status from lesson_compilations where map_id = $1 and version = $2 for update', [mapId, version])
      if (!job || job.status === 'queued' || job.status === 'running') return
      const missing = await sql.query("update audio_assets set status = 'pending', error = null where map_id = $1 and version = $2 and status <> 'ready' returning id", [mapId, version])
      if (!missing.length && job.status === 'complete') return
      await sql.query("update lesson_compilations set status = 'queued', attempts = 0, error = null, finished_at = null where map_id = $1 and version = $2", [mapId, version])
    })
    this.wake()
  }

  /** The lesson made from the last approved version, or null if nothing is approved. */
  async status(mapId: string): Promise<LessonAudio | null> {
    const [job] = await this.#db.query<{ version: number; status: LessonAudio['compilation']; error: string | null; scripts: Scripts | null }>(
      'select version, status, error, scripts from lesson_compilations where map_id = $1 order by version desc limit 1', [mapId])
    if (!job) return null
    const rows = await this.#db.query<{ id: string; lesson_language: Language; segment: string; spoken_language: Language; status: LessonAudio['segments'][number]['status']; error: string | null }>(
      'select id, lesson_language, segment, spoken_language, status, error from audio_assets where map_id = $1 and version = $2 order by array_position(array[\'en\', \'mr\', \'hi\'], lesson_language), position', [mapId, job.version])
    const texts = new Map(Object.entries(job.scripts ?? {}).flatMap(([l, steps]) => segmentsOf(steps).map((s) => [`${l}|${s.segment}`, s.text] as const)))
    const segments = rows.map((r) => ({ id: r.id, language: r.lesson_language, segment: r.segment, spokenLanguage: r.spoken_language, text: texts.get(`${r.lesson_language}|${r.segment}`) ?? '', status: r.status, error: r.error }))
    const count = (language: Language, status: string) => segments.filter((s) => s.language === language && s.status === status).length
    const busy = job.status === 'queued' || job.status === 'running'
    return {
      mapId, version: job.version, compilation: job.status, error: job.error, provider: this.provider,
      readiness: busy ? 'preparing' : job.status === 'complete' && segments.every((s) => s.status === 'ready') ? 'ready' : 'text only',
      languages: [...new Set(segments.map((s) => s.language))].map((language) => ({
        language, total: segments.filter((s) => s.language === language).length, ready: count(language, 'ready'), failed: count(language, 'failed'), unavailable: count(language, 'unavailable'),
      })),
      segments,
    }
  }

  async file(assetId: string): Promise<{ bytes: Buffer; mime: string } | null> {
    const [asset] = await this.#db.query<{ path: string; mime: string }>("select path, mime from audio_assets where id = $1 and status = 'ready'", [assetId])
    return asset ? { bytes: await this.#store.get(asset.path), mime: asset.mime } : null
  }
}
