// The teacher's queue of student questions. See students.ts for how access is limited.
import type { QuestionPage, StudentQuestion, Teacher } from '../../shared/portal.ts'
import { asTeacher, iso, isoOrNull, type Sql } from '../db/database.ts'

interface QuestionRow { id: string; student_id: string; alias: string; question: string; topic: string | null; map_id: string | null; asked_at: Date; routing: StudentQuestion['routing']; status: StudentQuestion['status']; resolved_at: Date | null; replies: { id: string; text: string; by: string; at: string }[] }
const toQuestion = (r: QuestionRow): StudentQuestion => ({
  id: r.id, studentId: r.student_id, alias: r.alias, question: r.question, topic: r.topic, mapId: r.map_id, askedAt: iso(r.asked_at), routing: r.routing, status: r.status, resolvedAt: isoOrNull(r.resolved_at),
  replies: r.replies.map((x) => ({ ...x, at: iso(new Date(x.at)) })),
})
const SELECT = `select q.*, s.alias, coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'text', r.body, 'by', r.by_name, 'at', r.created_at) order by r.seq) from teacher_replies r where r.question_id = q.id), '[]') as replies
  from student_questions q join student_profiles s on s.id = q.student_id`

/** Questions that approved text answered, or that were off the subject, never reached a teacher. */
const FOR_TEACHERS = "q.routing in ('borderline', 'uncertain')"

export interface QuestionQuery { q: string; topic: string; status: '' | StudentQuestion['status']; page: number; size: number }

/** Open questions come oldest first, because they have waited longest. */
export const findQuestions = (sql: Sql, teacher: Teacher, { q, topic, status, page, size }: QuestionQuery): Promise<QuestionPage> => asTeacher(sql, teacher.id, async () => {
  const matches = `${FOR_TEACHERS} and ($1 = '' or position(lower($1) in lower(q.question || ' ' || s.alias || ' ' || coalesce(q.topic, ''))) > 0) and ($2 = '' or q.topic = $2)`
  const counted = await sql.query<{ status: StudentQuestion['status']; n: number }>(`select q.status, count(*)::int as n from student_questions q join student_profiles s on s.id = q.student_id where ${matches} group by 1`, [q, topic])
  const count = (s: StudentQuestion['status']) => counted.find((c) => c.status === s)?.n ?? 0
  const counts = { Open: count('Open'), Answered: count('Answered'), Resolved: count('Resolved') }
  const total = status ? counts[status] : counts.Open + counts.Answered + counts.Resolved
  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(page, pages)
  const rows = await sql.query<QuestionRow>(`${SELECT} where ${matches} and ($3 = '' or q.status = $3) order by q.asked_at ${status === 'Open' ? 'asc' : 'desc'}, q.id limit $4 offset $5`, [q, topic, status, size, (current - 1) * size])
  const topics = await sql.query<{ topic: string }>(`select distinct topic from student_questions q where topic is not null and ${FOR_TEACHERS} order by 1`)
  return { items: rows.map(toQuestion), total, page: current, pages, counts, topics: topics.map((t) => t.topic) }
})

/** Null if the question does not exist or belongs to another teacher's student. */
export const findQuestion = (sql: Sql, teacher: Teacher, id: string): Promise<StudentQuestion | null> => asTeacher(sql, teacher.id, async () => {
  const [row] = await sql.query<QuestionRow>(`${SELECT} where q.id = $1 and ${FOR_TEACHERS}`, [id])
  return row ? toQuestion(row) : null
})

/** Adds a reply. Earlier replies stay, and a resolved question is open to the student again as answered. */
export const reply = (sql: Sql, teacher: Teacher, id: string, text: string): Promise<boolean> => asTeacher(sql, teacher.id, async () => {
  const changed = await sql.query(`update student_questions q set status = 'Answered', resolved_at = null where id = $1 and ${FOR_TEACHERS} returning id`, [id])
  if (changed.length) await sql.query('insert into teacher_replies (question_id, teacher_id, by_name, body) values ($1, $2, $3, $4)', [id, teacher.id, teacher.name, text])
  return changed.length > 0
})

export const resolve = (sql: Sql, teacher: Teacher, id: string): Promise<unknown> =>
  asTeacher(sql, teacher.id, () => sql.query("update student_questions set status = 'Resolved', resolved_at = now() where id = $1 and status <> 'Resolved'", [id]))

export const countOpenQuestions = (sql: Sql, teacher: Teacher): Promise<number> =>
  asTeacher(sql, teacher.id, async () => (await sql.query<{ n: number }>("select count(*)::int as n from student_questions where status = 'Open'"))[0].n)
