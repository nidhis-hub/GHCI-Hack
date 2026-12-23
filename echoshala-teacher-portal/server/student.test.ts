// The Student Portal's API, on a real PostgreSQL (PGlite) with the real access rules.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test, type TestContext } from 'node:test'
import { compareGraphs } from '../shared/graph.ts'
import { applyEvent, emptyRecord, matchOption, percent, rescueReason, type Attempt, type LessonParts, type StudentEvent } from '../shared/student.ts'
import type { AiProvider } from './ai/provider.ts'
import { PREFIX } from './app.ts'
import { demoId } from './data/ids.ts'
import { samples } from './data/samples.ts'
import { asStudent } from './db/database.ts'
import type { HearingProvider, SpeechProvider } from './speech.ts'
import { ES, map, one, start } from './testing.ts'

const busTopic = demoId('motion-5')
const pumpTopic = demoId('force-3')
const bus = { topicId: busTopic, version: 1 }
const q = (key: string, m = map.bus) => `${m}.${key}`
const answer = (choice: number, over: object = {}) => ({ type: 'answer', ...bus, questionId: q('x1'), conceptId: 'made up', choice, correct: true, context: 'check', via: 'button', ...over })
const silent = (t: TestContext) => t.mock.method(console, 'error', () => {})

type Teacher = Awaited<ReturnType<typeof start>>['call']
/** Drafts a saved sample as the teacher and takes it all the way to approval. */
async function approveSample(call: Teacher, key: string): Promise<string> {
  const { reference, passage } = samples.find((s) => s.key === key)!
  const { body: { id } } = await call('POST', '/echomaps/generate', { reference, passage })
  await approveMap(call, id)
  return id
}
async function approveMap(call: Teacher, id: string) {
  let { body } = await call('GET', `/echomaps/${id}`)
  for (const flag of body.map.versions.at(-1).flags.filter((f: { dismissed: unknown }) => !f.dismissed)) await call('POST', `/echomaps/${id}/flag`, { flagId: flag.id, dismissed: true })
  for (const section of ['concepts', 'diagrams', 'graphs', 'equations', 'tables', 'prerequisites', 'learning']) await call('POST', `/echomaps/${id}/review`, { section, verified: true })
  const done = await call('POST', `/echomaps/${id}/approve`)
  assert.equal(done.status, 200, JSON.stringify(done.body))
  ;({ body } = done)
  return body
}
const partOf = async <K extends keyof LessonParts>(call: Teacher, topicId: string, part: K) => (await call('GET', `/lessons/${topicId}/${part}`)).body as { version: number; value: LessonParts[K] }

test('sign-in: right PIN, wrong PIN, unknown ID, session, sign-out', async (t) => {
  const { app, db, student } = await start(t)
  const { call, me, cookies } = await student()
  assert.deepEqual([me.code, me.name, me.demo], ['ES-01', 'Asha Patil', true])
  assert.deepEqual((await call('GET', '/me')).body.id, ES(1))
  const login = (code: string, pin: string) => app.inject({ method: 'POST', url: `${PREFIX}/student/auth/login`, payload: { code, pin } })
  const [wrong, unknown] = [await login('ES-01', '9999'), await login('ES-99', '1234')]
  assert.deepEqual([wrong.statusCode, wrong.json().code], [401, 'wrong_details'])
  assert.deepEqual(wrong.json(), unknown.json())
  const cookie = (await login('es-01', '1234')).cookies[0]
  assert.deepEqual([cookie.httpOnly, cookie.sameSite, cookie.path], [true, 'Strict', `${PREFIX}/student`])
  assert.equal((await one<{ n: number }>(db, 'select count(*)::int as n from student_sessions where token_hash = $1', [cookie.value])).n, 0)
  await call('POST', '/auth/logout')
  assert.deepEqual([(await call('GET', '/me')).status, (await call('GET', '/me')).body.code], [401, 'signed_out'])
  await db.query("insert into student_sessions (token_hash, student_id, device, expires_at) select encode(sha256('old'), 'hex'), $1, 'x', now() - interval '1 second'", [ES(1)])
  assert.equal((await app.inject({ url: `${PREFIX}/student/me`, cookies: { ...cookies, echoshala_student: 'old' } })).statusCode, 401)
})

