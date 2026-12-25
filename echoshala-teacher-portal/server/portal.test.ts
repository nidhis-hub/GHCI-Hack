import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SECTION_KEYS, contentSchema } from '../shared/echomap.ts'
import type { DraftJob, MapPage, MapSummary } from '../shared/portal.ts'
import { chapterProgress, classProgress } from '../shared/progress.ts'
import type { AiProvider } from './ai/provider.ts'
import { checkBalance, runRules } from './checker.ts'
import { chapters } from './data/chapters.ts'
import { mockSignUps, toRegistration } from './data/registrations.ts'
import { samples } from './data/samples.ts'
import { DEMO_EMAIL, DEMO_PASSWORD, seed } from './data/seed.ts'
import { embedded } from './db/database.ts'
import { migrate } from './db/migrate.ts'
import { localIdentity } from './identity.ts'
import { publishedMaps } from './repositories/maps.ts'
import { addCompletion, register } from './repositories/students.ts'
import { demoId } from './data/ids.ts'
import { ES, addSecondTeacher, latest, map, one, start } from './testing.ts'

const lastAudit = (db: Parameters<typeof one>[0]) => one<{ action: string; detail: string; by_name: string }>(db, 'select action, detail, by_name from audit_log order by seq desc limit 1')
const lastNote = (db: Parameters<typeof one>[0]) => one<{ category: string; title: string }>(db, 'select category, title from notifications order by seq desc limit 1')
const count = async (db: Parameters<typeof one>[0], table: string) => (await one<{ n: number }>(db, `select count(*)::int as n from ${table}`)).n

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

test('the checker looks only at the chosen languages, and at the exploring order', () => {
  const { content, passage } = structuredClone(samples.find((s) => s.key === 'heart')!)
  assert.doesNotMatch(runRules(content, passage, ['en', 'mr']).map((f) => f.message).join(' '), /Hindi/)
  assert.doesNotMatch(runRules(content, passage).map((f) => f.message).join(' '), /exploring order/)
  content.diagrams.items[0].parts[1].order = 1
  assert.match(runRules(content, passage).map((f) => f.message).join(' '), /exploring order/)
})

test('atom counting', () => {
  assert.equal(checkBalance('4Fe + 3O2 -> 2Fe2O3'), null)
  assert.equal(checkBalance('Ca(OH)2 + CO2 -> CaCO3 + H2O'), null)
  assert.match(checkBalance('H2 + O2 -> H2O')!, /O is 2/)
})

test('every route except the public ones needs a session', async (t) => {
  const { app } = await start(t)
  for (const url of ['/api/v1/echomaps', '/api/v1/echomaps/filters', `/api/v1/echomaps/${map.bus}`, `/api/v1/audio/${map.bus}`, '/api/v1/jobs/x', '/api/v1/catalogue', '/api/v1/teacher/dashboard', '/api/v1/teacher/students', '/api/v1/teacher/questions', '/api/v1/teacher/assignments', '/api/v1/echomaps/published', '/api/v1/auth/me', '/api/v1/notifications']) {
    assert.equal((await app.inject({ url })).statusCode, 401, url)
  }
  assert.equal((await app.inject({ url: '/api/v1/echomaps', cookies: { echoshala_session: 'made-up' } })).statusCode, 401)
  assert.deepEqual((await app.inject({ url: '/api/v1/health' })).json(), { ok: true })
})

test('sign-in locks after repeated failures, and a suspended teacher is refused', async (t) => {
  const { signIn, call, db } = await start(t)
  await db.query("update profiles set status = 'Suspended'")
  assert.equal((await call('GET', '/auth/me')).status, 401, 'an open session ends too')
  assert.equal((await signIn(DEMO_EMAIL, DEMO_PASSWORD)).statusCode, 401)
  await db.query("update profiles set status = 'Active'")
  assert.equal((await signIn(DEMO_EMAIL, DEMO_PASSWORD)).statusCode, 200)
  for (let i = 0; i < 8; i++) assert.equal((await signIn(DEMO_EMAIL, 'wrong')).statusCode, 401)
  assert.equal((await signIn(DEMO_EMAIL, DEMO_PASSWORD)).statusCode, 429)
})

