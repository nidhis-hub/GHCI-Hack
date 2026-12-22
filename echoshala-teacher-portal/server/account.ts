// The signed-in teacher's own account: profile, settings, notifications,
// activity, sessions, password and data requests.
import { randomUUID } from 'node:crypto'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { GRADES, LANGUAGES, NOTIFICATION_CATEGORIES, type DataRequest, type SessionInfo, type Teacher } from '../shared/portal.ts'
import { hashPassword, type Auth } from './auth.ts'
import { HttpError } from './errors.ts'
import type { Database, Store, StoredSession } from './store.ts'

type Account = Database['teachers'][number]
const text = (max: number) => z.string().trim().min(1).max(max)
const language = z.enum(LANGUAGES)

const settingsSchema = z.object({
  language, explanationLanguage: language, defaultSubject: z.string().trim().max(80), defaultGrade: z.enum(['', ...GRADES]),
  dashboardFirst: z.enum(['echomaps', 'students']), density: z.enum(['comfortable', 'compact']), theme: z.enum(['system', 'light', 'dark']),
  textSize: z.enum(['normal', 'large', 'largest']), readable: z.boolean(), reduceMotion: z.boolean(), describeVisuals: z.boolean(), keepMessages: z.boolean(),
  notifications: z.record(z.enum(NOTIFICATION_CATEGORIES), z.boolean()),
}).partial()

// Email, access level and account status are left out on purpose: they cannot be changed here.
const profileSchema = z.object({
  name: text(80), role: text(80), subjects: text(120), grades: z.array(z.enum(GRADES)),
  experienceYears: z.number().int().min(0).max(60).nullable(), school: z.string().trim().max(120), settings: settingsSchema,
}).partial()

const fieldNames: Record<string, string> = {
  name: 'name', role: 'role', subjects: 'subjects', grades: 'classes', experienceYears: 'teaching experience', school: 'school',
  language: 'portal language', explanationLanguage: 'explanation language', defaultSubject: 'default subject', defaultGrade: 'default class', dashboardFirst: 'dashboard view',
  density: 'spacing', theme: 'theme', textSize: 'text size', readable: 'easier reading', reduceMotion: 'animation', describeVisuals: 'visuals as text', keepMessages: 'messages', notifications: 'notifications',
}
const changedKeys = (before: object, after: object) =>
  Object.keys(after).filter((k) => JSON.stringify((before as Record<string, unknown>)[k]) !== JSON.stringify((after as Record<string, unknown>)[k])).map((k) => fieldNames[k])

export function publicTeacher(teacher: Account): Teacher {
  const { passwordHash: _hash, ...rest } = teacher
  void _hash
  return rest
}

