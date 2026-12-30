// The heart's data: the path of the blood, the walls, and the lesson that is made from it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { samples } from '../../echoshala-teacher-portal/server/data/samples.ts'
import { runRules } from '../../echoshala-teacher-portal/server/checker.ts'
import { FLOW, HEART, HEART_QUESTIONS, PIECES, WALL, flowsInto, flowsOutOf, heartDiagram, isHeart, partById, relationsOf } from '../../echoshala-teacher-portal/shared/heart.ts'
import { toActivities } from '../src/content/adapt.ts'
import type { Diagram } from '../src/content/types.ts'

const lesson = samples.find((s) => s.key === 'heart')!
const layer = (id: string, piece = 0) => partById(id)!.shapes[piece].layer
const asLesson = (parts = heartDiagram().parts) => toActivities({ diagrams: [{ ...heartDiagram(), parts, relationships: [] }], graphs: [], equations: [], tables: [] })[0] as Diagram

test('blood takes the one right path, and every way round is complete', () => {
  const kinds = (id: string) => (/vena-cava/.test(id) ? 'venae cavae' : /pulmonary-(artery)/.test(id) ? 'pulmonary artery' : /pulmonary-vein/.test(id) ? 'pulmonary veins' : id)
  const routes: string[][] = []
  const walk = (id: string, path: string[]) => { for (const to of flowsOutOf(id)) if (to === 'body') routes.push([...path, to]); else walk(to, [...path, to]) }
  walk('body', ['body'])
  assert.equal(routes.length, 2 * 2 * 2)
  for (const r of routes) assert.deepEqual(r.map(kinds), ['body', 'venae cavae', 'right-atrium', 'tricuspid-valve', 'right-ventricle', 'pulmonary-valve', 'pulmonary-trunk', 'pulmonary artery', 'lungs', 'pulmonary veins', 'left-atrium', 'mitral-valve', 'left-ventricle', 'aortic-valve', 'aorta', 'body'])
  assert.equal(flowsInto('left-atrium').length, 2)
  for (const id of FLOW.flat()) assert.ok(id === 'body' || id === 'lungs' || partById(id), id)
})
test('oxygen is poor before the lungs and rich after them', () => {
  const seen = new Set<string>()
  const follow = (id: string, oxygen: string) => { for (const to of flowsOutOf(id)) if (to !== 'lungs' && to !== 'body' && !seen.has(to)) { seen.add(to); assert.equal(partById(to)!.oxygen, oxygen, to); follow(to, oxygen) } }
  follow('body', 'poor')
  follow('lungs', 'rich')
  assert.deepEqual(HEART.filter((p) => !seen.has(p.id)).map((p) => p.kind).filter((k) => k !== 'wall' && k !== 'septum'), [])
})
test('every part is complete, has its own letter, and lies next to something', () => {
  assert.equal(HEART.length, 22)
  assert.equal(new Set(HEART.map((p) => p.letter)).size, 22)
  assert.equal(new Set(HEART.map((p) => p.id)).size, 22)
  for (const p of HEART) {
    for (const s of [p.name.en, p.name.mr, p.name.hi, p.position.en, p.short.en, p.long.en, p.touch.en, p.label.en]) assert.ok(s.trim(), p.id)
    assert.ok(relationsOf(p.id).length, p.id)
    for (const { to } of relationsOf(p.id)) assert.ok(partById(to), to)
    for (const q of p.quiz) assert.ok(HEART_QUESTIONS.some((x) => x.id === q), q)
  }
  for (const q of HEART_QUESTIONS) for (const o of q.options) if ("part" in o) assert.ok(partById(o.part), o.part)
})
test('the walls and the depths are drawn as a real heart has them', () => {
  assert.equal(WALL.leftVentricle / WALL.rightVentricle, 3)
  assert.equal(partById('left-ventricle-wall')!.shapes[0].width, 2 * WALL.leftVentricle)
  assert.equal(partById('right-ventricle-wall')!.shapes[0].width, 2 * WALL.rightVentricle)
  assert.ok(layer('pulmonary-trunk') > layer('aorta', 1), 'the trunk is in front of the root of the aorta')
  assert.ok(layer('right-ventricle') > layer('left-ventricle'))
  assert.ok(layer('aorta', 1) > layer('right-pulmonary-artery') && layer('left-pulmonary-artery') > layer('aorta', 0))
  for (const v of HEART.filter((p) => /pulmonary-vein/.test(p.id))) assert.ok(layer(v.id) < layer('left-atrium-wall'), v.id)
  // The words about what is in front agree with the drawing.
  for (const p of HEART) for (const r of relationsOf(p.id)) if (r.relation === 'in front of') assert.ok(Math.max(...p.shapes.map((s) => s.layer)) > Math.min(...partById(r.to)!.shapes.map((s) => s.layer)), `${p.id} > ${r.to}`)
  assert.deepEqual(PIECES.map((p) => p.layer), PIECES.map((p) => p.layer).sort((a, b) => a - b))
})
test('the approved lesson carries every part, and each has a source in the passage', () => {
  const { diagrams } = lesson.content
  assert.deepEqual(diagrams.items[0].parts.map((p) => p.id), HEART.map((p) => p.id))
  assert.deepEqual(runRules(lesson.content, lesson.passage).filter((f) => f.section === 'diagrams').map((f) => `${f.itemName}: ${f.message}`), [])
  const d = asLesson()
  assert.equal(d.art, 'heart')
  assert.equal(d.parts.length, 22)
  assert.deepEqual(d.parts.filter((p) => p.main).map((p) => p.name.en), ['Right atrium', 'Right ventricle', 'Left atrium', 'Left ventricle'])
  assert.equal(d.parts[0].name.hi, 'दायाँ अलिंद')
})
test('older heart lessons keep the drawing, and a teacher’s own words and other diagrams are left alone', () => {
  const four = heartDiagram().parts.slice(0, 4).map((p, i) => ({ ...p, id: `p${i + 1}`, function: 'My own words.' }))
  const d = asLesson(four)
  assert.deepEqual([d.art, d.parts[0].id, d.parts[0].shape, d.parts[0].job], ['heart', 'p1', 'right-atrium', 'My own words'])
  // Approved before the veins were taught in pairs: it still gets the drawing.
  assert.equal(isHeart(['Pulmonary trunk', 'Right upper pulmonary vein', 'Left lower pulmonary vein', 'Aorta']), true)
  const pump = samples.find((s) => s.key === 'pump')!.content.diagrams.items[0].parts.map((p) => p.label)
  assert.equal(isHeart(pump), false)
  assert.equal(isHeart([]), false)
  assert.equal(asLesson([{ ...four[0], label: 'Something else' }]).art, null)
})