test('sessions expire, and only a hash of the token is stored', async (t) => {
  const { call, signIn, db } = await start(t)
  const cookie = (await signIn(DEMO_EMAIL, DEMO_PASSWORD)).cookies[0]
  assert.ok(cookie.httpOnly && cookie.sameSite === 'Strict')
  assert.equal((await db.query('select 1 from portal_sessions where token_hash = $1', [cookie.value])).length, 0)
  await db.query("update portal_sessions set expires_at = now() - interval '1 second'")
  assert.equal((await call('GET', '/auth/me')).status, 401)
})

test('a forgotten password is reset once, with an emailed link', async (t) => {
  const { app, call, signIn, links } = await start(t)
  const post = (url: string, payload: object) => app.inject({ method: 'POST', url: `/api/v1/auth/password/${url}`, payload })
  const unknown = await post('forgot', { email: 'nobody@echoshala.demo' })
  const known = await post('forgot', { email: DEMO_EMAIL })
  assert.equal(unknown.body, known.body, 'the answer does not reveal who has an account')
  assert.equal(links.length, 1)
  const token = new URL(links[0]).hash.match(/access_token=([^&]+)/)![1]
  assert.equal((await post('reset', { token, next: 'short' })).statusCode, 400)
  assert.equal((await post('reset', { token: 'wrong', next: 'a-new-long-password' })).statusCode, 400)
  assert.equal((await post('reset', { token, next: 'a-new-long-password' })).statusCode, 200)
  assert.equal((await call('GET', '/auth/me')).status, 401, 'old sessions end')
  assert.equal((await signIn(DEMO_EMAIL, DEMO_PASSWORD)).statusCode, 401)
  assert.equal((await signIn(DEMO_EMAIL, 'a-new-long-password')).statusCode, 200)
  assert.equal((await post('reset', { token, next: 'another-long-password' })).statusCode, 400, 'the link works once')
})

test('a map is only published after every section is verified and approved', async (t) => {
  const { call, publishedIds } = await start(t)
  assert.equal((await call('POST', `/echomaps/${map.well}/approve`, {})).status, 409)
  assert.equal((await call('POST', `/echomaps/${map.well}/review`, { section: 'tables', verified: true })).status, 409, 'open flag blocks verification')

  const v = latest((await call('GET', `/echomaps/${map.well}`)).body)
  v.content.tables.items[0].rows[2][1] = '11'
  const saved = await call('PATCH', `/echomaps/${map.well}`, { content: v.content, baseUpdatedAt: v.updatedAt })
  assert.equal(latest(saved.body).flags.length, 0)
  assert.equal(latest(saved.body).status, 'In Review')

  for (const section of SECTION_KEYS) assert.equal((await call('POST', `/echomaps/${map.well}/review`, { section, verified: true })).status, 200)
  assert.ok(!(await publishedIds()).includes(map.well))
  const approved = await call('POST', `/echomaps/${map.well}/approve`, {})
  assert.equal(latest(approved.body).verifiedBy, 'Mr. Patil')
  assert.equal(approved.body.decisions[0].decision, 'Approved')
  assert.ok((await publishedIds()).includes(map.well))
  assert.equal((await call('POST', `/echomaps/${map.well}/approve`, {})).status, 409, 'approving twice')
})

test('editing an approved map keeps the approved version for students', async (t) => {
  const { call } = await start(t)
  const v = latest((await call('GET', `/echomaps/${map.bus}`)).body)
  const original = v.content.concepts.items[0].name
  v.content.concepts.items[0].name = 'Changed name'
  const { body } = await call('PATCH', `/echomaps/${map.bus}`, { content: v.content, baseUpdatedAt: v.updatedAt })
  assert.equal(body.map.versions.length, 2)
  assert.equal(latest(body).status, 'Pending')
  assert.equal(latest(body).reviews.concepts.state, 'unreviewed')
  assert.equal(latest(body).reviews.graphs.state, 'verified')
  const live = (await call('GET', '/echomaps/published')).body.find((m: { id: string }) => m.id === map.bus)
  assert.equal(live.version, 1)
  assert.equal(live.content.concepts.items[0].name, original)
  assert.equal((await call('PATCH', `/echomaps/${map.bus}`, { content: v.content, baseUpdatedAt: v.updatedAt })).status, 409, 'stale save')
})

