import { z } from 'zod'
import { assignmentInputSchema, assignmentSchema, submissionSchema, type Teacher } from '../../shared/portal.ts'
import { byId, doc, errors, notFound, type Api, type Context } from '../context.ts'
import type { Sql } from '../db/database.ts'
import { HttpError } from '../errors.ts'
import { log } from '../repositories/activity.ts'
import { addAssignment, assignmentsOf, countReachable, findAssignment, saveAssignment, submissionsOf } from '../repositories/assignments.ts'

const changes = assignmentInputSchema.omit({ prerequisiteTopicId: true, dueOn: true }).partial()
  .extend({ prerequisiteTopicId: z.uuid().nullable().optional(), dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), status: z.enum(['Open', 'Closed']).optional() })

export function assignmentRoutes(api: Api, { db, signedIn }: Context) {
  async function check(sql: Sql, teacher: Teacher, a: { topicId: string; prerequisiteTopicId: string | null; dueOn: string | null; studentIds: string[] }) {
    const topics = [a.topicId, ...(a.prerequisiteTopicId ? [a.prerequisiteTopicId] : [])]
    const [{ n }] = await sql.query<{ n: number }>('select count(*)::int as n from topics where id = any($1::uuid[])', [topics])
    if (a.topicId === a.prerequisiteTopicId) throw new HttpError(400, 'Choose an earlier topic that is different from the main topic.')
    if (n !== topics.length) notFound('Topic')
    if (a.dueOn && Number.isNaN(Date.parse(a.dueOn))) throw new HttpError(400, 'Something in the form is missing or not valid. Check it and try again.')
    if ((await countReachable(sql, teacher, a.studentIds)) !== new Set(a.studentIds).size) notFound('Student')
  }

  api.get('/teacher/assignments', { schema: { ...doc('Assignments', 'The teacher’s assignments, newest first', z.array(assignmentSchema)), querystring: z.object({ student: z.uuid().optional() }) } }, async (request) =>
    db.tx((sql) => assignmentsOf(sql, signedIn(request).teacher, request.query.student ?? null)))
  api.get('/teacher/assignments/:id', { schema: { ...doc('Assignments', 'One assignment, with who has handed it in', assignmentSchema), params: byId } }, async (request) =>
    db.tx(async (sql) => (await findAssignment(sql, signedIn(request).teacher, request.params.id)) ?? notFound('Assignment')))
  api.get('/teacher/assignments/:id/submissions', { schema: { ...doc('Assignments', 'What students handed in, newest first', z.array(submissionSchema)), params: byId } }, async (request) => db.tx(async (sql) => {
    const { teacher } = signedIn(request)
    const assignment = (await findAssignment(sql, teacher, request.params.id)) ?? notFound('Assignment')
    return submissionsOf(sql, teacher, assignment.id)
  }))

  api.post('/teacher/assignments', { schema: { ...doc('Assignments', 'Set work for chosen students', assignmentSchema), response: { 201: assignmentSchema, ...errors }, body: assignmentInputSchema } }, async (request, reply) => {
    const { teacher } = signedIn(request)
    const { body } = request
    const made = await db.tx(async (sql) => {
      await check(sql, teacher, body)
      const id = await addAssignment(sql, teacher, { ...body, status: 'Open' }, [...new Set(body.studentIds)])
      await log(sql, teacher, 'assignments', 'Work assigned', id, body.title)
      return (await findAssignment(sql, teacher, id))!
    })
    return reply.code(201).send(made)
  })

  api.patch('/teacher/assignments/:id', { schema: { ...doc('Assignments', 'Change, close or reopen an assignment', assignmentSchema), params: byId, body: changes } }, async (request) => {
    const { teacher } = signedIn(request)
    const { id } = request.params
    return db.tx(async (sql) => {
      const before = (await findAssignment(sql, teacher, id)) ?? notFound('Assignment')
      const next = { ...before, studentIds: before.students.map((s) => s.id), ...request.body }
      await check(sql, teacher, next)
      if (before.students.some((s) => s.submittedAt && !next.studentIds.includes(s.id))) throw new HttpError(409, 'A student who has handed in work cannot be removed.')
      await saveAssignment(sql, teacher, id, next, [...new Set(next.studentIds)])
      const label = next.status === before.status ? 'Assignment changed' : next.status === 'Closed' ? 'Assignment closed' : 'Assignment reopened'
      await log(sql, teacher, 'assignments', label, id, next.title)
      return (await findAssignment(sql, teacher, id))!
    })
  })
}
