import { useState, type FormEvent, type ReactNode } from 'react'
import type { Settings, Teacher } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { api, messageOf } from '../../lib/api.ts'
import { Button } from '../ui/Button.tsx'
import { ErrorNote } from '../ui/Feedback.tsx'

export function Card({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="panel p-6">
      <h2 className="text-xl">{title}</h2>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(([label, value]) => <div key={label} className="py-2.5 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-muted">{label}</dt><dd className="min-w-0 break-words">{value}</dd></div>)}
    </dl>
  )
}

type Body = Partial<Omit<Teacher, 'settings'>> & { settings?: Partial<Settings> }

/** A card whose fields are saved together. Only the changed fields are sent. */
export function EditCard<T extends object>({ title, intro, value: saved, toBody, children }: { title: string; intro?: ReactNode; value: T; toBody: (changes: Partial<NoInfer<T>>) => Body; children: (value: T, set: (changes: Partial<T>) => void) => ReactNode }) {
  const t = useWords()
  const { setTeacher, notify } = useSession()
  const [edits, setEdits] = useState<Partial<T>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const value = { ...saved, ...edits }
  const dirty = JSON.stringify(value) !== JSON.stringify(saved)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setTeacher(await api.patch<Teacher>('/me', toBody(edits)))
      setEdits({})
      notify('settings.saved', { title })
    } catch (e) {
      setError(messageOf(e))
    }
    setBusy(false)
  }
  return (
    <form onSubmit={submit}>
      <Card title={title} intro={intro}>
        {children(value, (changes) => setEdits({ ...edits, ...changes }))}
        {error && <ErrorNote message={error} />}
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <Button type="submit" variant="primary" disabled={busy || !dirty}>{t('common.save')}</Button>
          <Button disabled={busy || !dirty} onClick={() => { setEdits({}); setError(null) }}>{t('common.cancel')}</Button>
          <span className="text-sm text-muted">{dirty ? t('settings.unsaved') : ''}</span>
        </div>
      </Card>
    </form>
  )
}

export function Check({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange?: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex min-h-11 items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-link" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} />
      <span>{label}{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    </label>
  )
}