test('the database itself refuses to alter approved versions, skip approval details, or rewrite the log', async (t) => {
  const { db } = await start(t)
  await assert.rejects(db.query(`update echomap_versions set passage = 'x' where map_id = '${map.bus}'`), /closed/)
  await assert.rejects(db.query(`delete from echomap_versions where map_id = '${map.bus}'`), /closed/)
  await assert.rejects(db.query(`update echomap_versions set status = 'Approved' where map_id = '${map.heart}'`), /approved_by_someone/)
  await assert.rejects(db.query(`update echomap_versions set status = 'Rejected', rejection_reason = ' ' where map_id = '${map.heart}'`), /rejected_for_a_reason/)
  await assert.rejects(db.query("update audit_log set by_name = 'Someone else'"), /cannot be changed/)
  await assert.rejects(db.query('delete from audit_log'), /cannot be changed/)
})

test('two edits made at the same moment: one is saved, the other is told to reload', async (t) => {
  const { call } = await start(t)
  const v = latest((await call('GET', `/echomaps/${map.heart}`)).body)
  const edit = (name: string) => {
    const content = structuredClone(v.content)
    content.concepts.items[0].name = name
    return call('PATCH', `/echomaps/${map.heart}`, { content, baseUpdatedAt: v.updatedAt })
  }
  assert.deepEqual((await Promise.all([edit('First'), edit('Second')])).map((r) => r.status).sort(), [200, 409])
})

test('submitting for approval is recorded, tells the other teachers, and approves nothing', async (t) => {
  const { call, db, identity, as, publishedIds } = await start(t)
  const other = await addSecondTeacher(db, identity)
  const v = latest((await call('POST', `/echomaps/${map.heart}/submit`, {})).body)
  assert.equal(v.status, 'In Review')
  assert.equal(v.submittedBy, 'Mr. Patil')
  assert.ok(v.submittedAt)
  assert.ok(!(await publishedIds()).includes(map.heart))
  assert.equal((await call('POST', `/echomaps/${map.heart}/submit`, {})).status, 409)
  const notes = (await (await as(other.email))('GET', '/notifications')).body as { title: string }[]
  assert.ok(notes.some((n) => n.title === 'Structure of the heart was submitted for approval'))

  const back = latest((await call('POST', `/echomaps/${map.heart}/request-revision`, { sections: [{ section: 'concepts', comment: 'Shorter' }] })).body)
  assert.equal(back.submittedAt, null)
  assert.equal((await call('POST', `/echomaps/${map.heart}/submit`, {})).status, 409, 'changes are still waiting')
  assert.equal((await call('POST', `/echomaps/${map.bus}/submit`, {})).status, 409, 'already approved')
})

test('rejecting needs a reason and publishes nothing', async (t) => {
  const { call, publishedIds } = await start(t)
  assert.equal((await call('POST', `/echomaps/${map.heart}/reject`, { reason: '  ' })).status, 400)
  const { body } = await call('POST', `/echomaps/${map.heart}/reject`, { reason: 'Wrong chapter' })
  assert.equal(latest(body).status, 'Rejected')
  assert.equal(latest(body).rejectionReason, 'Wrong chapter')
  assert.ok(!(await publishedIds()).includes(map.heart))
})

test('without an AI key, only saved samples are drafted', async (t) => {
  const { call } = await start(t)
  const { reference, passage } = samples[0]
  assert.equal((await call('POST', '/echomaps/generate', { reference, passage: `${passage} Something else.` })).status, 503)
  assert.equal((await call('POST', '/echomaps/generate', { reference, passage, languages: ['mr'] })).status, 400, 'English is always kept')
  const created = await call('POST', '/echomaps/generate', { reference, passage, languages: ['en', 'mr'] })
  assert.equal(created.status, 201)
  const v = latest((await call('GET', `/echomaps/${created.body.id}`)).body)
  assert.equal(v.generator.mode, 'sample')
  assert.deepEqual(v.languages, ['en', 'mr'])
  assert.equal(v.schemaVersion, 2)
})

