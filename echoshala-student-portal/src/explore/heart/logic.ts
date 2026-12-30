// The rules of exploring the heart, without a screen, so they can be tested.
import { VIEW, WALL, flowsInto, flowsOutOf, partById, relationsOf } from '../../../../echoshala-teacher-portal/shared/heart.ts'
import { LAYERS, WALLS, type Level } from '../../../../echoshala-teacher-portal/shared/heartLayers.ts'

export type Point = [x: number, y: number]
export interface Box { x: number; y: number; width: number; height: number }

/** Closer views for small screens. Everything grows together, so the walls keep their true proportions. */
export const VIEWS = {
  whole: VIEW,
  right: { x: 175, y: 385, width: 360, height: 600 },
  left: { x: 535, y: 385, width: 360, height: 650 },
  vesselsRight: { x: 50, y: 80, width: 480, height: 540 },
  vesselsLeft: { x: 420, y: 80, width: 530, height: 540 },
} satisfies Record<string, Box>
export type ViewName = keyof typeof VIEWS

// ---- Layers ----

/** One of the four layers, or the walls, which are extra. */
export type Stage = Level | 'extra'
export const layerOf = (stage: Stage) => LAYERS.find((l) => l.level === stage)
/** What this stage teaches, in order. */
export const taught = (stage: Stage) => layerOf(stage)?.parts ?? WALLS
/** What a student can open here. */
export const openable = (stage: Stage) => [...taught(stage), ...(layerOf(stage)?.also ?? [])]
/** Every picture is the same drawing. A layer leaves out what comes later. */
export const isDrawn = (stage: Stage, id: string) => { const { kind } = partById(id)!; return stage === 'extra' || (kind === 'valve' ? stage >= 2 : kind === 'vessel' ? stage >= 3 : true) }
/** Only what this stage teaches answers to touch and has its letter. The rest is a pale, silent background. */
export const isActive = (stage: Stage, id: string) => openable(stage).includes(id)
/** What the student has been taught by now. Words about neighbours stay within this. */
export const known = (stage: Stage, id: string) => partById(id) !== undefined && isDrawn(stage, id) && (stage === 'extra' || !WALLS.includes(id))
/** Where two valves lead, drawn faintly, before the student learns the vessels. */
export const STUBS = [{ d: 'M 565 632 C 562.1 523.4 475.5 505.9 470.3 395.5', width: 84, layer: 11, oxygen: 'rich' }, { d: 'M 531 522 C 556.2 481.0 601.6 446.2 625.1 383.6', width: 80, layer: 16, oxygen: 'poor' }] as const

export const viewsOf = (stage: Stage): ViewName[] => (stage === 3 ? ['whole', 'vesselsRight', 'vesselsLeft'] : stage === 4 ? ['whole', 'right', 'left', 'vesselsRight', 'vesselsLeft'] : ['whole', 'right', 'left'])

/** Where blood comes from or goes to next, passing over what this stage has not taught. */
export function nearby(id: string, way: 'from' | 'to', stage: Stage): string[] {
  const follow = way === 'to' ? flowsOutOf : flowsInto
  const found = new Set<string>()
  const walk = (x: string) => { for (const n of follow(x)) if (!partById(n) || known(stage, n)) found.add(n); else walk(n) }
  walk(id)
  return [...found]
}

// ---- Keyboard ----

export type Arrow = 'ArrowDown' | 'ArrowUp'
/** Down follows the blood and Up goes back against it, over the parts of this stage. Walls carry no blood, so they go in order.
 * Left and Right move through the page, here as everywhere. The Next part button reaches every part. */
