// The new teacher workflows, from sign-in to recordings. The AI and speech services
// here are stand-ins: no real provider is called.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SECTION_KEYS, type Edit, type VerificationReport } from '../shared/echomap.ts'
import { diffContent } from '../shared/diff.ts'
import { DEFAULT_RULES, suggestStatus } from '../shared/learning.ts'
import { compileLesson, segmentsOf } from '../shared/lesson.ts'
import type { Assignment, LessonAudio, StudentLearning } from '../shared/portal.ts'
import type { AiProvider } from './ai/provider.ts'
import { demoId } from './data/ids.ts'
import { samples } from './data/samples.ts'
import type { SpeechProvider } from './speech.ts'
import { memoryStore } from './storage.ts'
import { ES, addSecondTeacher, latest, map, one, start } from './testing.ts'

const bus = samples.find((s) => s.key === 'bus')!
const heart = samples.find((s) => s.key === 'heart')!
const n = async (db: Parameters<typeof one>[0], from: string, params?: unknown[]) => (await one<{ n: number }>(db, `select count(*)::int as n from ${from}`, params)).n

/** Plays a speech service. */
function fakeSpeech(name = 'fake-voice', broken: (text: string) => boolean = () => false) {
  const spoken: string[] = []
  const provider: SpeechProvider = {
    name,
    async speak(text, language) {
      if (broken(text)) throw new Error('no voice today')
      spoken.push(`${language}:${text}`)
      return { bytes: Buffer.from(`${language}:${text}`), mime: 'audio/mpeg' }
    },
  }
  return { provider, spoken }
}
const fakeAi = (checkFails = () => false): AiProvider => ({
  name: 'fake', model: 'fake-1',
  async generate({ prompt, schema }) {
    if (!prompt.includes('Draft to check')) return schema.parse(bus.content)
    if (checkFails()) throw new Error('nonsense')
    return schema.parse({ findings: [{ section: 'graphs', itemId: 'g1', itemName: 'Journey', kind: 'doubtful', message: 'Check the stop.' }] })
  },
})