const [, bus] = samples
/** Plays the AI. `calls` lists the prompts it received. */
function fakeAi(model = 'fake-1', before: (n: number) => void | Promise<void> = () => {}) {
  const calls: string[] = []
  const ai: AiProvider = {
    name: 'fake', model,
    async generate({ prompt, schema }) {
      calls.push(prompt)
      await before(calls.length)
      if (prompt.includes('Draft to check')) return schema.parse({ findings: [{ section: 'graphs', itemId: 'g1', itemName: 'Journey', kind: 'doubtful', message: 'Check the stop.' }] })
      if (prompt.includes('Redraft only')) return schema.parse({ items: [{ ...bus.content.prerequisites.items[0], why: 'Clearer reason.' }] })
      return schema.parse(bus.content)
    },
  }
  return { ai, calls }
}
const draft = { reference: bus.reference, passage: bus.passage }

test('with AI: a job drafts, bad output is retried, a separate model checks, and a redraft changes only the marked section', async (t) => {
  const drafting = fakeAi('drafter', (n) => { if (n === 1) throw new Error('nonsense') })
  const checking = fakeAi('checker')
  const { app, call, db } = await start(t, { ai: drafting.ai, checker: checking.ai })
  const { status, body: { jobId } } = await call('POST', '/echomaps/generate', { ...draft, languages: ['en', 'mr'] })
  assert.equal(status, 202)
  await app.jobs!.idle()
  const job = (await call('GET', `/jobs/${jobId}`)).body as DraftJob
  assert.equal(job.status, 'succeeded')
  assert.deepEqual([drafting.calls.length, checking.calls.length], [2, 1])
  assert.match(drafting.calls[0], /Languages for this lesson: English, Marathi\. Leave every Hindi field empty/)

  const before = latest((await call('GET', `/echomaps/${job.mapId}`)).body)
  assert.equal(before.status, 'Pending')
  assert.equal(before.generator.checker, 'checker')
  assert.equal(before.flags.filter((f) => f.origin === 'ai').length, 1)
  assert.equal((await lastAudit(db)).detail, 'Drafted and checked by AI')

  const marked = await call('POST', `/echomaps/${job.mapId}/request-revision`, { sections: [{ section: 'prerequisites', comment: 'Simpler please' }] })
  assert.equal(latest(marked.body).status, 'Needs Revision')
  const after = latest((await call('POST', `/echomaps/${job.mapId}/redraft`, {})).body)
  assert.equal(after.status, 'In Review')
  assert.equal(after.content.prerequisites.items[0].why, 'Clearer reason.')
  assert.deepEqual(after.content.graphs, before.content.graphs)
  assert.equal(after.flags.filter((f) => f.origin === 'ai').length, 1)
})

test('a draft that fails saves nothing and tells the teacher', async (t) => {
  const { ai, calls } = fakeAi('broken', () => { throw new Error('nonsense') })
  const { app, call, db } = await start(t, { ai })
  const before = await count(db, 'echomaps')
  const { jobId } = (await call('POST', '/echomaps/generate', draft)).body
  await app.jobs!.idle()
  assert.equal(calls.length, 3)
  assert.match(calls[1], /could not be used[^]*nonsense/, 'the problem is explained to the AI')
  assert.deepEqual((await db.query<{ outcome: string }>('select outcome from ai_attempts order by attempt')).map((a) => a.outcome), ['invalid output', 'invalid output', 'invalid output'])
  const job = (await call('GET', `/jobs/${jobId}`)).body as DraftJob
  assert.equal(job.status, 'failed')
  assert.match(job.error!, /did not return a usable draft/)
  assert.equal(await count(db, 'echomaps'), before)
  assert.equal((await lastNote(db)).title, 'The AI could not draft Distance-time graph of a bus')
})

test('the same request twice makes one draft; a teacher can have three at once, and sees only their own', async (t) => {
  let release = () => {}
  const wait = new Promise<void>((resolve) => { release = resolve })
  const { ai } = fakeAi('slow', () => wait)
  const { app, call, db, identity, as } = await start(t, { ai })
  const before = await count(db, 'echomaps')
  const ask = (page: string) => call('POST', '/echomaps/generate', { ...draft, reference: { ...draft.reference, page } })
  const [a, b] = await Promise.all([ask('1'), ask('1')])
  assert.equal(a.body.jobId, b.body.jobId)
  await ask('2')
  await ask('3')
  assert.equal((await ask('4')).status, 429)
  const other = await as((await addSecondTeacher(db, identity)).email)
  assert.equal((await other('GET', `/jobs/${a.body.jobId}`)).status, 404)
  release()
  await app.jobs!.idle()
  assert.equal(await count(db, 'echomaps'), before + 3)
})

