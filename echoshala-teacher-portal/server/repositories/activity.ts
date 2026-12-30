// The audit log and notifications. Pass the `sql` of the change being recorded, so
// the change and its record are saved together.
import type { ActivityKind, AuditEntry, PortalNotification, RecentActivity, Teacher } from '../../shared/portal.ts'
import { iso, type Sql } from '../db/database.ts'

export async function log(sql: Sql, teacher: Teacher, kind: ActivityKind, action: string, target: string, detail = ''): Promise<void> {
  await sql.query('insert into audit_log (teacher_id, by_name, kind, action, target, detail) values ($1, $2, $3, $4, $5, $6)', [teacher.id, teacher.name, kind, action, target, detail])
}

interface AuditRow { id: string; at: Date; teacher_id: string | null; by_name: string; kind: ActivityKind; action: string; target: string; detail: string }
const AUDIT = 'a.id, a.at, a.teacher_id, a.by_name, a.kind, a.action, a.target, a.detail'
const toEntry = (r: AuditRow): AuditEntry => ({ id: r.id, at: iso(r.at), by: r.by_name, teacherId: r.teacher_id ?? undefined, kind: r.kind, action: r.action, target: r.target, detail: r.detail })

// Assigning work was removed from the portal. Older logs can still hold entries about it.
export const activityOf = async (sql: Sql, teacherId: string, limit: number | null): Promise<AuditEntry[]> =>
  (await sql.query<AuditRow>(`select ${AUDIT} from audit_log a where teacher_id = $1 and kind <> 'assignments' order by seq desc limit $2`, [teacherId, limit])).map(toEntry)

export const historyOf = async (sql: Sql, mapId: string): Promise<AuditEntry[]> =>
  (await sql.query<AuditRow>(`select ${AUDIT} from audit_log a where kind = 'echomaps' and target = $1 order by seq desc`, [mapId])).map(toEntry)

/** Work on EchoMaps by any teacher, and this teacher's own work with students and questions. */
export const recentActivity = async (sql: Sql, teacherId: string, limit: number): Promise<RecentActivity[]> =>
  (await sql.query<AuditRow & { topic: string | null }>(
    `select ${AUDIT}, l.topic from audit_log a left join echomap_library l on a.kind = 'echomaps' and l.id::text = a.target
     where a.kind = 'echomaps' or (a.teacher_id = $1 and a.kind in ('students', 'questions')) order by a.seq desc limit $2`, [teacherId, limit]))
    .map((r) => ({ ...toEntry(r), topic: r.topic }))

/** Switching the theme back and forth should not fill the activity list. */
export async function logSettings(sql: Sql, teacher: Teacher, detail: string): Promise<void> {
  const repeated = await sql.query(
    `update audit_log set at = now() where id = (select id from audit_log where teacher_id = $1 order by seq desc limit 1)
     and kind = 'settings' and detail = $2 returning id`, [teacher.id, detail])
  if (!repeated.length) await log(sql, teacher, 'settings', 'Settings changed', teacher.id, detail)
}

/** Optional categories respect each teacher's settings. Security always gets through. */
export async function notify(sql: Sql, teacherIds: string[], category: PortalNotification['category'], title: string, link: string): Promise<void> {
  await sql.query(
    `insert into notifications (teacher_id, category, title, link)
     select id, $2, $3, $4 from teachers where id = any($1::uuid[]) and ($2 = 'security' or coalesce((settings -> 'notifications' ->> $2)::boolean, true))`,
    [teacherIds, category, title, link])
}

export async function notificationsOf(sql: Sql, teacherId: string, limit: number | null): Promise<PortalNotification[]> {
  const rows = await sql.query<{ id: string; teacher_id: string; category: PortalNotification['category']; title: string; link: string; created_at: Date; read: boolean }>(
    'select id, teacher_id, category, title, link, created_at, read from notifications where teacher_id = $1 order by created_at desc, seq desc limit $2', [teacherId, limit])
  return rows.map((n) => ({ id: n.id, teacherId: n.teacher_id, category: n.category, title: n.title, link: n.link, at: iso(n.created_at), read: n.read }))
}

export const teacherIds = async (sql: Sql, except?: string): Promise<string[]> =>
  (await sql.query<{ id: string }>("select id from teachers where status = 'Active' and id is distinct from $1::uuid", [except ?? null])).map((t) => t.id)
