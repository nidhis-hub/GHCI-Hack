import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Reference } from '../../shared/echomap.ts'
import { Button } from '../components/ui/Button.tsx'
import { ErrorNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, messageOf } from '../lib/api.ts'

interface Sample { key: string; reference: Reference; passage: string }
const blank = { subject: '', chapterNumber: '', chapterName: '', topic: '', textbook: '', page: '' }

export function NewMapPage() {
  const { config, notify, teacher } = useSession()
  const t = useWords()
  const live = config.ai.mode === 'live'
  const { data: samples } = useResource<Sample[]>('/samples')
  const navigate = useNavigate()
  const [form, setForm] = useState({ ...blank, subject: teacher.settings.defaultSubject })
  const [passage, setPassage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { id } = await api.post<{ id: string }>('/maps', { reference: { ...form, chapterNumber: Number(form.chapterNumber) }, passage })
      notify('new.ready')
      navigate(`/echomaps/${id}`)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('maps.draft')} intro={t('new.intro')} />
      <form onSubmit={submit} className="max-w-3xl space-y-6">
        <div className="rounded-xl bg-sky p-5">
          <p>{live ? t('new.live', { provider: config.ai.provider ?? '' }) : t('new.sample')}</p>
          <fieldset className="mt-3">
            <legend className="mb-2 font-medium">{t('new.useSample')}</legend>
            <div className="flex flex-wrap gap-2">
              {samples?.map((s) => <Button key={s.key} lang="en" onClick={() => { setForm({ ...s.reference, chapterNumber: String(s.reference.chapterNumber) }); setPassage(s.passage) }}>{s.reference.topic}</Button>)}
            </div>
          </fieldset>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(blank) as (keyof typeof blank)[]).map((key) => (
            <Field key={key} label={t(`ref.${key}`)}>{(p) => <input {...p} required type={key === 'chapterNumber' ? 'number' : 'text'} min={1} max={99} maxLength={key === 'page' ? 40 : 200} className="field" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}</Field>
          ))}
        </div>
        <Field label={t('new.passage')} hint={t('new.passageHint')}>{(p) => <textarea {...p} required minLength={40} maxLength={12000} rows={12} className="field leading-7" value={passage} onChange={(e) => setPassage(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <FlowButton type="submit" disabled={busy}>{busy ? t('new.busy') : t('new.create')}</FlowButton>
        {busy && live && <p role="status" className="text-muted">{t('new.wait')}</p>}
      </form>
    </>
  )
}