test('guessing a PIN is stopped, and only a new PIN helps in the end', async (t) => {
  const { app, db, call, student } = await start(t)
  const login = async (pin: string) => (await app.inject({ method: 'POST', url: `${PREFIX}/student/auth/login`, payload: { code: 'ES-01', pin } })).json().code
  // Sent together, so that a race would let more than five through.
  const codes = await Promise.all(Array.from({ length: 9 }, (_, i) => login(`000${i}`)))
  assert.deepEqual([codes.filter((c) => c === 'wrong_details').length, codes.filter((c) => c === 'locked').length], [5, 4])
  assert.equal(await login('1234'), 'locked')
  await db.query("update student_access set failures = 20, locked_until = now() - interval '1 day' where student_id = $1", [ES(1)])
  assert.equal(await login('1234'), 'locked')
  const { status, body } = await call('POST', `/teacher/students/${ES(1)}/pin`)
  assert.equal(status, 200)
  assert.match(body.pin, /^\d{4}$/)
  await student('ES-01', body.pin)
})

test('a new PIN ends the old one and its sessions. Another teacher cannot give one', async (t) => {
  const { app, db, identity, call, as, student } = await start(t)
  const before = await student()
  const { body: { pin } } = await call('POST', `/teacher/students/${ES(1)}/pin`)
  assert.equal((await before.call('GET', '/me')).status, 401)
  assert.ok(!JSON.stringify(await db.query('select * from student_access')).includes(`"${pin}"`))
  // A student who has never had one, such as every student on a new hosted database.
  const first = await call('POST', `/teacher/students/${ES(2)}/pin`)
  assert.equal((await student('ES-02', first.body.pin)).me.code, 'ES-02')
  const { addSecondTeacher } = await import('./testing.ts')
  const other = await as((await addSecondTeacher(db, identity)).email)
  assert.equal((await other('POST', `/teacher/students/${ES(1)}/pin`)).status, 404)
  // A student's account is not a teacher's.
  const { account_email } = await one<{ account_email: string }>(db, 'select account_email from student_access where student_id = $1', [ES(1)])
  assert.equal((await app.inject({ method: 'POST', url: `${PREFIX}/auth/login`, payload: { email: account_email, password: pin, language: 'en' } })).statusCode, 401)
})

test('the two sign-ins open only their own routes', async (t) => {
  const { app, student } = await start(t)
  const { cookies } = await student()
  for (const url of ['/teacher/students', '/echomaps', `/echomaps/${map.bus}`, '/echomaps/published']) {
    assert.equal((await app.inject({ url: PREFIX + url, cookies: { ...cookies, echoshala_session: cookies.echoshala_student } })).statusCode, 401, url)
  }
  assert.equal((await app.inject({ method: 'POST', url: `${PREFIX}/echomaps/${map.heart}/approve`, cookies })).statusCode, 401)
  const teacher = (await app.inject({ method: 'POST', url: `${PREFIX}/auth/login`, payload: { email: 'patil@echoshala.demo', password: 'echoshala-demo', language: 'en' } })).cookies[0].value
  for (const url of ['/me', '/catalogue', '/events', '/twin', '/questions', `/lessons/${busTopic}/sections`, `/audio/${randomUUID()}`]) {
    assert.equal((await app.inject({ url: `${PREFIX}/student${url}`, cookies: { echoshala_student: teacher } })).statusCode, 401, url)
  }
})

test('settings are kept, checked, and changed one at a time', async (t) => {
  const { student } = await start(t)
  const { call } = await student()
  await call('PATCH', '/me', { language: 'hi', preferences: { guidanceRate: 0.8, haptics: false } })
  await call('PATCH', '/me', { preferences: { haptics: true } })
  const { body } = await call('GET', '/me')
  assert.deepEqual([body.language, body.preferences], ['hi', { guidanceRate: 0.8, haptics: true }])
  assert.equal((await call('PATCH', '/me', { preferences: { guidanceRate: 99 } })).status, 400)
  await call('PATCH', '/me', { code: 'ES-99', alias: 'X', id: ES(2), preferences: { role: 'admin' } })
  const after = (await call('GET', '/me')).body
  assert.deepEqual([after.code, after.name, after.preferences.role], ['ES-01', 'Asha Patil', undefined])
})

