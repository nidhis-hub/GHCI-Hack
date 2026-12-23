import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { QUESTION_STATUSES, type QuestionPage, type StudentQuestion } from '../../shared/portal.ts'
import { Button } from '../components/ui/Button.tsx'
import { Empty, ErrorNote, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Rich } from '../components/ui/Rich.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, messageOf } from '../lib/api.ts'

function AnswerForm({ question, onAnswered }: { question: StudentQuestion; onAnswered: () => void }) {
  const { notify } = useSession()
  const t = useWords()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function send(path: 'reply' | 'resolve', body: object, done: 'questions.saved' | 'questions.resolved') {
    setBusy(true)
    setError(null)
    try {
      await api.post(`/teacher/questions/${question.id}/${path}`, body)
      notify(done)
      setText('')
      onAnswered()
    } catch (e) {
      setError(messageOf(e))
    }
    setBusy(false)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send('reply', { text }, 'questions.saved')
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <Field label={t(question.replies.length ? 'questions.another' : 'questions.answer')}>{(p) => <textarea {...p} required maxLength={3000} rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      {error && <ErrorNote message={error} />}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant={question.replies.length ? 'secondary' : 'primary'} disabled={busy}>{t('questions.save')}</Button>
        {question.status === 'Answered' && <Button disabled={busy} onClick={() => void send('resolve', {}, 'questions.resolved')}>{t('questions.resolve')}</Button>}
      </div>
    </form>
  )
}

const NONE = { Open: 'questions.noneOpen', Answered: 'questions.noneAnswered', Resolved: 'questions.noneResolved' } as const

export function QuestionsPage() {
  const t = useWords()
  const { time } = useDates()
  const [view, setView] = useState<StudentQuestion['status']>('Open')
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('')
  const [page, setPage] = useState(1)
  // Waits for a short pause in typing before asking the server.
  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(text.trim()); setPage(1) }, 200)
    return () => window.clearTimeout(timer)
  }, [text])
  const { data: fresh, error, reload } = useResource<QuestionPage>(`/teacher/questions?${new URLSearchParams({ q: search, topic, status: view, page: String(page) })}`)
  // The last list stays on screen while the next one loads, so the search box keeps its focus.
  const [data, setData] = useState<QuestionPage | null>(null)
  if (fresh && fresh !== data) setData(fresh)
  if (!data) return <Loading error={error} onRetry={reload} />
  const choose = (change: () => void) => { change(); setPage(1) }

  return (
    <>
      <PageHeader title={t('nav.questions')} intro={t('questions.intro')} />
      <search className="mb-6 grid max-w-3xl gap-4 sm:grid-cols-2">
        <Field label={t('questions.search')}>{(p) => <input {...p} type="search" maxLength={200} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
        <Field label={t('questions.topic')}>{(p) => <select {...p} className="field" value={topic} onChange={(e) => choose(() => setTopic(e.target.value))}><option value="">{t('common.all')}</option>{data.topics.map((x) => <option key={x} lang="en" value={x}>{x}</option>)}</select>}</Field>
      </search>
      <div role="group" aria-label={t('questions.show')} className="mb-6 flex flex-wrap gap-2">
        {QUESTION_STATUSES.map((s) => <Button key={s} variant={view === s ? 'primary' : 'secondary'} aria-pressed={view === s} onClick={() => choose(() => setView(s))}>{t(`term.${s}`)} ({data.counts[s]})</Button>)}
      </div>
      {error && <div className="mb-4"><ErrorNote message={error} onRetry={reload} /></div>}
      {data.items.length === 0 ? <Empty>{t(search || topic ? 'questions.noMatch' : NONE[view])}</Empty> : (
        <ul className="max-w-3xl space-y-4">
          {data.items.map((q) => (
            <li key={q.id} className="panel p-5">
              <h2 lang="en" className="text-lg">{q.question}</h2>
              <p className="mt-1 text-sm text-muted">{q.alias}, {time(q.askedAt)}</p>
              <p className="mt-2">{q.mapId ? <Rich text={t('questions.during', { topic: q.topic ?? '' })} link={(words) => <Link lang="en" to={`/echomaps/${q.mapId}`} className="text-link underline">{words}</Link>} /> : t('questions.noTopic')}{q.routing === 'uncertain' && ` ${t('questions.uncertain')}`}</p>
              {q.replies.length > 0 && <ul aria-label={t('questions.replies')} className="mt-4 space-y-3">{q.replies.map((r) => <li key={r.id} className="border-l-4 border-cyan pl-4"><p className="whitespace-pre-wrap">{r.text}</p><p className="text-sm text-muted">{r.by}, {time(r.at)}</p></li>)}</ul>}
              <AnswerForm question={q} onAnswered={reload} />
            </li>
          ))}
        </ul>
      )}
      {data.pages > 1 && (
        <nav className="mt-6 flex items-center gap-4">
          <Button disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>{t('common.previous')}</Button>
          <span>{t('common.pageOf', { page: data.page, pages: data.pages })}</span>
          <Button disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>{t('common.next')}</Button>
        </nav>
      )}
      <div className="mt-4"><SampleNote>{t('questions.demo')}</SampleNote></div>
    </>
  )
}
