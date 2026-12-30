// Tells one finger exploring, a double tap and a two-finger scroll apart. It knows nothing about the page, so it can be tested.
export interface Heard {
  /** One finger rests or moves here. */
  explore: (x: number, y: number) => void
  /** One quick tap, with no second one after it. */
  tap: (x: number, y: number) => void
  /** Two quick taps. Where they land does not matter. The first tap's place is given for a page where nothing was explored yet. */
  select: (x: number, y: number) => void
  scroll: (dy: number) => void
  lift: () => void
}
/** In milliseconds and pixels. */
export const TIMING = { rest: 200, restAgain: 450, between: 350, still: 10 }

export function createGestures(on: Heard) {
  const fingers = new Map<number, { x: number; y: number }>()
  let start = { x: 0, y: 0 }
  let exploring = false
  let many = false
  let first: { x: number; y: number } | null = null
  let second = false
  let rest: ReturnType<typeof setTimeout> | undefined
  let alone: ReturnType<typeof setTimeout> | undefined
  const middle = () => [...fingers.values()].reduce((n, f) => n + f.y, 0) / fingers.size
  const begin = (x: number, y: number) => { clearTimeout(rest); first = null; second = false; exploring = true; on.explore(x, y) }
  const cancel = () => { clearTimeout(rest); clearTimeout(alone); fingers.clear(); if (exploring) on.lift(); exploring = many = second = false; first = null }
  return {
    down(id: number, x: number, y: number) {
      fingers.set(id, { x, y })
      clearTimeout(rest)
      clearTimeout(alone)
      if (fingers.size > 1) { many = true; first = null; if (exploring) on.lift(); exploring = false; return }
      start = { x, y }
      exploring = many = false
      second = first !== null
      // A slow second tap is still a tap.
      rest = setTimeout(() => begin(x, y), second ? TIMING.restAgain : TIMING.rest)
    },
    move(id: number, x: number, y: number) {
      const finger = fingers.get(id)
      if (!finger) return
      if (many) {
        const before = middle()
        finger.x = x
        finger.y = y
        if (fingers.size > 1) on.scroll(before - middle())
        return
      }
      finger.x = x
      finger.y = y
      if (exploring) on.explore(x, y)
      else if (Math.hypot(x - start.x, y - start.y) > TIMING.still) begin(x, y)
    },
    up(id: number) {
      if (!fingers.delete(id)) return
      if (many) { if (!fingers.size) many = false; return }
      clearTimeout(rest)
      if (exploring) { exploring = false; on.lift(); return }
      if (second) { const at = first ?? start; first = null; second = false; on.select(at.x, at.y); return }
      first = start
      const at = start
      alone = setTimeout(() => { first = null; on.tap(at.x, at.y) }, TIMING.between)
    },
    cancel,
    /** Two fingers are down, so nothing is being explored. */
    scrolling: () => many,
  }
}

/** The next place in a list. A step past either end stays where it is and says so. `round` goes round instead. */
export function stepIn(count: number, at: number, by: 1 | -1, round = false): { at: number; end: 'first' | 'last' | null } {
  const to = at + by
  if (round) return { at: (to + count) % count, end: null }
  return to < 0 ? { at: 0, end: 'first' } : to >= count ? { at: count - 1, end: 'last' } : { at: to, end: null }
}
