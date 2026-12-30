// Exploring the heart: keys, a finger, the journey, the sounds, the questions, and the files made from the data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FLOW, HEART, HEART_QUESTIONS, JOURNEY, WALL, partById, relationsOf } from '../../echoshala-teacher-portal/shared/heart.ts'
import { PLACE, PLACES, tactileHeart, tactileKey } from '../../echoshala-teacher-portal/shared/heartTactile.ts'
import { files, sections } from '../scripts/heart-files.ts'
import { AudioManager, type Chunk, type Engine, type Job } from '../src/audio/manager.ts'
import { SETTLE, SIDES, VIEWS, crossing, knocks, partsOn, pointAt, settle, step, trace, unsettled, wayTo, type Arrow, type Point } from '../src/explore/heart/logic.ts'
import { heartQuestions, partsAsked } from '../src/explore/heart/questions.ts'

const reached = (keys: Arrow[], from = 'right-atrium') => {
  const seen = new Set([from])
  for (const id of seen) for (const k of keys) seen.add(step(id, k).id)
  return seen
}

test('the keyboard reaches every part from any part, and the sides list every part once', () => {
  for (const p of HEART) assert.equal(reached(['ArrowDown', 'ArrowUp'], p.id).size, HEART.length)
  assert.deepEqual(SIDES.flatMap(partsOn).map((p) => p.id).sort(), HEART.map((p) => p.id).sort())
  for (const p of HEART) for (const { to } of relationsOf(p.id)) assert.ok(partById(to))
})
test('the right arrow goes all the way round with the blood, and says when it passes the lungs or the body', () => {
  const path = ['right-atrium']
  const through: (string | null)[] = []
  do { const s = step(path.at(-1)!, 'ArrowRight'); path.push(s.id); through.push(s.through) } while (!(path.at(-1) === 'right-atrium') && path.length < 40)
  assert.equal(path.length, 14)
  assert.deepEqual(through.filter(Boolean), ['lungs', 'body'])
  for (const p of HEART.filter((x) => x.kind === 'wall' || x.kind === 'septum')) assert.equal(partById(step(p.id, 'ArrowRight').id)!.kind, 'chamber')
})
test('the journey follows the flow of blood in one unbroken line, except at the lungs', () => {
  JOURNEY.slice(1).forEach((s, i) => {
    assert.ok(FLOW.some(([a, b]) => a === JOURNEY[i].id && b === s.id), `${JOURNEY[i].id} to ${s.id}`)
    const before = JOURNEY[i].line.at(-1)
    if (before && s.line.length) assert.deepEqual(s.line[0], before, s.id)
  })
  assert.deepEqual(JOURNEY.filter((s) => !s.line.length).map((s) => s.id), ['body', 'lungs', 'body'])
})
test('a finger must move into a part or rest there before the part changes', () => {
  let s = settle(unsettled(), 'a', [0, 0], 0, true)
  assert.equal(s.on, 'a')
  // Trembling on a border changes nothing.
  for (let i = 1; i < 10; i++) { s = settle(s, i % 2 ? 'b' : 'a', [i % 2, 0], i * 10); assert.equal(s.on, 'a') }
  s = settle(s, 'b', [2, 0], 200)
  assert.equal(settle(s, 'b', [2 + SETTLE.px, 0], 201).on, 'b')
  assert.equal(settle(s, 'b', [2, 0], 200 + SETTLE.ms).on, 'b')
})
test('the thick wall knocks three times, and the thin wall once', () => {
  const crossWall = (thick: number) => { let n = 1; for (let i = 1; i < thick; i++) n += knocks(i - 1, i); return n }
  assert.deepEqual([crossWall(WALL.leftVentricle), crossWall(WALL.rightVentricle)], [3, 1])
})
test('a crossing names only the vessel that passes behind', () => {
  assert.deepEqual(crossing(['superior-vena-cava', 'right-pulmonary-artery']), ['right-pulmonary-artery'])
  assert.deepEqual(crossing(['pulmonary-trunk', 'aorta', 'left-atrium']), ['aorta'])
  assert.deepEqual(crossing(['right-atrium', 'right-upper-pulmonary-vein']), [])
  assert.deepEqual(crossing([]), [])
})
test('following a path: a finger cannot skip ahead, is told where to go, and finishes at the end', () => {
  for (const { id, line } of JOURNEY.filter((s) => s.line.length)) {
    let done = 0
    let ended = false
    for (let n = 0; n < 400 && !ended; n++) { const at = pointAt(line, n * 5); const k = trace(line, done, at, 30); assert.ok(k.on, `${id} ${n}`); ({ done, finished: ended } = k) }
    assert.ok(ended, id)
  }
  const long: Point[] = [[0, 0], [400, 0]]
  assert.equal(trace(long, 0, [400, 0], 30).on, false)
  const off = trace(long, 100, [100, -90], 30)
  assert.equal(off.on, false)
  assert.deepEqual([wayTo([100, -90], off.target).v, wayTo([0, 0], [100, 40]), wayTo([0, 0], [0, -50])], ['down', { v: 'down', h: 'right', slight: 'v' }, { v: 'up', h: null, slight: null }])
})
test('the larger views together show every part’s letter', () => {
  const { right, left, vesselsRight, vesselsLeft } = VIEWS
  for (const p of HEART) assert.ok([right, left, vesselsRight, vesselsLeft].some((v) => p.at[0] > v.x && p.at[0] < v.x + v.width && p.at[1] > v.y && p.at[1] < v.y + v.height), p.id)
})

