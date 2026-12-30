import type { Diagram, Graph } from '../../../shared/echomap.ts'
import { isHeart } from '../../../shared/heart.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { HeartPicture } from './HeartPicture.tsx'
import { HeartReview } from './HeartReview.tsx'

export function DiagramPreview({ diagram }: { diagram: Diagram }) {
  const t = useWords()
  const { describeVisuals } = useSession().teacher.settings
  const label = t('visual.regions', { parts: diagram.parts.map((p) => `${p.label}, ${p.position}`).join('; ') })
  if (isHeart(diagram.parts.map((p) => p.label))) return (
    <div className="space-y-4">
      {!describeVisuals && <figure><HeartPicture label={label} /><figcaption className="mt-2 text-sm text-muted">{t('visual.heart')}</figcaption></figure>}
      <HeartReview />
    </div>
  )
  // The parts, functions and positions are always listed in words below the picture.
  if (describeVisuals) return <p>{t('visual.regionsText', { n: diagram.parts.length })}</p>
  return (
    <figure>
      <div role="img" aria-label={label} className="relative aspect-[4/3] w-full max-w-md overflow-hidden rounded-xl border border-control bg-canvas">
        {diagram.parts.map((p) => (
          <div key={p.id} lang="en" className="absolute grid place-items-center rounded-lg border-2 border-heading bg-sky p-1 text-center text-sm leading-tight font-medium text-heading" style={{ left: `${p.region.x}%`, top: `${p.region.y}%`, width: `${p.region.width}%`, height: `${p.region.height}%` }}>
            {p.label}
          </div>
        ))}
      </div>
      <figcaption className="mt-2 text-sm text-muted">{t('visual.caption')}</figcaption>
    </figure>
  )
}

const W = 460
const H = 260
const PAD = { left: 48, right: 16, top: 14, bottom: 46 }

function ticks(max: number): number[] {
  const rough = max / 4 || 1
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough)!
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => Number((i * step).toPrecision(12)))
}

export function GraphPreview({ graph }: { graph: Graph }) {
  const t = useWords()
  const { describeVisuals } = useSession().teacher.settings
  if (graph.points.length < 2) return null
  if (graph.points.some((p) => p.x < 0 || p.y < 0)) return <p className="text-sm text-muted">{t('visual.negative')}</p>
  const xTicks = ticks(Math.max(...graph.points.map((p) => p.x)))
  const yTicks = ticks(Math.max(...graph.points.map((p) => p.y)))
  const x = (v: number) => PAD.left + (v / xTicks.at(-1)!) * (W - PAD.left - PAD.right)
  const y = (v: number) => H - PAD.bottom - (v / yTicks.at(-1)!) * (H - PAD.top - PAD.bottom)
  const unit = (label: string, u: string) => (u ? `${label} (${u})` : label)
  if (describeVisuals) {
    return (
      <table className="w-full max-w-md text-left">
        <caption className="mb-2 text-left">{t('visual.values')}</caption>
        <thead lang="en"><tr>{[unit(graph.xLabel, graph.xUnit), unit(graph.yLabel, graph.yUnit)].map((h) => <th key={h} scope="col" className="border-b border-control px-3 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{graph.points.map((p, i) => <tr key={i}><td className="border-b border-line px-3 py-2">{p.x}</td><td className="border-b border-line px-3 py-2">{p.y}</td></tr>)}</tbody>
      </table>
    )
  }
  return (
    <figure>
      <svg lang="en" viewBox={`0 0 ${W} ${H}`} className="w-full max-w-lg" role="img" aria-label={`${graph.title}. ${graph.pattern}`}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted text-[12px]">{t}</text>
          </g>
        ))}
        {xTicks.map((t) => <text key={t} x={x(t)} y={H - PAD.bottom + 18} textAnchor="middle" className="fill-muted text-[12px]">{t}</text>)}
        <text x={(W + PAD.left) / 2} y={H - 6} textAnchor="middle" className="fill-ink text-[13px]">{unit(graph.xLabel, graph.xUnit)}</text>
        <text transform={`translate(13 ${(H - PAD.bottom) / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink text-[13px]">{unit(graph.yLabel, graph.yUnit)}</text>
        {graph.type === 'line' && <polyline points={graph.points.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-link" />}
        {graph.points.map((p, i) => (
          <g key={i}>
            <title>{`${unit(graph.xLabel, graph.xUnit)}: ${p.x}. ${unit(graph.yLabel, graph.yUnit)}: ${p.y}`}</title>
            {graph.type === 'bar' ? <rect x={x(p.x) - 8} width={16} y={y(p.y)} height={y(0) - y(p.y)} rx={3} className="fill-link" /> : <circle cx={x(p.x)} cy={y(p.y)} r={4.5} strokeWidth={2} className="fill-link stroke-surface" />}
            <circle cx={x(p.x)} cy={y(p.y)} r={14} fill="transparent" />
          </g>
        ))}
      </svg>
    </figure>
  )
}
