// The Student Portal's API. A student reaches only their own records and approved lessons: the
// session says who is asking, never the request, and the database enforces the same rule again.
import { randomUUID } from 'node:crypto'
import type { FastifyRequest } from 'fastify'
import { z } from 'zod'
import { LANGUAGES } from '../../shared/portal.ts'
import { FORMATS, PARTS, REJECTIONS, hasImproved, isGap, isStrength, mastery, percent, statusOf, type AskedQuestion, type Catalogue, type LessonPart, type StudentEvent, type StudentMe, type StudentPreferences } from '../../shared/student.ts'
import type { Attempt } from '../ai/pipeline.ts'
import type { AiProvider } from '../ai/provider.ts'
import { byId, doc, errors, ok, okSchema, text, type Api, type Context } from '../context.ts'
import { asStudent, iso, type Sql } from '../db/database.ts'
import { StudentError } from '../errors.ts'
import type { Identity } from '../identity.ts'
import { notify } from '../repositories/activity.ts'
import { addAttempts } from '../repositories/review.ts'
import type { HearingProvider } from '../speech.ts'
import { STUDENT_COOKIE, STUDENT_SESSION_DAYS, PROFILE, StudentAccess, addServerEvent, toMe, type SignedInStudent } from '../student/access.ts'
import { route } from '../student/answers.ts'
import { Sync, eventsAfter, recordOf } from '../student/events.ts'
import { Libraries, catalogueFor, forStudent, recordingsOf } from '../student/library.ts'
import { PREFIX } from '../prefix.ts'

const lang = z.object({ en: z.string(), mr: z.string(), hi: z.string() })
const preferencesSchema = z.object({
  mode: z.enum(['reader', 'voice', 'visual']), guidance: z.boolean(), speakFocus: z.boolean(), guidanceRate: z.number().min(0.5).max(2), lessonRate: z.number().min(0.5).max(2), detail: z.enum(['short', 'detailed']),
  haptics: z.boolean(), theme: z.enum(['system', 'light', 'dark']), textSize: z.enum(['normal', 'large', 'largest']), reduceMotion: z.boolean(),
}).partial() satisfies z.ZodType<StudentPreferences>
const meSchema = z.object({
  id: z.string(), code: z.string(), name: z.string(), language: z.enum(LANGUAGES), grade: z.string().nullable(), accessibility: z.enum(['Blind', 'Non-blind']).nullable(), demo: z.boolean(),
  preferences: preferencesSchema, createdAt: z.string(), updatedAt: z.string(),
}) satisfies z.ZodType<StudentMe>
const catalogueSchema = z.object({
  subjects: z.array(z.object({ id: z.string(), title: z.string() })),
  chapters: z.array(z.object({ id: z.string(), subjectId: z.string(), number: z.number().int().nullable(), title: z.string(), preparing: z.number().int().describe('Topics with no approved lesson yet') })),
  topics: z.array(z.object({ id: z.string(), chapterId: z.string(), mapId: z.string(), title: z.string(), version: z.number().int(), approvedAt: z.string(), bytes: z.number().int(), demo: z.boolean(), activities: z.array(z.enum(['diagram', 'graph', 'equation', 'table'])) })),
  concepts: z.array(z.object({ id: z.string(), topicId: z.string(), name: lang, needs: z.array(z.string()), questions: z.number().int() })),
}) satisfies z.ZodType<Catalogue>
/** The value of each part is described in shared/student.ts (LessonParts). */
const partSchema = z.object({ topicId: z.string(), mapId: z.string(), version: z.number().int(), part: z.enum(PARTS), value: z.record(z.string(), z.unknown()).describe('sections: concepts, recordings. activities: diagrams, graphs, equations, tables. questions: questions, mistakes, ideas') })
const askedSchema = z.object({
  id: z.string(), question: z.string(), topicId: z.string().nullable(), askedAt: z.string(), route: z.enum(['approved', 'declined', 'teacher']), status: z.enum(['Open', 'Answered', 'Resolved']),
  answer: z.array(lang), replies: z.array(z.object({ text: z.string(), by: z.string(), at: z.string() })), unread: z.boolean(),
}) satisfies z.ZodType<AskedQuestion>
const progressSchema = z.object({ id: z.string(), percent: z.number().int() })
const twinSchema = z.object({
  overall: z.number().int(), subjects: z.array(progressSchema), chapters: z.array(progressSchema),
  topics: z.array(progressSchema.extend({ status: z.enum(['completed', 'ongoing', 'new']), lastAt: z.string().nullable() })),
  concepts: z.array(z.object({ id: z.string(), name: lang, right: z.number().int(), total: z.number().int(), mastery: z.number().int().nullable().describe('Percent right in the last 10 answers'), state: z.enum(['strong', 'gap', 'steady']), improved: z.boolean() })),
  mistakes: z.array(z.object({ questionId: z.string(), choice: z.number().int(), times: z.number().int() })).describe('The same wrong option chosen more than once'),
  rescues: z.array(z.object({ id: z.string(), ideaId: z.string(), startedAt: z.string(), outcome: z.enum(['learning', 'practised', 'resolved', 'still-hard']) })),
  formats: z.record(z.enum(FORMATS), z.number().int()).describe('How often each format was used. An observation, not a type of learner'),
})

