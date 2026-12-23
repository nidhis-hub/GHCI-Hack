import { Link } from 'react-router-dom'
import type { MapSummary } from '../../../shared/portal.ts'
import { useDates, useWords } from '../../hooks/language.ts'
import { Badge } from '../ui/Badge.tsx'

/** A short list of EchoMaps for the dashboard. */
export function MapList({ maps, by = 'updatedAt' }: { maps: MapSummary[]; by?: 'updatedAt' | 'generatedAt' }) {
  const t = useWords()
  const { date } = useDates()
  return (
    <ul className="space-y-1">
      {maps.map((m) => (
        <li key={m.id}>
          <Link to={`/echomaps/${m.id}`} className="block rounded-xl px-4 py-3 hover:bg-sky">
            <span lang="en" className="mb-1.5 block font-medium text-heading">{m.reference.topic}</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge status={m.status} /><span className="text-sm text-muted">{date(m[by])}{m.openFlags > 0 && `, ${t('count.flags', { n: m.openFlags })}`}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
