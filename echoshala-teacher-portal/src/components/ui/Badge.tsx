import { CircleCheck, CircleDashed, CircleX, Eye, PencilLine, type LucideIcon } from 'lucide-react'
import type { MapStatus } from '../../../shared/echomap.ts'
import { useWords } from '../../hooks/language.ts'

const looks: Record<MapStatus, [LucideIcon, string]> = {
  Pending: [CircleDashed, 'bg-canvas text-ink border-control'],
  'In Review': [Eye, 'bg-sky text-link border-link'],
  'Needs Revision': [PencilLine, 'bg-warn-soft text-warn border-warn'],
  Approved: [CircleCheck, 'bg-good-soft text-good border-good'],
  Rejected: [CircleX, 'bg-bad-soft text-bad border-bad'],
}

export function Badge({ status }: { status: MapStatus }) {
  const t = useWords()
  const [Icon, look] = looks[status]
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${look}`}>
      <Icon aria-hidden className="size-4" />
      {t(`term.${status}`)}
    </span>
  )
}
