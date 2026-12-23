// Signing in and out, and resetting a forgotten password.
import { z } from 'zod'
import { LANGUAGES, teacherSchema } from '../../shared/portal.ts'
import { COOKIE, SESSION_HOURS, endSessions, type Auth } from '../auth.ts'
import { doc, ok, okSchema, text, type Api, type Context } from '../context.ts'
import type { Database } from '../db/database.ts'
import { log, notify } from '../repositories/activity.ts'
import { lockTeacher, saveTeacher } from '../repositories/teachers.ts'
import { newPassword } from './account.ts'

export function sessionRoutes(app: Api, { db, auth, secure, portalUrl }: { db: Database; auth: Auth; secure: boolean; portalUrl: string }) {
  app.post('/auth/login', { schema: { ...doc('Sign-in', 'Sign in. Sets an HttpOnly cookie', teacherSchema), body: z.object({ email: text(200), password: z.string().min(1).max(200), language: z.enum(LANGUAGES) }) } }, async (request, reply) => {
    const { body } = request
    const { token, teacher: { id }, device } = await auth.signIn(body.email, body.password, request)
    const teacher = await db.tx(async (sql) => {
      const teacher = await lockTeacher(sql, id)
      teacher.settings.language = body.language
      await saveTeacher(sql, teacher)
      await log(sql, teacher, 'security', 'Signed in', id, device)
      return teacher
    })
    reply.setCookie(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'strict', secure, maxAge: SESSION_HOURS * 60 * 60 })
    return teacher
  })

  // The answer is the same whether or not the account exists.
  app.post('/auth/password/forgot', { schema: { ...doc('Sign-in', 'Email a link to choose a new password', okSchema), body: z.object({ email: text(200) }) } }, async (request) => {
    const { email } = request.body
    await auth.sendReset(email, `${portalUrl}/reset-password`, request)
    return ok
  })

  app.post('/auth/password/reset', { schema: { ...doc('Sign-in', 'Choose a new password with an emailed link', okSchema), body: z.object({ token: text(5000), next: newPassword }) } }, async (request) => {
    const { body } = request
    const teacher = await auth.reset(body.token, body.next, request)
    await db.tx(async (sql) => {
      await endSessions(sql, teacher.id)
      await log(sql, teacher, 'security', 'Password reset', teacher.id, 'Other sessions were signed out')
      await notify(sql, [teacher.id], 'security', 'Your password was changed', '/settings/privacy?section=security')
    })
    return ok
  })
}

export function signOutRoute(api: Api, { db, signedIn }: Context) {
  api.post('/auth/logout', { schema: doc('Sign-in', 'Sign out', okSchema) }, async (request, reply) => {
    const { teacher, session } = signedIn(request)
    await db.tx(async (sql) => {
      await sql.query('delete from portal_sessions where id = $1', [session.id])
      await log(sql, teacher, 'security', 'Signed out', teacher.id, session.device)
    })
    reply.clearCookie(COOKIE, { path: '/' })
    return ok
  })
}