test('a job interrupted by a restart is picked up again', async (t) => {
  const { ai } = fakeAi()
  const { app, call, db } = await start(t, { ai })
  const { teacher_id } = await one<{ teacher_id: string }>(db, 'select id as teacher_id from profiles')
  const add = (id: string, started: string) => db.query(
    `insert into generation_jobs (id, teacher_id, input_hash, reference, passage, languages, status, attempts, started_at) values ($1::uuid, $2, $1::uuid::text, $3, $4, '{en}', 'running', 1, now() - $5::interval)`,
    [id, teacher_id, JSON.stringify(draft.reference), draft.passage, started])
  const [lost, busy] = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002']
  await add(lost, '20 minutes')
  await add(busy, '1 minute')
  app.jobs!.wake()
  await app.jobs!.idle()
  assert.equal((await call('GET', `/jobs/${lost}`)).body.status, 'succeeded')
  assert.equal((await call('GET', `/jobs/${busy}`)).body.status, 'running', 'another server may still be working on it')
})

test('a redraft is not used if the teacher edited in the meantime', async (t) => {
  let edit = async () => {}
  const { ai } = fakeAi('slow', () => edit())
  const { call } = await start(t, { ai })
  await call('POST', `/echomaps/${map.well}/request-revision`, { sections: [{ section: 'prerequisites', comment: 'x' }] })
  edit = async () => {
    edit = async () => {}
    const v = latest((await call('GET', `/echomaps/${map.well}`)).body)
    v.content.concepts.items[0].name = 'My edit'
    assert.equal((await call('PATCH', `/echomaps/${map.well}`, { content: v.content, baseUpdatedAt: v.updatedAt })).status, 200)
  }
  assert.equal((await call('POST', `/echomaps/${map.well}/redraft`, {})).status, 409)
  assert.equal(latest((await call('GET', `/echomaps/${map.well}`)).body).content.concepts.items[0].name, 'My edit')
})

test('the library searches, filters, sorts and pages on the server', async (t) => {
  const { call } = await start(t)
  const find = async (query: string) => (await call('GET', `/echomaps?${query}`)).body as MapPage
  const topics = (page: MapPage) => page.items.map((m) => m.reference.topic)
  assert.equal((await find('')).total, 6)
  assert.deepEqual(topics(await find('q=HAND%20pump')), ['How a hand pump works'])
  assert.deepEqual(topics(await find('q=15')), ['Structure of the heart'])
  assert.equal((await find('q=%25')).total, 0, 'symbols are not wildcards')
  assert.equal((await find('status=Approved')).total, 2)
  const byChapter = (await find('sort=chapter')).items.map((m) => m.reference.chapterNumber)
  assert.deepEqual(byChapter, [...byChapter].sort((a, b) => a - b))
  const pages = await Promise.all([1, 2].map((n) => find(`size=4&page=${n}`)))
  assert.deepEqual(pages.map((p) => [p.items.length, p.pages]), [[4, 2], [2, 2]])
  assert.equal(new Set(pages.flatMap((p) => p.items.map((m) => m.id))).size, 6)
  assert.equal((await find('size=4&page=9')).page, 2, 'past the end shows the last page')
  assert.equal((await call('GET', '/echomaps?sort=passage')).status, 400)
  const filters = (await call('GET', '/echomaps/filters')).body
  assert.deepEqual(filters.subjects, ['Science'])
  assert.equal(filters.demo, true)
})

