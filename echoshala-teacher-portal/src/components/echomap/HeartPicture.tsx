import { PIECES, VIEW, type HeartPart } from '../../../shared/heart.ts'

const FILL = { poor: 'var(--color-heart-poor)', rich: 'var(--color-heart-rich)', wall: 'var(--color-heart-wall)' }
const fillOf = (p: HeartPart) => (p.kind === 'valve' ? 'var(--color-surface)' : p.oxygen ? FILL[p.oxygen] : FILL.wall)

/** The same drawing students get. */
export function HeartPicture({ label }: { label: string }) {
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} role="img" aria-label={label} className="w-full max-w-xl rounded-xl border border-control bg-canvas">
      {PIECES.map(({ part, d, width }, i) => {
        const fill = fillOf(part)
        const shape = width
          ? <><path d={d} fill="none" stroke="var(--color-heading)" strokeWidth={width + 6} strokeLinejoin="round" /><path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinejoin="round" /></>
          : <path d={d} fill={fill} stroke="var(--color-heading)" strokeWidth="3" />
        return <g key={i}>{shape}{part.detail && <path d={part.detail} fill="none" stroke="var(--color-heading)" strokeWidth="6" strokeLinecap="round" />}</g>
      })}
      {PIECES.filter((p, i) => PIECES.findIndex((x) => x.part === p.part) === i).map(({ part: p }) => (
        <text key={p.id} x={p.at[0]} y={p.at[1] + (p.kind === 'valve' ? 30 : 0)} dy="0.35em" textAnchor="middle" className="pointer-events-none" fill="var(--color-heading)" stroke="var(--color-surface)" strokeWidth="7" paintOrder="stroke" fontSize={p.kind === 'valve' ? 24 : 30} fontWeight="600">{p.letter}</text>
      ))}
    </svg>
  )
}
