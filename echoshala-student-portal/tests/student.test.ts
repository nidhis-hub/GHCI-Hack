// The Student Portal's own code against the real server from the Teacher Portal's folder. Only the
// network is replaced: fetch hands each request to the server directly, or fails when "offline".
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { demoId } from '../../echoshala-teacher-portal/server/data/ids.ts'
import { samples } from '../../echoshala-teacher-portal/server/data/samples.ts'
import { start } from '../../echoshala-teacher-portal/server/testing.ts'
import { parseChemical } from '../src/content/adapt.ts'
import { conceptById, getCatalogue, topicById } from '../src/content/catalogue.ts'
import { formatUse, gaps, missingFor, overall, recommend, strengths } from '../src/learning/insights.ts'
import { closeRecord, getPending, getRecord, learn, openRecord } from '../src/learning/record.ts'
import { api, ApiError, messageOf } from '../src/services/api.ts'
import { refreshCatalogue } from '../src/services/library.ts'
import { loadLesson, NotAvailableOffline } from '../src/services/lessons.ts'
import { signIn, signOut, sync } from '../src/services/sync.ts'
import { sessionStore } from '../src/state/settings.ts'
import { percent } from '../src/shared.ts'

const busTopic = demoId('motion-5')
type Server = Awaited<ReturnType<typeof start>>

/** One browser. `net` can be cut, or can lose the answer after the server has done the work. */
async function browser(t: TestContext) {
  const server = await start(t)
  const net = { state: 'on' as 'on' | 'off' | 'answer-lost' }
  let cookie = ''
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit = {}) => {
    if (net.state === 'off') throw new TypeError('offline')
    const res = await server.app.inject({ method: (init.method ?? 'GET') as 'GET', url, headers: { ...(init.headers as Record<string, string>), ...(cookie ? { cookie } : {}) }, ...(init.body ? { payload: init.body as string } : {}) })
    const set = res.cookies[0]
    if (set) cookie = `${set.name}=${set.value}`
    if (net.state === 'answer-lost') throw new TypeError('connection closed')
    return new Response(new Uint8Array(res.rawPayload), { status: res.statusCode, headers: { 'content-type': String(res.headers['content-type']) } })
  })
  t.after(() => { closeRecord(); sessionStore.set(null) })
  async function open(code = 'ES-01') {
    const me = await signIn(code, '1234', false)
    await openRecord(me.id)
    await refreshCatalogue()
    await sync()
    return me
  }
  return { ...server, net, open }
}
async function approveSample(call: Server['call'], key: string) {
  const { reference, passage } = samples.find((s) => s.key === key)!
  const { body: { id } } = await call('POST', '/echomaps/generate', { reference, passage })
  const { body } = await call('GET', `/echomaps/${id}`)
  for (const flag of body.map.versions.at(-1).flags.filter((f: { dismissed: unknown }) => !f.dismissed)) await call('POST', `/echomaps/${id}/flag`, { flagId: flag.id, dismissed: true })
  for (const section of ['concepts', 'diagrams', 'graphs', 'equations', 'tables', 'prerequisites', 'learning']) await call('POST', `/echomaps/${id}/review`, { section, verified: true })
  assert.equal((await call('POST', `/echomaps/${id}/approve`)).status, 200)
}

test('signing in: a wrong PIN is explained, and the right one brings the student', async (t) => {
  await browser(t)
  await assert.rejects(signIn('ES-01', '0000', false), (e) => e instanceof ApiError && e.code === 'wrong_details' && /teacher/.test(messageOf(e).en))
  assert.equal(sessionStore.get(), null)
  assert.equal((await signIn('ES-01', '1234', false)).name, 'Asha Patil')
  await signOut()
  assert.equal(sessionStore.get(), null)
  await assert.rejects(api.get('/me'), (e) => e instanceof ApiError && e.code === 'signed_out')
})

test('every approved lesson opens, and each of its activities can be shown', async (t) => {
  const { open, call } = await browser(t)
  for (const { key } of samples) await approveSample(call, key)
  await open()
  const { topics } = getCatalogue()
  assert.ok(topics.length > 0)
  const kinds = new Set<string>()
  for (const topic of topics) {
    const lesson = await loadLesson(topic.id)
    assert.equal(lesson.version, topic.version)
    assert.ok(lesson.sections.length, topic.title.en)
    for (const s of lesson.sections) for (const l of ['en', 'mr', 'hi'] as const) assert.ok(s.title[l] && s.short[l] && s.detailed[l] && s.example[l], `${s.id} ${l}`)
    for (const a of lesson.activities) {
      kinds.add(a.kind)
      if (a.kind === 'graph') assert.ok(a.points.every((p) => p.y >= a.y.min && p.y <= a.y.max))
      if (a.kind === 'chemical') assert.equal(a.coefficients.length, a.left.length + a.right.length)
    }
    for (const q of lesson.questions) assert.ok(q.options[q.answer] && conceptById(q.conceptId), q.id)
  }
  assert.deepEqual([...kinds].sort(), ['chemical', 'diagram', 'formula', 'graph', 'table'])
})

test('chemical equations are read exactly, or not at all', () => {
  assert.deepEqual(parseChemical('4Fe + 3O2 → 2Fe2O3'), { left: ['Fe', 'O2'], right: ['Fe2O3'], coefficients: [4, 3, 2] })
  for (const bad of ['4Fe + 3O2', 'iron + oxygen → rust', 'Fe + → Fe2O3']) assert.equal(parseChemical(bad), null, bad)
})

