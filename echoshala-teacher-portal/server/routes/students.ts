import { z } from 'zod'
import { ACCESSIBILITY_PROFILES, GRADES, LANGUAGES, LEARNING_STATUSES, QUESTION_STATUSES, dashboardSchema, questionPageSchema, questionSchema, recentActivitySchema, studentDetailSchema, studentLearningSchema, studentRecordSchema, studentSchema, type Student } from '../../shared/portal.ts'
import { byId, doc, notFound, text, type Api, type Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { describeMaterials, explainedIn } from '../materials.ts'
import { log, recentActivity } from '../repositories/activity.ts'
import { countOpenAssignments } from '../repositories/assignments.ts'
import { decideStatus, learningOf } from '../repositories/learning.ts'
import { countMaps, latestMaps, publishedMaps } from '../repositories/maps.ts'
import { countOpenQuestions, findQuestion, findQuestions, reply, resolve } from '../repositories/questions.ts'
import { loadChapters, studentsOf, updateStudent } from '../repositories/students.ts'

const LISTED = 5
const label = (profile: Student['accessibility']) => profile ?? 'Not specified'

export function dashboardRoutes(api: Api, { db, rules, signedIn }: Context) {
  api.get('/teacher/dashboard', { schema: doc('Dashboard', 'Everything on the dashboard, counted at one moment', dashboardSchema) }, async (request) => {
    const { teacher } = signedIn(request)
    return db.tx(async (sql) => {
      // One moment in time for every number, so they agree with each other.
      await sql.query('set transaction isolation level repeatable read')
      const chapters = await loadChapters(sql)
      const { students } = await studentsOf(sql, teacher, chapters, rules)
      return {
        counts: await countMaps(sql),
        totals: { students: students.length, chapters: chapters.length, topics: chapters.reduce((n, c) => n + c.lessons.length, 0) },
        recent: await latestMaps(sql, 'changed', LISTED),
        generated: await latestMaps(sql, 'generated', LISTED),
        approved: await latestMaps(sql, 'approved', LISTED),
        activity: await recentActivity(sql, teacher.id, LISTED),
        students,
        openQuestions: await countOpenQuestions(sql, teacher),
        openAssignments: await countOpenAssignments(sql, teacher),
      }
    })
  })
  api.get('/teacher/activity', { schema: { ...doc('Dashboard', 'Recent work on EchoMaps, and the teacher’s own work with students', z.array(recentActivitySchema)), querystring: z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }) } }, async (request) =>
    recentActivity(db, signedIn(request).teacher.id, request.query.limit))
}

