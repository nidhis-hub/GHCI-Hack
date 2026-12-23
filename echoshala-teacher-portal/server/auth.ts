// Portal sessions. The browser holds a random token in an HttpOnly cookie, and the
// database holds only its hash.
import { randomBytes, randomUUID } from 'node:crypto'
import type { FastifyRequest } from 'fastify'
import type { SessionInfo, Teacher } from '../shared/portal.ts'
import { iso, type Database, type Sql } from './db/database.ts'
import { HttpError } from './errors.ts'
import { digest, type Identity } from './identity.ts'
import { TEACHER_COLUMNS, toTeacher, type TeacherRow } from './repositories/teachers.ts'

export const COOKIE = 'echoshala_session'
export const SESSION_HOURS = 12
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 8

export interface SignedIn { teacher: Teacher; session: { id: string; device: string } }

/** A short label such as "Chrome on macOS". The full browser string is not stored. */
export function describeDevice(agent = ''): string {
  const pick = (options: [RegExp, string][], fallback: string) => options.find(([pattern]) => pattern.test(agent))?.[1] ?? fallback
  const browser = pick([[/Edg\//, 'Edge'], [/Firefox\//, 'Firefox'], [/Chrome\//, 'Chrome'], [/Safari\//, 'Safari']], 'Unknown browser')
  const system = pick([[/Android/, 'Android'], [/iPhone|iPad/, 'iOS'], [/Mac OS X/, 'macOS'], [/Windows/, 'Windows'], [/Linux/, 'Linux']], 'unknown device')
  return `${browser} on ${system}`
}

export class Auth {
  #db: Database
  #identity: Identity
  #attempts = new Map<string, { count: number; until: number }>()
  constructor(db: Database, identity: Identity) {
    this.#db = db
    this.#identity = identity
  }

  /** Counts attempts in a 15-minute window and refuses the ones past the limit. */
  #count(key: string) {
    const now = Date.now()
    for (const [k, a] of this.#attempts) if (a.until <= now) this.#attempts.delete(k)
    const attempts = this.#attempts.get(key) ?? { count: 0, until: 0 }
    if (attempts.count >= MAX_FAILURES) throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.')
    this.#attempts.set(key, { count: attempts.count + 1, until: now + WINDOW_MS })
  }

  async signIn(email: string, password: string, request: FastifyRequest): Promise<{ token: string; teacher: Teacher; device: string }> {
    const key = `${request.ip}|${email.toLowerCase()}`
    this.#count(key)
    const id = await this.#identity.check(email, password)
    const [row] = id ? await this.#db.query<TeacherRow>(`select ${TEACHER_COLUMNS} from teachers t where id = $1 and status = 'Active'`, [id]) : []
    if (!row) throw new HttpError(401, 'That email and password do not match.')
    this.#attempts.delete(key)
    const token = randomBytes(32).toString('base64url')
    const device = describeDevice(request.headers['user-agent'])
    const now = new Date()
    await this.#db.query('delete from portal_sessions where expires_at <= now()')
    await this.#db.query('insert into portal_sessions (id, token_hash, teacher_id, device, created_at, last_seen_at, expires_at) values ($1, $2, $3, $4, $5, $5, $6)',
      [randomUUID(), digest(token), row.id, device, iso(now), iso(new Date(now.getTime() + SESSION_HOURS * 3_600_000))])
    return { token, teacher: toTeacher(row), device }
  }

  /** Asks a signed-in teacher to prove who they are before a sensitive action. */
  async confirm(teacher: Teacher, password: string): Promise<void> {
    const key = `confirm|${teacher.id}`
    this.#count(key)
    if ((await this.#identity.check(teacher.email, password)) !== teacher.id) throw new HttpError(403, 'That is not your current password.')
    this.#attempts.delete(key)
  }

  async identify(request: FastifyRequest): Promise<SignedIn> {
    const token = request.cookies[COOKIE]
    const [row] = token ? await this.#db.query<TeacherRow & { session_id: string; device: string; idle: boolean }>(
      `select ${TEACHER_COLUMNS}, s.id as session_id, s.device, s.last_seen_at < now() - interval '1 minute' as idle
       from portal_sessions s join teachers t on t.id = s.teacher_id
       where s.token_hash = $1 and s.expires_at > now() and t.status = 'Active'`, [digest(token)]) : []
    if (!row) throw new HttpError(401, 'Please sign in again.')
    if (row.idle) await this.#db.query('update portal_sessions set last_seen_at = now() where id = $1', [row.session_id])
    return { teacher: toTeacher(row), session: { id: row.session_id, device: row.device } }
  }

  async sendReset(email: string, page: string, request: FastifyRequest): Promise<void> {
    this.#count(`reset|${request.ip}`)
    await this.#identity.sendReset(email, page)
  }

  /** Returns the teacher whose password was changed. */
  async reset(token: string, password: string, request: FastifyRequest): Promise<Teacher> {
    this.#count(`redeem|${request.ip}`)
    const id = await this.#identity.redeemReset(token)
    const [row] = id ? await this.#db.query<TeacherRow>(`select ${TEACHER_COLUMNS} from teachers t where id = $1 and status = 'Active'`, [id]) : []
    if (!row) throw new HttpError(400, 'This link has expired or was already used. Ask for a new one.')
    await this.#identity.setPassword(row.id, password)
    return toTeacher(row)
  }

  setPassword(teacher: Teacher, password: string) {
    return this.#identity.setPassword(teacher.id, password)
  }
}

export async function sessionsOf(sql: Sql, teacherId: string, current: string): Promise<SessionInfo[]> {
  const rows = await sql.query<{ id: string; device: string; created_at: Date; last_seen_at: Date }>(
    'select id, device, created_at, last_seen_at from portal_sessions where teacher_id = $1 and expires_at > now() order by last_seen_at desc, created_at desc', [teacherId])
  return rows.map((s) => ({ id: s.id, device: s.device, createdAt: iso(s.created_at), lastSeenAt: iso(s.last_seen_at), current: s.id === current }))
}

/** Signs the teacher out everywhere, except in the session to keep. */
export async function endSessions(sql: Sql, teacherId: string, keep: string | null = null): Promise<number> {
  return (await sql.query('delete from portal_sessions where teacher_id = $1 and id is distinct from $2::uuid returning id', [teacherId, keep])).length
}