test('only approved lessons are listed or opened, without teachers’ notes', async (t) => {
  const { db, student } = await start(t)
  const { call } = await student()
  const { body: c } = await call('GET', '/catalogue')
  assert.deepEqual(c.topics.map((x: { title: string }) => x.title), ['Distance-time graph of a bus', 'How a hand pump works'])
  assert.deepEqual(c.chapters.map((x: { title: string; preparing: number; number: null }) => [x.title, x.preparing, x.number]), [['Motion', 4, null], ['Force and Pressure', 3, null]])
  for (const topic of ['life-6', 'force-2', 'metals-1', 'water-1']) assert.equal((await call('GET', `/lessons/${demoId(topic)}/sections`)).status, 404, topic)
  const parts = await Promise.all((['sections', 'activities', 'questions'] as const).map((p) => partOf(call, busTopic, p)))
  const all = JSON.stringify(parts)
  for (const hidden of ['sourceQuote', 'teachingTip', 'Mr. Patil', 'leaves the village at 0 minutes', 'reviews']) assert.ok(!all.includes(hidden), hidden)
  const { value: { questions, ideas } } = await partOf(call, busTopic, 'questions')
  assert.deepEqual(questions.map((x) => x.conceptId), [q('c2'), q('topic')])
  // Nothing approved explains Distance or Time yet, so only the approved reason is given.
  assert.deepEqual(ideas.map((i) => [i.name.en, i.lesson, i.questions.length]), [['Distance', null, 0], ['Time', null, 0]])
  // The database refuses too, whatever the code asks for.
  const seen = await db.tx((sql) => asStudent(sql, ES(1), () => sql.query<{ status: string }>('select distinct status from echomap_versions')))
  assert.deepEqual(seen, [{ status: 'Approved' }])
  await assert.rejects(db.tx((sql) => asStudent(sql, ES(1), () => sql.query('select passage from echomap_versions'))), /permission denied/)
  await assert.rejects(db.tx((sql) => asStudent(sql, ES(1), () => sql.query("update echomap_versions set status = 'Approved'"))), /permission denied/)
})

test('students keep the approved version until a new one is approved. Rejecting changes nothing', async (t) => {
  const { call: teacher, student } = await start(t)
  const { call, send } = await student()
  const edit = async (wording: string) => {
    const { body } = await teacher('GET', `/echomaps/${map.bus}`)
    const v = body.map.versions.at(-1)
    v.content.concepts.items[1].text.en.short = wording
    return teacher('PATCH', `/echomaps/${map.bus}`, { content: v.content, baseUpdatedAt: v.updatedAt })
  }
  const now = async () => { const p = await partOf(call, busTopic, 'sections'); return [p.version, p.value.concepts[1].short.en] }
  const first = await now()
  await edit('Second wording.')
  assert.deepEqual(await now(), first)
  // Work on the version being reviewed is refused as if it did not exist.
  assert.deepEqual((await send({ type: 'topic_opened', topicId: busTopic, version: 2 }))[0].reason, 'no_such_lesson')
  await teacher('POST', `/echomaps/${map.bus}/reject`, { reason: 'No' })
  assert.deepEqual(await now(), first)
  await edit('Third wording.')
  await approveMap(teacher, map.bus)
  assert.deepEqual(await now(), [3, 'Third wording.'])
  // A saved copy of version 1 was approved, so answers from it still count.
  assert.equal((await send(answer(0)))[0].status, 'saved')
})

test('an approved EchoMap on a new topic reaches students', async (t) => {
  const { call: teacher, student } = await start(t)
  const { reference, passage } = samples.find((s) => s.key === 'speed')!
  const { body: { id } } = await teacher('POST', '/echomaps/generate', { reference: { ...reference, chapterName: 'Movement', topic: 'Speed of a cart' }, passage })
  await approveMap(teacher, id)
  const { call } = await student()
  const { body: c } = await call('GET', '/catalogue')
  const topic = c.topics.find((x: { mapId: string }) => x.mapId === id)
  assert.deepEqual([topic.title, c.chapters.find((x: { id: string }) => x.id === topic.chapterId).title], ['Speed of a cart', 'Movement'])
})