test('dashboard numbers match the stored records, before and after a change', async (t) => {
  const { call, db } = await start(t)
  async function check() {
    const { counts, totals, students, openQuestions } = (await call('GET', '/teacher/dashboard')).body
    const statuses = await db.query<{ status: string }>('select distinct on (map_id) status from echomap_versions order by map_id, version desc')
    assert.equal(counts.total, statuses.length)
    for (const status of ['Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected']) assert.equal(counts[status], statuses.filter((s) => s.status === status).length, status)
    assert.deepEqual(totals, { students: await count(db, 'student_profiles'), chapters: await count(db, 'chapters'), topics: await count(db, 'topics') })
    assert.equal(students.length, totals.students)
    assert.equal(openQuestions, await count(db, "student_questions where status = 'Open'"))
  }
  await check()
  await call('POST', `/echomaps/${map.heart}/reject`, { reason: 'Wrong chapter' })
  await call('POST', `/teacher/questions/${demoId('sq1')}/reply`, { text: 'Yes.' })
  await check()
  const { recent, generated, approved, activity } = (await call('GET', '/teacher/dashboard')).body
  assert.equal(recent[0].id, map.heart)
  const newest = (key: 'generatedAt', list: MapSummary[]) => list.map((m) => m[key])
  assert.deepEqual(newest('generatedAt', generated), newest('generatedAt', generated).sort().reverse())
  assert.deepEqual(approved.map((m: MapSummary) => m.id), [map.pump, map.bus])
  assert.deepEqual(activity.map((a: { action: string; topic: string | null }) => [a.action, a.topic]), [['Question answered', null], ['Rejected', 'Structure of the heart']])
})

test('teachers cannot add students', async (t) => {
  const { call } = await start(t)
  assert.equal((await call('POST', '/teacher/students', { alias: 'Nila', grade: 'Class 9', language: 'mr', accessibility: null })).status, 404)
})

test('chapter progress comes from lesson completions, and class progress from the students', async (t) => {
  const { call, db } = await start(t)
  const students = (await call('GET', '/teacher/students')).body as { id: string; alias: string; progress: { chapter: string; done: number; total: number; percent: number } }[]
  assert.equal(new Set(students.map((s) => s.id)).size, students.length)
  const rahul = students.find((s) => s.alias === 'Rahul Sharma')!
  assert.deepEqual(rahul.progress, { chapter: 'Motion', done: 2, total: 5, percent: 40 })
  assert.equal(classProgress(students as never), Math.round(students.reduce((sum, s) => sum + s.progress.percent, 0) / students.length))
  assert.equal(classProgress([]), null)

  const third = { studentId: rahul.id, lessonId: demoId('motion-3'), at: new Date().toISOString() }
  for (const c of [third, third, { ...third, lessonId: demoId('matter-1'), at: new Date(Date.now() - 1000).toISOString() }]) await addCompletion(db, c)
  const { student, completed } = (await call('GET', `/teacher/students/${rahul.id}`)).body
  assert.equal(student.progress.percent, 60, 'a repeat, or a lesson from another chapter, adds nothing')
  assert.equal(completed[0].lesson, 'Speed')
  assert.equal(completed.length, 4)
  await assert.rejects(addCompletion(db, { ...third, lessonId: demoId('made-up') }), /foreign key/)
  assert.equal(chapterProgress({ id: 'x', chapterId: null }, chapters, []).chapter, null)
})

test('a simulated sign-up appears once for the teacher, and only on the development server', async (t) => {
  const { app, call, db } = await start(t, { showDemoLogin: true })
  const before = (await call('GET', '/teacher/students')).body.length
  const added = await app.inject({ method: 'POST', url: '/api/v1/demo/signup' })
  assert.equal(added.statusCode, 201)
  const students = (await call('GET', '/teacher/students')).body
  assert.equal(students.length, before + 1)
  assert.deepEqual(students.at(-1).progress, { chapter: null, done: 0, total: 0, percent: 0 })
  assert.equal((await lastNote(db)).title, `${students.at(-1).alias} signed up`)
  assert.equal(await register(db, toRegistration(mockSignUps[0], [])), null, 'the same sign-up twice adds nobody')
  for (let i = 0; i < 2; i++) assert.equal((await app.inject({ method: 'POST', url: '/api/v1/demo/signup' })).statusCode, 201)
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/demo/signup' })).statusCode, 409)
  assert.equal((await (await start(t)).app.inject({ method: 'POST', url: '/api/v1/demo/signup' })).statusCode, 404)
})

