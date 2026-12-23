// Checks who someone is. Hosted: Supabase Auth. Development and tests: a local
// table with hashed passwords. The portal's own session is separate (auth.ts), so
// no Supabase token ever reaches the browser.
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { createClient, isAuthApiError, isAuthSessionMissingError, type AuthError, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './db/database.ts'
import { HttpError } from './errors.ts'

export interface Identity {
  /** The account id if the email and password match, otherwise null. */
  check(email: string, password: string): Promise<string | null>
  create(email: string, password: string): Promise<string>
  setPassword(id: string, password: string): Promise<void>
  /** Sends a link to `page`. Says nothing about whether the account exists. */
  sendReset(email: string, page: string): Promise<void>
  /** Uses up the token from the link. Null if it is wrong, used or too old. */
  redeemReset(token: string): Promise<string | null>
}

export const digest = (token: string) => createHash('sha256').update(token).digest('hex')

function hashPassword(password: string): string {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`
}
function matches(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 32), Buffer.from(hash, 'hex'))
}
const decoy = hashPassword(randomBytes(8).toString('hex'))

/** For development and tests only. `deliver` receives the reset link, because no email is sent. */
export async function localIdentity(db: Database, deliver: (link: string) => void): Promise<Identity> {
  await db.script(`create schema if not exists dev_auth;
    create table if not exists dev_auth.users (id uuid primary key, email text not null unique, password_hash text not null);
    create table if not exists dev_auth.resets (token_hash text primary key, user_id uuid not null, expires_at timestamptz not null);`)
  return {
    async check(email, password) {
      const [user] = await db.query<{ id: string; password_hash: string }>('select id, password_hash from dev_auth.users where email = lower($1)', [email])
      return matches(password, user?.password_hash ?? decoy) && user ? user.id : null
    },
    async create(email, password) {
      const id = randomUUID()
      await db.query('insert into dev_auth.users values ($1, lower($2), $3)', [id, email, hashPassword(password)])
      return id
    },
    async setPassword(id, password) {
      await db.query('update dev_auth.users set password_hash = $2 where id = $1', [id, hashPassword(password)])
    },
    async sendReset(email, page) {
      const [user] = await db.query<{ id: string }>('select id from dev_auth.users where email = lower($1)', [email])
      if (!user) return
      const token = randomBytes(32).toString('base64url')
      await db.query("insert into dev_auth.resets values ($1, $2, now() + interval '1 hour')", [digest(token), user.id])
      deliver(`${page}#access_token=${token}&type=recovery`)
    },
    async redeemReset(token) {
      const [used] = await db.query<{ user_id: string; valid: boolean }>('delete from dev_auth.resets where token_hash = $1 returning user_id, expires_at > now() as valid', [digest(token)])
      return used?.valid ? used.user_id : null
    },
  }
}

export function supabaseIdentity(url: string, publishableKey: string, secretKey: string): Identity {
  const connect = (key: string): SupabaseClient => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  const admin = connect(secretKey).auth
  function failed(what: string, error: AuthError): never {
    console.error(`Supabase Auth: ${what} failed:`, error.code ?? error.status, error.message)
    if (error.status === 429) throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.')
    if (error.code === 'weak_password') throw new HttpError(400, 'Choose a stronger password.')
    throw new HttpError(502, 'The sign-in service is not responding. Try again in a moment.')
  }
  return {
    async check(email, password) {
      // A client remembers who signed in, so each attempt gets its own.
      const { auth } = connect(publishableKey)
      const { data, error } = await auth.signInWithPassword({ email, password })
      if (error) return isAuthApiError(error) && ['invalid_credentials', 'user_banned', 'email_not_confirmed'].includes(error.code ?? '') ? null : failed('sign-in', error)
      // The portal keeps its own session, so this one is closed straight away.
      await auth.signOut({ scope: 'local' })
      return data.user.id
    },
    async create(email, password) {
      const { data, error } = await admin.admin.createUser({ email, password, email_confirm: true })
      return error ? failed('creating an account', error) : data.user.id
    },
    async setPassword(id, password) {
      const { error } = await admin.admin.updateUserById(id, { password })
      if (error) failed('changing a password', error)
    },
    async sendReset(email, page) {
      const { error } = await connect(publishableKey).auth.resetPasswordForEmail(email, { redirectTo: page })
      if (error) failed('sending a reset link', error)
    },
    async redeemReset(token) {
      const { data, error } = await admin.getUser(token)
      if (error) return isAuthSessionMissingError(error) || (isAuthApiError(error) && (error.status === 401 || error.status === 403)) ? null : failed('checking a reset link', error)
      const { error: closing } = await admin.admin.signOut(token, 'global')
      if (closing) failed('closing a reset link', closing)
      return data.user.id
    },
  }
}
