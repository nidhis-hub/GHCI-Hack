import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import type { Database, Store, StoredSession } from './store.ts'

export const SESSION_HOURS = 12
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 8
type Account = Database['teachers'][number]

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 32), Buffer.from(hash, 'hex'))
}

/** A short label such as "Chrome on macOS". The full browser string is not stored. */
export function describeDevice(agent = ''): string {
  const pick = (options: [RegExp, string][], fallback: string) => options.find(([pattern]) => pattern.test(agent))?.[1] ?? fallback
  const browser = pick([[/Edg\//, 'Edge'], [/Firefox\//, 'Firefox'], [/Chrome\//, 'Chrome'], [/Safari\//, 'Safari']], 'Unknown browser')
  const system = pick([[/Android/, 'Android'], [/iPhone|iPad/, 'iOS'], [/Mac OS X/, 'macOS'], [/Windows/, 'Windows'], [/Linux/, 'Linux']], 'unknown device')
  return `${browser} on ${system}`
}

const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const decoy = hashPassword(randomBytes(8).toString('hex'))

export class Auth {
  #store: Store
  #failures = new Map<string, { count: number; until: number }>()
  constructor(store: Store) {
    this.#store = store
  }

  /** Checks a password, and locks the caller out after repeated failures. */
  #check(key: string, password: string, account: Account | undefined): 'locked' | boolean {
    const now = Date.now()
    const failures = this.#failures.get(key)
    if (failures && failures.until > now && failures.count >= MAX_FAILURES) return 'locked'
    if (verifyPassword(password, account?.passwordHash ?? decoy) && account) {
      this.#failures.delete(key)
      return true
    }
    this.#failures.set(key, { count: failures && failures.until > now ? failures.count + 1 : 1, until: now + WINDOW_MS })
    return false
  }

  login(email: string, password: string, client: string, agent?: string): 'locked' | null | { token: string; teacher: Account } {
    const teacher = this.#store.data.teachers.find((t) => t.email.toLowerCase() === email.toLowerCase() && t.status === 'Active')
    const result = this.#check(`${client}|${email.toLowerCase()}`, password, teacher)
    if (result !== true || !teacher) return result === 'locked' ? 'locked' : null
    const now = Date.now()
    const at = new Date(now).toISOString()
    const token = randomBytes(32).toString('base64url')
    this.#store.data.sessions = this.#store.data.sessions.filter((s) => s.expiresAt > now)
    this.#store.data.sessions.push({ id: randomUUID(), tokenHash: digest(token), teacherId: teacher.id, expiresAt: now + SESSION_HOURS * 3_600_000, createdAt: at, lastSeenAt: at, device: describeDevice(agent) })
    return { token, teacher }
  }

  /** Asks a signed-in teacher to prove who they are before a sensitive action. */
  confirm(teacher: Account, password: string): 'locked' | boolean {
    return this.#check(`confirm|${teacher.id}`, password, teacher)
  }

  find(token: string | undefined): { teacher: Account; session: StoredSession } | null {
    if (!token) return null
    const session = this.#store.data.sessions.find((s) => s.tokenHash === digest(token) && s.expiresAt > Date.now())
    const teacher = this.#store.data.teachers.find((t) => t.id === session?.teacherId && t.status === 'Active')
    if (!session || !teacher) return null
    session.lastSeenAt = new Date().toISOString()
    return { teacher, session }
  }

  end(match: (session: StoredSession) => boolean): number {
    const before = this.#store.data.sessions.length
    this.#store.data.sessions = this.#store.data.sessions.filter((s) => !match(s))
    return before - this.#store.data.sessions.length
  }
}
