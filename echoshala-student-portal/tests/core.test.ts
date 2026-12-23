import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AudioManager, type Chunk, type Engine, type Preferences } from '../src/audio/manager.ts'
import { sentences } from '../src/audio/sentences.ts'
import { balance, countFormula } from '../src/learning/chemistry.ts'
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

test('spoken commands work in three languages', () => {
  const cases: [string, string | null][] = [
    ['Open Science.', 'science'], ['open mathematics', 'maths'], ['Continue my last lesson', 'continue'], ['Next topic', 'next'], ['Go back', 'back'], ['Explain this', 'explain'], ['Repeat', 'repeat'],
    ['Describe the complete diagram', 'whole'], ['Read my progress', 'progress'], ['Open Concept Rescue', 'rescue'], ['Open Offline Lessons', 'offline'], ['Go to dashboard', 'home'], ['Start diagram', 'start'], ['Next component', 'next'], ['Exit diagram', 'exit'],
    ['विज्ञान उघडा', 'science'], ['पुन्हा सांग', 'repeat'], ['मागे जा', 'back'], ['माझी प्रगती वाच', 'progress'], ['गणित खोलो', 'maths'], ['आगे', 'next'], ['दोन', 'two'], ['२', 'two'], ['option three', 'three'], ['banana', null],
  ]
  for (const [spoken, expected] of cases) assert.equal(parseCommand(spoken), expected, spoken)
})