test('diagrams, graphs, equations and tables arrive with what is needed to hear and feel them', async (t) => {
  const { call: teacher, student } = await start(t)
  const { call, send } = await student()
  for (const key of ['rusting', 'well']) await approveSample(teacher, key)
  const pump = (await partOf(call, pumpTopic, 'activities')).value.diagrams[0]
  assert.deepEqual(pump.parts.map((p) => [p.label, p.vibration]), [['Handle', 'short'], ['Spout', 'short'], ['Piston', 'double'], ['Foot valve', 'long']])
  assert.equal(pump.relationships[0].text, 'Pushing the handle down makes the piston move up.')
  const rust = (await partOf(call, demoId('metals-1'), 'activities')).value.equations[0]
  // The sample holds a deliberate mistake, and counting shows it.
  assert.deepEqual(rust.atoms, [{ element: 'Fe', left: 4, right: 6 }, { element: 'O', left: 6, right: 9 }])
  assert.equal((await partOf(call, demoId('water-1'), 'activities')).value.tables[0].rows.length, 5)
  const graph = (await partOf(call, busTopic, 'activities')).value.graphs[0]
  assert.deepEqual([graph.minHz, graph.maxHz], [200, 1000])

  const results = await send(
    { type: 'diagram_part', topicId: pumpTopic, version: 1, diagramId: pump.id, partId: 'p1', how: 'selected' }, { type: 'diagram_part', topicId: pumpTopic, version: 1, diagramId: pump.id, partId: 'p9', how: 'selected' },
    { type: 'graph_drawn', ...bus, graphId: graph.id, values: [0, 5, 10, 15, 20] }, { type: 'graph_drawn', ...bus, graphId: graph.id, values: [1] })
  assert.deepEqual(results.map((r: { status: string }) => r.status), ['saved', 'rejected', 'saved', 'rejected'])
  const { body: { events } } = await call('GET', '/events')
  const report = events.find((e: { type: string }) => e.type === 'graph_drawn').report
  assert.deepEqual([report.matches, report.differences[0]], [false, { kind: 'trend', from: 20, to: 30, wanted: 'flat', drawn: 'up' }])
})

test('the server decides what was right, whatever the device says', async (t) => {
  const { db, call: teacher, student } = await start(t)
  const { send, call } = await student('ES-06')
  const future = new Date(Date.now() + 5 * 86_400_000).toISOString()
  assert.deepEqual((await send(answer(1, { correct: true, at: future })))[0].status, 'saved')
  const row = await one<{ concept: string; correct: boolean; mistake: string; ahead: boolean }>(db, 'select concept, correct, mistake, answered_at > now() as ahead from progress_events where student_id = $1', [ES(6)])
  assert.deepEqual(row, { concept: 'Velocity', correct: false, mistake: 'What two things do you need to find velocity? → Mass and time', ahead: false })
  const stored = await one<{ late: boolean }>(db, "select client_at > now() as late from student_events where student_id = $1 and type = 'answer'", [ES(6)])
  assert.equal(stored.late, true)
  assert.deepEqual((await send(answer(7), answer(0, { questionId: q('x9') }), { type: 'answer' }, { type: 'lesson_completed', ...bus })).map((r: { reason: string }) => r.reason), ['not_valid', 'no_such_item', 'not_valid', 'not_valid'])
  // The teacher sees it at once.
  const { body } = await teacher('GET', `/teacher/students/${ES(6)}/progress`)
  assert.deepEqual(body.topics.find((x: { topicId: string }) => x.topicId === busTopic).mastery, [{ concept: 'Velocity', score: 0, answers: 1 }])
  const twin = (await call('GET', '/twin')).body
  assert.deepEqual([twin.concepts[0].state, twin.concepts[0].mastery], ['gap', 0])
})

