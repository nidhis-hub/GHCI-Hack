import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SECTION_KEYS, contentSchema } from '../shared/echomap.ts'
import type { AiProvider } from './ai/provider.ts'
import { buildApp } from './app.ts'
import { checkBalance, runRules } from './checker.ts'
import { samples } from './data/samples.ts'
import { DEMO_EMAIL, DEMO_PASSWORD, seed } from './data/seed.ts'
import { chapters } from './data/chapters.ts'
import { mockSignUps, toRegistration } from './data/registrations.ts'
import { Store, upgrade } from './store.ts'
import { register } from './students.ts'
import { classProgress } from '../shared/progress.ts'

async function start(ai: AiProvider | null = null, showDemoLogin = false) {
  const store = new Store(null, () => seed(DEMO_PASSWORD))
  const app = buildApp({ store, ai, showDemoLogin })
  const login = await app.inject({ method: 'POST', url: '/api/login', payload: { email: DEMO_EMAIL, password: DEMO_PASSWORD, language: 'en' } })
  assert.equal(login.statusCode, 200)
  assert.ok(!login.body.includes('passwordHash'))
  const cookies = { echoshala_session: login.cookies[0].value }
  const call = async (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: object) => {
    const res = await app.inject({ method, url: `/api${url}`, cookies, ...(payload ? { payload } : {}) })
    return { status: res.statusCode, body: res.json() }
  }
  const publishedIds = async () => (await call('GET', '/published')).body.map((m: { id: string }) => m.id)
  return { app, store, call, publishedIds }
}

const latest = (body: { map: { versions: unknown[] } }) => body.map.versions.at(-1) as ReturnType<typeof seed>['maps'][0]['versions'][0]

test('sample lessons match the schema, and the checker catches the planted errors', () => {
  const flagged = Object.fromEntries(samples.map((s) => {
    contentSchema.parse(s.content)
    return [s.key, runRules(s.content, s.passage).map((f) => f.message).join(' ')]
  }))
  assert.match(flagged.heart, /No source in the passage/)
  assert.match(flagged.heart, /72/)
  assert.match(flagged.heart, /Hindi example/)
  assert.match(flagged.rusting, /Not balanced: Fe is 4 on the left and 6 on the right/)
  assert.match(flagged.well, /12/)
  assert.equal(flagged.bus, '')
  assert.equal(flagged.pump, '')
  assert.equal(flagged.pressure, '')
})

test('atom counting', () => {
  assert.equal(checkBalance('4Fe + 3O2 -> 2Fe2O3'), null)
  assert.equal(checkBalance('Ca(OH)2 + CO2 -> CaCO3 + H2O'), null)
  assert.match(checkBalance('H2 + O2 -> H2O')!, /O is 2/)
})

test('every route except config and login needs a session', async () => {
  const { app } = await start()
  for (const url of ['/api/maps', '/api/students', '/api/published', '/api/me']) {
    assert.equal((await app.inject({ url })).statusCode, 401, url)
  }
})

test('sign-in locks after repeated failures', async () => {
  const { app } = await start()
  const attempt = () => app.inject({ method: 'POST', url: '/api/login', payload: { email: DEMO_EMAIL, password: 'wrong', language: 'en' } })
  for (let i = 0; i < 8; i++) assert.equal((await attempt()).statusCode, 401)
  assert.equal((await attempt()).statusCode, 429)
})

test('a map is only published after every section is verified and approved', async () => {
  const { call, publishedIds } = await start()
  assert.equal((await call('POST', '/maps/well/approve', {})).status, 409)
  assert.equal((await call('POST', '/maps/well/review', { section: 'tables', verified: true })).status, 409, 'open flag blocks verification')

  const v = latest((await call('GET', '/maps/well')).body)
  v.content.tables.items[0].rows[2][1] = '11'
  const saved = await call('POST', '/maps/well/content', { content: v.content, baseUpdatedAt: v.updatedAt })
  assert.equal(latest(saved.body).flags.length, 0)
  assert.equal(latest(saved.body).status, 'In Review')

  for (const section of SECTION_KEYS) assert.equal((await call('POST', '/maps/well/review', { section, verified: true })).status, 200)
  assert.ok(!(await publishedIds()).includes('well'))
  const approved = await call('POST', '/maps/well/approve', {})
  assert.equal(latest(approved.body).verifiedBy, 'Mr. Patil')
  assert.equal(approved.body.lessonJob.status, 'queued')
  assert.ok((await publishedIds()).includes('well'))
})

