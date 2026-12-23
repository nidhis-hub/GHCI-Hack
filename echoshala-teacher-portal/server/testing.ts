// Set-up shared by the tests. Each test gets its own copy of a filled database.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { TestContext } from 'node:test'
import type { EchoMap } from '../shared/echomap.ts'
import { DEFAULT_SETTINGS } from '../shared/portal.ts'
import { PREFIX, buildApp, type AppOptions } from './app.ts'
import { demoId } from './data/ids.ts'
import { DEMO_EMAIL, DEMO_PASSWORD, seed, seedPins } from './data/seed.ts'
import { embedded, type Database } from './db/database.ts'
import { migrate } from './db/migrate.ts'
import { localIdentity } from './identity.ts'
import { addTeacher } from './repositories/teachers.ts'

const filled = (async () => {
  const db = await embedded()
  await migrate(db)
  const identity = await localIdentity(db, () => {})
  await seed(db, identity, { password: DEMO_PASSWORD })
  await seedPins(db, identity)
  const snapshot = await db.snapshot()
  await db.close()
  return snapshot
})()

export type Method = 'GET' | 'POST' | 'PATCH'

export async function start(t: TestContext, options: Partial<AppOptions> = {}) {
  const db = await embedded(undefined, await filled)
  const links: string[] = []
  const identity = await localIdentity(db, (link) => links.push(link))
  const app = buildApp({ db, identity, ai: null, requestsPerMinute: 10_000, ...options })
  t.after(async () => {
    await app.close()
    await db.close()
  })
  const signIn = (email: string, password: string) => app.inject({ method: 'POST', url: `${PREFIX}/auth/login`, payload: { email, password, language: 'en' } })
  async function as(email: string, password = DEMO_PASSWORD) {
    const login = await signIn(email, password)
    assert.equal(login.statusCode, 200, login.body)
    const cookies = { echoshala_session: login.cookies[0].value }
    return async (method: Method, url: string, payload?: object) => {
      const res = await app.inject({ method, url: PREFIX + url, cookies, ...(payload ? { payload } : {}) })
      return { status: res.statusCode, body: res.json() }
    }
  }
  /** Signs a student in, and returns a way to call the student routes. */
  async function student(code = 'ES-01', pin = '1234') {
    const login = await app.inject({ method: 'POST', url: `${PREFIX}/student/auth/login`, payload: { code, pin } })
    assert.equal(login.statusCode, 200, login.body)
    const cookies = { echoshala_student: login.cookies[0].value }
    const deviceId = randomUUID()
    const call = async (method: Method, url: string, payload?: object) => {
      const res = await app.inject({ method, url: `${PREFIX}/student${url}`, cookies, ...(payload ? { payload } : {}) })
      return { status: res.statusCode, body: res.headers['content-type']?.toString().includes('json') ? res.json() : res.rawPayload }
    }
    const send = async (...events: object[]) => (await call('POST', '/sync', { deviceId, events: events.map((e) => ({ id: randomUUID(), at: new Date().toISOString(), ...e })) })).body.results
    return { call, send, cookies, me: login.json() }
  }
  const call = await as(DEMO_EMAIL)
  const publishedIds = async (): Promise<string[]> => (await call('GET', '/echomaps/published')).body.map((m: { id: string }) => m.id)
  return { student, app, db, identity, links, signIn, as, call, publishedIds }
}

/** The ids of the demonstration records, by their short names. */
export const map = Object.fromEntries(['heart', 'well', 'rusting', 'pressure', 'pump', 'bus'].map((k) => [k, demoId(k)]))
export const ES = (n: number) => demoId(`ES-0${n}`)

export async function addSecondTeacher(db: Database, identity: Awaited<ReturnType<typeof localIdentity>>, access: 'teacher' | 'admin' = 'teacher') {
  const email = `${access}2@echoshala.demo`
  const id = await identity.create(email, DEMO_PASSWORD)
  await addTeacher(db, { id, email, name: 'Other', role: 'Teacher', subjects: '', grades: [], experienceYears: null, school: '', access, settings: DEFAULT_SETTINGS })
  return { id, email }
}

export const latest = (body: { map: EchoMap }) => body.map.versions.at(-1)!
export const one = async <T>(db: Database, sql: string, params?: unknown[]): Promise<T> => (await db.query<T>(sql, params))[0]