test('sending twice, late and out of order gives the same result as sending once', async (t) => {
  const { db, student } = await start(t)
  const { call, send } = await student('ES-06')
  const at = (minutes: number) => new Date(Date.now() - 86_400_000 + minutes * 60_000).toISOString()
  const events = [0, 0, 1].map((choice, i) => ({ ...answer(choice), id: randomUUID(), at: at(i) }))
  assert.deepEqual((await send(events[2], events[0])).map((r: { status: string }) => r.status), ['saved', 'saved'])
  assert.deepEqual((await send(...events)).map((r: { status: string }) => r.status), ['duplicate', 'saved', 'duplicate'])
  const mastery = () => one<{ score: number; answers: number }>(db, "select score, answers from student_concept_mastery where student_id = $1 and concept = 'Velocity' and topic_id = $2", [ES(6), busTopic])
  assert.deepEqual(await mastery(), { score: 67, answers: 3 })
  const [again, twice] = await Promise.all([send(...events), send(...events)])
  assert.ok([...again, ...twice].every((r: { status: string }) => r.status === 'duplicate'))
  assert.deepEqual(await mastery(), { score: 67, answers: 3 })
  // One session: the answers were minutes apart.
  assert.equal((await one<{ n: number }>(db, "select count(*)::int as n from learning_sessions where student_id = $1 and topic_id = $2 and kind = 'practice'", [ES(6), busTopic])).n, 1)
  // Reading in pages gives every event once.
  const first = (await call('GET', '/events?limit=2')).body
  const rest = (await call('GET', `/events?after=${first.cursor}`)).body
  assert.deepEqual([first.more, rest.more, first.events.length + rest.events.length], [true, false, 4])
  await assert.rejects(db.query('update student_events set type = $1', ['x']), /cannot be changed/)
})

test('a lesson is finished only when everything in it was done', async (t) => {
  const { db, student } = await start(t)
  const { call, send } = await student('ES-06')
  const done = async () => (await one<{ n: number }>(db, 'select count(*)::int as n from topic_completions where student_id = $1 and topic_id = $2', [ES(6), busTopic])).n
  // The device claims a tiny lesson. The server uses the real size.
  await send({ type: 'lesson_started', ...bus, sections: 0, questions: 0, activities: 0 }, { type: 'section_heard', ...bus, key: q('c1') }, { type: 'section_heard', ...bus, key: q('c2') }, { type: 'passed', ...bus, questionId: q('x1') }, { type: 'passed', ...bus, questionId: q('x2') })
  assert.equal(await done(), 0)
  assert.equal((await call('GET', '/twin')).body.topics[0].percent, 67)
  await send({ type: 'explored', ...bus })
  assert.equal(await done(), 1)
  await send({ type: 'explored', ...bus })
  const { body: { events } } = await call('GET', '/events')
  assert.equal(events.filter((e: { type: string }) => e.type === 'lesson_completed').length, 1)
  assert.equal((await call('GET', '/twin')).body.topics[0].status, 'completed')
})

test('Concept Rescue: velocity rests on distance and time, and the teacher sees the gap open and close', async (t) => {
  const { call: teacher, student } = await start(t)
  await approveSample(teacher, 'speed')
  const { call, send } = await student('ES-06')
  const { value: { ideas } } = await partOf(call, busTopic, 'questions')
  assert.deepEqual(ideas.map((i) => [i.name.en, i.name.mr, i.lesson?.topicId, i.questions.map((x) => x.question)]), [
    ['Distance', 'अंतर', demoId('motion-3'), ['Which of these is a distance?']], ['Time', 'वेळ', demoId('motion-3'), ['Which of these is a time?']]])
  const [distance] = ideas
  const rescueId = randomUUID()
  const gaps = async () => (await teacher('GET', `/teacher/students/${ES(6)}/progress`)).body.gaps
  await send(answer(1), answer(2), { type: 'rescue_started', ...bus, rescueId, ideaId: distance.id, conceptId: q('c2'), questionId: q('x1') })
  assert.deepEqual((await gaps()).map((g: { concept: string; gap: string }) => [g.concept, g.gap]), [['Velocity', 'Distance']])
  // Practice on the earlier idea counts for that idea's own topic.
  const practice = distance.questions[0]
  await send({ type: 'answer', topicId: practice.topicId, version: practice.version, questionId: practice.id, conceptId: practice.conceptId, choice: practice.answer, correct: true, context: 'rescue', via: 'voice' }, { type: 'rescue_practised', ...bus, rescueId })
  assert.equal((await gaps()).length, 1)
  await send(answer(0, { context: 'recheck' }), { type: 'rescue_finished', ...bus, rescueId, resolved: true })
  assert.equal((await gaps()).length, 0)
  const twin = (await call('GET', '/twin')).body
  assert.deepEqual(twin.rescues.map((r: { outcome: string }) => r.outcome), ['resolved'])
  assert.deepEqual(twin.mistakes, [])
})