test('the whole teacher workflow: draft, check, edit, submit, approve, record, new version', async (t) => {
  const speech = fakeSpeech()
  const store = memoryStore()
  const { app, call, db } = await start(t, { ai: fakeAi(), speech: [speech.provider], store })
  await app.lessons.idle()
  const topics = (await call('GET', '/catalogue')).body.flatMap((c: { topics: { title: string }[] }) => c.topics)
  assert.ok(topics.some((x: { title: string }) => x.title === bus.reference.topic))

  const { jobId } = (await call('POST', '/echomaps/generate', { reference: bus.reference, passage: bus.passage })).body
  await app.jobs!.idle()
  const { mapId } = (await call('GET', `/jobs/${jobId}`)).body
  const url = `/echomaps/${mapId}`
  const drafted = (await call('GET', url)).body
  const [report] = drafted.reports as VerificationReport[]
  assert.deepEqual([report.aiStatus, report.checker, report.current], ['checked', 'fake-1', true])
  assert.equal(report.checks.find((c) => c.key === 'ai')!.result, 'attention')
  assert.equal(report.checks.find((c) => c.key === 'reference')!.result, 'not checked', 'nobody has compared the book')

  const v = latest(drafted)
  v.content.concepts.items[0].text.mr.short = 'नवीन वाक्य.'
  const saved = (await call('PATCH', url, { content: v.content, baseUpdatedAt: v.updatedAt })).body
  assert.equal(saved.reports[0].current, false, 'the report is marked as older than the edit')
  const [edit] = (await call('GET', `${url}/edits`)).body.items as Edit[]
  assert.deepEqual([edit.field, edit.before, edit.after, edit.by, edit.origin], ['text.mr.short', bus.content.concepts.items[0].text.mr.short, 'नवीन वाक्य.', 'Mr. Patil', 'teacher'])

  await call('POST', `${url}/flag`, { flagId: latest(saved).flags.find((f) => f.origin === 'ai')!.id, dismissed: true })
  await call('POST', `${url}/submit`)
  for (const section of SECTION_KEYS) assert.equal((await call('POST', `${url}/review`, { section, verified: true })).status, 200)
  const checked = (await call('POST', `${url}/verify`)).body
  assert.equal(checked.reports[0].current, true)
  const recorded = speech.spoken.length
  const done = await call('POST', `${url}/approve`)
  assert.deepEqual([done.status, done.body.reports[0].current], [200, true], 'approving does not change the content')
  assert.equal((await call('POST', `${url}/approve`)).status, 409)
  assert.equal(await n(db, "approval_logs where map_id = $1 and decision = 'Approved'", [mapId]), 1)
  assert.equal(await n(db, 'practice_questions where map_id = $1', [mapId]), bus.content.learning.questions.length)

  assert.equal((await call('POST', `${url}/verify`)).status, 409, 'an approved version is closed')

  await app.lessons.idle()
  const audio = (await call('GET', `/audio/${mapId}`)).body as LessonAudio
  assert.deepEqual([audio.compilation, audio.readiness, audio.version], ['complete', 'ready', 1])
  assert.deepEqual(audio.languages.map((l) => l.language), ['en', 'mr', 'hi'])
  assert.ok(speech.spoken.includes('mr:नवीन वाक्य.'), 'the approved words are recorded')
  assert.equal(speech.spoken.length - recorded, new Set(speech.spoken.slice(recorded)).size, 'the same words are recorded once')
  const file = audio.segments.find((s) => s.text === 'नवीन वाक्य.')!
  const cookies = { echoshala_session: (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'patil@echoshala.demo', password: 'echoshala-demo', language: 'en' } })).cookies[0].value }
  const sound = await app.inject({ url: `/api/v1/audio/files/${file.id}`, cookies })
  assert.deepEqual([sound.headers['content-type'], sound.body], ['audio/mpeg', 'mr:नवीन वाक्य.'])
  assert.equal((await app.inject({ url: `/api/v1/audio/files/${file.id}` })).statusCode, 401)

  const before = speech.spoken.length
  await Promise.all([1, 2].map(() => call('POST', `/audio/${mapId}/generate`)))
  await app.lessons.idle()
  assert.equal(speech.spoken.length, before, 'asking again makes nothing twice')
  assert.equal((await call('GET', '/teacher/dashboard')).body.approved[0].id, mapId)

  const approved = latest((await call('GET', url)).body)
  approved.content.graphs.items[0].title = 'A better title'
  const second = (await call('PATCH', url, { content: approved.content, baseUpdatedAt: approved.updatedAt })).body
  assert.deepEqual(second.map.versions.map((x: { status: string }) => x.status), ['Approved', 'Pending'])
  assert.deepEqual(diffContent(second.map.versions[0].content, second.map.versions[1].content).map((c) => [c.section, c.field, c.after]), [['graphs', 'title', 'A better title']])
  assert.equal((await call('GET', `/audio/${mapId}`)).body.version, 1, 'the recordings stay with the approved version')
})

test('a failed recording is kept as failed, keeps the approval, and can be tried again', async (t) => {
  let down = true
  let asked = 0
  const first = fakeSpeech('first', () => { asked++; return down })
  const { app, call, db } = await start(t, { speech: [first.provider] })
  await app.lessons.idle()
  const status = async () => (await call('GET', `/audio/${map.bus}`)).body as LessonAudio
  const failed = await status()
  assert.deepEqual([failed.compilation, failed.readiness], ['failed', 'text only'])
  assert.ok(failed.segments.length > 10 && failed.segments.every((s) => s.status === 'failed'))
  assert.equal(latest((await call('GET', `/echomaps/${map.bus}`)).body).status, 'Approved')
  assert.ok(asked < 20, 'a service that is down is not asked for every sentence')
  down = false
  assert.equal((await call('POST', `/audio/${map.bus}/generate`)).body.readiness, 'preparing')
  await app.lessons.idle()
  assert.deepEqual([(await status()).compilation, (await status()).readiness], ['complete', 'ready'])
  assert.equal(await n(db, 'audio_assets where map_id = $1', [map.bus]), failed.segments.length, 'no duplicate records')
  await assert.rejects(db.query("insert into audio_assets (map_id, version, lesson_language, segment, position, spoken_language, voice) select map_id, version, lesson_language, segment, position, spoken_language, voice from audio_assets limit 1"), /duplicate key/)
})

test('the backup voice takes over, and without any voice recordings are marked unavailable', async (t) => {
  const backup = fakeSpeech('backup')
  const one_ = await start(t, { speech: [fakeSpeech('first', () => true).provider, backup.provider] })
  await one_.app.lessons.idle()
  assert.equal((await one_.call('GET', `/audio/${map.bus}`)).body.readiness, 'ready')
  assert.deepEqual(await one_.db.query('select distinct provider from audio_assets'), [{ provider: 'backup' }])

  const none = await start(t)
  await none.app.lessons.idle()
  const audio = (await none.call('GET', `/audio/${map.bus}`)).body as LessonAudio
  assert.deepEqual([audio.compilation, audio.readiness, audio.provider], ['complete', 'text only', null])
  assert.ok(audio.segments.every((s) => s.status === 'unavailable' && s.error))
  assert.equal((await none.call('POST', `/audio/${map.bus}/generate`)).status, 503)
  assert.equal((await none.call('GET', `/audio/${map.heart}`)).status, 404, 'not approved')
})