interface QuestionRow { id: string; question: string; topic_id: string | null; asked_at: Date; routing: string; status: AskedQuestion['status']; answer: AskedQuestion['answer'] | null; seen_at: Date | null; replies: { text: string; by: string; at: string }[] }
const ASKED = `select q.*, coalesce((select jsonb_agg(jsonb_build_object('text', r.body, 'by', r.by_name, 'at', r.created_at) order by r.seq) from teacher_replies r where r.question_id = q.id), '[]') as replies from student_questions q`
const toAsked = (r: QuestionRow): AskedQuestion => {
  const replies = r.replies.map((x) => ({ ...x, at: iso(new Date(x.at)) }))
  return {
    id: r.id, question: r.question, topicId: r.topic_id, askedAt: iso(r.asked_at), route: r.routing === 'approved' || r.routing === 'declined' ? r.routing : 'teacher', status: r.status, answer: r.answer ?? [], replies,
    unread: replies.length > 0 && (!r.seen_at || replies.at(-1)!.at > iso(r.seen_at)),
  }
}

export interface StudentOptions { db: Context['db']; identity: Identity; ai: AiProvider | null; aiAttempts: number; lessons: Context['lessons']; hearing: HearingProvider | null; secure: boolean; demo: { code: string; pin: string }[] }

