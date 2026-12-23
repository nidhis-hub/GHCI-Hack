// Functions that read or change students run as the restricted database role, so
// Row Level Security limits them to the teacher's own students. Call them inside `tx`.
import type { AccessibilityProfile, CatalogueChapter, Chapter, Grade, Language, LearningRules, LessonCompletion, Registration, Student, StudentRecord, Teacher } from '../../shared/portal.ts'
import { chapterProgress } from '../../shared/progress.ts'
import { asTeacher, iso, isoOrNull, type Sql } from '../db/database.ts'
import { statuses } from './learning.ts'

export async function loadChapters(sql: Sql): Promise<Chapter[]> {
  return sql.query<Chapter>(
    `select c.id, c.name, coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title) order by l.position) filter (where l.id is not null), '[]') as lessons
     from chapters c left join topics l on l.chapter_id = c.id group by c.id order by c.position`)
}

export async function catalogue(sql: Sql): Promise<CatalogueChapter[]> {
  return sql.query<CatalogueChapter>(
    `select c.subject, c.number, c.name, coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title) order by l.position) filter (where l.id is not null), '[]') as topics
     from chapters c left join topics l on l.chapter_id = c.id group by c.id order by c.position`)
}

interface StudentRow { id: string; code: string; alias: string; avatar_url: string | null; language: Language; grade: Grade | null; accessibility: AccessibilityProfile | null; synthetic: boolean; registered_at: Date | null; chapter_id: string | null; teacher_ids: string[] }
const toStudent = (r: StudentRow): Student => ({
  id: r.id, code: r.code, alias: r.alias, avatarUrl: r.avatar_url, language: r.language, grade: r.grade, accessibility: r.accessibility,
  teacherIds: r.teacher_ids, synthetic: r.synthetic, registeredAt: isoOrNull(r.registered_at), chapterId: r.chapter_id,
})

/** The teacher's students, first sign-up first, with their finished lessons. `id` picks one. */
export async function studentsOf(sql: Sql, teacher: Teacher, chapters: Chapter[], rules: LearningRules, id: string | null = null): Promise<{ students: StudentRecord[]; completions: LessonCompletion[] }> {
  return asTeacher(sql, teacher.id, async () => {
    const rows = await sql.query<StudentRow>(
      `select s.*, array(select t.teacher_id::text from student_teachers t where t.student_id = s.id order by 1) as teacher_ids
       from student_profiles s where $1::uuid is null or s.id = $1 order by s.registered_at nulls first, s.code`, [id])
    const completions = (await sql.query<{ student_id: string; topic_id: string; completed_at: Date }>(
      'select student_id, topic_id, completed_at from topic_completions where $1::uuid is null or student_id = $1 order by completed_at desc', [id]))
      .map((c) => ({ studentId: c.student_id, lessonId: c.topic_id, at: iso(c.completed_at) }))
    const learning = await statuses(sql, rules, id)
    const titles = chapters.flatMap((c) => c.lessons)
    const needsBasics = (studentId: string) => titles.filter((l) => learning.get(`${studentId}|${l.id}`)?.status === 'Needs basics').map((l) => l.title)
    return { students: rows.map(toStudent).map((s) => ({ ...s, progress: chapterProgress(s, chapters, completions), needsBasics: needsBasics(s.id) })), completions }
  })
}

export async function updateStudent(sql: Sql, teacher: Teacher, id: string, change: Pick<Student, 'alias' | 'grade' | 'language' | 'accessibility'>): Promise<void> {
  await asTeacher(sql, teacher.id, () =>
    sql.query('update student_profiles set alias = $2, grade = $3, language = $4, accessibility = $5 where id = $1', [id, change.alias, change.grade, change.language, change.accessibility]))
}

/** Adds a student who signed up and returns their id. The same sign-up received twice adds nobody. */
export async function register(sql: Sql, r: Registration, chapterId: string | null = null, id: string | null = null): Promise<string | null> {
  const [added] = await sql.query<{ id: string }>(
    `insert into student_profiles (id, code, alias, language, grade, accessibility, synthetic, registered_at, chapter_id) values (coalesce($9::uuid, gen_random_uuid()), $1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (code) do nothing returning id`, [r.code, r.name, r.language, r.grade, r.accessibility, r.synthetic, r.registeredAt, chapterId, id])
  if (!added) return null
  await sql.query('insert into student_teachers (student_id, teacher_id) select $1, unnest($2::uuid[])', [added.id, r.teacherIds])
  return added.id
}

/** A student can finish each topic only once. */
export async function addCompletion(sql: Sql, c: LessonCompletion): Promise<void> {
  await sql.query('insert into topic_completions (student_id, topic_id, completed_at) values ($1, $2, $3) on conflict do nothing', [c.studentId, c.lessonId, c.at])
}
