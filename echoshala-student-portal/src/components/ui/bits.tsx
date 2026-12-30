import { CircleCheck, CircleDashed, FlaskConical, Footprints } from 'lucide-react'
import type { ReactNode } from 'react'
import { langOf } from '../../content/types.ts'
import type { Status } from '../../shared.ts'
import { C, useT } from '../../i18n/index.ts'

const looks = { completed: [CircleCheck, 'bg-good-soft text-good border-good'], ongoing: [Footprints, 'bg-sky text-link border-link'], new: [CircleDashed, 'bg-canvas text-ink border-control'] } as const
export function StatusBadge({ status }: { status: Status }) {
  const t = useT()
  const [Icon, look] = looks[status]
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-medium whitespace-nowrap ${look}`}><Icon aria-hidden className="size-4" />{t(C[status])}</span>
}
export function Bar({ value, label }: { value: number; label: string }) {
  const t = useT()
  return (
    <div className="flex items-center gap-3">
      <progress aria-label={label} value={value} max={100} className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full" />
      <span className="shrink-0 font-medium"><span aria-hidden>{value}%</span><span className="sr-only">{t(C.percent, { n: value })}</span></span>
    </div>
  )
}
/** Text that may exist in English only. It is marked, so a screen reader pronounces it as English. */
export const Words = ({ children }: { children: string }) => <span lang={langOf(children)}>{children}</span>
export const Note = ({ children }: { children: ReactNode }) => <p className="flex items-start gap-2 text-sm text-muted"><FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0" />{children}</p>
export const Panel = ({ title, children, className = '', id }: { title?: string; children: ReactNode; className?: string; id?: string }) => <section id={id} aria-label={title} className={`panel min-w-0 p-5 sm:p-6 ${className}`}>{title && <h2 className="mb-4 text-xl">{title}</h2>}{children}</section>
/** One choice from a few, shown as large radio buttons. */
export function Choices<V extends string | number>({ legend, hint, value, options, even, onChange }: { legend: string; hint?: string; /** Equal widths, like a switch. */ even?: boolean; value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <fieldset>
      <legend className="font-medium">{legend}</legend>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <div className={`mt-2 gap-2 ${even ? 'grid grid-cols-2 lg:grid-cols-4' : 'flex flex-wrap'}`}>
        {options.map(([v, name]) => (
          <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-4 has-focus-visible:outline-3 has-focus-visible:outline-link ${v === value ? 'border-link bg-sky font-medium text-heading' : 'border-control'}`}>
            <input type="radio" name={legend} className="shrink-0 size-5 accent-link" checked={v === value} onChange={() => onChange(v)} />{name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function Toggle({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
      <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-link" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    </label>
  )
}
