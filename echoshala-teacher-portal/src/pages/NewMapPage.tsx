import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Reference } from '../../shared/echomap.ts'
import { LANGUAGES, LANGUAGE_NAMES, type CatalogueChapter, type DraftJob, type Language } from '../../shared/portal.ts'
import { Button } from '../components/ui/Button.tsx'
import { ErrorNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, ApiError, messageOf } from '../lib/api.ts'

interface Sample { key: string; reference: Reference; passage: string }
const blank = { subject: '', chapterNumber: '', chapterName: '', topic: '', textbook: '', page: '' }

const PASSAGE_MAX = 12_000

export function NewMapPage() {
  const { config, notify, teacher } = useSession()
  const t = useWords()
  const live = config.ai.mode === 'live'
  const { data: samples } = useResource<Sample[]>('/samples')
  const { data: catalogue } = useResource<CatalogueChapter[]>('/catalogue')
  const navigate = useNavigate()
  const [form, setForm] = useState({ ...blank, subject: teacher.settings.defaultSubject })
  const [passage, setPassage] = useState('')
  const [languages, setLanguages] = useState<Language[]>([...LANGUAGES])
  const [job, setJob] = useState<string | null>(null)
  const [badFile, setBadFile] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const made = await api.post<{ id: string } | { jobId: string }>('/echomaps/generate', { reference: { ...form, chapterNumber: Number(form.chapterNumber) }, passage, languages })
      if ('jobId' in made) return setJob(made.jobId)
      notify('new.ready')
      navigate(`/echomaps/${made.id}`)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  // The server drafts in the background. Leaving this page does not stop it.
  useEffect(() => {
    if (!job) return
    let current = true
    let timer = 0
    const stop = (message: string) => { setError(message); setBusy(false); setJob(null) }
    const look = async () => {
      try {
        const { status, mapId, error } = await api.get<DraftJob>(`/jobs/${job}`)
        if (!current) return
        if (status === 'failed') return stop(error ?? '')
        if (status === 'succeeded') {
          notify('new.ready')
          navigate(`/echomaps/${mapId}`)
          return
        }
      } catch (e) {
        if (!current) return
        // A lost connection or a restarting server is worth waiting for.
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) return stop(messageOf(e))
      }
      timer = window.setTimeout(look, 2500)
    }
    void look()
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [job, navigate, notify])

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    // "fatal" refuses anything that is not text, such as a PDF renamed to .txt.
    const text = file.size > PASSAGE_MAX * 4 ? null : await file.arrayBuffer().then((data) => new TextDecoder('utf-8', { fatal: true }).decode(data).trim()).catch(() => null)
    const good = text !== null && text !== '' && text.length <= PASSAGE_MAX && !text.includes('\0')
    setBadFile(!good)
    if (good) setPassage(text)
    input.value = ''
  }

  // Suggestions only: anything else can be typed.
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const inSubject = (catalogue ?? []).filter((c) => !form.subject.trim() || same(c.subject, form.subject))
  const chosen = inSubject.filter((c) => same(c.name, form.chapterName))
  const suggestions: Partial<Record<keyof typeof blank, string[]>> = {
    subject: [...new Set((catalogue ?? []).map((c) => c.subject))],
    chapterName: inSubject.map((c) => c.name),
    topic: (chosen.length ? chosen : inSubject).flatMap((c) => c.topics.map((x) => x.title)),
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
            <Field key={key} label={t(`ref.${key}`)}>{(p) => <><input {...p} list={suggestions[key] && `${p.id}-list`} required type={key === 'chapterNumber' ? 'number' : 'text'} min={1} max={99} maxLength={key === 'page' ? 40 : 200} className="field" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />{suggestions[key] && <datalist id={`${p.id}-list`}>{suggestions[key].map((s) => <option key={s} value={s} />)}</datalist>}</>}</Field>
          ))}
        </div>
        <fieldset>
          <legend className="mb-1 font-medium">{t('new.languages')}</legend>
          <p id="languages-hint" className="mb-1.5 text-sm text-muted">{t('new.languagesHint')}</p>
          <div className="flex flex-wrap gap-x-6">
            {LANGUAGES.map((l) => (
              <label key={l} className="flex min-h-11 items-center gap-2">
                <input type="checkbox" aria-describedby="languages-hint" className="size-5" checked={languages.includes(l)} disabled={l === 'en'} onChange={(e) => setLanguages(LANGUAGES.filter((x) => (x === l ? e.target.checked : languages.includes(x))))} />
                <span lang={l}>{LANGUAGE_NAMES[l]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={t('new.file')} hint={t('new.fileHint')}>{(p) => <input {...p} type="file" accept=".txt,text/plain" className="field" onChange={(e) => void loadFile(e)} />}</Field>
        {badFile && <p role="alert" className="text-bad">{t('new.fileBad')}</p>}
        <Field label={t('new.passage')} hint={t('new.passageHint')}>{(p) => <textarea {...p} required minLength={40} maxLength={PASSAGE_MAX} rows={12} className="field leading-7" value={passage} onChange={(e) => setPassage(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <FlowButton type="submit" disabled={busy}>{busy ? t('new.busy') : t('new.create')}</FlowButton>
        {busy && live && <p role="status" className="text-muted">{t('new.wait')} {t('new.leave')}</p>}
      </form>
    </>
  )
}