test('one student never reaches another’s records', async (t) => {
  const { app, db, student } = await start(t)
  const [asha, nikhil] = [await student('ES-01'), await student('ES-06')]
  const asked = (await asha.call('POST', '/questions', { topicId: busTopic, text: 'Why is the line flat?' })).body
  const event = { ...answer(0), id: randomUUID() }
  await asha.send(event)
  for (const [method, url] of [['GET', `/questions/${asked.id}`], ['POST', `/questions/${asked.id}/seen`], ['POST', `/questions/${asked.id}/teacher`]] as const) assert.equal((await nikhil.call(method, url)).status, 404, url)
  assert.equal((await nikhil.call('GET', '/questions')).body.total, 0)
  assert.ok((await nikhil.call('GET', '/events')).body.events.every((e: { type: string }) => e.type === 'signed_in'))
  // Naming someone else in the request changes nothing.
  await app.inject({ method: 'POST', url: `${PREFIX}/student/sync`, cookies: nikhil.cookies, payload: { deviceId: randomUUID(), studentId: ES(1), events: [{ ...answer(1), id: randomUUID(), at: new Date().toISOString(), studentId: ES(1) }] } })
  assert.equal((await one<{ n: number }>(db, "select count(*)::int as n from student_events where student_id = $1 and type = 'answer'", [ES(1)])).n, 1)
  // The same event id from two students is two events, and says nothing about the other.
  assert.equal((await nikhil.send(event))[0].status, 'saved')
  // In the database itself.
  const as = (id: string, text: string) => db.tx((sql) => asStudent(sql, id, () => sql.query<{ student_id: string }>(text)))
  for (const table of ['student_events', 'progress_events', 'learning_sessions', 'topic_completions', 'student_concept_mastery', 'student_questions']) {
    assert.ok((await as(ES(6), `select student_id from ${table}`)).every((r) => r.student_id === ES(6)), table)
  }
  assert.equal((await as(ES(6), 'select id as student_id from student_profiles')).length, 1)
  await assert.rejects(as(ES(6), `insert into topic_completions values ('${ES(1)}', '${busTopic}', now())`), /row-level security/)
  for (const table of ['student_access', 'student_sessions', 'teacher_profiles', 'student_teachers', 'audit_log', 'learning_status_decisions']) await assert.rejects(as(ES(6), `select * from ${table}`), /permission denied/, table)
  await assert.rejects(as(ES(6), "update student_profiles set code = 'X'"), /permission denied/)
  assert.equal((await as('00000000-0000-0000-0000-000000000000', 'select student_id from student_events')).length, 0)
})

test('questions without AI go to the teacher, and the reply comes back', async (t) => {
  const { db, call: teacher, student } = await start(t)
  const { call } = await student('ES-06')
  const id = randomUUID()
  const asked = await call('POST', '/questions', { id, topicId: busTopic, text: 'Can a bus go back in time?' })
  assert.deepEqual([asked.body.route, asked.body.status, asked.body.answer], ['teacher', 'Open', []])
  await call('POST', '/questions', { id, topicId: busTopic, text: 'Can a bus go back in time?' })
  assert.equal((await call('GET', '/questions')).body.total, 1)
  const notice = await one<{ n: number }>(db, "select count(*)::int as n from notifications where title = 'Rahul Sharma asked a question'")
  assert.equal(notice.n, 1)
  await teacher('POST', `/teacher/questions/${id}/reply`, { text: 'No. Time always moves forward.' })
  const answered = (await call('GET', `/questions/${id}`)).body
  assert.deepEqual([answered.status, answered.replies[0].text, answered.unread], ['Answered', 'No. Time always moves forward.', true])
  assert.equal((await call('POST', `/questions/${id}/seen`)).body.unread, false)
  assert.equal((await call('POST', '/questions', { topicId: demoId('life-6'), text: 'x' })).body.code, 'not_available')
})

