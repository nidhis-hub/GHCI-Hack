import { DEFAULT_SETTINGS, type Grade, type Settings, type Teacher } from '../../shared/portal.ts'
import { iso, type Sql } from '../db/database.ts'

export interface TeacherRow {
  id: string; email: string; name: string; role: string; subjects: string; grades: Grade[]; experience_years: number | null
  school: string; access: Teacher['access']; status: Teacher['status']; settings: Partial<Settings>; created_at: Date
}
export const TEACHER_COLUMNS = 't.id, t.email, t.name, t.role, t.subjects, t.grades, t.experience_years, t.school, t.access, t.status, t.settings, t.created_at'

/** Settings added after an account was created get their default. */
const complete = (settings: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...settings, notifications: { ...DEFAULT_SETTINGS.notifications, ...settings.notifications } })

export const toTeacher = (r: TeacherRow): Teacher => ({
  id: r.id, email: r.email, name: r.name, role: r.role, subjects: r.subjects, grades: r.grades, experienceYears: r.experience_years,
  school: r.school, access: r.access, status: r.status, createdAt: iso(r.created_at), settings: complete(r.settings),
})

/** Locks the account, so two changes made together do not undo each other. */
export async function lockTeacher(sql: Sql, id: string): Promise<Teacher> {
  await sql.query('select 1 from teacher_profiles where id = $1 for update', [id])
  const [row] = await sql.query<TeacherRow>(`select ${TEACHER_COLUMNS} from teachers t where id = $1`, [id])
  return toTeacher(row)
}

export async function addTeacher(sql: Sql, t: Omit<Teacher, 'createdAt' | 'status'>): Promise<void> {
  await sql.query('insert into profiles (id, email, name, access) values ($1, $2, $3, $4)', [t.id, t.email, t.name, t.access])
  await sql.query('insert into teacher_profiles (id, role, subjects, grades, experience_years, school, settings) values ($1, $2, $3, $4, $5, $6, $7)',
    [t.id, t.role, t.subjects, t.grades, t.experienceYears, t.school, JSON.stringify(t.settings)])
}

/** Saves only what a teacher may change. Email, access and status are left out on purpose. */
export async function saveTeacher(sql: Sql, t: Teacher): Promise<void> {
  await sql.query('update profiles set name = $2 where id = $1 and name <> $2', [t.id, t.name])
  await sql.query('update teacher_profiles set role = $2, subjects = $3, grades = $4, experience_years = $5, school = $6, settings = $7 where id = $1',
    [t.id, t.role, t.subjects, t.grades, t.experienceYears, t.school, JSON.stringify(t.settings)])
}
