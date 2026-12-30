// Simplified pictures. Each part's shape is also its touch region.
import type { ReactNode } from 'react'
import type { ArtKey, DiagramPart } from '../content/types.ts'
import { HeartArt } from './heart/HeartArt.tsx'

const shapes: Record<Exclude<ArtKey, 'heart'>, { box: string; back: ReactNode; parts: Record<string, ReactNode> }> = {
  pump: {
    box: '0 0 400 440',
    back: (
      <g className="stroke-heading" strokeWidth="4">
        <path d="M20 250 H380" className="stroke-control" strokeDasharray="10 8" />
        <rect x="150" y="84" width="100" height="270" rx="12" className="fill-surface" />
        <rect x="184" y="354" width="32" height="76" className="fill-mark" />
        <path d="M200 90 V190" fill="none" strokeWidth="8" />
        <path d="M200 92 L262 62" fill="none" strokeWidth="8" />
      </g>
    ),
    parts: {
      handle: <path d="M246 54 L374 20 a16 16 0 0 1 10 30 L262 88 Z" />,
      spout: <path d="M150 104 H70 a26 26 0 0 0 -26 26 V170 H84 V148 H150 Z" />,
      piston: <rect x="156" y="190" width="88" height="54" rx="6" />,
      valve: <path d="M156 304 H244 V348 H156 Z" />,
    },
  },
}
const look = (on: boolean) => `cursor-pointer stroke-heading transition-colors ${on ? 'fill-cyan' : 'fill-sky'}`
/** A drawing if there is one. Otherwise the touch regions the teacher approved, with their names. */
export function Art({ art, parts: list, current }: { art: ArtKey | null; parts: DiagramPart[]; current: string | null }) {
  if (!art) return (
    <svg viewBox="0 0 400 400" aria-hidden className="mx-auto block max-h-[26rem] w-full max-w-md select-none">
      {list.map(({ id, name, region: r }) => (
        <g key={id} data-part={id}>
          <rect x={r.x * 4} y={r.y * 4} width={r.width * 4} height={r.height * 4} rx="14" strokeWidth="4" className={look(current === id)} />
          <text x={(r.x + r.width / 2) * 4} y={(r.y + r.height / 2) * 4 + 5} textAnchor="middle" className="pointer-events-none fill-ink text-[15px] font-medium">{name.en}</text>
        </g>
      ))}
    </svg>
  )
  if (art === 'heart') return <HeartArt ids={new Map(list.map((p) => [p.shape!, p.id]))} current={current} />
  const { box, back, parts } = shapes[art]
  return (
    <svg viewBox={box} aria-hidden className="mx-auto block max-h-[26rem] w-full max-w-md select-none">
      {back}
      {list.map(({ id, shape }) => <g key={id} data-part={id} strokeWidth="4" className={look(current === id)}>{parts[shape!]}</g>)}
    </svg>
  )
}
