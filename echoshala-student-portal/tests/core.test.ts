import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AudioManager, type Chunk, type Engine, type Preferences } from '../src/audio/manager.ts'
import { sentences } from '../src/audio/sentences.ts'
import { approvedVersion, topics, visibleTopics } from '../src/content/catalogue.ts'
import { concepts } from '../src/content/concepts.ts'
import { lessons } from '../src/content/lessons.ts'
import { sampleRecord } from '../src/content/students.ts'
import { LANGUAGES } from '../src/content/types.ts'
import { balance, countFormula } from '../src/learning/chemistry.ts'
import { formatUse, gaps, isGap, missingFor, recommend, strengths } from '../src/learning/insights.ts'
import { emptyRecord, percent, type Attempt } from '../src/learning/model.ts'
import { speakMath } from '../src/learning/spokenMath.ts'
import { parseCommand } from '../src/voice/commands.ts'

function setup(preferences: Partial<Preferences> = {}) {
  const log: string[] = []
  const announced: string[] = []
  let active = 0
  let most = 0
  let finish: (() => void) | null = null
  const engine: Engine = {
    play(chunk: Chunk, _rate, done) {
      active++; most = Math.max(most, active)
      log.push('text' in chunk ? chunk.text : 'tone')
      let open = true
      const close = () => { if (open) { open = false; active-- } }
      finish = () => { close(); done('ended') }
      return close
    },
  }
  const manager = new AudioManager(engine, () => ({ guidance: true, reader: false, guidanceRate: 1, lessonRate: 1, ...preferences }), (t) => announced.push(t))
  return { manager, log, announced, end: () => finish!(), most: () => most }
}
const words = (...texts: string[]): Chunk[] => texts.map((text) => ({ text, lang: 'en' }))

test('only one sound plays at a time, and help never interrupts a lesson', () => {
  const s = setup()
  s.manager.play({ channel: 'lesson', chunks: words('one', 'two') })
  s.manager.play({ channel: 'guidance', chunks: words('help') })
  assert.deepEqual(s.log, ['one'])
  s.manager.play({ channel: 'explain', chunks: [{ hz: [200, 400], ms: 100 }] })
  assert.deepEqual(s.log, ['one', 'tone'])
  assert.equal(s.most(), 1)
})
test('pause and resume restart the same sentence, and stop always wins', () => {
  const s = setup()
  s.manager.play({ channel: 'lesson', chunks: words('one', 'two', 'three') })
  s.end(); s.manager.pause()
  assert.equal(s.manager.getState().status, 'paused')
  s.manager.resume()
  assert.deepEqual(s.log, ['one', 'two', 'two'])
  s.manager.stop()
  assert.equal(s.manager.getState().status, 'idle')
})
test('touching a control sets the lesson aside, and resume brings it back', () => {
  const s = setup()
  s.manager.play({ channel: 'lesson', key: 'l', chunks: words('one', 'two') })
  s.manager.interject(words('Next, button'))
  s.manager.interject(words('Back, button'))
  s.end()
  assert.deepEqual([s.manager.getState().status, s.manager.getState().key], ['paused', 'l'])
  s.manager.resume()
  assert.equal(s.log.at(-1), 'one')
  assert.equal(s.most(), 1)
})
test('with a screen reader, help is announced and not also spoken', () => {
  const s = setup({ reader: true })
  s.manager.play({ channel: 'guidance', chunks: words('Dashboard') })
  s.manager.play({ channel: 'feedback', chunks: words('Correct') })
  assert.deepEqual([s.log, s.announced], [[], ['Dashboard', 'Correct']])
  s.manager.play({ channel: 'lesson', chunks: words('one') })
  assert.deepEqual(s.log, ['one'])
})
test('listening silences speech, and turned-off guidance stays quiet', () => {
  const s = setup()
  s.manager.play({ channel: 'lesson', chunks: words('one') })
  s.manager.setListening(true)
  s.manager.play({ channel: 'guidance', chunks: words('help') })
  assert.deepEqual([s.log, s.manager.getState().status], [['one'], 'listening'])
  const quiet = setup({ guidance: false })
  quiet.manager.play({ channel: 'guidance', chunks: words('help') })
  assert.deepEqual(quiet.log, [])
  quiet.manager.repeat()
  assert.deepEqual(quiet.log, ['help'])
})
test('sentences split without breaking decimals', () => {
  assert.deepEqual(sentences('It is 2.5 metres. Next one! पाणी है। ठीक'), ['It is 2.5 metres.', 'Next one!', 'पाणी है।', 'ठीक'])
})

