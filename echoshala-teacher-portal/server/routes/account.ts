// The signed-in teacher's own account: profile, settings, notifications,
// activity, sessions, password and data requests.
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { same } from '../../shared/diff.ts'
import { GRADES, auditSchema, notificationSchema, privacySchema, settingsSchema, teacherSchema, type DataRequest, type Teacher } from '../../shared/portal.ts'
import { endSessions, sessionsOf, type SignedIn } from '../auth.ts'
import { byId, doc, errors, text, type Api, type Context } from '../context.ts'
import { iso, type Sql } from '../db/database.ts'
import { HttpError } from '../errors.ts'
import { activityOf, log, logSettings, notificationsOf, notify } from '../repositories/activity.ts'
import { lockTeacher, saveTeacher } from '../repositories/teachers.ts'

const password = z.string().min(1).max(200)
export const newPassword = z.string().min(10).max(200)

// Email, access level and account status are left out on purpose: they cannot be changed here.
const profileSchema = z.object({
  name: text(80), role: text(80), subjects: text(120), grades: z.array(z.enum(GRADES)),
  experienceYears: z.number().int().min(0).max(60).nullable(), school: z.string().trim().max(120), settings: settingsSchema.partial(),
}).partial()

const requestSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('correction'), detail: text(1000) }),
  z.object({ kind: z.literal('deletion'), detail: z.string().trim().max(1000), password }),
])

const fieldNames: Record<string, string> = {
  name: 'name', role: 'role', subjects: 'subjects', grades: 'classes', experienceYears: 'teaching experience', school: 'school',
  language: 'portal language', explanationLanguage: 'explanation language', defaultSubject: 'default subject', defaultGrade: 'default class', dashboardFirst: 'dashboard view',
  density: 'spacing', theme: 'theme', textSize: 'text size', readable: 'easier reading', reduceMotion: 'animation', describeVisuals: 'visuals as text', keepMessages: 'messages', notifications: 'notifications',
}
const changedKeys = (before: object, after: object) =>
  Object.keys(after).filter((k) => !same((before as Record<string, unknown>)[k], (after as Record<string, unknown>)[k])).map((k) => fieldNames[k])

async function requestsOf(sql: Sql, teacher: Teacher): Promise<DataRequest[]> {
  const rows = await sql.query<{ id: string; teacher_id: string; kind: DataRequest['kind']; detail: string; status: DataRequest['status']; created_at: Date }>(
    'select id, teacher_id, kind, detail, status, created_at from data_requests where teacher_id = $1 order by seq desc', [teacher.id])
  return rows.map((r) => ({ id: r.id, teacherId: r.teacher_id, kind: r.kind, detail: r.detail, status: r.status, at: iso(r.created_at) }))
}