test('accessibility profile: view, update, log, and no effect on progress', async (t) => {
  const { call, db } = await start(t)
  const before = (await call('GET', `/teacher/students/${ES(2)}`)).body
  assert.deepEqual(before.materials, [])
  assert.equal(before.student.accessibility, null)
  const { alias, grade, language } = before.student
  assert.equal((await call('PATCH', `/teacher/students/${ES(2)}`, { alias, grade, language, accessibility: 'Low vision' })).status, 400)
  assert.equal((await call('PATCH', `/teacher/students/${ES(2)}`, { alias, grade, language, accessibility: 'Blind' })).status, 200)
  const after = (await call('GET', `/teacher/students/${ES(2)}`)).body
  assert.equal(after.student.accessibility, 'Blind')
  assert.deepEqual(after.student.progress, before.student.progress)
  assert.deepEqual(after.completed, before.completed)
  assert.deepEqual(after.materials[0].items, [{ name: 'Graph: Journey of the bus', gaps: [] }])
  assert.equal((await lastAudit(db)).detail, 'Not specified to Blind')
})

test('teachers reach only their own students; administrators reach all', async (t) => {
  const { as, call, db, identity } = await start(t)
  const other = await as((await addSecondTeacher(db, identity)).email)
  assert.deepEqual((await other('GET', '/teacher/students')).body, [])
  assert.deepEqual((await other('GET', '/teacher/questions')).body.items, [])
  const dashboard = (await other('GET', '/teacher/dashboard')).body
  assert.deepEqual([dashboard.students, dashboard.totals.students, dashboard.openQuestions], [[], 0, 0])
  assert.equal((await other('GET', `/teacher/students/${ES(1)}`)).status, 404)
  assert.equal((await other('PATCH', `/teacher/students/${ES(1)}`, { alias: 'X', grade: null, language: 'en', accessibility: null })).status, 404)
  assert.equal((await other('POST', `/teacher/questions/${demoId('sq1')}/reply`, { text: 'x' })).status, 404)
  assert.equal((await one<{ status: string }>(db, 'select status from student_questions where id = $1', [demoId('sq1')])).status, 'Open')
  assert.deepEqual((await other('GET', '/me/activity')).body.map((a: { action: string }) => a.action), ['Signed in'])
  assert.equal((await call('PATCH', '/me', { access: 'admin' })).body.access, 'teacher', 'access cannot be self-assigned')
  const admin = await as((await addSecondTeacher(db, identity, 'admin')).email)
  assert.equal((await admin('GET', '/teacher/students')).body.length, await count(db, 'student_profiles'))
})

test('Row Level Security holds even for a query that forgets to check', async (t) => {
  const { db, identity } = await start(t)
  const other = await addSecondTeacher(db, identity)
  const mine = await one<{ id: string }>(db, 'select id from profiles where email = $1', [DEMO_EMAIL])
  const as = (id: string, sql: string) => db.tx(async (tx) => {
    await tx.query("select set_config('app.teacher_id', $1, true)", [id])
    await tx.query('set local role portal_teacher')
    return tx.query(sql)
  })
  for (const table of ['student_profiles', 'student_teachers', 'topic_completions', 'learning_sessions', 'progress_events', 'student_concept_mastery', 'student_questions', 'teacher_replies', 'assignments', 'assignment_students', 'assignment_submissions']) {
    assert.equal((await as(other.id, `select * from ${table}`)).length, 0, table)
    assert.ok((await as(mine.id, `select * from ${table}`)).length > 0, table)
    assert.equal((await as('', `select * from ${table}`)).length, 0, `${table}, nobody signed in`)
  }
  assert.equal((await as(other.id, "update student_profiles set alias = 'x' returning id")).length, 0)
  assert.equal((await as(other.id, "update student_questions set status = 'Open' returning id")).length, 0)
  await assert.rejects(as(mine.id, "update student_profiles set chapter_id = null"), /permission denied/)
  for (const table of ['profiles', 'teacher_profiles', 'teachers', 'portal_sessions', 'audit_log', 'echomap_versions']) await assert.rejects(as(mine.id, `select * from ${table}`), /permission denied/, table)
  const open = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")
  assert.deepEqual(open, [], 'every table has Row Level Security')
})