function sound(preferences = {}) {
  const heard: string[] = []
  let finish = () => {}
  const engine: Engine = {
    play: (c: Chunk, _, done) => { heard.push('text' in c ? c.text : 'cue' in c ? `cue ${c.cue}` : 'tone'); finish = () => done('ended'); return () => { heard.push('cut') } },
    cue: (name, _, volume) => heard.push(`${name} ${volume}`), hum: () => { heard.push('hum'); return { move: () => {}, stop: () => heard.push('hum off') } },
  }
  const announced: string[] = []
  const audio = new AudioManager(engine, () => ({ guidance: true, reader: false, guidanceRate: 1, lessonRate: 1, ...preferences }), (t) => announced.push(t))
  const words = (text: string, more: Partial<Job> = {}): Job => ({ channel: 'explain', chunks: [{ text, lang: 'en' }], ...more })
  return { audio, heard, announced, words, finish: () => finish() }
}
const HERE = { x: 0.5, y: 0.5 }
test('what a finger passes over replaces older words, but never an instruction', () => {
  const s = sound()
  s.audio.play(s.words('Move up.', { instruction: true, channel: 'feedback' }))
  s.audio.play(s.words('Aorta', { passing: true }))
  s.audio.cue('vessel', HERE)
  assert.deepEqual(s.heard, ['Move up.'])
  s.finish()
  s.audio.play(s.words('Aorta', { passing: true }))
  s.audio.cue('vessel', HERE)
  s.audio.play(s.words('Left atrium', { passing: true }))
  assert.deepEqual(s.heard, ['Move up.', 'Aorta', 'vessel 0.3', 'cut', 'Left atrium'])
  s.audio.repeatInstruction()
  assert.equal(s.heard.at(-1), 'Move up.')
})
test('exploring sounds can be turned off, stop with everything else, and never speak over a screen reader', () => {
  const off = sound({ sounds: false })
  off.audio.cue('wall', HERE)
  off.audio.hum(HERE)
  assert.deepEqual(off.heard, [])
  const on = sound()
  on.audio.hum(HERE)
  on.audio.stop()
  assert.deepEqual(on.heard, ['hum', 'hum off'])
  const reader = sound({ reader: true })
  reader.audio.play(reader.words('Finger exploring is on.', { channel: 'feedback', instruction: true }))
  assert.deepEqual([reader.heard, reader.announced], [[], ['Finger exploring is on.']])
})

test('the quiz has every kind of question, in three languages, with a reason for every option', () => {
  assert.deepEqual([...new Set(HEART_QUESTIONS.map((q) => q.type))].sort(), ['circulation', 'connection', 'identify', 'misconception', 'understanding'])
  for (const q of heartQuestions({ topicId: 't', version: 1 })) {
    assert.ok(q.options[q.answer], q.id)
    assert.equal(q.why!.length, q.options.length)
    for (const w of [q.question, q.explain, ...q.options, ...q.why!]) for (const l of ['en', 'mr', 'hi'] as const) assert.ok(w[l].trim(), q.id)
  }
  assert.deepEqual(partsAsked('find-lv')![2], 'left-ventricle')
  assert.equal(partsAsked('thickest'), null)
})
test('every text exists in three languages, and keeps the same blanks to fill in', () => {
  const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
  let n = 0
  for (const [where, w] of sections.flatMap(([, rows]) => rows)) {
    n++
    for (const s of [w.mr, w.hi]) { assert.match(s, /[\u0900-\u097F]/, where); assert.equal(blanks(s), blanks(w.en), where) }
  }
  assert.ok(n > 250)
})
test('the tactile pages have every letter once, a top mark, black and white only, and empty places for braille', () => {
  const [picture, key] = [tactileHeart(), tactileKey()]
  for (const p of HEART) { assert.equal(picture.split(`data-place="${p.letter}"`).length, 2); assert.equal(key.split(`data-key="${p.letter}"`).length, 2) }
  for (const svg of [picture, key]) {
    assert.match(svg, /width="210mm" height="297mm"/)
    assert.match(svg, /data-mark="top"/)
    assert.doesNotMatch(svg, /[\u2800-\u28FF]/)
    assert.deepEqual([...new Set(svg.match(/#[0-9a-f]{3,6}\b/gi))].sort(), ['#000', '#fff'])
  }
  const at = Object.values(PLACES)
  at.forEach(([x, y], i) => at.slice(i + 1).forEach(([a, b]) => assert.ok(Math.abs(x - a) >= PLACE.width || Math.abs(y - b) >= PLACE.height, `${x},${y} and ${a},${b}`)))
})
test('the translation list and the tactile files match the data', () => {
  for (const [path, text] of Object.entries(files)) assert.equal(readFileSync(path, 'utf8'), text, `${path} is out of date. Run npm run heart:files.`)
})
