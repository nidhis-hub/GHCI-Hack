import type { Ref } from 'react'
import { PIECES, VIEW, type HeartPart } from '../../shared.ts'
import { STUBS, isActive, isDrawn, type Box, type Point, type Stage } from './logic.ts'

const FILL = { poor: 'var(--color-heart-poor)', rich: 'var(--color-heart-rich)', wall: 'var(--color-heart-wall)' }
const pale = (colour: string, much: number) => `color-mix(in srgb, ${colour} ${much}%, var(--color-canvas))`
const fillOf = (p: HeartPart) => (p.kind === 'valve' ? 'var(--color-surface)' : p.oxygen ? FILL[p.oxygen] : FILL.wall)

interface Props {
  /** Maps each part of the drawing to the lesson's own part. A part the lesson does not have is drawn, but does not answer to touch. */
  ids: Map<string, string>
  /** What is chosen, or everything in one step of the blood's journey. */
  current: string | string[] | null
  /** Leaves out what later layers teach. Without it, everything is drawn. */
  stage?: Stage
  view?: Box
  /** The way to follow now, with a ring where it starts. */
  path?: Point[]
  ref?: Ref<SVGSVGElement>
}
export function HeartArt({ ids, current, stage, view = VIEW, path = [], ref }: Props) {
  const route = path.map((p) => p.join(' ')).join(' L ')
  const chosen = [current ?? []].flat()
  const pieces = PIECES.filter((p) => !stage || isDrawn(stage, p.part.id))
  const lettered = PIECES.filter((p, i) => (!stage || isActive(stage, p.part.id)) && PIECES.findIndex((x) => x.part === p.part) === i)
  /** Drawn at the right depth, but silent: the student has not learned these yet. */
  const stubsAfter = (i: number) => (stage === 2 ? STUBS.filter((s) => s.layer >= pieces[i].layer && s.layer < (pieces[i + 1]?.layer ?? Infinity)) : [])
  return (
    <svg ref={ref} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} aria-hidden className="mx-auto block w-full max-w-xl select-none">
      {pieces.map(({ part, d, width }, i) => {
        const active = !stage || isActive(stage, part.id)
        const fill = !active ? pale(fillOf(part), 40) : chosen.includes(ids.get(part.id) ?? '') ? 'var(--color-cyan)' : fillOf(part)
        const line = active ? 'var(--color-heading)' : pale('var(--color-heading)', 45)
        const shape = width
          ? <><path d={d} fill="none" stroke={line} strokeWidth={width + 6} strokeLinejoin="round" /><path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinejoin="round" /></>
          : <path d={d} fill={fill} stroke={line} strokeWidth="3" />
        const piece = <g key={i} data-part={active ? ids.get(part.id) : undefined} data-still={active ? undefined : ''} className={active ? 'cursor-pointer' : ''}>{shape}{part.detail && <path d={part.detail} fill="none" stroke={line} strokeWidth="6" strokeLinecap="round" />}</g>
        return [piece, ...stubsAfter(i).map((s) => <g key={s.d} opacity="0.4" className="pointer-events-none" fill="none"><path d={s.d} stroke="var(--color-heading)" strokeWidth={s.width + 6} /><path d={s.d} stroke={FILL[s.oxygen]} strokeWidth={s.width} /></g>)]
      })}
      {lettered.map(({ part: p }) => (
        <text key={p.id} x={p.at[0]} y={p.at[1] + (p.kind === 'valve' ? 30 : 0)} dy="0.35em" textAnchor="middle" className="pointer-events-none" fill="var(--color-heading)" stroke="var(--color-surface)" strokeWidth="7" paintOrder="stroke" fontSize={p.kind === 'valve' ? 24 : 30} fontWeight="600">{p.letter}</text>
      ))}
      {path.length > 1 && (
        <g className="pointer-events-none" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${route}`} stroke="var(--color-surface)" strokeWidth="22" /><path d={`M ${route}`} stroke="var(--color-link)" strokeWidth="12" />
          <circle cx={path[0][0]} cy={path[0][1]} r="17" fill="var(--color-surface)" stroke="var(--color-link)" strokeWidth="8" />
        </g>
      )}
    </svg>
  )
}
