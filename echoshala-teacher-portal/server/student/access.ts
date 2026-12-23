// Student sign-in: the student ID and a 4-digit PIN that the teacher sets. A PIN is too short to
// be a real password, so the account (Supabase Auth when hosted) gets a long one made from the PIN
// and a secret that only the server can read. Guessing is only possible here, where it is counted.
import { createHmac, randomBytes, randomInt, randomUUID } from 'node:crypto'
import type { FastifyRequest } from 'fastify'
import { describeDevice } from '../auth.ts'
import { iso, type Database, type Sql } from '../db/database.ts'
import { StudentError } from '../errors.ts'
import { digest, type Identity } from '../identity.ts'
import type { Language, StudentMe, StudentPreferences } from '../../shared/student.ts'

export const STUDENT_COOKIE = 'echoshala_student'
/** Long, because a student may be without internet for days. A new PIN ends every session at once. */
export const STUDENT_SESSION_DAYS = 30
/** After every 5 wrong PINs, 15 minutes of waiting. After 20 in a row, only a new PIN from the teacher helps. */
const TRIES = 5
const LAST_TRY = 20

const passwordFor = (secret: string, pin: string) => createHmac('sha256', Buffer.from(secret, 'hex')).update(pin).digest('base64url')
const tooEasy = (pin: string) => /^(\d)\1{3}$/.test(pin) || '0123456789 9876543210'.includes(pin)

interface ProfileRow { id: string; code: string; alias: string; language: Language; grade: string | null; accessibility: StudentMe['accessibility']; synthetic: boolean; preferences: StudentPreferences; created_at: Date; updated_at: Date }
export const PROFILE = 's.id, s.code, s.alias, s.language, s.grade, s.accessibility, s.synthetic, s.preferences, s.created_at, s.updated_at'
export const toMe = (r: ProfileRow): StudentMe => ({
  id: r.id, code: r.code, name: r.alias, language: r.language, grade: r.grade, accessibility: r.accessibility, demo: r.synthetic, preferences: r.preferences, createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
})
export interface SignedInStudent { student: StudentMe; sessionId: string }

export class StudentAccess {
  #db: Database
  #identity: Identity
  constructor(db: Database, identity: Identity) {
    this.#db = db
    this.#identity = identity
  }

  /** Gives the student a new PIN, ends their sessions and lifts any lock. The PIN is not stored. */
  async setPin(student: { id: string; code: string }, chosen?: string): Promise<string> {
    let pin = chosen ?? ''
    while (!chosen && (!pin || tooEasy(pin))) pin = String(randomInt(10_000)).padStart(4, '0')
    const [access] = await this.#db.query<{ account_id: string; secret: string }>('select account_id, secret from student_access where student_id = $1', [student.id])
    if (access) await this.#identity.setPassword(access.account_id, passwordFor(access.secret, pin))
    else {
      const secret = randomBytes(32).toString('hex')
      // The random part lets a set-up that stopped halfway be tried again.
      const email = `${student.code.toLowerCase().replace(/[^a-z0-9-]/g, '')}.${randomBytes(4).toString('hex')}@students.echoshala.demo`
      const account = await this.#identity.create(email, passwordFor(secret, pin))
      await this.#db.query('insert into student_access (student_id, account_id, account_email, secret) values ($1, $2, $3, $4)', [student.id, account, email, secret])
    }
    await this.#db.tx(async (sql) => {
      await sql.query('update student_access set failures = 0, locked_until = null where student_id = $1', [student.id])
      await sql.query('delete from student_sessions where student_id = $1', [student.id])
    })
    return pin
  }

  async signIn(code: string, pin: string, request: FastifyRequest): Promise<{ token: string; student: StudentMe }> {
    // One answer for an unknown ID and a wrong PIN.
    const wrong = new StudentError(401, 'wrong_details', 'That student ID and PIN do not match.')
    const [row] = await this.#db.query<ProfileRow & { account_id: string; account_email: string; secret: string }>(
      `select ${PROFILE}, a.account_id, a.account_email, a.secret from student_profiles s join student_access a on a.student_id = s.id where s.code = $1`, [code.trim().toUpperCase()])
    if (!row) {
      await this.#identity.check('nobody@students.echoshala.demo', passwordFor('00', pin))
      throw wrong
    }
    // The try is counted before it is checked, so many at once cannot slip through.
    const [counted] = await this.#db.query<{ failures: number }>(
      `update student_access set failures = failures + 1, locked_until = case when (failures + 1) % ${TRIES} = 0 then now() + interval '15 minutes' end
       where student_id = $1 and failures < ${LAST_TRY} and (locked_until is null or locked_until <= now()) returning failures`, [row.id])
    if (!counted) throw new StudentError(429, 'locked', 'Too many wrong PINs. Wait 15 minutes, or ask your teacher for a new PIN.')
    const account = await this.#identity.check(row.account_email, passwordFor(row.secret, pin)).catch(async (error: unknown) => {
      // The sign-in service failed, which is not the student's mistake.
      await this.#db.query('update student_access set failures = greatest(failures - 1, 0), locked_until = null where student_id = $1', [row.id])
      throw error
    })
    if (account !== row.account_id) throw wrong
    const token = randomBytes(32).toString('base64url')
    await this.#db.tx(async (sql) => {
      await sql.query('update student_access set failures = 0, locked_until = null where student_id = $1', [row.id])
      await sql.query('delete from student_sessions where expires_at <= now()')
      await sql.query(`insert into student_sessions (token_hash, student_id, device, expires_at) values ($1, $2, $3, now() + interval '${STUDENT_SESSION_DAYS} days')`, [digest(token), row.id, describeDevice(request.headers['user-agent'])])
      await addServerEvent(sql, row.id, 'signed_in')
    })
    return { token, student: toMe(row) }
  }

  async identify(request: FastifyRequest): Promise<SignedInStudent> {
    const token = request.cookies[STUDENT_COOKIE]
    const [row] = token ? await this.#db.query<ProfileRow & { session_id: string; idle: boolean }>(
      `select ${PROFILE}, x.id as session_id, x.last_seen_at < now() - interval '1 minute' as idle
       from student_sessions x join student_profiles s on s.id = x.student_id where x.token_hash = $1 and x.expires_at > now()`, [digest(token)]) : []
    if (!row) throw new StudentError(401, 'signed_out', 'Please sign in again.')
    if (row.idle) await this.#db.query('update student_sessions set last_seen_at = now() where id = $1', [row.session_id])
    return { student: toMe(row), sessionId: row.session_id }
  }

  async signOut({ sessionId }: SignedInStudent): Promise<void> {
    await this.#db.query('delete from student_sessions where id = $1', [sessionId])
  }
}

/** Facts only the server knows, kept with the student's own events. */
export async function addServerEvent(sql: Sql, studentId: string, type: 'signed_in' | 'lesson_completed' | 'question_asked', topicId: string | null = null, at = new Date()): Promise<void> {
  await sql.query("insert into student_events (student_id, id, type, topic_id, payload, client_at, happened_at) values ($1, $2, $3, $4, '{}', $5, least($5, now()))", [studentId, randomUUID(), type, topicId, iso(at)])
}