test('lesson work interrupted by a restart is picked up again', async (t) => {
  const { app, call, db } = await start(t, { speech: [fakeSpeech().provider] })
  await app.lessons.idle()
  await db.query("update lesson_compilations set status = 'running', started_at = now() - interval '20 minutes'")
  await db.query("update audio_assets set status = 'pending', path = null where segment like 'graph%'")
  app.lessons.wake()
  await app.lessons.idle()
  assert.equal((await call('GET', `/audio/${map.bus}`)).body.readiness, 'ready')
})

test('the script is cut to what a speech service accepts, and loses no words', () => {
  const steps = compileLesson(heart.content, heart.reference, 'mr')
  assert.equal(steps[0].title, 'Structure of the heart')
  assert.ok(steps.some((s) => s.spoken === 'mr') && steps.some((s) => s.spoken === 'en'))
  const long = { key: 'x', spoken: 'hi' as const, title: '', lines: [{ key: 'short', text: 'यह एक वाक्य है। '.repeat(300).trim() }] }
  const parts = segmentsOf([long])
  assert.ok(parts.length > 1 && parts.every((p) => p.text.length <= 2000))
  assert.equal(parts.map((p) => p.text).join(' '), long.lines[0].text)
  assert.equal(new Set(parts.map((p) => p.segment)).size, parts.length)
})

test('checking again keeps decisions; if the AI check fails, the report says so and the draft stays', async (t) => {
  let fails = false
  const { call } = await start(t, { ai: fakeAi(() => fails) })
  const url = `/echomaps/${map.pressure}`
  const checked = (await call('POST', `${url}/verify`)).body
  const flag = latest(checked).flags.find((f) => f.origin === 'ai')!
  await call('POST', `${url}/flag`, { flagId: flag.id, dismissed: true })
  assert.ok(latest((await call('POST', `${url}/verify`)).body).flags.find((f) => f.id === flag.id)!.dismissed, 'the same finding stays dismissed')
  fails = true
  const failed = (await call('POST', `${url}/verify`)).body
  assert.deepEqual([failed.reports[0].aiStatus, failed.reports.length], ['failed', 4])
  assert.equal(failed.reports[0].checks.find((c: { key: string }) => c.key === 'ai').result, 'not checked')
  assert.equal((await call('POST', `/echomaps/${map.bus}/verify`)).status, 409, 'an approved version is closed')
})

test('decisions are recorded with their reasons, and cannot be rewritten', async (t) => {
  const { call, db } = await start(t)
  const url = `/echomaps/${map.heart}`
  await call('POST', `${url}/request-revision`, { sections: [{ section: 'graphs', comment: 'Add units' }], reason: 'Units are missing' })
  const { decisions } = (await call('POST', `${url}/reject`, { reason: 'Wrong chapter' })).body
  assert.deepEqual(decisions.map((d: { decision: string; reason: string; by: string }) => [d.decision, d.reason, d.by]), [['Rejected', 'Wrong chapter', 'Mr. Patil'], ['Changes requested', 'Units are missing', 'Mr. Patil']])
  assert.deepEqual(decisions[1].sections, [{ section: 'graphs', comment: 'Add units' }])
  for (const table of ['approval_logs', 'verification_reports']) await assert.rejects(db.query(`delete from ${table}`), /cannot be changed/)
  await assert.rejects(db.query("insert into approval_logs (map_id, version, decision, by_name) values ($1, 1, 'Approved', 'x')", [map.bus]), /approved_once/)
})

test('an EchoMap can be started by hand, and broken content is refused', async (t) => {
  const { call } = await start(t)
  const made = await call('POST', '/echomaps', { reference: heart.reference, passage: heart.passage })
  assert.equal(made.status, 201)
  const v = latest((await call('GET', `/echomaps/${made.body.id}`)).body)
  assert.deepEqual([v.generator.mode, v.status, v.content.concepts.items], ['manual', 'Pending', []])
  assert.equal((await call('PATCH', `/echomaps/${made.body.id}`, { content: { ...v.content, concepts: { items: [{ id: 'c1' }] } }, baseUpdatedAt: v.updatedAt })).status, 400)
})

