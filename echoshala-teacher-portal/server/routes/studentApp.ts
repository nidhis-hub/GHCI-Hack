// What the Student Portal's own server may read: approved lessons, their recordings and
// teachers' replies. It is off unless STUDENT_APP_KEY is set. The key belongs on that
// server, never in the student app itself, because it opens every student's replies.
import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { byId, doc, notFound, type Api, type Context } from '../context.ts'
import { iso } from '../db/database.ts'
import { HttpError } from '../errors.ts'
import { digest } from '../identity.ts'
import { published, publishedSchema } from './maps.ts'

const answer = z.object({ id: z.string(), question: z.string(), topic: z.string().nullable(), status: z.enum(['Answered', 'Resolved']), replies: z.array(z.object({ text: z.string(), by: z.string(), at: z.string() })) })
const recording = z.object({ id: z.string(), language: z.string(), segment: z.string(), spokenLanguage: z.string(), mime: z.string() })

export function studentAppRoutes(api: Api, { db, lessons }: Pick<Context, 'db' | 'lessons'>, key: string) {
  const expected = Buffer.from(digest(key))
  api.addHook('onRequest', async (request) => {
    const given = Buffer.from(digest(request.headers.authorization?.replace(/^Bearer /, '') ?? ''))
    if (!timingSafeEqual(given, expected)) throw new HttpError(401, 'Please sign in again.')
  })
  api.get('/lessons', { schema: doc('Student app', 'The last approved version of each EchoMap', z.array(publishedSchema)) }, async () => published(db))
  api.get('/lessons/:id/audio', { schema: { ...doc('Student app', 'The finished recordings of a lesson', z.object({ version: z.number().int(), recordings: z.array(recording) })), params: byId } }, async (request) => {
    const status = (await lessons.status(request.params.id)) ?? notFound('Recording')
    const rows = await db.query<z.infer<typeof recording>>(
      'select id, lesson_language as language, segment, spoken_language as "spokenLanguage", mime from audio_assets where map_id = $1 and version = $2 and status = \'ready\' order by lesson_language, position', [status.mapId, status.version])
    return { version: status.version, recordings: rows }
  })
  api.get('/audio/:id', { schema: { tags: ['Student app'], summary: 'One recording, as an audio file', params: byId } }, async (request, reply) => {
    const file = (await lessons.file(request.params.id)) ?? notFound('Recording')
    return reply.type(file.mime).send(file.bytes)
  })
  api.get('/students/:code/answers', { schema: { ...doc('Student app', 'Teachers’ replies to one student', z.array(answer)), params: z.object({ code: z.string().max(40) }) } }, async (request) => {
    const rows = await db.query<Omit<z.infer<typeof answer>, 'replies'> & { replies: { text: string; by: string; at: string }[] }>(
      `select q.id, q.question, q.topic, q.status, jsonb_agg(jsonb_build_object('text', r.body, 'by', r.by_name, 'at', r.created_at) order by r.seq) as replies
       from student_questions q join student_profiles s on s.id = q.student_id join teacher_replies r on r.question_id = q.id
       where s.code = $1 and q.status in ('Answered', 'Resolved') group by q.id order by q.asked_at desc`, [request.params.code])
    return rows.map((q) => ({ ...q, replies: q.replies.map((r) => ({ ...r, at: iso(new Date(r.at)) })) }))
  })
}
