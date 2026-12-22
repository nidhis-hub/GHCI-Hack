import type { LucideIcon } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'

export interface SettingsSection { key: string; label: string; icon: LucideIcon; content: ReactNode }

/** Section menu beside its content. Hidden sections stay mounted, so unsaved edits are not lost. */
export function SettingsTabs({ label, sections }: { label: string; sections: SettingsSection[] }) {
  const [params, setParams] = useSearchParams()
  const wanted = params.get('section')
  const active = sections.some((s) => s.key === wanted) ? wanted : sections[0].key
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label={label}>
        <ul className="flex flex-wrap gap-1 lg:sticky lg:top-6 lg:flex-col">
          {sections.map(({ key, label: name, icon: Icon }) => (
            <li key={key}>
              <button type="button" aria-current={active === key} onClick={() => setParams({ section: key }, { replace: true })} className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium ${active === key ? 'bg-sky text-heading' : 'text-muted hover:bg-sky'}`}>
                <Icon aria-hidden className="size-5 shrink-0" />{name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 max-w-2xl">
        {sections.map((s) => <Fragment key={s.key}><div hidden={active !== s.key} className="space-y-6">{s.content}</div></Fragment>)}
      </div>
    </div>
  )
}
