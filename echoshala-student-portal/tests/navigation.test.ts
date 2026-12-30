// Moving without sight: what counts as exploring, a tap, a double tap and scrolling, and what Pause means after an interruption.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mock, test } from 'node:test'
import { AudioManager, type Chunk } from '../src/audio/manager.ts'
import { pronounce } from '../src/audio/pronounce.ts'
import { voiced } from '../src/audio/sentences.ts'
import { DEMO, demoSteps } from '../src/content/accessDemo.ts'
import { asksToSignIn, digitsIn, fieldNamed } from '../src/voice/digits.ts'
import { TIMING, createGestures, stepIn } from '../src/voice/gestures.ts'

function hand() {
  mock.timers.enable({ apis: ['setTimeout'] })
  const log: string[] = []
  const g = createGestures({ explore: (x, y) => log.push(`explore ${x},${y}`), tap: (x, y) => log.push(`tap ${x},${y}`), select: (x, y) => log.push(`select ${x},${y}`), scroll: (dy) => log.push(`scroll ${dy}`), lift: () => log.push('lift') })
  return { g, log, wait: (ms: number) => mock.timers.tick(ms), end: () => mock.timers.reset() }
}
const quick = 60

test('a resting or moving finger explores, and never selects', () => {
  const { g, log, wait, end } = hand()
  g.down(1, 5, 5); wait(TIMING.rest); g.move(1, 7, 5); g.up(1); wait(1000)
  assert.deepEqual(log.splice(0), ['explore 5,5', 'explore 7,5', 'lift'])
  g.down(1, 5, 5); g.move(1, 9, 5); assert.deepEqual(log, [], 'a small movement is not exploring yet')
  g.move(1, 30, 5); g.up(1); wait(1000)
  assert.deepEqual(log, ['explore 30,5', 'lift'])
  end()
})
test('two quick taps select once, and one tap only names', () => {
  const { g, log, wait, end } = hand()
  g.down(1, 5, 5); wait(quick); g.up(1); wait(100); g.down(2, 90, 90); wait(quick); g.up(2); wait(1000)
  assert.deepEqual(log.splice(0), ['select 5,5'])
  g.down(1, 5, 5); wait(quick); g.up(1); wait(TIMING.between)
  assert.deepEqual(log.splice(0), ['tap 5,5'])
  // Three taps are one double tap and one tap, never two selections.
  for (const id of [1, 2, 3]) { g.down(id, 5, 5); wait(quick); g.up(id); wait(100) }
  wait(1000)
  assert.deepEqual(log, ['select 5,5', 'tap 5,5'])
  end()
})
test('two fingers scroll until both are lifted, and a tap before them does not select', () => {
  const { g, log, wait, end } = hand()
  g.down(1, 5, 50); wait(quick); g.up(1); wait(50)
  g.down(1, 5, 50); g.down(2, 50, 50); assert.ok(g.scrolling())
  g.move(1, 5, 40); g.move(2, 50, 40); g.up(1); g.move(2, 50, 0); wait(1000); g.up(2); wait(1000)
  assert.deepEqual(log, ['scroll 5', 'scroll 5'])
  assert.equal(g.scrolling(), false)
  end()
})
test('a cancelled touch leaves nothing behind', () => {
  const { g, log, wait, end } = hand()
  g.down(1, 5, 5); g.cancel(); g.up(1); wait(1000)
  assert.deepEqual(log, [])
  end()
})
test('steps stop at both ends of a page and go round the bottom buttons', () => {
  assert.deepEqual([stepIn(3, 0, 1), stepIn(3, 2, 1), stepIn(3, 0, -1)], [{ at: 1, end: null }, { at: 2, end: 'last' }, { at: 0, end: 'first' }])
  assert.deepEqual([stepIn(5, 4, 1, true).at, stepIn(5, 0, -1, true).at, stepIn(5, -1, 1, true).at], [0, 4, 0])
})
test('a lesson interrupted by a name can go on while the name is still spoken', () => {
  const played: string[] = []
  const m = new AudioManager({ play: (c) => { if ('text' in c) played.push(c.text); return () => {} } }, () => ({ guidance: true, reader: false, guidanceRate: 1, lessonRate: 1 }), () => {})
  const words = (text: string): Chunk[] => [{ text, lang: 'en' }]
  assert.equal(m.lesson(), false)
  m.play({ channel: 'lesson', chunks: words('lesson') })
  assert.equal(m.held(), false)
  m.interject(words('Stop'))
  assert.ok(m.held() && m.lesson())
  const before = m.asked()
  m.resume()
  assert.deepEqual(played, ['lesson', 'Stop', 'lesson'])
  assert.ok(m.asked() > before && !m.held())
})
test('every step of the demo has its words and a recording in each language', () => {
  for (const [step, text] of Object.entries(DEMO)) for (const l of ['en', 'mr', 'hi'] as const) {
    assert.ok(text[l])
    assert.ok(existsSync(new URL(`../src/assets/demo/${step}-${l}.m4a`, import.meta.url)), `${step}-${l}`)
  }
  assert.ok(!demoSteps(true, true).includes('touchMode') && demoSteps(true, false).includes('touchMode'))
  assert.ok(demoSteps(false, true).every((s) => !s.startsWith('touch')))
})
test('voices are given the name as it sounds, with its endings', () => {
  assert.equal(pronounce('How to use EchoShala. EchoShala’s voice.'), 'How to use Echo shah-lah. Echo shah-lah’s voice.')
  assert.equal(pronounce('इकोशालामध्ये स्वागत आहे.'), 'एको शालामध्ये स्वागत आहे.')
})
test('Hindi and Marathi words are never given to an English voice', () => {
  assert.deepEqual(voiced('2 हिन्दी, button.', 'en'), [{ text: '2', lang: 'en' }, { text: 'हिन्दी,', lang: 'hi' }, { text: 'button.', lang: 'en' }])
  assert.deepEqual(voiced('इकोशाला कसे वापरायचे.', 'en', 'mr'), [{ text: 'इकोशाला कसे वापरायचे.', lang: 'mr' }])
  assert.deepEqual(voiced('इकोशाला कैसे चलाएँ.', 'mr', 'hi'), [{ text: 'इकोशाला कैसे चलाएँ.', lang: 'hi' }])
  assert.deepEqual(voiced('3 English, बटण.', 'mr', 'en'), [{ text: '3 English, बटण.', lang: 'mr' }])
  assert.deepEqual([voiced('Speed.', 'mr'), voiced('Speed म्हणजे वेग.', 'mr'), voiced('Next part.', 'en')], [[{ text: 'Speed.', lang: 'en' }], [{ text: 'Speed म्हणजे वेग.', lang: 'mr' }], [{ text: 'Next part.', lang: 'en' }]])
})
test('a spoken student ID or PIN becomes digits in all three languages', () => {
  for (const said of ['1234', '1 2 3 4', 'one two three four', 'one to three for', 'twelve thirty four', 'my PIN is 1234.', '१२३४', 'एक दोन तीन चार', 'एक दो तीन चार', 'पिन एक दो 3 4']) assert.equal(digitsIn(said), '1234', said)
  assert.deepEqual(['ES zero one', 'E S 0 1', 'double five six oh', 'पाच सहा नऊ आठ', 'पाँच छह नौ आठ', 'twenty five'].map(digitsIn), ['01', '01', '5560', '5698', '5698', '25'])
  assert.deepEqual(['go back', 'help', 'for me too', 'मदत'].map(digitsIn), ['', '', '', ''])
  assert.deepEqual(['student ID 01', 'my pin is 1234', 'पिन 1234', 'विद्यार्थी क्रमांक 01', '1234'].map(fieldNamed), ['id', 'pin', 'pin', 'id', null])
  assert.ok(['sign in', 'Log in', 'साइन इन', 'साईन इन करा'].every(asksToSignIn) && !asksToSignIn('science'))
})
