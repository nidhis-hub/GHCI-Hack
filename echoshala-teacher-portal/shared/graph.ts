// Graphs by plain arithmetic: what a shape does, how it sounds, and how a drawn one compares.
import type { Point } from './student.ts'

export type Trend = 'up' | 'down' | 'flat'
export const trendOf = (from: number, to: number): Trend => (to > from ? 'up' : to < from ? 'down' : 'flat')

/** Round axis steps that cover every value. Zero is always on the axis. */
export function axis(values: number[]): { min: number; max: number; step: number } {
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const rough = (high - low || 1) / 4
  const size = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * size).find((n) => n >= rough * 0.999)!
  const tidy = (n: number) => Number(n.toPrecision(12))
  return { min: tidy(Math.floor(low / step) * step), max: tidy(Math.max(Math.ceil(high / step), 1) * step), step: tidy(step) }
}
export const pitch = (value: number, { min, max }: { min: number; max: number }, minHz: number, maxHz: number) =>
  Math.round(minHz + ((Math.max(min, Math.min(value, max)) - min) / (max - min)) * (maxHz - minHz))

export function describeGraph(points: Point[]) {
  const segments = points.slice(1).map((p, i) => ({ from: points[i].x, to: p.x, trend: trendOf(points[i].y, p.y), slope: p.x === points[i].x ? 0 : (p.y - points[i].y) / (p.x - points[i].x) }))
  const steepest = segments.filter((s) => s.trend !== 'flat').sort((a, b) => Math.abs(b.slope) - Math.abs(a.slope))[0] ?? null
  const ys = points.map((p) => p.y)
  return { segments, steepest, highest: points[ys.indexOf(Math.max(...ys))], lowest: points[ys.indexOf(Math.min(...ys))] }
}

export type Difference =
  | { kind: 'trend'; from: number; to: number; wanted: Trend; drawn: Trend }
  | { kind: 'steepness'; from: number; to: number; drawn: 'steeper' | 'gentler' }
  | { kind: 'value'; x: number; wanted: number; drawn: number }
export interface Comparison { matches: boolean; score: number; differences: Difference[] }

/** Compares shape first, then steepness, then values. A value may be off by a tenth of the axis. */
export function compareGraphs(target: Point[], drawn: number[]): Comparison {
  if (drawn.length !== target.length || !target.length) throw new Error('A drawn graph needs one value for each point.')
  const { min, max } = axis(target.map((p) => p.y))
  const allowed = (max - min) / 10
  const wanted = describeGraph(target).segments
  const mine = describeGraph(target.map((p, i) => ({ x: p.x, y: drawn[i] }))).segments
  const close = target.map((p, i) => Math.abs(p.y - drawn[i]) <= allowed)
  const differences: Difference[] = []
  wanted.forEach((w, i) => {
    const m = mine[i]
    // Two values that are each close enough can still turn a flat part into a small slope.
    if (w.trend !== m.trend && !(close[i] && close[i + 1] && Math.abs(target[i + 1].y - target[i].y) <= allowed)) differences.push({ kind: 'trend', from: w.from, to: w.to, wanted: w.trend, drawn: m.trend })
    else if (w.trend === m.trend && w.trend !== 'flat' && !(close[i] && close[i + 1])) {
      const ratio = Math.abs(m.slope / w.slope)
      if (ratio > 1.25 || ratio < 0.8) differences.push({ kind: 'steepness', from: w.from, to: w.to, drawn: ratio > 1 ? 'steeper' : 'gentler' })
    }
  })
  target.forEach((p, i) => { if (!close[i]) differences.push({ kind: 'value', x: p.x, wanted: p.y, drawn: drawn[i] }) })
  return { matches: !differences.length, score: Math.round((100 * close.filter(Boolean).length) / target.length), differences }
}
