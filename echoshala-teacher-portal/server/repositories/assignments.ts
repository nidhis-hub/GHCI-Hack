// Work a teacher sets for their own students. See students.ts for how access is limited.
import type { Assignment, Submission, Teacher } from '../../shared/portal.ts'
import { asTeacher, iso, type Sql } from '../db/database.ts'

interface Row { id: string; title: string; instructions: string; topic_id: string; topic: string; prerequisite_topic_id: string | null; prerequisite: string | null; due_on: string | null; status: Assignment['status']; synthetic: boolean; created_at: Date; updated_at: Date; students: { id: string; alias: string; submittedAt: string | null }[] }
const toAssignment = (r: Row): Assignment => ({
  id: r.id, title: r.title, instructions: r.instructions, topicId: r.topic_id, topic: r.topic, prerequisiteTopicId: r.prerequisite_topic_id, prerequisite: r.prerequisite, dueOn: r.due_on, status: r.status, synthetic: r.synthetic,
  createdAt: iso(r.created_at), updatedAt: iso(r.updated_at), students: r.students.map((s) => ({ ...s, submittedAt: s.submittedAt && iso(new Date(s.submittedAt)) })),
})
const SELECT = `select a.id, a.title, a.instructions, a.topic_id, t.title as topic, a.prerequisite_topic_id, p.title as prerequisite, a.due_on::text as due_on, a.status, a.synthetic, a.created_at, a.updated_at,
    coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'alias', s.alias, 'submittedAt', (select max(w.submitted_at) from assignment_submissions w where w.assignment_id = a.id and w.student_id = s.id)) order by s.alias)
      from assignment_students x join student_profiles s on s.id = x.student_id where x.assignment_id = a.id), '[]') as students
  from assignments a join topics t on t.id = a.topic_id left join topics p on p.id = a.prerequisite_topic_id`

export const assignmentsOf = (sql: Sql, teacher: Teacher, studentId: string | null = null): Promise<Assignment[]> => asTeacher(sql, teacher.id, async () =>
  (await sql.query<Row>(`${SELECT} where $1::uuid is null or exists (select 1 from assignment_students x where x.assignment_id = a.id and x.student_id = $1) order by a.created_at desc, a.id`, [studentId])).map(toAssignment))

export const findAssignment = (sql: Sql, teacher: Teacher, id: string): Promise<Assignment | null> => asTeacher(sql, teacher.id, async () => {
  const [row] = await sql.query<Row>(`${SELECT} where a.id = $1`, [id])
  return row ? toAssignment(row) : null
})

type Fields = Pick<Assignment, 'title' | 'instructions' | 'topicId' | 'prerequisiteTopicId' | 'dueOn' | 'status'>
export const addAssignment = (sql: Sql, teacher: Teacher, a: Fields, studentIds: string[]): Promise<string> => asTeacher(sql, teacher.id, async () => {
  const [{ id }] = await sql.query<{ id: string }>('insert into assignments (teacher_id, title, instructions, topic_id, prerequisite_topic_id, due_on) values ($1, $2, $3, $4, $5, $6) returning id',
    [teacher.id, a.title, a.instructions, a.topicId, a.prerequisiteTopicId, a.dueOn])
  await sql.query('insert into assignment_students (assignment_id, student_id) select $1, unnest($2::uuid[])', [id, studentIds])
  return id
})

export const saveAssignment = (sql: Sql, teacher: Teacher, id: string, a: Fields, studentIds: string[]): Promise<void> => asTeacher(sql, teacher.id, async () => {
  await sql.query('update assignments set title = $2, instructions = $3, topic_id = $4, prerequisite_topic_id = $5, due_on = $6, status = $7 where id = $1', [id, a.title, a.instructions, a.topicId, a.prerequisiteTopicId, a.dueOn, a.status])
  await sql.query('delete from assignment_students where assignment_id = $1 and student_id <> all($2::uuid[])', [id, studentIds])
  await sql.query('insert into assignment_students (assignment_id, student_id) select $1, unnest($2::uuid[]) on conflict do nothing', [id, studentIds])
})

/** How many of these students the teacher may reach. */
export const countReachable = (sql: Sql, teacher: Teacher, ids: string[]): Promise<number> =>
  asTeacher(sql, teacher.id, async () => (await sql.query<{ n: number }>('select count(*)::int as n from student_profiles where id = any($1::uuid[])', [ids]))[0].n)

export const submissionsOf = (sql: Sql, teacher: Teacher, id: string): Promise<Submission[]> => asTeacher(sql, teacher.id, async () =>
  (await sql.query<{ id: string; student_id: string; alias: string; kind: Submission['kind']; body: string | null; submitted_at: Date }>(
    'select w.id, w.student_id, s.alias, w.kind, w.body, w.submitted_at from assignment_submissions w join student_profiles s on s.id = w.student_id where w.assignment_id = $1 order by w.submitted_at desc', [id]))
    .map((w) => ({ id: w.id, studentId: w.student_id, alias: w.alias, kind: w.kind, body: w.body, at: iso(w.submitted_at) })))

export const countOpenAssignments = (sql: Sql, teacher: Teacher): Promise<number> =>
  asTeacher(sql, teacher.id, async () => (await sql.query<{ n: number }>("select count(*)::int as n from assignments where status = 'Open'"))[0].n)