export function studentRoutes(api: Api, { db, rules, students: access, signedIn }: Context) {
  // Students add themselves by signing up in the Student Portal. There is no route for adding one here.
  api.get('/teacher/students', { schema: doc('Students', 'The teacher’s own students', z.array(studentRecordSchema)) }, async (request) =>
    db.tx(async (sql) => (await studentsOf(sql, signedIn(request).teacher, await loadChapters(sql), rules)).students))

  api.get('/teacher/students/:id', { schema: { ...doc('Students', 'One student, with finished lessons', studentDetailSchema), params: byId } }, async (request) => db.tx(async (sql) => {
    const chapters = await loadChapters(sql)
    const { students: [student = notFound('Student')], completions } = await studentsOf(sql, signedIn(request).teacher, chapters, rules, request.params.id)
    const completed = completions.flatMap(({ lessonId, at }) => {
      const chapter = chapters.find((c) => c.lessons.some((l) => l.id === lessonId))
      return chapter ? [{ lesson: chapter.lessons.find((l) => l.id === lessonId)!.title, chapter: chapter.name, at }] : []
    })
    if (student.accessibility !== 'Blind') return { student, completed, materials: [] }
    // If two approved EchoMaps teach the same lesson, students get the one approved last.
    const published = (await publishedMaps(sql)).sort((a, b) => b.version.approvedAt!.localeCompare(a.version.approvedAt!))
    const materials = (chapters.find((c) => c.id === student.chapterId)?.lessons ?? []).flatMap((lesson) => {
      const map = published.find((m) => m.topicId === lesson.id)
      if (!map) return []
      const { reference, version, content } = map.version
      return [{ topic: reference.topic, mapId: map.id, version, items: describeMaterials(content), explanationsInLanguage: explainedIn(content, student.language) }]
    })
    return { student, completed, materials }
  }))

  // Changes who the student is on record, never their progress.
  const editable = z.object({ alias: text(60), grade: z.enum(GRADES).nullable(), language: z.enum(LANGUAGES), accessibility: z.enum(ACCESSIBILITY_PROFILES).nullable() })
  api.patch('/teacher/students/:id', { schema: { ...doc('Students', 'Change a student’s details', studentSchema), params: byId, body: editable } }, async (request) => {
    const { teacher } = signedIn(request)
    const { body } = request
    return db.tx(async (sql) => {
      const { students: [student = notFound('Student')] } = await studentsOf(sql, teacher, await loadChapters(sql), rules, request.params.id)
      await updateStudent(sql, teacher, student.id, body)
      if (body.accessibility !== student.accessibility) await log(sql, teacher, 'students', 'Accessibility profile changed', student.id, `${label(student.accessibility)} to ${label(body.accessibility)}`)
      if (body.alias !== student.alias || body.grade !== student.grade || body.language !== student.language) await log(sql, teacher, 'students', 'Student details changed', student.id)
      return { ...student, ...body }
    })
  })

  // The PIN is made here and shown once. It is never stored, so a forgotten one is replaced.
  api.post('/teacher/students/:id/pin', { schema: { ...doc('Students', 'Give a student a new PIN. The old one stops working and the student is signed out', z.object({ code: z.string(), pin: z.string() })), params: byId } }, async (request) => {
    const { teacher } = signedIn(request)
    const { students: [student = notFound('Student')] } = await db.tx(async (sql) => studentsOf(sql, teacher, await loadChapters(sql), rules, request.params.id))
    const pin = await access.setPin(student)
    await log(db, teacher, 'students', 'New PIN given', student.id)
    return { code: student.code, pin }
  })

  // ---- Learning ----
  api.get('/teacher/students/:id/progress', { schema: { ...doc('Students', 'Topics, mastery, repeated mistakes, gaps, Concept Rescue and activity', studentLearningSchema), params: byId } }, async (request) => db.tx(async (sql) => {
    const { teacher } = signedIn(request)
    const chapters = await loadChapters(sql)
    const { students: [student = notFound('Student')] } = await studentsOf(sql, teacher, chapters, rules, request.params.id)
    return learningOf(sql, teacher, student.id, chapters, rules)
  }))

  const decision = z.object({ topicId: z.uuid(), status: z.enum(LEARNING_STATUSES), reason: z.string().trim().max(1000).default('').describe('Required when the status differs from the suggestion') })
  api.post('/teacher/students/:id/status', { schema: { ...doc('Students', 'Agree with, or override, a suggested learning status', studentLearningSchema), params: byId, body: decision } }, async (request) => {
    const { teacher } = signedIn(request)
    const { topicId, status, reason } = request.body
    return db.tx(async (sql) => {
      const chapters = await loadChapters(sql)
      const { students: [student = notFound('Student')] } = await studentsOf(sql, teacher, chapters, rules, request.params.id)
      const topic = (await learningOf(sql, teacher, student.id, chapters, rules)).topics.find((t) => t.topicId === topicId) ?? notFound('Topic')
      const agreed = topic.suggested === status
      if (!agreed && !reason) throw new HttpError(400, 'Say why you are changing the suggested status.')
      await decideStatus(sql, teacher, student.id, topicId, topic.suggested, status, reason)
      await log(sql, teacher, 'students', agreed ? 'Learning status approved' : 'Learning status overridden', student.id, `${topic.topic}: ${status}`)
      return learningOf(sql, teacher, student.id, chapters, rules)
    })
  })

  // ---- Questions ----
  const optional = z.string().trim().max(200).default('')
  const query = z.object({ q: optional, topic: optional, status: z.enum(['', ...QUESTION_STATUSES]).default(''), page: z.coerce.number().int().min(1).max(100_000).default(1), size: z.coerce.number().int().min(1).max(100).default(20) })
  api.get('/teacher/questions', { schema: { ...doc('Questions', 'Search, filter and page through students’ questions', questionPageSchema), querystring: query } }, async (request) => db.tx((sql) => findQuestions(sql, signedIn(request).teacher, request.query)))
  api.get('/teacher/questions/:id', { schema: { ...doc('Questions', 'One question with its replies', questionSchema), params: byId } }, async (request) =>
    db.tx(async (sql) => (await findQuestion(sql, signedIn(request).teacher, request.params.id)) ?? notFound('Question')))
  api.post('/teacher/questions/:id/reply', { schema: { ...doc('Questions', 'Reply by text. Earlier replies are kept', questionSchema), params: byId, body: z.object({ text: text(3000) }) } }, async (request) => {
    const { teacher } = signedIn(request)
    const { id } = request.params
    return db.tx(async (sql) => {
      if (!(await reply(sql, teacher, id, request.body.text))) notFound('Question')
      await log(sql, teacher, 'questions', 'Question answered', id)
      return (await findQuestion(sql, teacher, id))!
    })
  })
  api.post('/teacher/questions/:id/resolve', { schema: { ...doc('Questions', 'Mark an answered question as resolved', questionSchema), params: byId } }, async (request) => {
    const { teacher } = signedIn(request)
    const { id } = request.params
    return db.tx(async (sql) => {
      const question = (await findQuestion(sql, teacher, id)) ?? notFound('Question')
      // The student was told that the teacher will answer.
      if (question.status === 'Open') throw new HttpError(409, 'Reply to the student before marking this as resolved.')
      if (question.status === 'Resolved') return question
      await resolve(sql, teacher, id)
      await log(sql, teacher, 'questions', 'Question resolved', id)
      return (await findQuestion(sql, teacher, id))!
    })
  })
}
