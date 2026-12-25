// Synthetic demonstration data. No real students are described here.
import { SECTION_KEYS, type EchoMap, type EchoMapContent } from '../../shared/echomap.ts'
import { DEFAULT_SETTINGS, LANGUAGES, type Teacher } from '../../shared/portal.ts'
import type { Database } from '../db/database.ts'
import type { Identity } from '../identity.ts'
import { createMap, freshReviews } from '../maps.ts'
import { queueLesson } from '../lessons.ts'
import { notify } from '../repositories/activity.ts'
import { addSession } from '../repositories/learning.ts'
import { addMap } from '../repositories/maps.ts'
import { addDecision, addReport } from '../repositories/review.ts'
import { addCompletion, register } from '../repositories/students.ts'
import { addTeacher } from '../repositories/teachers.ts'
import { StudentAccess } from '../student/access.ts'
import { chapters } from './chapters.ts'
import { demoId } from './ids.ts'
import { mockCompletions, mockLearning, mockSignUps, toRegistration } from './registrations.ts'
import { samples } from './samples.ts'

export const DEMO_EMAIL = 'patil@echoshala.demo'
export const DEMO_PASSWORD = 'echoshala-demo'
/** Local development only. On a hosted database the teacher gives out PINs. */
export const DEMO_STUDENTS = [{ code: 'ES-01', pin: '1234' }, { code: 'ES-06', pin: '1234' }]

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

function seedMap(key: string, days: number, correct?: (content: EchoMapContent) => void): EchoMap {
  const sample = samples.find((s) => s.key === key)!
  const content = structuredClone(sample.content)
  correct?.(content)
  const map = createMap({ reference: sample.reference, passage: sample.passage, languages: [...LANGUAGES], content, aiFlags: [], generator: { provider: 'sample', model: 'saved sample reply', mode: 'sample' } })
  map.id = demoId(key)
  map.versions[0].generatedAt = map.versions[0].updatedAt = daysAgo(days)
  return map
}

function seedApproved(key: string, days: number, correct?: (content: EchoMapContent) => void): EchoMap {
  const map = seedMap(key, days, correct)
  const v = map.versions[0]
  const at = daysAgo(days - 1)
  v.reviews = freshReviews()
  for (const k of SECTION_KEYS) v.reviews[k] = { state: 'verified', comment: '', by: 'Mr. Patil', at }
  v.flags = v.flags.map((f) => ({ ...f, dismissed: { by: 'Mr. Patil', at } }))
  Object.assign(v, { status: 'Approved', verifiedBy: 'Mr. Patil', approvedAt: at, updatedAt: at })
  return map
}

/** The sample draft lacks this example on purpose, so the checker has something to find. */
const addHindiExample = ({ concepts }: EchoMapContent) => {
  concepts.items.find((c) => c.id === 'c3')!.text.hi.example = 'दौड़ने के बाद कलाई पर धड़कन महसूस होती है।'
}

function seedMaps(moreApproved: boolean): EchoMap[] {
  const pressure = seedMap('pressure', 5)
  pressure.versions[0].status = 'Needs Revision'
  pressure.versions[0].reviews.equations = { state: 'changes', comment: 'Please add a second worked example with a smaller area.', by: 'Mr. Patil', at: daysAgo(2) }
  pressure.versions[0].updatedAt = daysAgo(2)
  const rusting = seedMap('rusting', 3)
  rusting.versions[0].status = 'In Review'
  rusting.versions[0].reviews.concepts = { state: 'verified', comment: '', by: 'Mr. Patil', at: daysAgo(1) }
  rusting.versions[0].updatedAt = daysAgo(1)
  return [...(moreApproved ? [seedApproved('heart', 7, addHindiExample), seedApproved('speed', 6)] : [seedMap('heart', 0.2)]), seedMap('well', 0.6), rusting, pressure, seedApproved('pump', 8), seedApproved('bus', 9)]
}

const questions = [
  { id: 'sq1', student: 'ES-01', question: 'If the bus comes back to the village, does the line on the graph go down?', topic: 'Distance-time graph of a bus', map: 'bus', askedAt: 0.4, routing: 'borderline', reply: '' },
  { id: 'sq2', student: 'ES-04', question: 'Why does our hand pump need water poured in before it works in summer?', topic: 'How a hand pump works', map: 'pump', askedAt: 1.1, routing: 'borderline', reply: '' },
  { id: 'sq3', student: 'ES-05', question: 'Is this the same as the pump in the field?', topic: null, map: null, askedAt: 2.2, routing: 'uncertain', reply: '' },
  { id: 'sq4', student: 'ES-02', question: 'Is a flat line on the graph the same as going slowly?', topic: 'Distance-time graph of a bus', map: 'bus', askedAt: 5, routing: 'borderline', reply: 'No. A flat line means the distance is not changing, so the bus has stopped.' },
]