export function step(id: string, key: Arrow, stage: Stage): { id: string; through: 'lungs' | 'body' | null } {
  const list = openable(stage)
  const follow = key === 'ArrowDown' ? flowsOutOf : flowsInto
  if (!follow(id).length) { const n = list.length; return { id: list[(list.indexOf(id) + (key === 'ArrowDown' ? 1 : n - 1)) % n], through: null } }
  let through: 'lungs' | 'body' | null = null
  let at = id
  do { at = follow(at)[0]; if (at === 'lungs' || at === 'body') through = at } while (!list.includes(at))
  return { id: at, through }
}

// ---- A finger on the picture ----

/** What the finger is on, and what it may be moving to. */
export interface Settled { on: string | null; next: string | null; from: Point; since: number }
export const unsettled = (): Settled => ({ on: null, next: null, from: [0, 0], since: 0 })
export const SETTLE = { px: 8, ms: 90 }
/** A finger on a border flickers between two parts. A new part counts once the finger has moved into it, or stayed. */
export function settle(s: Settled, under: string | null, at: Point, now: number, first = false): Settled {
  if (first) return { on: under, next: under, from: at, since: now }
  if (under === s.on) return { ...s, next: s.on, from: at, since: now }
  if (under !== s.next) return { ...s, next: under, from: at, since: now }
  return Math.hypot(at[0] - s.from[0], at[1] - s.from[1]) >= SETTLE.px || now - s.since >= SETTLE.ms ? { on: under, next: under, from: at, since: now } : s
}
/** One knock for each thin wall's thickness, so the left ventricle's wall knocks three times and the right's once. */
export const knocks = (before: number, after: number) => Math.floor(after / WALL.rightVentricle) - Math.floor(before / WALL.rightVentricle)

/** The vessels that pass behind the vessel on top, at a place where they cross. */
export const crossing = (stack: string[]): string[] => {
  const [top, ...rest] = [...new Set(stack)]
  const behind = top && partById(top)!.kind === 'vessel' ? relationsOf(top).filter((r) => r.relation === 'in front of').map((r) => r.to) : []
  return rest.filter((id) => behind.includes(id) && partById(id)!.kind === 'vessel')
}

// ---- Following a path ----

const lengthOf = (line: Point[]) => line.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
export function pointAt(line: Point[], along: number): Point {
  let left = along
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const n = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= n) return [a[0] + ((b[0] - a[0]) * left) / n, a[1] + ((b[1] - a[1]) * left) / n]
    left -= n
  }
  return line.at(-1)!
}
/** Where a finger is on a path. `done` is how far it has come, and it cannot jump ahead by touching the end. */
export function trace(line: Point[], done: number, [x, y]: Point, reach: number): { on: boolean; done: number; finished: boolean; target: Point } {
  const total = lengthOf(line)
  let best = { away: Infinity, along: 0 }
  let start = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const n = Math.hypot(b[0] - a[0], b[1] - a[1])
    const k = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (n * n)))
    const away = Math.hypot(x - a[0] - k * (b[0] - a[0]), y - a[1] - k * (b[1] - a[1]))
    const along = start + k * n
    if (along <= done + 2.5 * reach && away < best.away) best = { away, along }
    start += n
  }
  const on = best.away <= reach
  const now = on ? Math.max(done, best.along) : done
  return { on, done: now, finished: on && now >= total - Math.min(12, total / 4), target: pointAt(line, Math.min(total, now + reach / 2)) }
}

export interface Way { v: 'up' | 'down' | null; h: 'left' | 'right' | null; slight: 'v' | 'h' | null }
/** The way to go on the screen. The smaller part is "slightly", or left out if it hardly matters. */
export function wayTo([x, y]: Point, [tx, ty]: Point): Way {
  const [dx, dy] = [tx - x, ty - y]
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)]
  const h = dx < 0 ? 'left' : 'right'
  const v = dy < 0 ? 'up' : 'down'
  if (ax < ay * 0.2) return { v, h: null, slight: null }
  if (ay < ax * 0.2) return { v: null, h, slight: null }
  return { v, h, slight: ax < ay * 0.6 ? 'h' : ay < ax * 0.6 ? 'v' : null }
}
