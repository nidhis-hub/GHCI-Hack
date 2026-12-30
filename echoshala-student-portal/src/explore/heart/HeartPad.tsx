// The picture under a finger or a mouse. It finds what is there and makes the short sounds. What is said is up to its user.
import { useEffect, useRef, type PointerEvent } from 'react'
import { audio } from '../../audio/index.ts'
import { vibrate } from '../../services/haptics.ts'
import { useSettings } from '../../state/settings.ts'
import { claimed, scrolling } from '../../voice/navigate.ts'
import { HEART, VIEW, partById } from '../../shared.ts'
import { HeartArt } from './HeartArt.tsx'
import { crossing, knocks, settle, unsettled, type Box, type Point, type Stage } from './logic.ts'

const IDS = new Map(HEART.map((p) => [p.id, p.id]))
/** Valves are small. A finger this close to one, in pixels, is on it. */
const NEAR_VALVE = 14
const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos((i * Math.PI) / 4) * NEAR_VALVE, Math.sin((i * Math.PI) / 4) * NEAR_VALVE])

export interface Reach { /** Nothing is said for what belongs to another layer. */ id: string | null; from: string | null; behind: string[]; /** Pressed, not passed over. */ tap: boolean }
interface Props {
  /** Taking part in touch. Otherwise it is a picture that can be clicked. */
  on: boolean
  current: string | string[] | null
  /** Which layer of the heart is drawn. */
  stage: Stage
  view?: Box
  path?: Point[]
  onReach?: (reach: Reach) => void
  onDouble?: (id: string) => void
  onClick?: (id: string) => void
  /** Follows the finger itself, in the drawing's units, instead of naming parts. `scale` is units for each pixel. */
  onMove?: (at: Point, scale: number, spot: { x: number; y: number }) => void
  onLift?: () => void
}
const STILL = 'still'
const partAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('[data-part]')?.getAttribute('data-part') ?? null