test('work done offline is kept, sent once, and counted once even if the answer is lost', async (t) => {
  const { open, net, db } = await browser(t)
  const me = await open()
  const lesson = await loadLesson(busTopic)
  net.state = 'off'
  learn.open(lesson)
  for (const s of lesson.sections) learn.heard(lesson, s.id)
  learn.answer(lesson.questions[0], lesson.questions[0].answer, 'check', 'button')
  learn.bookmark(busTopic)
  const [waiting, shown] = [getPending(), percent(getRecord().lessons[busTopic])]
  assert.ok(waiting >= 5 && shown > 0)
  await sync()
  assert.equal(getPending(), waiting)
  net.state = 'answer-lost'
  await sync()
  assert.equal(getPending(), waiting)
  net.state = 'on'
  await sync()
  assert.equal(getPending(), 0)
  assert.equal(percent(getRecord().lessons[busTopic]), shown)
  assert.equal(getRecord().attempts.filter((a) => a.context === 'check').length, 1)
  const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from student_events where student_id = $1 and type = 'answer'", [me.id])
  assert.equal(n, 1)
  // Another device starts with nothing and arrives at the same record.
  const before = structuredClone(getRecord())
  closeRecord()
  await openRecord(me.id)
  assert.equal(getRecord().attempts.length, 0)
  await sync()
  assert.deepEqual(getRecord(), before)
})

test('two wrong answers on Velocity lead back to Speed, and the way back is recorded', async (t) => {
  const { open, call } = await browser(t)
  await approveSample(call, 'speed')
  await open()
  const lesson = await loadLesson(busTopic)
  learn.open(lesson)
  const q = lesson.questions.find((x) => conceptById(x.conceptId)?.name.en === 'Velocity')
  assert.ok(q, 'the bus lesson asks about velocity')
  assert.deepEqual([gaps(getRecord()), strengths(getRecord()), formatUse(getRecord()).most], [[], [], null])
  for (let i = 0; i < 2; i++) learn.answer(q, (q.answer + 1) % q.options.length, 'check', 'button')
  assert.deepEqual(gaps(getRecord()).map((g) => g.concept.name.en), ['Velocity'])
  const [need] = missingFor(q.conceptId, getRecord())
  assert.ok(need)
  assert.deepEqual([recommend(getRecord())[0].kind, recommend(getRecord())[0].title.en], ['rescue', need.name.en])
  // The rescue page finds the idea inside the lesson that needs it, so it also works from a saved copy.
  const idea = lesson.ideas.find((i) => i.id === need.id)
  assert.ok(idea?.why)
  const about = { ideaId: idea.id, conceptId: q.conceptId, questionId: q.id }
  const id = learn.startRescue(lesson, about)
  assert.equal(learn.startRescue(lesson, about), id)
  learn.practised(lesson, id)
  learn.rechecked(lesson, q.id, true)
  await sync()
  assert.equal(getPending(), 0)
  assert.equal(getRecord().rescues.find((x) => x.id === id)?.outcome, 'resolved')
})

test('a lesson that is neither saved nor reachable says so', async (t) => {
  const { open, net } = await browser(t)
  await open()
  net.state = 'off'
  await assert.rejects(loadLesson(busTopic), NotAvailableOffline)
})

test('from the teacher’s passage to the student and back', async (t) => {
  const { open, call } = await browser(t)
  const me = await open()
  const count = getCatalogue().topics.length
  assert.ok(!getCatalogue().topics.some((x) => x.title.en === 'Speed'))
  // The teacher drafts, reviews and approves. Only then does the student get it.
  const { reference, passage } = samples.find((s) => s.key === 'speed')!
  await call('POST', '/echomaps/generate', { reference, passage })
  await refreshCatalogue()
  assert.equal(getCatalogue().topics.length, count)
  await approveSample(call, 'speed')
  await refreshCatalogue()
  const topic = getCatalogue().topics.find((x) => x.title.en === 'Speed')
  assert.ok(topic)
  const lesson = await loadLesson(topic.id)
  learn.open(lesson)
  for (const s of lesson.sections) learn.heard(lesson, s.id)
  if (lesson.activities.length) learn.explored(lesson)
  for (const q of lesson.questions) { learn.answer(q, q.answer, 'check', 'voice'); learn.passed(lesson, q.id) }
  await sync()
  assert.ok(getRecord().lessons[topic.id].completedAt)
  assert.ok(overall(getRecord()) > 0)
  // The student asks, the teacher replies, and the student hears of it.
  const id = crypto.randomUUID()
  const asked = await api.post<{ route: string; status: string }>('/questions', { id, topicId: topic.id, text: 'Why do we divide distance by time?' })
  assert.deepEqual([asked.route, asked.status], ['teacher', 'Open'])
  const answered = await call('POST', `/teacher/questions/${id}/reply`, { text: 'It tells how far you go in each hour.' })
  assert.equal(answered.status, 200, JSON.stringify(answered.body))
  const { items } = await api.get<{ items: { id: string; unread: boolean; replies: { text: string }[] }[] }>('/questions')
  assert.deepEqual([items[0].id, items[0].unread, items[0].replies[0].text], [id, true, 'It tells how far you go in each hour.'])
  // The teacher sees this student's work.
  const { status, body } = await call('GET', `/teacher/students/${me.id}`)
  assert.equal(status, 200)
  assert.match(JSON.stringify(body), /Speed/)
})

test('one student’s work never shows for the next student on the same device', async (t) => {
  const { open, app, call } = await browser(t)
  await open()
  const lesson = await loadLesson(busTopic)
  learn.open(lesson)
  await sync()
  await signOut()
  closeRecord()
  const { body: { pin } } = await call('POST', `/teacher/students/${demoId('ES-02')}/pin`)
  const other = await signIn('ES-02', pin, false)
  await openRecord(other.id)
  await sync()
  assert.equal(getRecord().studentId, other.id)
  assert.deepEqual(getRecord().lessons, {})
  assert.ok(topicById(busTopic) && app)
})
