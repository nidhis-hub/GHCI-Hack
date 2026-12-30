// Exploring the heart: keys, a finger, the journey, the sounds, the questions, and the files made from the data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { samples } from '../../echoshala-teacher-portal/server/data/samples.ts'
import { FLOW, HEART, HEART_QUESTIONS, WALL, partById } from '../../echoshala-teacher-portal/shared/heart.ts'
import { JOURNEY, LAYERS, WALLS } from '../../echoshala-teacher-portal/shared/heartLayers.ts'
import { PLACE, PLACES, tactileHeart, tactileKey } from '../../echoshala-teacher-portal/shared/heartTactile.ts'
import { files, sections } from '../scripts/heart-files.ts'
import { AudioManager, type Chunk, type Engine, type Job } from '../src/audio/manager.ts'
import { SETTLE, VIEWS, crossing, isActive, isDrawn, knocks, nearby, openable, pointAt, settle, step, taught, trace, unsettled, wayTo, type Point } from '../src/explore/heart/logic.ts'
import { heartQuestions, partsAsked, stageOf } from '../src/explore/heart/questions.ts'

const names = (ids: string[]) => ids.map((id) => partById(id)!.name.en)
test('there are four layers, and each teaches its own parts in order', () => {
  assert.deepEqual(LAYERS.map((l) => [l.level, l.title.en]), [[1, 'The four chambers'], [2, 'The valves'], [3, 'The major blood vessels'], [4, 'The whole heart']])
  assert.deepEqual(names(taught(1)), ['Right atrium', 'Right ventricle', 'Left atrium', 'Left ventricle'])
  assert.deepEqual(names(taught(2)), ['Tricuspid valve', 'Pulmonary valve', 'Aortic valve', 'Mitral valve'])
  assert.deepEqual(names(taught(3)), ['Superior vena cava', 'Inferior vena cava', 'Right pulmonary artery', 'Left pulmonary artery', 'Right pulmonary veins', 'Left pulmonary veins', 'Aorta'])
  assert.deepEqual(taught(4), [...taught(1), ...taught(2), ...taught(3)])
  assert.deepEqual([...openable(4), ...WALLS].sort(), HEART.map((p) => p.id).sort(), 'nothing from the drawing is lost')
  // The words say "from left to right", so the drawing must agree.
  const across = taught(2).map((id) => partById(id)!.at[0])
  assert.deepEqual(across, [...across].sort((a, b) => a - b))
})
test('a layer’s picture and words leave out what later layers teach', () => {
  const later = (stage: 1 | 2) => HEART.filter((p) => p.kind === 'vessel' || (stage === 1 && p.kind === 'valve'))
  for (const stage of [1, 2] as const) for (const p of later(stage)) assert.equal(isDrawn(stage, p.id), false, `${stage} ${p.id}`)
  for (const p of HEART) { assert.ok(isDrawn(4, p.id)); assert.ok(isDrawn('extra', p.id)) }
  // Only the layer's own parts answer to touch.
  for (const stage of [1, 2, 3, 4, 'extra'] as const) assert.deepEqual(HEART.filter((p) => isActive(stage, p.id)).map((p) => p.id).sort(), openable(stage).sort())
  assert.ok(!isActive(2, 'right-ventricle') && !isActive(3, 'mitral-valve') && !isActive(4, 'left-ventricle-wall'))
  for (const id of taught(1)) for (const l of ['en', 'mr', 'hi'] as const) {
    const p = partById(id)!
    const said = [LAYERS[0].intro, p.position, p.short, p.long].map((w) => w[l].toLowerCase()).join(' ')
    for (const q of later(1)) assert.ok(!said.includes(q.name[l].toLowerCase()), `${id} ${l} mentions ${q.name.en}`)
  }
  assert.deepEqual([nearby('right-atrium', 'from', 1), nearby('right-atrium', 'to', 1), nearby('right-atrium', 'to', 2)], [['body'], ['right-ventricle'], ['tricuspid-valve']])
})
test('the heart’s own side is always the other side of the picture', () => {
  for (const p of HEART.filter((x) => x.orientation.heartSide !== 'middle' && x.id !== 'aorta')) {
    const side = p.orientation.heartSide === 'right' ? 'left' : 'right'
    assert.match(p.position.en, new RegExp(`\\b${side} side of the picture`), p.id)
    assert.ok(side === 'left' ? p.at[0] < 500 : p.at[0] > 500, p.id)
  }
  assert.match(LAYERS[0].intro.en, /right side is on the left side of the picture.*left side is on the right side of the picture/)
  for (const l of LAYERS) assert.match(l.intro.en, /right side is on the left side of the picture/)
})
test('the down arrow follows the blood through the parts of a layer, and says when it passes the lungs or the body', () => {
  const round = (stage: 1 | 2 | 4) => {
    const path = [taught(stage)[0]]
    const through: (string | null)[] = []
    do { const s = step(path.at(-1)!, 'ArrowDown', stage); path.push(s.id); through.push(s.through) } while (path.at(-1) !== path[0] && path.length < 40)
    return [path, through.filter(Boolean)] as const
  }
  assert.deepEqual(round(1), [[...taught(1), 'right-atrium'], ['lungs', 'body']])
  assert.deepEqual(round(2)[0], ['tricuspid-valve', 'pulmonary-valve', 'mitral-valve', 'aortic-valve', 'tricuspid-valve'])
  assert.equal(round(4)[0].length, 14)
  assert.equal(step('right-ventricle', 'ArrowUp', 4).id, 'tricuspid-valve')
  for (const stage of [1, 2, 3, 4, 'extra'] as const) for (const id of openable(stage)) for (const k of ['ArrowDown', 'ArrowUp'] as const) assert.ok(openable(stage).includes(step(id, k, stage).id), `${stage} ${id}`)
})
test('the journey has the twelve steps in order, and follows the flow of blood', () => {
  assert.deepEqual(JOURNEY.map((s) => s.text.en), [
    'The body sends blood to the superior and inferior vena cava.', 'Blood enters the right atrium.', 'It passes the tricuspid valve.', 'It enters the right ventricle.', 'It passes the pulmonary valve.',
    'It goes through the pulmonary arteries to the lungs. There it gets oxygen.', 'It returns through the pulmonary veins.', 'It enters the left atrium.', 'It passes the mitral valve.', 'It enters the left ventricle.', 'It passes the aortic valve.', 'It goes through the aorta to the body.'])
  const jumps = JOURNEY.slice(1).flatMap((s, i) => {
    const [before, [first]] = [JOURNEY[i].parts, s.parts]
    if (i === 5) assert.ok(s.parts.every((p) => FLOW.some(([a, b]) => a === 'lungs' && b === p)))
    else assert.ok(before.some((a) => FLOW.some(([x, y]) => x === a && y === first)), `${before} to ${first}`)
    return JOURNEY[i].line.at(-1)!.join() === s.line[0].join() ? [] : [i + 2]
  })
  assert.deepEqual(jumps, [7], 'the path breaks only at the lungs')
  assert.deepEqual([...new Set(JOURNEY.flatMap((s) => s.parts))].sort(), openable(4).sort(), 'the journey meets every part')
  // Blood on its way to the lungs is oxygen-poor. Blood on its way back is oxygen-rich.
  JOURNEY.forEach((s, i) => s.parts.forEach((p) => assert.equal(partById(p)!.oxygen, i < 6 ? 'poor' : 'rich', p)))
})
test('the lesson a teacher approves has the same four layers, in the same words', () => {
  const { concepts } = samples.find((x) => x.key === 'heart')!.content
  assert.deepEqual(concepts.items.map((c) => c.name), ['Layer 1: The four chambers', 'Layer 2: The valves', 'Layer 3: The major blood vessels', 'Layer 4: The whole heart', 'Extra: Heartbeat'])
  LAYERS.forEach((layer, i) => { for (const l of ['en', 'mr', 'hi'] as const) {
    const text = concepts.items[i].text[l]
    assert.ok(text.short === layer.intro[l] && text.detailed.startsWith(layer.intro[l]))
    if (layer.level === 4) for (const s of JOURNEY) assert.ok(text.detailed.includes(s.text[l]))
    else for (const id of layer.parts) for (const w of [partById(id)!.name, partById(id)!.position, partById(id)!.short]) assert.ok(text.detailed.includes(w[l]), `${id} ${l}`)
  } })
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
  assert.deepEqual(crossing(['right-atrium', 'right-pulmonary-veins']), [])
  assert.deepEqual(crossing([]), [])
})
test('following a path: a finger cannot skip ahead, is told where to go, and finishes at the end', () => {
  for (const { parts: [id], line } of JOURNEY) {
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
  // Every layer has a check, and asks only about parts in its picture.
  for (const stage of [1, 2, 3, 4, 'extra'] as const) assert.ok(HEART_QUESTIONS.some((q) => stageOf(q.id) === stage), String(stage))
  for (const q of HEART_QUESTIONS) for (const id of partsAsked(q.id) ?? []) assert.ok(isActive(stageOf(q.id), id), q.id)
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