export function HeartPad({ on, current, stage, view = VIEW, path, onReach, onDouble, onClick, onMove, onLift }: Props) {
  // In "Speak everything" a finger explores the whole page, and so this picture too, without turning anything on.
  const always = useSettings().mode === 'voice' && onReach !== undefined
  const takes = (e: PointerEvent) => e.isPrimary && (on || (always && e.pointerType !== 'mouse')) && !(e.pointerType !== 'mouse' && scrolling())
  const later = useRef<ReturnType<typeof setTimeout>[]>([])
  const svg = useRef<SVGSVGElement>(null)
  const finger = useRef(unsettled())
  const waiting = useRef<ReturnType<typeof setTimeout>[]>([])
  const last = useRef<{ x: number; y: number } | null>(null)
  const wall = useRef<{ id: string; walked: number } | null>(null)
  const tapped = useRef({ id: null as string | null, at: 0 })
  const quiet = () => { waiting.current.forEach(clearTimeout); waiting.current = [] }
  useEffect(() => () => { [...waiting.current, ...later.current].forEach(clearTimeout); audio.hum(null) }, [])

  const spotOf = ([x, y]: Point) => ({ x: Math.min(1, Math.max(0, (x - view.x) / view.width)), y: Math.min(1, Math.max(0, (y - view.y) / view.height)) })
  const unitsAt = (x: number, y: number): { at: Point; scale: number } => { const m = svg.current!.getScreenCTM()!; const p = new DOMPoint(x, y).matrixTransform(m.inverse()); return { at: [p.x, p.y], scale: 1 / m.a } }
  /** A part, with what passes behind it. Empty outside the heart, and STILL on what another layer teaches. */
  function under(x: number, y: number): string {
    const stack = document.elementsFromPoint(x, y).flatMap((el) => el.closest('[data-part]')?.getAttribute('data-part') ?? [])
    const valve = stack[0] && partById(stack[0])!.kind === 'valve' ? stack[0] : RING.map(([dx, dy]) => partAt(x + dx, y + dy)).find((id) => id && partById(id)!.kind === 'valve')
    if (!valve && document.elementFromPoint(x, y)?.closest('[data-still]')) return STILL
    return valve ?? (stack.length ? [stack[0], ...crossing(stack)].join('>') : '')
  }
  /** Walks from the last place to this one, so a fast finger still feels how thick a wall is. */
  function feel(x: number, y: number, scale: number) {
    const a = last.current ?? { x, y }
    const far = Math.hypot(x - a.x, y - a.y)
    const steps = Math.min(40, Math.max(1, Math.ceil(far / 2)))
    let count = 0
    for (let i = 1; i <= steps; i++) {
      const id = partAt(a.x + ((x - a.x) * i) / steps, a.y + ((y - a.y) * i) / steps)
      if (!id || partById(id)!.cue !== 'wall') wall.current = null
      else if (wall.current?.id !== id) { wall.current = { id, walked: 0 }; count++ } else { const before = wall.current.walked; wall.current.walked += (far / steps) * scale; count += knocks(before, wall.current.walked) }
    }
    const spot = spotOf(unitsAt(x, y).at)
    for (let i = 0; i < Math.min(count, 6); i++) waiting.current.push(setTimeout(() => audio.cue('wall', spot), i * 75))
  }
  function reach(x: number, y: number, how: 'move' | 'down' | 'still') {
    const { at, scale } = unitsAt(x, y)
    if (onMove) { onMove(at, scale, spotOf(at)); last.current = { x, y }; return }
    if (how !== 'still') { quiet(); feel(x, y, scale) }
    last.current = { x, y }
    const before = finger.current
    const now = settle(before, under(x, y), [x, y], performance.now(), how === 'down')
    finger.current = now
    if (now.next !== now.on) { waiting.current.push(setTimeout(() => reach(x, y, 'still'), 95)); return }
    if (now.on === before.on && how !== 'down') return
    const [id = '', ...behind] = (now.on ?? '').split('>')
    if (id === STILL) return
    const [from = '', ...was] = (before.on ?? '').split('>')
    if (id === from && how !== 'down' && !behind.some((b) => !was.includes(b))) return
    const part = partById(id)
    if (id !== from || how === 'down') { if (part?.cue !== 'wall') audio.cue(part?.cue ?? 'outside', spotOf(at)); if (part) vibrate(part.vibration) }
    onReach?.({ id: part?.id ?? null, from: from && from !== STILL ? from : null, behind, tap: how === 'down' })
  }
  const move = (e: PointerEvent) => { if (takes(e) && !(e.pointerType !== 'mouse' && claimed())) reach(e.clientX, e.clientY, 'move') }
  function down(e: PointerEvent) {
    if (!takes(e)) return
    last.current = null
    later.current.forEach(clearTimeout)
    // A tap here may be the double tap for a button heard before. It counts for the picture once that is ruled out.
    if (e.pointerType !== 'mouse' && claimed()) {
      const { clientX: x, clientY: y } = e
      let done = false
      later.current = [240, 620].map((ms) => setTimeout(() => { if (!done && !claimed()) { done = true; reach(x, y, 'down') } }, ms))
      return
    }
    const found = under(e.clientX, e.clientY).split('>')[0]
    const id = found && found !== STILL ? found : null
    const now = performance.now()
    if (!onMove && id && tapped.current.id === id && now - tapped.current.at < 400) { tapped.current = { id: null, at: 0 }; onDouble?.(id); return }
    tapped.current = { id, at: now }
    reach(e.clientX, e.clientY, 'down')
  }
  const lift = () => { quiet(); finger.current = unsettled(); last.current = null; wall.current = null; audio.hum(null); onLift?.() }

  return (
    <div data-direct data-pad data-pad-on={on || always ? '' : undefined} onPointerDown={down} onPointerMove={move} onPointerLeave={on || always ? lift : undefined} onPointerCancel={on || always ? lift : undefined}
      onClick={on || !onClick ? undefined : (e) => { const id = (e.target as Element).closest('[data-part]')?.getAttribute('data-part'); if (id) onClick(id) }}
      className={`rounded-2xl bg-canvas ${on ? 'touch-none outline-4 outline-cyan select-none' : 'p-3'}`}>
      <HeartArt ref={svg} ids={IDS} current={current} stage={stage} view={view} path={path} />
    </div>
  )
}