export function studentPortalRoutes(open: Api, { db, identity, ai, aiAttempts, lessons, hearing, secure, demo }: StudentOptions) {
  const access = new StudentAccess(db, identity)
  const libraries = new Libraries()
  const cookie = { path: `${PREFIX}/student`, httpOnly: true, sameSite: 'strict', secure } as const

  open.get('/config', { schema: doc('Student: sign-in', 'What is set up', z.object({ hearing: z.boolean(), demo: z.array(z.object({ code: z.string(), pin: z.string() })) })) }, async () => ({ hearing: Boolean(hearing), demo }))
  open.post('/auth/login', { schema: { ...doc('Student: sign-in', 'Sign in with the student ID and PIN. Sets an HttpOnly cookie', meSchema), body: z.object({ code: text(20), pin: z.string().regex(/^\d{4}$/) }) }, config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (request, reply) => {
    const { token, student } = await access.signIn(request.body.code, request.body.pin, request)
    reply.setCookie(STUDENT_COOKIE, token, { ...cookie, maxAge: STUDENT_SESSION_DAYS * 86_400 })
    return student
  })

  open.register(async (plain) => {
    const api = plain as unknown as Api
    const people = new WeakMap<FastifyRequest, SignedInStudent>()
    api.addHook('onRequest', async (request) => void people.set(request, await access.identify(request)))
    const me = (request: FastifyRequest) => people.get(request)!.student
    const own = <T>(request: FastifyRequest, run: (sql: Sql) => Promise<T>) => db.tx((sql) => asStudent(sql, me(request).id, () => run(sql)))
    const missing = () => new StudentError(404, 'not_available', 'That lesson is not available.')

    api.post('/auth/logout', { schema: doc('Student: sign-in', 'Sign out', okSchema) }, async (request, reply) => {
      await access.signOut(people.get(request)!)
      reply.clearCookie(STUDENT_COOKIE, cookie)
      return ok
    })
    api.get('/me', { schema: doc('Student: profile', 'Who is signed in, and their settings', meSchema) }, async (request) => me(request))
    api.patch('/me', { schema: { ...doc('Student: profile', 'Change the language or settings. Only the settings that are sent change', meSchema), body: z.object({ language: z.enum(LANGUAGES).optional(), preferences: preferencesSchema.default({}) }) } }, async (request) =>
      own(request, async (sql) => {
        await sql.query('update student_profiles set language = coalesce($2, language), preferences = preferences || $3::jsonb where id = $1', [me(request).id, request.body.language ?? null, JSON.stringify(request.body.preferences)])
        const [row] = await sql.query<Parameters<typeof toMe>[0]>(`select ${PROFILE} from student_profiles s where s.id = $1`, [me(request).id])
        return toMe(row)
      }))

    // ---- Lessons ----
    api.get('/catalogue', { schema: doc('Student: lessons', 'Subjects, chapters and topics that have an approved lesson', catalogueSchema) }, async (request) => forStudent(db, libraries, me(request).id, catalogueFor))
    api.get('/lessons/:topicId/:part', { schema: { ...doc('Student: lessons', 'One part of the approved lesson. Parts are saved separately for offline use', partSchema), params: z.object({ topicId: z.uuid(), part: z.enum(PARTS) }) } }, async (request) =>
      forStudent(db, libraries, me(request).id, async (sql, library) => {
        const { topicId, part } = request.params
        const lesson = library.byTopic(topicId)
        if (!lesson) throw missing()
        const found: LessonPart = library.part(lesson, part, part === 'sections' ? await recordingsOf(sql, lesson) : [])
        return { ...found, value: found.value as unknown as Record<string, unknown> }
      }))
    api.get('/audio/:id', { schema: { tags: ['Student: lessons'], summary: 'One recording of an approved lesson', params: byId, response: errors } }, async (request, reply) => {
      // The student's own database role decides whether this recording may be heard.
      const [asset] = await own(request, (sql) => sql.query('select id from audio_assets where id = $1', [request.params.id]))
      const file = asset && await lessons.file(request.params.id).catch((error: unknown) => { console.error('A recording could not be read:', error instanceof Error ? error.message : error); return null })
      if (!file) throw missing()
      return reply.type(file.mime).send(file.bytes as never)
    })

    // ---- Progress ----
    const result = z.object({ id: z.string(), status: z.enum(['saved', 'duplicate', 'rejected']), reason: z.enum(REJECTIONS).optional() })
    api.post('/sync', { schema: { ...doc('Student: progress', 'Send what the student did. The same event sent twice is saved once, and one bad event does not stop the others', z.object({ results: z.array(result) })), body: z.object({ deviceId: z.uuid(), events: z.array(z.unknown()).min(1).max(200).describe('See StudentEvent in shared/student.ts') }) } }, async (request) =>
      forStudent(db, libraries, me(request).id, async (sql, library) => ({ results: await new Sync(sql, library, me(request).id).receive(request.body.events, request.body.deviceId) })))
    api.get('/events', { schema: { ...doc('Student: progress', 'The student’s events in the order they arrived, for a new device', z.object({ events: z.array(z.record(z.string(), z.unknown())), cursor: z.number().int().describe('Ask for events after this next time'), more: z.boolean() })), querystring: z.object({ after: z.coerce.number().int().min(0).default(0), limit: z.coerce.number().int().min(1).max(1000).default(500) }) } }, async (request) => {
      const page = await own(request, (sql) => eventsAfter(sql, me(request).id, request.query.after, request.query.limit))
      return { ...page, events: page.events as (StudentEvent & Record<string, unknown>)[] }
    })
    api.get('/twin', { schema: doc('Student: progress', 'Progress, strengths, gaps and habits, worked out from the student’s own events', twinSchema) }, async (request) =>
      forStudent(db, libraries, me(request).id, async (sql, library) => {
        const c = await catalogueFor(sql, library)
        const r = await recordOf(sql, me(request).id)
        const average = (ids: string[]) => (ids.length ? Math.round(ids.reduce((n, id) => n + percent(r.lessons[id]), 0) / ids.length) : 0)
        const inChapter = (id: string) => c.topics.filter((t) => t.chapterId === id).map((t) => t.id)
        const wrong = new Map<string, { questionId: string; choice: number; times: number }>()
        for (const a of r.attempts) if (!a.correct) { const key = `${a.questionId}:${a.choice}`; wrong.set(key, { questionId: a.questionId, choice: a.choice, times: (wrong.get(key)?.times ?? 0) + 1 }) }
        return {
          overall: average(c.topics.map((t) => t.id)),
          subjects: c.subjects.map((s) => ({ id: s.id, percent: average(c.chapters.filter((x) => x.subjectId === s.id).flatMap((x) => inChapter(x.id))) })),
          chapters: c.chapters.map((x) => ({ id: x.id, percent: average(inChapter(x.id)) })),
          topics: c.topics.map((t) => ({ id: t.id, percent: percent(r.lessons[t.id]), status: statusOf(r.lessons[t.id]), lastAt: r.lessons[t.id]?.lastAt ?? null })),
          concepts: c.concepts.flatMap((x) => {
            const answers = r.attempts.filter((a) => a.conceptId === x.id)
            return answers.length ? [{ id: x.id, name: x.name, right: answers.filter((a) => a.correct).length, total: answers.length, mastery: mastery(answers), state: isGap(answers) ? 'gap' as const : isStrength(answers) ? 'strong' as const : 'steady' as const, improved: hasImproved(answers) }] : []
          }),
          mistakes: [...wrong.values()].filter((m) => m.times > 1),
          rescues: r.rescues.map(({ id, ideaId, startedAt, outcome }) => ({ id, ideaId, startedAt, outcome })),
          formats: r.usage,
        }
      }))

    // ---- Speaking. The sound is passed on once and never stored. ----
    api.register(async (inner) => {
      const voice = inner as unknown as Api
      voice.addContentTypeParser(/^audio\/[a-z0-9.+-]+/, { parseAs: 'buffer', bodyLimit: 2 * 1024 * 1024 }, (_request, body, done) => done(null, body))
      voice.post('/voice', { schema: { ...doc('Student: speaking', 'Turn a short recording into text. Send the sound itself, up to 30 seconds. Nothing is stored', z.object({ text: z.string() })), querystring: z.object({ language: z.enum(LANGUAGES) }) }, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request) => {
        if (!hearing) throw new StudentError(503, 'no_speech', 'No speech service is set up yet.')
        const bytes = request.body as unknown
        if (!Buffer.isBuffer(bytes) || !bytes.length) throw new StudentError(400, 'bad_audio', 'Send a sound recording.')
        const mime = request.headers['content-type']!.split(';')[0]
        const heard = await hearing.hear({ bytes, mime }, request.query.language).catch((error: unknown) => {
          console.error('Speech could not be read:', error instanceof Error ? error.message : 'unknown error')
          throw new StudentError(502, 'no_speech', 'The speech service did not answer. Use the buttons instead.')
        })
        if (!heard) throw new StudentError(422, 'not_heard', 'Nothing was heard. Say it again, or use the buttons.')
        return { text: heard }
      })
    })

    // ---- Questions ----
    const find = async (sql: Sql, id: string) => {
      const [row] = await sql.query<QuestionRow>(`${ASKED} where q.id = $1`, [id])
      if (!row) throw new StudentError(404, 'not_found', 'That question was not found.')
      return toAsked(row)
    }
    /** Tells the student's own teachers. Runs outside the student's role, which cannot write notices. */
    const tellTeachers = async (sql: Sql, student: StudentMe) => {
      const teachers = await sql.query<{ id: string }>('select teacher_id as id from student_teachers where student_id = $1', [student.id])
      await notify(sql, teachers.map((t) => t.id), 'questions', `${student.name} asked a question`, '/questions')
    }
    api.get('/questions', { schema: { ...doc('Student: questions', 'The student’s own questions and their replies, newest first', z.object({ items: z.array(askedSchema), total: z.number().int() })), querystring: z.object({ page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(100).default(20) }) } }, async (request) =>
      own(request, async (sql) => {
        const { page, size } = request.query
        const [{ total }] = await sql.query<{ total: number }>('select count(*)::int as total from student_questions')
        return { items: (await sql.query<QuestionRow>(`${ASKED} order by q.asked_at desc, q.id limit $1 offset $2`, [size, (page - 1) * size])).map(toAsked), total }
      }))
    api.get('/questions/:id', { schema: { ...doc('Student: questions', 'One question', askedSchema), params: byId } }, async (request) => own(request, (sql) => find(sql, request.params.id)))
    api.post('/questions', { schema: { ...doc('Student: questions', 'Ask about a lesson. Approved text answers if it can. Otherwise the teacher does', askedSchema), body: z.object({ id: z.uuid().optional().describe('Made by the device, so asking twice after a lost connection adds nothing'), topicId: z.uuid(), text: text(500) }) }, config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
      const student = me(request)
      const { id = randomUUID(), topicId, text: question } = request.body
      const { lesson, known } = await forStudent(db, libraries, student.id, async (sql, library) => ({ lesson: library.byTopic(topicId) ?? null, known: (await sql.query<QuestionRow>(`${ASKED} where q.id = $1`, [id]))[0] }))
      if (known) return toAsked(known)
      if (!lesson) throw missing()
      // The AI is asked before anything is locked or written.
      const record: Attempt[] = []
      const routed = await route(ai, lesson, question, { attempts: aiAttempts, record })
      return db.tx(async (sql) => {
        const added = await asStudent(sql, student.id, async () => {
          const rows = await sql.query(
            `insert into student_questions (id, student_id, question, topic, topic_id, map_id, asked_at, routing, status, answer) values ($1, $2, $3, $4, $5, $6, now(), $7, $8, $9) on conflict (id) do nothing returning id`,
            [id, student.id, question, lesson.title, topicId, lesson.mapId, routed.route === 'teacher' ? 'uncertain' : routed.route, { approved: 'Answered', declined: 'Resolved', teacher: 'Open' }[routed.route], routed.route === 'approved' ? JSON.stringify(routed.answer) : null])
          if (rows.length) await addServerEvent(sql, student.id, 'question_asked', topicId)
          return rows.length > 0
        })
        await addAttempts(sql, record, { mapId: lesson.mapId })
        if (added && routed.route === 'teacher') await tellTeachers(sql, student)
        return asStudent(sql, student.id, () => find(sql, id))
      })
    })
    api.post('/questions/:id/teacher', { schema: { ...doc('Student: questions', 'Send the question to the teacher after all', askedSchema), params: byId } }, async (request) => db.tx(async (sql) => {
      const student = me(request)
      const [sent] = await asStudent(sql, student.id, () => sql.query("update student_questions set routing = 'borderline', status = 'Open', answer = null where id = $1 and routing in ('approved', 'declined') returning id", [request.params.id]))
      if (sent) await tellTeachers(sql, student)
      return asStudent(sql, student.id, () => find(sql, request.params.id))
    }))
    api.post('/questions/:id/seen', { schema: { ...doc('Student: questions', 'The student has opened the reply', askedSchema), params: byId } }, async (request) => own(request, async (sql) => {
      await sql.query('update student_questions set seen_at = now() where id = $1', [request.params.id])
      return find(sql, request.params.id)
    }))
  })
}