test('editing an approved map keeps the approved version for students', async () => {
  const { call } = await start()
  const v = latest((await call('GET', '/maps/bus')).body)
  const original = v.content.concepts.items[0].name
  v.content.concepts.items[0].name = 'Changed name'
  const { body } = await call('POST', '/maps/bus/content', { content: v.content, baseUpdatedAt: v.updatedAt })
  assert.equal(body.map.versions.length, 2)
  assert.equal(latest(body).status, 'Pending')
  assert.equal(latest(body).reviews.concepts.state, 'unreviewed')
  assert.equal(latest(body).reviews.graphs.state, 'verified')
  const live = (await call('GET', '/published')).body.find((m: { id: string }) => m.id === 'bus')
  assert.equal(live.version, 1)
  assert.equal(live.content.concepts.items[0].name, original)
  assert.equal((await call('POST', '/maps/bus/content', { content: v.content, baseUpdatedAt: v.updatedAt })).status, 409, 'stale save')
})

test('rejecting needs a reason and publishes nothing', async () => {
  const { call, publishedIds } = await start()
  assert.equal((await call('POST', '/maps/heart/reject', { reason: '  ' })).status, 400)
  const { body } = await call('POST', '/maps/heart/reject', { reason: 'Wrong chapter' })
  assert.equal(latest(body).status, 'Rejected')
  assert.equal(latest(body).rejectionReason, 'Wrong chapter')
  assert.ok(!(await publishedIds()).includes('heart'))
})

test('without an AI key, only saved samples are drafted', async () => {
  const { call } = await start()
  const { reference, passage } = samples[0]
  assert.equal((await call('POST', '/maps', { reference, passage: `${passage} Something else.` })).status, 503)
  const created = await call('POST', '/maps', { reference, passage })
  assert.equal(created.status, 201)
  assert.equal(latest((await call('GET', `/maps/${created.body.id}`)).body).generator.mode, 'sample')
})

test('with AI: bad output is retried, and a redraft changes only the marked section', async () => {
  let calls = 0
  const reply = structuredClone(samples[1].content)
  const ai: AiProvider = {
    name: 'fake', model: 'fake-1',
    async generate({ prompt, schema }) {
      if (++calls === 1) return schema.parse({ nonsense: true })
      if (prompt.includes('Draft to check')) return schema.parse({ findings: [{ section: 'graphs', itemId: 'g1', itemName: 'Journey', kind: 'doubtful', message: 'Check the stop.' }] })
      if (prompt.includes('Redraft only')) return schema.parse({ items: [{ ...reply.prerequisites.items[0], why: 'Clearer reason.' }] })
      return schema.parse(reply)
    },
  }
  const { call } = await start(ai)
  const { reference, passage } = samples[1]
  const { body } = await call('POST', '/maps', { reference, passage })
  assert.equal(calls, 3)
  const before = latest((await call('GET', `/maps/${body.id}`)).body)
  assert.equal(before.status, 'Pending')
  assert.equal(before.flags.filter((f) => f.origin === 'ai').length, 1)

  const marked = await call('POST', `/maps/${body.id}/request-changes`, { sections: [{ section: 'prerequisites', comment: 'Simpler please' }] })
  assert.equal(latest(marked.body).status, 'Needs Revision')
  const after = latest((await call('POST', `/maps/${body.id}/redraft`, {})).body)
  assert.equal(after.status, 'In Review')
  assert.equal(after.content.prerequisites.items[0].why, 'Clearer reason.')
  assert.deepEqual(after.content.graphs, before.content.graphs)
  assert.equal(after.flags.filter((f) => f.origin === 'ai').length, 1)
})

test('answers are logged, and removed features are gone', async () => {
  const { call, store, app } = await start()
  assert.equal((await call('POST', '/questions/sq1/answer', { text: 'Yes, it goes down.' })).body.status, 'Answered')
  assert.deepEqual(store.data.audit.map((a) => a.action), ['Signed in', 'Question answered'])
  assert.equal((await app.inject({ url: '/api/assignments' })).statusCode, 404)
  assert.equal((await call('POST', '/students', { alias: 'Nila', grade: 'Class 9', language: 'mr', accessibility: null })).status, 404, 'teachers cannot add students')
  assert.equal((await call('POST', '/students/ES-01/decision', { topic: 'x', status: 'On Track', note: '' })).status, 404)
})