test('settings merge and persist; optional notifications can be turned off, security cannot', async (t) => {
  const { call, db } = await start(t)
  await call('PATCH', '/me', { settings: { theme: 'dark' } })
  await call('PATCH', '/me', { settings: { theme: 'light' } })
  await call('PATCH', '/me', { settings: { theme: 'dark' } })
  assert.equal(await count(db, "audit_log where kind = 'settings'"), 1, 'switching back and forth is one entry')
  const off = { students: true, questions: true, echomaps: false, ai: true }
  const { body } = await call('PATCH', '/me', { school: 'Test School', settings: { notifications: off } })
  assert.equal(body.settings.theme, 'dark')
  assert.equal(body.school, 'Test School')
  assert.deepEqual((await call('GET', '/auth/me')).body, body)
  assert.equal((await call('PATCH', '/me', { settings: { theme: 'pink' } })).status, 400)
  const before = await count(db, 'notifications')
  const { reference, passage } = samples[0]
  assert.equal((await call('POST', '/echomaps/generate', { reference, passage })).status, 201)
  assert.equal(await count(db, 'notifications'), before)
  await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'a-new-long-password' })
  assert.equal((await lastNote(db)).category, 'security')
  assert.ok((await call('POST', '/notifications/read')).body.every((n: { read: boolean }) => n.read))
})

test('password, sessions, export and deletion requests need the right password', async (t) => {
  const { app, call, signIn } = await start(t)
  const second = { echoshala_session: (await signIn(DEMO_EMAIL, DEMO_PASSWORD)).cookies[0].value }
  assert.equal((await call('GET', '/me/privacy')).body.sessions.length, 2)
  assert.equal((await call('POST', '/me/sessions/end-others')).body.sessions.length, 1)
  assert.equal((await app.inject({ url: '/api/v1/auth/me', cookies: second })).statusCode, 401)

  assert.equal((await call('POST', '/me/password', { current: 'wrong', next: 'a-new-long-password' })).status, 403)
  assert.equal((await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'short' })).status, 400)
  assert.equal((await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'a-new-long-password' })).status, 200)
  assert.equal((await signIn(DEMO_EMAIL, DEMO_PASSWORD)).statusCode, 401)
  assert.equal((await signIn(DEMO_EMAIL, 'a-new-long-password')).statusCode, 200)

  assert.equal((await call('POST', '/me/export', { password: 'wrong' })).status, 403)
  const file = JSON.stringify((await call('POST', '/me/export', { password: 'a-new-long-password' })).body)
  assert.ok(!/hash/i.test(file))
  assert.equal((await call('POST', '/me/requests', { kind: 'deletion', detail: '', password: 'wrong' })).status, 403)
  const deletion = { kind: 'deletion', detail: '', password: 'a-new-long-password' }
  const asked = await call('POST', '/me/requests', deletion)
  assert.equal(asked.body.requests[0].status, 'Waiting for an administrator')
  assert.equal((await call('POST', '/me/requests', deletion)).status, 409)
  assert.equal((await call('POST', `/me/requests/${asked.body.requests[0].id}/withdraw`)).body.requests[0].status, 'Withdrawn')
  assert.equal((await call('POST', '/auth/logout')).status, 200)
  assert.equal((await call('GET', '/auth/me')).status, 401)
})

test('migrating and seeding again changes nothing', async (t) => {
  const { db, identity } = await start(t)
  assert.deepEqual(await migrate(db), [])
  assert.equal(await seed(db, identity, { password: DEMO_PASSWORD }), false)
})

test('the practice data can start with the heart and speed lessons approved', async (t) => {
  const db = await embedded()
  t.after(() => db.close())
  await migrate(db)
  await seed(db, await localIdentity(db, () => {}), { password: DEMO_PASSWORD, moreApproved: true })
  const published = await publishedMaps(db)
  const heart = published.find((m) => m.id === map.heart)
  assert.equal(heart?.version.status, 'Approved')
  assert.ok(heart.version.flags.every((f) => f.dismissed))
  assert.ok(!heart.version.flags.some((f) => f.message.includes('Hindi example')), 'the missing example was added')
  const speed = published.find((m) => m.id === demoId('speed'))
  assert.equal(speed?.version.status, 'Approved')
  assert.deepEqual(speed.version.flags, [])
  assert.ok(speed.version.content.prerequisites.items.some((p) => /distance/i.test(JSON.stringify(p))), 'Concept Rescue can teach Distance')
})