const assignments = [
  { id: 'as1', title: 'Revise distance before velocity', instructions: 'Listen to the lesson on distance and displacement again. Then write in two or three sentences how velocity is different from speed.', topic: 'motion-4', prerequisite: 'motion-2', due: 4, students: ['ES-01', 'ES-06'], done: {} as Record<string, string> },
  { id: 'as2', title: 'Pressure around you', instructions: 'Find two things at home where a smaller area makes the pressure bigger. Describe each in one sentence.', topic: 'force-2', prerequisite: null, due: 1, students: ['ES-03', 'ES-04'], done: { 'ES-03': 'A knife has a thin edge, so it presses hard on a small area. The strap of my school bag hurts more when it is thin.' } as Record<string, string> },
]

/** Fills an empty database. Does nothing if there is already a teacher. `moreApproved` gives students the heart lesson from the start, and the speed lesson that Concept Rescue takes *Distance* from. */
export async function seed(db: Database, identity: Identity, { email = DEMO_EMAIL, password, moreApproved = false }: { email?: string; password: string; moreApproved?: boolean }): Promise<boolean> {
  if ((await db.query('select 1 from teachers limit 1')).length) return false
  // The account may be left over from a run that stopped halfway.
  const id = (await identity.check(email, password)) ?? (await identity.create(email, password))
  const teacher: Omit<Teacher, 'createdAt' | 'status'> = { id, email, name: 'Mr. Patil', role: 'Special educator', subjects: 'Science', grades: ['Class 9'], experienceYears: null, school: '', access: 'teacher', settings: DEFAULT_SETTINGS }
  await db.tx(async (sql) => {
    await addTeacher(sql, teacher)
    for (const [i, c] of chapters.entries()) {
      await sql.query("insert into chapters (id, subject, name, position, demo) values ($1, 'Science', $2, $3, true)", [c.id, c.name, i + 1])
      for (const [k, l] of c.lessons.entries()) await sql.query('insert into topics (id, chapter_id, position, title) values ($1, $2, $3, $4)', [l.id, c.id, k + 1, l.title])
    }
    const by = { ...teacher, status: 'Active' as const, createdAt: null }
    for (const map of seedMaps(moreApproved)) {
      await addMap(sql, map, id)
      await addReport(sql, map, 'EchoShala', 'not set up', null)
      const v = map.versions[0]
      if (v.status === 'Needs Revision') await addDecision(sql, map, by, 'Changes requested', v.reviews.equations.comment, [{ section: 'equations', comment: v.reviews.equations.comment }])
      if (v.status !== 'Approved') continue
      await addDecision(sql, map, by, 'Approved')
      await queueLesson(sql, map)
    }
    for (const m of mockSignUps) await register(sql, toRegistration(m, [id]), m.chapterId, demoId(m.code))
    for (const c of mockCompletions()) await addCompletion(sql, c)
    for (const { session, answers } of mockLearning()) await addSession(sql, session, answers)
    for (const q of questions) {
      await sql.query('insert into student_questions (id, student_id, question, topic, map_id, asked_at, routing, status) values ($1, $2, $3, $4, $5, $6, $7, $8)',
        [demoId(q.id), demoId(q.student), q.question, q.topic, q.map && demoId(q.map), daysAgo(q.askedAt), q.routing, q.reply ? 'Answered' : 'Open'])
      if (q.reply) await sql.query('insert into teacher_replies (question_id, teacher_id, by_name, body, created_at) values ($1, $2, $3, $4, $5)', [demoId(q.id), id, teacher.name, q.reply, daysAgo(q.askedAt - 1)])
      else await notify(sql, [id], 'questions', `${mockSignUps.find((m) => m.code === q.student)!.name} asked a question`, '/questions')
    }
    for (const a of assignments) {
      await sql.query('insert into assignments (id, teacher_id, title, instructions, topic_id, prerequisite_topic_id, due_on, synthetic, created_at) values ($1, $2, $3, $4, $5, $6, current_date + $7::int, true, $8)',
        [demoId(a.id), id, a.title, a.instructions, demoId(a.topic), a.prerequisite && demoId(a.prerequisite), a.due, daysAgo(2)])
      for (const code of a.students) {
        await sql.query('insert into assignment_students (assignment_id, student_id) values ($1, $2)', [demoId(a.id), demoId(code)])
        if (a.done[code]) await sql.query('insert into assignment_submissions (assignment_id, student_id, body, submitted_at) values ($1, $2, $3, $4)', [demoId(a.id), demoId(code), a.done[code], daysAgo(0.3)])
      }
    }
    await sql.query(`insert into notifications (teacher_id, category, title, link, created_at)
      select $1, 'echomaps', topic || ' is waiting for verification', '/echomaps/' || id::text, updated_at from echomap_library where status = 'Pending'`, [id])
  })
  return true
}

/** Lets the demonstration students sign in on a local database. */
export async function seedPins(db: Database, identity: Identity): Promise<void> {
  const access = new StudentAccess(db, identity)
  for (const { code, pin } of DEMO_STUDENTS) {
    const [student] = await db.query<{ id: string }>('select id from student_profiles s where code = $1 and not exists (select 1 from student_access a where a.student_id = s.id)', [code])
    if (student) await access.setPin({ id: student.id, code }, pin)
  }
}
