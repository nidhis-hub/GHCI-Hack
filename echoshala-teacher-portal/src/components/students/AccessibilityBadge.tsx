import { CircleDashed, Ear, Eye } from 'lucide-react'
import type { AccessibilityProfile } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'

const looks = {
  Blind: [Ear, 'border-link bg-sky text-link'],
  'Non-blind': [Eye, 'border-control bg-surface text-ink'],
  'Not specified': [CircleDashed, 'border-dashed border-control bg-canvas text-muted'],
} as const

export function AccessibilityBadge({ profile }: { profile: AccessibilityProfile | null }) {
  const name = profile ?? 'Not specified'
  const t = useWords()
  const [Icon, look] = looks[name]
  return (
    <span title={t(`profile.${name}`)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-sm font-medium whitespace-nowrap ${look}`}>
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{t('student.profile')}: </span>{t(`term.${name}`)}
    </span>
  )
}
