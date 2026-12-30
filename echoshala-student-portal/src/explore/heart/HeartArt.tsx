import type { Ref } from 'react'
import { PIECES, VIEW, type HeartPart } from '../../shared.ts'
import type { Box, Point } from './logic.ts'

const FILL = { poor: 'var(--color-heart-poor)', rich: 'var(--color-heart-rich)', wall: 'var(--color-heart-wall)' }
const fillOf = (p: HeartPart) => (p.kind === 'valve' ? 'var(--color-surface)' : p.oxygen ? FILL[p.oxygen] : FILL.wall)

interface Props {
  /** Maps each part of the drawing to the lesson's own part. A part the lesson does not have is drawn, but does not answer to touch. */
  ids: Map<string, string>
  current: string | null
  view?: Box
  /** The way to follow now, with a ring where it starts. */
  path?: Point[]
  ref?: Ref<SVGSVGElement>
}
export function HeartArt({ ids, current, view = VIEW, path = [], ref }: Props) {
  const line = path.map((p) => p.join(' ')).join(' L ')
  return (
    <svg ref={ref} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} aria-hidden className="mx-auto block w-full max-w-xl select-none">
      {PIECES.map(({ part, d, width }, i) => {
        const fill = ids.has(part.id) && ids.get(part.id) === current ? 'var(--color-cyan)' : fillOf(part)
        const shape = width
          ? <><path d={d} fill="none" stroke="var(--color-heading)" strokeWidth={width + 6} strokeLinejoin="round" /><path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinejoin="round" /></>
          : <path d={d} fill={fill} stroke="var(--color-heading)" strokeWidth="3" />
        return <g key={i} data-part={ids.get(part.id)} className="cursor-pointer">{shape}{part.detail && <path d={part.detail} fill="none" stroke="var(--color-heading)" strokeWidth="6" strokeLinecap="round" />}</g>
      })}
      {PIECES.filter((p, i) => PIECES.findIndex((x) => x.part === p.part) === i).map(({ part: p }) => (
        <text key={p.id} x={p.at[0]} y={p.at[1] + (p.kind === 'valve' ? 30 : 0)} dy="0.35em" textAnchor="middle" className="pointer-events-none" fill="var(--color-heading)" stroke="var(--color-surface)" strokeWidth="7" paintOrder="stroke" fontSize={p.kind === 'valve' ? 24 : 30} fontWeight="600">{p.letter}</text>
      ))}
      {path.length > 1 && (
        <g className="pointer-events-none" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${line}`} stroke="var(--color-surface)" strokeWidth="22" /><path d={`M ${line}`} stroke="var(--color-link)" strokeWidth="12" />
          <circle cx={path[0][0]} cy={path[0][1]} r="17" fill="var(--color-surface)" stroke="var(--color-link)" strokeWidth="8" />
        </g>
      )}
    </svg>
  )
}