export function accountRoutes(api: Api, { db, auth, signedIn }: Context) {
  const privacy = async ({ teacher, session }: SignedIn) => ({ sessions: await sessionsOf(db, teacher.id, session.id), requests: await requestsOf(db, teacher) })

  api.get('/auth/me', { schema: doc('Account', 'The signed-in teacher', teacherSchema) }, async (request) => signedIn(request).teacher)
  api.patch('/me', { schema: { ...doc('Account', 'Change the profile or settings', teacherSchema), body: profileSchema } }, async (request) => {
    const { settings, ...profile } = request.body
    return db.tx(async (sql) => {
      const teacher = await lockTeacher(sql, signedIn(request).teacher.id)
      const profileChanges = changedKeys(teacher, profile)
      const settingChanges = settings ? changedKeys(teacher.settings, settings) : []
      const next: Teacher = { ...teacher, ...profile, settings: { ...teacher.settings, ...settings } }
      await saveTeacher(sql, next)
      if (profileChanges.length) await log(sql, next, 'profile', 'Profile changed', teacher.id, `Changed: ${profileChanges.join(', ')}`)
      if (settingChanges.length) await logSettings(sql, next, `Changed: ${settingChanges.join(', ')}`)
      return next
    })
  })

  api.get('/me/activity', { schema: doc('Account', 'The teacher’s own latest actions', z.array(auditSchema)) }, async (request) => activityOf(db, signedIn(request).teacher.id, 50))

  api.get('/notifications', { schema: doc('Account', 'The latest notifications', z.array(notificationSchema)) }, async (request) => notificationsOf(db, signedIn(request).teacher.id, 30))
  api.post('/notifications/read', { schema: doc('Account', 'Mark every notification as read', z.array(notificationSchema)) }, async (request) => {
    const { teacher } = signedIn(request)
    await db.query('update notifications set read = true where teacher_id = $1 and not read', [teacher.id])
    return notificationsOf(db, teacher.id, 30)
  })

  api.get('/me/privacy', { schema: doc('Account', 'Open sessions and data requests', privacySchema) }, async (request) => privacy(signedIn(request)))

  api.post('/me/sessions/end-others', { schema: doc('Account', 'Sign out everywhere else', privacySchema) }, async (request) => {
    const me = signedIn(request)
    await db.tx(async (sql) => {
      const ended = await endSessions(sql, me.teacher.id, me.session.id)
      if (ended) await log(sql, me.teacher, 'security', 'Signed out other sessions', me.teacher.id, `${ended} ended`)
    })
    return privacy(me)
  })

  api.post('/me/password', { schema: { ...doc('Account', 'Change the password', privacySchema), body: z.object({ current: password, next: newPassword }) } }, async (request) => {
    const me = signedIn(request)
    const { teacher } = me
    const { body } = request
    await auth.confirm(teacher, body.current)
    if (body.current === body.next) throw new HttpError(400, 'Choose a password that is different from your current one.')
    await auth.setPassword(teacher, body.next)
    await db.tx(async (sql) => {
      await endSessions(sql, teacher.id, me.session.id)
      await log(sql, teacher, 'security', 'Password changed', teacher.id, 'Other sessions were signed out')
      await notify(sql, [teacher.id], 'security', 'Your password was changed', '/settings/privacy?section=security')
    })
    return privacy(me)
  })

  api.post('/me/export', { schema: { ...doc('Account', 'Export everything stored about the account', z.looseObject({ exportedAt: z.string() })), body: z.object({ password }) } }, async (request) => {
    const me = signedIn(request)
    const { teacher } = me
    await auth.confirm(teacher, request.body.password)
    await db.tx(async (sql) => {
      await log(sql, teacher, 'privacy', 'Account information exported', teacher.id)
      await notify(sql, [teacher.id], 'security', 'Your account information was exported', '/settings/privacy?section=data')
    })
    return {
      exportedAt: new Date().toISOString(), account: teacher, ...(await privacy(me)),
      notifications: await notificationsOf(db, teacher.id, null), activity: await activityOf(db, teacher.id, null),
    }
  })

  api.post('/me/requests', { schema: { ...doc('Account', 'Ask for a correction or for deletion', privacySchema), response: { 201: privacySchema, ...errors }, body: requestSchema } }, async (request, reply) => {
    const me = signedIn(request)
    const { teacher } = me
    const { body } = request
    if (body.kind === 'deletion') await auth.confirm(teacher, body.password)
    await db.tx(async (sql) => {
      const added = await sql.query('insert into data_requests (id, teacher_id, kind, detail) values ($1, $2, $3, $4) on conflict do nothing returning id', [randomUUID(), teacher.id, body.kind, body.detail])
      if (!added.length) throw new HttpError(409, 'You already have a deletion request waiting.')
      await log(sql, teacher, 'privacy', body.kind === 'deletion' ? 'Deletion requested' : 'Correction requested', teacher.id)
      if (body.kind === 'deletion') await notify(sql, [teacher.id], 'security', 'Account deletion was requested', '/settings/privacy?section=data')
    })
    return reply.code(201).send(await privacy(me))
  })

  api.post('/me/requests/:id/withdraw', { schema: { ...doc('Account', 'Withdraw a request', privacySchema), params: byId } }, async (request) => {
    const me = signedIn(request)
    await db.tx(async (sql) => {
      const changed = await sql.query("update data_requests set status = 'Withdrawn' where id = $1 and teacher_id = $2 returning id", [request.params.id, me.teacher.id])
      if (!changed.length) throw new HttpError(404, 'Request not found.')
      await log(sql, me.teacher, 'privacy', 'Request withdrawn', me.teacher.id)
    })
    return privacy(me)
  })
}