export function registerAccount(api: FastifyInstance, { store, auth, identify }: { store: Store; auth: Auth; identify: (request: FastifyRequest) => { teacher: Account; session: StoredSession } }) {
  const db = store.data

  function confirmPassword(teacher: Account, password: string) {
    const result = auth.confirm(teacher, password)
    if (result === 'locked') throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.')
    if (!result) throw new HttpError(403, 'That is not your current password.')
  }
  const sessionsOf = (teacher: Account, current: string): SessionInfo[] =>
    db.sessions.filter((s) => s.teacherId === teacher.id && s.expiresAt > Date.now())
      .map(({ id, device, createdAt, lastSeenAt }) => ({ id, device, createdAt, lastSeenAt, current: id === current }))
      .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
  const activityOf = (teacher: Account) => db.audit.filter((a) => a.teacherId === teacher.id).reverse()
  const requestsOf = (teacher: Account) => db.requests.filter((r) => r.teacherId === teacher.id).reverse()
  const notificationsOf = (teacher: Account) => db.notifications.filter((n) => n.teacherId === teacher.id).sort((a, b) => b.at.localeCompare(a.at))

  api.get('/me', async (request) => publicTeacher(identify(request).teacher))
  api.patch('/me', async (request) => {
    const { teacher } = identify(request)
    const { settings, ...profile } = profileSchema.parse(request.body)
    const profileChanges = changedKeys(teacher, profile)
    const settingChanges = settings ? changedKeys(teacher.settings, settings) : []
    Object.assign(teacher, profile)
    if (settings) Object.assign(teacher.settings, settings)
    if (profileChanges.length) store.log(teacher, 'profile', 'Profile changed', teacher.id, `Changed: ${profileChanges.join(', ')}`)
    if (settingChanges.length) {
      const detail = `Changed: ${settingChanges.join(', ')}`
      const last = db.audit.at(-1)
      // Switching the theme back and forth should not fill the activity list.
      if (last?.kind === 'settings' && last.teacherId === teacher.id && last.detail === detail) last.at = new Date().toISOString()
      else store.log(teacher, 'settings', 'Settings changed', teacher.id, detail)
    }
    store.save()
    return publicTeacher(teacher)
  })

  api.get('/me/activity', async (request) => activityOf(identify(request).teacher).slice(0, 50))

  api.get('/notifications', async (request) => notificationsOf(identify(request).teacher).slice(0, 30))
  api.post('/notifications/read', async (request) => {
    const { teacher } = identify(request)
    for (const n of db.notifications) if (n.teacherId === teacher.id) n.read = true
    store.save()
    return notificationsOf(teacher).slice(0, 30)
  })

  const privacy = (teacher: Account, session: StoredSession) => ({ sessions: sessionsOf(teacher, session.id), requests: requestsOf(teacher) })
  api.get('/me/privacy', async (request) => {
    const { teacher, session } = identify(request)
    return privacy(teacher, session)
  })

  api.post('/me/sessions/end-others', async (request) => {
    const { teacher, session } = identify(request)
    const ended = auth.end((s) => s.teacherId === teacher.id && s.id !== session.id)
    if (ended) store.log(teacher, 'security', 'Signed out other sessions', teacher.id, `${ended} ended`)
    store.save()
    return privacy(teacher, session)
  })

  api.post('/me/password', async (request) => {
    const { teacher, session } = identify(request)
    const body = z.object({ current: z.string().min(1).max(200), next: z.string().min(10).max(200) }).parse(request.body)
    confirmPassword(teacher, body.current)
    if (body.current === body.next) throw new HttpError(400, 'Choose a password that is different from your current one.')
    teacher.passwordHash = hashPassword(body.next)
    auth.end((s) => s.teacherId === teacher.id && s.id !== session.id)
    store.log(teacher, 'security', 'Password changed', teacher.id, 'Other sessions were signed out')
    store.notify([teacher], 'security', 'Your password was changed', '/settings/privacy?section=security')
    store.save()
    return privacy(teacher, session)
  })

  api.post('/me/export', async (request) => {
    const { teacher, session } = identify(request)
    confirmPassword(teacher, z.object({ password: z.string().min(1).max(200) }).parse(request.body).password)
    store.log(teacher, 'privacy', 'Account information exported', teacher.id)
    store.notify([teacher], 'security', 'Your account information was exported', '/settings/privacy?section=data')
    store.save()
    return {
      exportedAt: new Date().toISOString(), account: publicTeacher(teacher), sessions: sessionsOf(teacher, session.id),
      requests: requestsOf(teacher), notifications: notificationsOf(teacher), activity: activityOf(teacher),
    }
  })

  api.post('/me/requests', async (request, reply) => {
    const { teacher, session } = identify(request)
    const body = z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('correction'), detail: text(1000) }),
      z.object({ kind: z.literal('deletion'), detail: z.string().trim().max(1000), password: z.string().min(1).max(200) }),
    ]).parse(request.body)
    if (body.kind === 'deletion') {
      confirmPassword(teacher, body.password)
      if (requestsOf(teacher).some((r) => r.kind === 'deletion' && r.status !== 'Withdrawn')) throw new HttpError(409, 'You already have a deletion request waiting.')
    }
    const record: DataRequest = { id: randomUUID(), teacherId: teacher.id, kind: body.kind, detail: body.detail, status: 'Waiting for an administrator', at: new Date().toISOString() }
    db.requests.push(record)
    store.log(teacher, 'privacy', body.kind === 'deletion' ? 'Deletion requested' : 'Correction requested', teacher.id)
    if (body.kind === 'deletion') store.notify([teacher], 'security', 'Account deletion was requested', '/settings/privacy?section=data')
    store.save()
    return reply.code(201).send(privacy(teacher, session))
  })

  api.post<{ Params: { id: string } }>('/me/requests/:id/withdraw', async (request) => {
    const { teacher, session } = identify(request)
    const record = requestsOf(teacher).find((r) => r.id === request.params.id)
    if (!record) throw new HttpError(404, 'Request not found.')
    record.status = 'Withdrawn'
    store.log(teacher, 'privacy', 'Request withdrawn', teacher.id)
    store.save()
    return privacy(teacher, session)
  })
}