test('students see only approved lessons, at the last approved version', () => {
  assert(!topics.some((t) => t.id === 'floating'))
  assert.equal(approvedVersion(topics.find((t) => t.id === 'bus')!)!.version, 1)
  assert.equal(visibleTopics([{ ...topics[0], versions: [{ version: 1, status: 'Rejected', updatedAt: '' }] }]).length, 0)
})
test('every lesson and idea is complete in three languages', () => {
  const check = (value: unknown, path: string): void => {
    if (!value || typeof value !== 'object') return
    if ('en' in value) { for (const l of LANGUAGES) assert((value as Record<string, string>)[l]?.trim(), `${path}.${l}`); return }
    for (const [k, v] of Object.entries(value)) check(v, `${path}.${k}`)
  }
  check(lessons, 'lessons'); check(concepts, 'concepts')
  const ids = new Set(concepts.map((c) => c.id))
  for (const c of concepts) for (const n of c.needs) assert(concepts.find((x) => x.id === n)?.rescue, `${c.id} needs ${n}`)
  for (const q of [...lessons.flatMap((l) => l.questions), ...concepts.flatMap((c) => c.rescue?.practice ?? [])]) { assert(ids.has(q.conceptId), q.id); assert(q.options[q.answer], q.id) }
})
test('lesson facts agree with their data', () => {
  const well = lessons.find((l) => l.id === 'well')!.activity
  assert(well.kind === 'table' && well.rows.find((r) => r.name.en === 'May')!.value === 11)
  const rust = lessons.find((l) => l.id === 'rusting')!.activity
  assert(rust.kind === 'chemical' && balance(rust.left, rust.right, rust.coefficients).balanced)
})
test('atoms are counted exactly', () => {
  assert.deepEqual(countFormula('Ca(OH)2'), { Ca: 1, O: 2, H: 2 })
  assert.equal(balance(['Fe', 'O2'], ['Fe2O3'], [4, 3, 3]).balanced, false)
  assert.deepEqual(balance(['H2', 'O2'], ['H2O'], [2, 1, 2]).rows, [{ element: 'H', left: 4, right: 4 }, { element: 'O', left: 2, right: 2 }])
  assert.throws(() => countFormula('fe2'))
})
test('equations are read by rule', () => {
  assert.equal(speakMath('a^2 + b^2 = c^2', 'en'), 'a squared plus b squared equals c squared')
  assert.equal(speakMath('3 × 10^8 m/s', 'en'), '3 times 10 to the power 8 metres per second')
  assert.equal(speakMath('sqrt(49) = 7', 'en'), 'the square root of open bracket 49 close bracket equals 7')
  assert.equal(speakMath('1/2 + 3/4', 'en'), 'one half plus three quarters')
  assert.equal(speakMath('v = d / t', 'mr'), 'v बरोबर d भागिले t')
})

const at = (correct: boolean): Attempt => ({ at: '', questionId: 'q', conceptId: 'velocity', lessonId: 'bus', correct, context: 'check' })
test('gaps and strengths come only from answers', () => {
  assert.deepEqual([isGap([]), isGap([at(false)]), isGap([at(false), at(true)]), isGap([at(false), at(false), at(true)]), isGap([at(false), at(false), at(true), at(true)])], [false, true, false, true, false])
  const asha = sampleRecord('ES-01')!
  assert.deepEqual(gaps(asha).map((g) => g.concept.id), ['velocity'])
  assert.deepEqual(strengths(asha).map((g) => g.concept.id), ['pump-parts'])
  assert.deepEqual(missingFor('velocity', asha).map((c) => c.id), ['speed'])
  assert.deepEqual(recommend(asha).map((r) => r.kind), ['rescue', 'continue', 'next'])
  assert.match(recommend(asha)[0].reason.en, /2 of 2/)
  const fresh = emptyRecord('x')
  assert.deepEqual([gaps(fresh), strengths(fresh), formatUse(fresh).most], [[], [], null])
  assert.equal(percent(asha.lessons.bus), 33)
})
test('several earlier ideas can be missing at once', () => {
  assert.deepEqual(missingFor('pressure', emptyRecord('x')).map((c) => c.id), ['force', 'area'])
})
test('spoken commands work in three languages', () => {
  const cases: [string, string | null][] = [
    ['Open Science.', 'science'], ['open mathematics', 'maths'], ['Continue my last lesson', 'continue'], ['Next topic', 'next'], ['Go back', 'back'], ['Explain this', 'explain'], ['Repeat', 'repeat'],
    ['Describe the complete diagram', 'whole'], ['Read my progress', 'progress'], ['Open Concept Rescue', 'rescue'], ['Open Offline Lessons', 'offline'], ['Go to dashboard', 'home'], ['Start diagram', 'start'], ['Next component', 'next'], ['Exit diagram', 'exit'],
    ['विज्ञान उघडा', 'science'], ['पुन्हा सांग', 'repeat'], ['मागे जा', 'back'], ['माझी प्रगती वाच', 'progress'], ['गणित खोलो', 'maths'], ['आगे', 'next'], ['दोन', 'two'], ['२', 'two'], ['option three', 'three'], ['banana', null],
  ]
  for (const [spoken, expected] of cases) assert.equal(parseCommand(spoken), expected, spoken)
})
