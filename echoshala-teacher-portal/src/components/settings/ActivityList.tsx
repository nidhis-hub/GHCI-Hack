import type { ActivityKind, AuditEntry } from '../../../shared/portal.ts'
import { useDates, useServerWords, useWords } from '../../hooks/language.ts'
import { useResource } from '../../hooks/useResource.ts'
import { Loading } from '../ui/Feedback.tsx'

/** Shows only what the server recorded for this account. */
export function ActivityList({ kinds }: { kinds?: ActivityKind[] }) {
  const { data, error, reload } = useResource<AuditEntry[]>('/me/activity')
  const t = useWords()
  const say = useServerWords()
  const { time } = useDates()
  if (!data) return <Loading error={error} onRetry={reload} />
  const shown = data.filter((a) => !kinds || (a.kind && kinds.includes(a.kind)))
  if (!shown.length) return <p className="text-muted">{t('activity.empty')}</p>
  return (
    <ol className="divide-y divide-line">
      {shown.map((a) => (
        <li key={a.id} className="py-3">
          <p className="font-medium">{say('action', a.action)}{a.kind === 'students' && ` (${a.target})`}</p>
          {a.detail && <p className="break-words">{say(a.action === 'Signed in' || a.action === 'Signed out' ? 'device' : 'detail', a.detail)}</p>}
          <p className="text-sm text-muted">{time(a.at)}</p>
        </li>
      ))}
    </ol>
  )
}