test('chapter progress comes from lesson completions, and class progress from the students', async () => {
  const { call, store } = await start()
  const students = (await call('GET', '/students')).body as { id: string; alias: string; progress: { chapter: string; done: number; total: number; percent: number } }[]
  assert.equal(new Set(students.map((s) => s.id)).size, students.length)
  const rahul = students.find((s) => s.alias === 'Rahul Sharma')!
  assert.deepEqual(rahul.progress, { chapter: 'Motion', done: 2, total: 5, percent: 40 })
  assert.equal(classProgress(students as never), Math.round(students.reduce((sum, s) => sum + s.progress.percent, 0) / students.length))
  assert.equal(classProgress([]), null)

  const third = { studentId: rahul.id, lessonId: 'motion-3', at: new Date().toISOString() }
  store.data.completions.push(third, { ...third }, { ...third, lessonId: 'matter-1' })
  const { student, completed } = (await call('GET', `/students/${rahul.id}`)).body
  assert.equal(student.progress.percent, 60, 'a repeat, or a lesson from another chapter, adds nothing')
  assert.equal(completed[0].lesson, 'Speed')
  const ids = new Set(chapters.flatMap((c) => c.lessons.map((l) => l.id)))
  assert.ok(store.data.completions.every((c) => ids.has(c.lessonId)))
})

test('a simulated sign-up appears once for the teacher, and only on the development server', async () => {
  const { app, call, store } = await start(null, true)
  const before = (await call('GET', '/students')).body.length
  const added = await app.inject({ method: 'POST', url: '/api/demo/signup' })
  assert.equal(added.statusCode, 201)
  const students = (await call('GET', '/students')).body
  assert.equal(students.length, before + 1)
  assert.deepEqual(students.at(-1).progress, { chapter: null, done: 0, total: 0, percent: 0 })
  assert.equal(store.data.notifications.at(-1)?.title, `${students.at(-1).alias} signed up`)
  assert.equal(register(store.data, toRegistration(mockSignUps[0])), null, 'the same sign-up twice adds nobody')
  for (let i = 0; i < 5; i++) await app.inject({ method: 'POST', url: '/api/demo/signup' })
  const ids = store.data.students.map((s) => s.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal((await (await start()).app.inject({ method: 'POST', url: '/api/demo/signup' })).statusCode, 404)
})

test('data from the first version is upgraded without guessing accessibility', () => {
  const old = seed(DEMO_PASSWORD) as unknown as Record<string, unknown> & { students: Record<string, unknown>[]; teachers: Record<string, unknown>[] }
  old.assignments = [{ id: 'a1' }]
  delete old.notifications
  delete old.requests
  for (const s of old.students) for (const k of ['accessibility', 'grade', 'teacherIds', 'synthetic']) delete s[k]
  old.teachers[0] = { ...old.teachers[0], settings: { language: 'hi', textSize: 'large', reduceMotion: true }, status: undefined, grades: undefined }
  delete old.completions
  old.students = old.students.slice(0, 3).map((s) => ({ ...s, alias: String(s.alias).split(' ')[0], topics: [{ progress: 45 }], activity: [] }))
  old.students[1].alias = 'Renamed'
  old.students.push({ id: 'ES-06', alias: 'Real student', language: 'mr', synthetic: false, topics: [], activity: [] })
  const db = upgrade(old as unknown as Parameters<typeof upgrade>[0])
  assert.equal(upgrade(structuredClone(db)).students.length, db.students.length, 'running it again adds nobody')
  assert.deepEqual(db.students.slice(0, 4).map((s) => s.alias), ['Asha Patil', 'Renamed', 'Meera Kulkarni', 'Real student'])
  assert.ok(!('topics' in db.students[0]))
  assert.ok(!db.completions.some((c) => c.studentId === 'ES-06'), 'a real student gets no made-up progress')
  assert.deepEqual(db.teachers[0].settings.notifications, { students: true, questions: true, echomaps: true, ai: true })
  assert.ok(!('assignments' in db))
  assert.ok(db.students.slice(0, 4).every((s) => s.accessibility === null && s.teacherIds.includes('t1')))
  assert.equal(db.teachers[0].settings.language, 'hi')
  assert.equal(db.teachers[0].settings.theme, 'system')
  assert.ok(db.notifications.length > 0)
})

test('accessibility profile: view, update, log, and no effect on progress', async () => {
  const { call, store } = await start()
  const before = (await call('GET', '/students/ES-02')).body
  assert.deepEqual(before.materials, [])
  assert.equal(before.student.accessibility, null)
  const { alias, grade, language } = before.student
  assert.equal((await call('PATCH', '/students/ES-02', { alias, grade, language, accessibility: 'Low vision' })).status, 400)
  assert.equal((await call('PATCH', '/students/ES-02', { alias, grade, language, accessibility: 'Blind' })).status, 200)
  const after = (await call('GET', '/students/ES-02')).body
  assert.equal(after.student.accessibility, 'Blind')
  assert.deepEqual(after.student.progress, before.student.progress)
  assert.deepEqual(after.completed, before.completed)
  assert.deepEqual(after.materials[0].items, [{ name: 'Graph: Journey of the bus', gaps: [] }])
  assert.equal(store.data.audit.at(-1)?.detail, 'Not specified to Blind')
})

test('teachers reach only their own students; administrators reach all', async () => {
  const { app, store, call } = await start()
  const other = { ...structuredClone(store.data.teachers[0]), id: 't2', email: 'other@echoshala.demo', name: 'Other' }
  store.data.teachers.push(other)
  const login = await app.inject({ method: 'POST', url: '/api/login', payload: { email: other.email, password: DEMO_PASSWORD, language: 'en' } })
  const cookies = { echoshala_session: login.cookies[0].value }
  const as = async (method: 'GET' | 'PATCH' | 'POST', url: string, payload?: object) => app.inject({ method, url: `/api${url}`, cookies, ...(payload ? { payload } : {}) })
  assert.deepEqual((await as('GET', '/students')).json(), [])
  assert.deepEqual((await as('GET', '/questions')).json(), [])
  assert.deepEqual((await as('GET', '/dashboard')).json().students, [])
  assert.equal((await as('GET', '/students/ES-01')).statusCode, 404)
  assert.equal((await as('PATCH', '/students/ES-01', { alias: 'X', grade: null, language: 'en', accessibility: null })).statusCode, 404)
  assert.equal((await as('POST', '/questions/sq1/answer', { text: 'x' })).statusCode, 404)
  assert.deepEqual((await as('GET', '/me/activity')).json().map((a: { action: string }) => a.action), ['Signed in'])
  assert.equal((await call('PATCH', '/me', { access: 'admin' })).body.access, 'teacher', 'access cannot be self-assigned')
  other.access = 'admin'
  assert.equal((await as('GET', '/students')).json().length, store.data.students.length)
})

test('settings merge and persist; optional notifications can be turned off, security cannot', async () => {
  const { call, store } = await start()
  await call('PATCH', '/me', { settings: { theme: 'dark' } })
  const off = { students: true, questions: true, echomaps: false, ai: true }
  const { body } = await call('PATCH', '/me', { school: 'Test School', settings: { notifications: off } })
  assert.equal(body.settings.theme, 'dark')
  assert.equal(body.school, 'Test School')
  assert.equal((await call('PATCH', '/me', { settings: { theme: 'pink' } })).status, 400)
  const count = store.data.notifications.length
  const { reference, passage } = samples[0]
  await call('POST', '/maps', { reference, passage })
  assert.equal(store.data.notifications.length, count)
  await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'a-new-long-password' })
  assert.equal(store.data.notifications.at(-1)?.category, 'security')
  assert.ok((await call('POST', '/notifications/read')).body.every((n: { read: boolean }) => n.read))
})