test('with AI, only approved words are spoken. Doubt, invention and failure go to the teacher', async (t) => {
  silent(t)
  let reply: () => unknown = () => ({})
  const prompts: string[] = []
  const ai: AiProvider = { name: 'stand-in', model: 'test', generate: async ({ prompt, schema }) => { prompts.push(prompt); return schema.parse(reply()) } }
  const { db, call: teacher, student } = await start(t, { ai, aiAttempts: 1 })
  const { call } = await student('ES-06')
  const ask = async (text: string, r: () => unknown) => { reply = r; return (await call('POST', '/questions', { topicId: busTopic, text })).body }
  const approved = await ask('What is velocity?', () => ({ decision: 'answer', passages: ['concept-c2-short'] }))
  assert.equal(approved.route, 'approved')
  assert.deepEqual(approved.answer[0], { en: 'Velocity is distance in a given direction in unit time.', mr: 'एकक काळात ठराविक दिशेने कापलेले अंतर म्हणजे वेग.', hi: 'इकाई समय में निश्चित दिशा में तय की गई दूरी वेग है।' })
  assert.ok(!prompts.join().match(/Rahul|ES-06/))
  for (const r of [() => ({ decision: 'teacher', passages: [] }), () => ({ decision: 'answer', passages: ['concept-c2-short', 'my own words'] }), () => ({ decision: 'answer', passages: [] }), () => ({ nonsense: 1 }), () => { throw new Error('down') }]) {
    assert.deepEqual([(await ask('Why?', r)).route], ['teacher'])
  }
  const declined = await ask('Who won the match?', () => ({ decision: 'off_topic', passages: [] }))
  assert.deepEqual([declined.route, declined.status], ['declined', 'Resolved'])
  const queue = async () => (await teacher('GET', '/teacher/questions?size=100')).body.items.map((x: { id: string }) => x.id)
  assert.ok(!(await queue()).includes(declined.id) && !(await queue()).includes(approved.id))
  assert.equal((await teacher('POST', `/teacher/questions/${approved.id}/reply`, { text: 'x' })).status, 404)
  // The student has the last word.
  assert.deepEqual([(await call('POST', `/questions/${declined.id}/teacher`)).body.route, (await queue()).includes(declined.id)], ['teacher', true])
  assert.equal((await one<{ n: number }>(db, "select count(*)::int as n from ai_attempts where purpose = 'question'")).n, 7)
})

test('speech is passed on, never stored, and failure is not a dead end', async (t) => {
  silent(t)
  let say: () => string = () => 'दोन'
  const heard: { mime: string; language: string; size: number }[] = []
  const hearing: HearingProvider = { name: 'stand-in', hear: async ({ bytes, mime }, language) => { heard.push({ mime, language, size: bytes.length }); return say() } }
  const { app, db, student } = await start(t, { hearing })
  const { cookies } = await student()
  const speak = (body: Buffer | string = Buffer.from('sound'), type = 'audio/webm;codecs=opus') => app.inject({ method: 'POST', url: `${PREFIX}/student/voice?language=mr`, cookies, headers: { 'content-type': type }, payload: body })
  const ok = await speak()
  assert.deepEqual([ok.statusCode, ok.json(), heard], [200, { text: 'दोन' }, [{ mime: 'audio/webm', language: 'mr', size: 5 }]])
  say = () => ''
  assert.equal((await speak()).json().code, 'not_heard')
  say = () => { throw new Error('down') }
  assert.equal((await speak()).json().code, 'no_speech')
  assert.equal((await speak('{}', 'application/json')).json().code, 'bad_audio')
  assert.equal((await speak(Buffer.alloc(3 * 1024 * 1024))).statusCode, 413)
  assert.equal((await one<{ n: number }>(db, 'select count(*)::int as n from student_events where type <> $1', ['signed_in'])).n, 0)
  const without = await start(t)
  const other = await without.student()
  const none = await without.app.inject({ method: 'POST', url: `${PREFIX}/student/voice?language=mr`, cookies: other.cookies, headers: { 'content-type': 'audio/webm' }, payload: Buffer.from('x') })
  assert.deepEqual([none.statusCode, none.json().code], [503, 'no_speech'])
})

