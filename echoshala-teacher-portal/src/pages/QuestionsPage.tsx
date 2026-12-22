import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { StudentQuestion, StudentRecord } from '../../shared/portal.ts'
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
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.post(`/questions/${question.id}/answer`, { text })
      notify('questions.saved')
      onAnswered()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <Field label={t('questions.answer')}>{(p) => <textarea {...p} required maxLength={3000} rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      {error && <ErrorNote message={error} />}
      <Button type="submit" variant="primary" disabled={busy}>{t('questions.save')}</Button>
    </form>
  )
}

export function QuestionsPage() {
  const t = useWords()
  const { time } = useDates()
  const { data, error, reload } = useResource<StudentQuestion[]>('/questions')
  const students = useResource<StudentRecord[]>('/students')
  const [view, setView] = useState<StudentQuestion['status']>('Open')
  if (!data) return <Loading error={error} onRetry={reload} />
  const alias = (id: string) => students.data?.find((s) => s.id === id)?.alias ?? id
  const shown = data.filter((q) => q.status === view).sort((a, b) => a.askedAt.localeCompare(b.askedAt))

  return (
    <>
      <PageHeader title={t('nav.questions')} intro={t('questions.intro')} />
      <div role="group" aria-label={t('questions.show')} className="mb-6 flex gap-2">
        {(['Open', 'Answered'] as const).map((s) => <Button key={s} variant={view === s ? 'primary' : 'secondary'} aria-pressed={view === s} onClick={() => setView(s)}>{t(`term.${s}`)} ({data.filter((q) => q.status === s).length})</Button>)}
      </div>
      {shown.length === 0 ? <Empty>{t(view === 'Open' ? 'questions.noneOpen' : 'questions.noneAnswered')}</Empty> : (
        <ul className="max-w-3xl space-y-4">
          {shown.map((q) => (
            <li key={q.id} className="panel p-5">
              <h2 lang="en" className="text-lg">{q.question}</h2>
              <p className="mt-1 text-sm text-muted">{alias(q.studentId)}, {time(q.askedAt)}</p>
              <p className="mt-2">{q.mapId ? <Rich text={t('questions.during', { topic: q.topic ?? '' })} link={(words) => <Link lang="en" to={`/echomaps/${q.mapId}`} className="text-link underline">{words}</Link>} /> : t('questions.noTopic')}{q.routing === 'uncertain' && ` ${t('questions.uncertain')}`}</p>
              {q.response ? <div className="mt-4 border-l-4 border-cyan pl-4"><p>{q.response.text}</p><p className="text-sm text-muted">{q.response.by}, {time(q.response.at)}</p></div> : <AnswerForm question={q} onAnswered={reload} />}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4"><SampleNote>{t('questions.demo')}</SampleNote></div>
    </>
  )
}