test('password, sessions, export and deletion requests need the right password', async () => {
  const { app, call } = await start()
  const signIn = (password: string) => app.inject({ method: 'POST', url: '/api/login', payload: { email: DEMO_EMAIL, password, language: 'en' } })
  const second = { echoshala_session: (await signIn(DEMO_PASSWORD)).cookies[0].value }
  assert.equal((await call('GET', '/me/privacy')).body.sessions.length, 2)
  assert.equal((await call('POST', '/me/sessions/end-others')).body.sessions.length, 1)
  assert.equal((await app.inject({ url: '/api/me', cookies: second })).statusCode, 401)

  assert.equal((await call('POST', '/me/password', { current: 'wrong', next: 'a-new-long-password' })).status, 403)
  assert.equal((await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'short' })).status, 400)
  assert.equal((await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'a-new-long-password' })).status, 200)
  assert.equal((await signIn(DEMO_PASSWORD)).statusCode, 401)
  assert.equal((await signIn('a-new-long-password')).statusCode, 200)

  assert.equal((await call('POST', '/me/export', { password: 'wrong' })).status, 403)
  const file = JSON.stringify((await call('POST', '/me/export', { password: 'a-new-long-password' })).body)
  assert.ok(!/passwordHash|tokenHash/.test(file))
  assert.equal((await call('POST', '/me/requests', { kind: 'deletion', detail: '', password: 'wrong' })).status, 403)
  const asked = await call('POST', '/me/requests', { kind: 'deletion', detail: '', password: 'a-new-long-password' })
  assert.equal(asked.body.requests[0].status, 'Waiting for an administrator')
  assert.equal((await call('POST', `/me/requests/${asked.body.requests[0].id}/withdraw`)).body.requests[0].status, 'Withdrawn')
})
