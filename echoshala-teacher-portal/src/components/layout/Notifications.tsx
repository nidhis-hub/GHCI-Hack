import { Bell } from 'lucide-react'
import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { PortalNotification } from '../../../shared/portal.ts'
import { useDates, useServerWords, useWords } from '../../hooks/language.ts'
import { useLive } from '../../hooks/useLive.ts'
import { useResource } from '../../hooks/useResource.ts'
import { api } from '../../lib/api.ts'
import { Rich } from '../ui/Rich.tsx'

export function Notifications() {
  const { data, error, reload, setData } = useResource<PortalNotification[]>('/notifications')
  useLive(reload)
  const t = useWords()
  const say = useServerWords()
  const { time } = useDates()
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const unread = data?.filter((n) => !n.read).length ?? 0
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={t('bell.label', { n: unread })} className="relative grid size-11 place-items-center rounded-lg text-heading hover:bg-sky">
        <Bell aria-hidden className="size-5" />
        {unread > 0 && <span aria-hidden className="absolute top-0.5 right-0 min-w-5 rounded-full bg-cyan px-1 text-center text-xs leading-5 font-semibold text-navy">{unread}</span>}
      </button>
      <div ref={panel} id={id} popover="auto" role="dialog" aria-label={t('bell.title')} className="fixed inset-auto top-16 right-4 m-0 max-h-[70vh] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line bg-surface p-4 text-ink shadow-xl">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-lg">{t('bell.title')}</h2>
          {unread > 0 && <button type="button" className="min-h-9 font-medium text-link underline" onClick={() => void api.post<PortalNotification[]>('/notifications/read').then(setData, reload)}>{t('bell.readAll')}</button>}
        </div>
        {error && <p role="alert" className="text-bad">{say('error', error)}</p>}
        {data?.length === 0 && <p className="py-4 text-muted">{t('bell.empty')}</p>}
        <ul className="space-y-1">
          {data?.map((n) => (
            <li key={n.id}>
              <Link to={n.link} onClick={() => panel.current?.hidePopover()} className="block rounded-lg px-3 py-2 hover:bg-sky">
                <span className={n.read ? '' : 'font-medium text-heading'}>{!n.read && <span className="sr-only">{t('bell.unread')} </span>}{say('note', n.title)}</span>
                <span className="block text-sm text-muted">{time(n.at)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-line pt-3 text-sm text-muted"><Rich text={t('bell.footer', { n: data?.length ?? 0 })} link={(words) => <Link to="/settings/general?section=notifications" onClick={() => panel.current?.hidePopover()} className="text-link underline">{words}</Link>} /></p>
      </div>
    </>
  )
}