test('learning status follows the rules, and a teacher can override it with a reason', async (t) => {
  const marks = (s: string) => [...s].map((c) => c === '+')
  assert.deepEqual(['++', '--+-', '+-+-', '+++++', '++++'].map((s) => suggestStatus(marks(s), null, DEFAULT_RULES).suggested), [null, 'Needs basics', 'On track', 'Ready for challenge', 'On track'])
  assert.equal(suggestStatus(marks('+++++'), 'Speed', DEFAULT_RULES).suggested, 'Needs basics')
  assert.equal(suggestStatus(marks('+-+-'), null, { ...DEFAULT_RULES, basicsBelow: 60 }).suggested, 'Needs basics', 'the rules can be changed')

  const { call, db, identity, as } = await start(t)
  const url = `/teacher/students/${ES(1)}`
  const learning = (await call('GET', `${url}/progress`)).body as StudentLearning
  const velocity = learning.topics.find((x) => x.topic === 'Velocity')!
  assert.deepEqual([velocity.state, velocity.status, velocity.reason.rule, velocity.reason.gap], ['ongoing', 'Needs basics', 'gap', 'Distance and displacement'])
  assert.deepEqual(velocity.mastery, [{ concept: 'Velocity', score: 25, answers: 4 }])
  assert.deepEqual(learning.mistakes.map((m) => [m.mistake, m.times]), [['Uses speed and velocity as the same thing', 3]])
  assert.equal(learning.gaps.length, 1)
  assert.deepEqual((await call('GET', url)).body.student.needsBasics, ['Velocity'])

  const decide = (status: string, reason = '') => call('POST', `${url}/status`, { topicId: velocity.topicId, status, reason })
  assert.equal((await decide('On track')).status, 400)
  const after = (await decide('On track', 'Answered well in class')).body as StudentLearning
  const now = after.topics.find((x) => x.topic === 'Velocity')!
  assert.deepEqual([now.suggested, now.status, now.decision!.by, now.decision!.reason], ['Needs basics', 'On track', 'Mr. Patil', 'Answered well in class'])
  assert.deepEqual((await call('GET', url)).body.student.needsBasics, [])
  assert.equal((await decide('Needs basics')).status, 200, 'agreeing needs no reason')
  assert.equal(await n(db, 'learning_status_decisions'), 2, 'both decisions are kept')
  const other = await as((await addSecondTeacher(db, identity)).email)
  assert.equal((await other('GET', `${url}/progress`)).status, 404)
  assert.equal((await other('POST', `${url}/status`, { topicId: velocity.topicId, status: 'On track', reason: 'x' })).status, 404)
})

test('assignments: set, change, follow and close work, for the teacher’s own students only', async (t) => {
  const { call, db, identity, as } = await start(t)
  const input = { title: 'Speed at home', instructions: 'Time a walk to school.', topicId: demoId('motion-3'), prerequisiteTopicId: demoId('motion-2'), dueOn: '2027-01-10', studentIds: [ES(1), ES(2)] }
  const made = await call('POST', '/teacher/assignments', input)
  assert.equal(made.status, 201)
  const work = made.body as Assignment
  assert.deepEqual([work.topic, work.prerequisite, work.dueOn, work.students.map((s) => s.submittedAt)], ['Speed', 'Distance and displacement', '2027-01-10', [null, null]])
  assert.equal((await call('POST', '/teacher/assignments', { ...input, studentIds: [] })).status, 400)
  assert.equal((await call('POST', '/teacher/assignments', { ...input, prerequisiteTopicId: input.topicId })).status, 400)
  assert.equal((await call('POST', '/teacher/assignments', { ...input, topicId: demoId('made-up') })).status, 404)

  const url = `/teacher/assignments/${work.id}`
  await db.query("insert into assignment_submissions (assignment_id, student_id, body, submitted_at) values ($1, $2, 'Ten minutes', now())", [work.id, ES(1)])
  assert.deepEqual((await call('GET', `${url}/submissions`)).body.map((s: { alias: string; body: string }) => [s.alias, s.body]), [['Asha Patil', 'Ten minutes']])
  assert.equal((await call('PATCH', url, { studentIds: [ES(2)] })).status, 409, 'handed-in work is not lost')
  const changed = (await call('PATCH', url, { title: 'Speed', studentIds: [ES(1), ES(3)] })).body as Assignment
  assert.deepEqual([changed.title, changed.instructions, changed.students.map((s) => s.id).sort()], ['Speed', input.instructions, [ES(1), ES(3)].sort()])
  assert.equal((await call('PATCH', url, { status: 'Closed' })).body.status, 'Closed')
  assert.equal((await call('GET', `/teacher/assignments?student=${ES(3)}`)).body.length, 2)

  const other = await as((await addSecondTeacher(db, identity)).email)
  assert.deepEqual((await other('GET', '/teacher/assignments')).body, [])
  for (const path of [url, `${url}/submissions`]) assert.equal((await other('GET', path)).status, 404)
  assert.equal((await other('PATCH', url, { title: 'Mine' })).status, 404)
  assert.equal((await other('POST', '/teacher/assignments', input)).status, 404, 'not their students')
  await db.query("insert into assignment_submissions (assignment_id, student_id, kind, audio_path, submitted_at) values ($1, $2, 'voice', 'later/file.mp3', now())", [work.id, ES(3)])
})