test('recordings: listed when ready, heard by students, and only for approved lessons', async (t) => {
  const speech: SpeechProvider[] = [{ name: 'stand-in', speak: async (text) => ({ bytes: Buffer.from(text), mime: 'audio/mpeg' }) }]
  const { app, db, call: teacher, student } = await start(t, { speech })
  await approveSample(teacher, 'speed')
  await app.lessons.idle()
  const { call } = await student()
  const { value } = await partOf(call, demoId('motion-3'), 'sections')
  const short = value.recordings.find((r) => r.language === 'mr' && r.segment === 'concept-c1/short')!
  const file = await call('GET', `/audio/${short.id}`)
  assert.deepEqual([file.status, file.body.toString()], [200, 'एखादी वस्तू किती दूर गेली ते म्हणजे अंतर.'])
  assert.equal((await call('GET', `/audio/${randomUUID()}`)).status, 404)
  // Opening the lesson again makes no new recording.
  const count = () => one<{ n: number }>(db, 'select sum(attempts)::int as n from audio_assets')
  const before = await count()
  await partOf(call, demoId('motion-3'), 'sections')
  assert.deepEqual(await count(), before)
  // Without a speech service a lesson has no recordings, and still opens as text.
  const silentOne = await (await start(t)).student()
  assert.deepEqual((await partOf(silentOne.call, busTopic, 'sections')).value.recordings, [])
})

test('rules: spoken answers, drawn graphs, when to offer help, and progress across versions', () => {
  const options = ['0 to 10 minutes', '20 to 30 minutes', '30 to 40 minutes']
  assert.deepEqual(['two', 'दोन', 'option 2', 'पर्याय दुसरा', '20 to 30 minutes.', 'it is 20 to 30 minutes', 'one or two', 'banana', '', 'I waited two whole long minutes'].map((s) => matchOption(s, options)), [1, 1, 1, 1, 1, 1, null, null, null, null])
  assert.equal(matchOption('the foot valve', ['The spout', 'The foot valve', 'The handle']), 1)
  const target = samples.find((s) => s.key === 'bus')!.content.graphs.items[0].points
  assert.deepEqual(compareGraphs(target, [0, 5, 10, 10, 20]), { matches: true, score: 100, differences: [] })
  assert.equal(compareGraphs(target, [0, 6, 11, 10, 19]).matches, true)
  assert.deepEqual(compareGraphs(target, [0, 5, 10, 10, 13]).differences.map((d) => d.kind), ['steepness', 'value'])
  const a = (choice: number, over: Partial<Attempt> = {}): Attempt => ({ at: '', questionId: 'x', conceptId: 'c', lessonId: 'l', choice, correct: choice === 0, context: 'check', ...over })
  assert.deepEqual([[a(1)], [a(1), a(1)], [a(1), a(2)], [a(1), a(0)], [a(1, { context: 'diagnostic' })], [a(1), a(0), a(0), a(2)]].map(rescueReason), [null, 'same-mistake', 'two-wrong', null, 'diagnostic', 'two-wrong'])
  const e = (over: object) => ({ id: 'i', at: '2026-01-01T00:00:00.000Z', topicId: 'l', version: 1, ...over }) as StudentEvent
  let r = [e({ type: 'lesson_started', sections: 1, questions: 1, activities: 0 }), e({ type: 'section_heard', key: 'a' })].reduce(applyEvent, emptyRecord('s'))
  assert.equal(percent(r.lessons.l), 50)
  r = [e({ type: 'passed', questionId: 'x' }), e({ type: 'lesson_started', version: 2, sections: 2, questions: 1, activities: 0 })].reduce(applyEvent, r)
  assert.deepEqual([r.lessons.l.mapVersion, r.lessons.l.heard, percent(r.lessons.l)], [2, [], 100])
})