test('questions: search, filter, several replies, resolve, and the student’s server can read the replies', async (t) => {
  const key = 'a-long-key-used-only-in-this-test-1234'
  const { app, call } = await start(t, { studentAppKey: key })
  const find = async (query: string) => (await call('GET', `/teacher/questions?${query}`)).body
  const all = await find('')
  assert.deepEqual([all.total, all.counts], [4, { Open: 3, Answered: 1, Resolved: 0 }])
  assert.equal((await find('q=HAND')).total, 1)
  assert.equal((await find(`topic=${encodeURIComponent('Distance-time graph of a bus')}&status=Open`)).total, 1)
  assert.equal((await find('q=%25')).total, 0)

  const url = `/teacher/questions/${demoId('sq1')}`
  assert.equal((await call('POST', `${url}/resolve`)).status, 409, 'a reply comes first')
  await call('POST', `${url}/reply`, { text: 'Yes.' })
  const twice = (await call('POST', `${url}/reply`, { text: 'It goes down to zero.' })).body
  assert.deepEqual([twice.status, twice.replies.map((r: { text: string }) => r.text)], ['Answered', ['Yes.', 'It goes down to zero.']])
  assert.equal((await call('POST', `${url}/resolve`)).body.status, 'Resolved')

  const student = (path: string, token = key) => app.inject({ url: `/api/v1/student-app${path}`, headers: { authorization: `Bearer ${token}` } })
  assert.equal((await student('/students/ES-01/answers', 'wrong')).statusCode, 401)
  assert.equal((await student('/students/ES-01/answers')).json()[0].replies.length, 2)
  assert.deepEqual((await student('/students/ES-04/answers')).json(), [], 'an open question has no answer yet')
  assert.deepEqual((await student('/lessons')).json().map((m: { id: string }) => m.id).sort(), [map.bus, map.pump].sort())
  assert.equal((await (await start(t)).app.inject({ url: '/api/v1/student-app/lessons', headers: { authorization: `Bearer ${key}` } })).statusCode, 404, 'off without a key')
})

test('requests are limited, unknown ids are not found, and the API describes itself', async (t) => {
  const { app, call } = await start(t, { requestsPerMinute: 5 })
  assert.equal((await call('GET', '/echomaps/nothing')).status, 404)
  const statuses = []
  for (let i = 0; i < 6; i++) statuses.push((await app.inject({ url: '/api/v1/health' })).statusCode)
  assert.equal(statuses.at(-1), 429)
  const { paths } = (await (await start(t)).app.inject({ url: '/api/v1/docs/json' })).json() as { paths: Record<string, object> }
  for (const path of ['/auth/login', '/auth/logout', '/auth/me', '/teacher/dashboard', '/teacher/activity', '/echomaps', '/echomaps/{id}', '/echomaps/generate', '/echomaps/{id}/verify', '/echomaps/{id}/approve', '/echomaps/{id}/reject', '/echomaps/{id}/request-revision', '/echomaps/{id}/versions',
    '/teacher/students', '/teacher/students/{id}', '/teacher/students/{id}/progress', '/teacher/assignments', '/teacher/assignments/{id}', '/teacher/assignments/{id}/submissions', '/teacher/questions', '/teacher/questions/{id}', '/teacher/questions/{id}/reply', '/teacher/questions/{id}/resolve', '/audio/{echomapId}', '/audio/{echomapId}/generate']) assert.ok(paths[`/api/v1${path}`], path)
})
