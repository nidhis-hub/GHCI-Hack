import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LEARNING_STATUSES, type Assignment, type LearningStatus, type StudentLearning, type TopicLearning } from '../../../shared/portal.ts'
import { useDates, useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { useResource } from '../../hooks/useResource.ts'
import { api, messageOf } from '../../lib/api.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { ErrorNote, Loading } from '../ui/Feedback.tsx'
import { Field } from '../ui/Field.tsx'

const looks: Record<LearningStatus, string> = { 'Needs basics': 'bg-warn-soft text-warn border-warn', 'On track': 'bg-sky text-link border-link', 'Ready for challenge': 'bg-good-soft text-good border-good' }

/** What the student's answers show, topic by topic. The teacher's own decision counts over the suggestion. */
export function LearningPanel({ studentId }: { studentId: string }) {
  const t = useWords()
  const { date, time } = useDates()
  const { notify } = useSession()
  const { data, error, reload, setData } = useResource<StudentLearning>(`/teacher/students/${studentId}/progress`)
  const work = useResource<Assignment[]>(`/teacher/assignments?student=${studentId}`)
  const [editing, setEditing] = useState<TopicLearning | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  if (!data) return <section className="mt-10"><Loading error={error} onRetry={reload} /></section>

  const decide = async (topicId: string, status: LearningStatus, reason: string) => {
    try {
      setData(await api.post<StudentLearning>(`/teacher/students/${studentId}/status`, { topicId, status, reason }))
      notify('learn.saved')
      return null
    } catch (e) {
      return messageOf(e)
    }
  }
  const begun = data.topics.filter((x) => x.state !== 'not started' || x.status).sort((a, b) => Number(b.status === 'Needs basics') - Number(a.status === 'Needs basics'))
  const waiting = data.topics.filter((x) => !begun.includes(x))
  const finished = data.chapters.filter((c) => c.total > 0 && c.done === c.total)
  const why = ({ reason: r }: TopicLearning) => (r.rule === 'gap' ? t('learn.gap', { gap: r.gap ?? '' }) : r.rule === 'few' ? t('learn.few', { n: r.answers, min: data.rules.minAnswers }) : t('learn.score', { correct: r.correct, n: r.answers }))
  const heading = 'mb-3 text-xl'

  return (
    <section aria-labelledby="learning" className="mt-10 space-y-8">
      <div>
        <h2 id="learning" className="text-2xl">{t('learn.title')}</h2>
        <p className="mt-1 text-muted">{data.recent.answers ? t('learn.recent', { correct: data.recent.correct, n: data.recent.answers, days: data.recent.days }) : t('learn.noRecent', { days: data.recent.days })}</p>
      </div>

      <div>
        <h3 className={heading}>{t('learn.help')}</h3>
        {data.gaps.length + data.mistakes.length === 0 ? <p className="text-muted">{t('learn.noHelp')}</p> : (
          <ul className="space-y-3">
            {data.gaps.map((g) => <li key={`${g.topic}/${g.gap}`} className="border-l-4 border-warn pl-4"><p lang="en" className="font-medium">{g.gap}</p><p className="text-sm text-muted">{t('learn.openGap', { topic: g.topic })}</p></li>)}
            {data.mistakes.map((m) => <li key={`${m.topic}/${m.mistake}`} className="border-l-4 border-warn pl-4"><p lang="en" className="font-medium">{m.mistake}</p><p className="text-sm text-muted">{t('learn.mistake', { n: m.times, topic: m.topic })}</p></li>)}
          </ul>
        )}
      </div>

      <div>
        <h3 className={heading}>{t('learn.topics')}</h3>
        {problem && <div className="mb-3"><ErrorNote message={problem} /></div>}
        {begun.length === 0 ? <p className="text-muted">{t('learn.noTopics')}</p> : (
          <ul className="panel divide-y divide-line">
            {begun.map((x) => (
              <li key={x.topicId} className="space-y-1 px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span lang="en" className="font-medium">{x.topic}</span>
                  <span className="text-sm text-muted">{t(x.state === 'completed' ? 'learn.completed' : 'learn.ongoing')}</span>
                  <span className={`ml-auto rounded-full border px-2.5 py-0.5 text-sm font-medium ${x.status ? looks[x.status] : 'border-control text-muted'}`}>{x.status ? t(`term.${x.status}`) : t('learn.noStatus')}</span>
                </div>
                <p className="text-sm text-muted">{x.suggested && x.decision && `${t('learn.suggested', { status: t(`term.${x.suggested}`) })}. `}{why(x)}</p>
                {x.decision && <p className="text-sm">{t('learn.decided', { name: x.decision.by, time: time(x.decision.at) })} {x.decision.reason}</p>}
                {x.mastery.length > 0 && <p lang="en" className="text-sm">{x.mastery.map((m) => t('learn.mastery', { concept: m.concept, score: m.score })).join(', ')}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {x.suggested && !x.decision && <Button aria-label={t('learn.agreeFor', { topic: x.topic })} onClick={() => void decide(x.topicId, x.suggested!, '').then(setProblem)}>{t('learn.agree')}</Button>}
                  <Button aria-label={t('learn.changeFor', { topic: x.topic })} onClick={() => setEditing(x)}>{t('learn.change')}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted">{t('learn.rules', { n: data.rules.window, low: data.rules.basicsBelow, high: data.rules.challengeFrom, min: data.rules.challengeAnswers })}</p>
        {waiting.length > 0 && <details className="mt-2"><summary className="min-h-11 py-2 font-medium text-link">{t('learn.notStarted', { n: waiting.length })}</summary><ul lang="en" className="list-disc space-y-1 pl-6">{waiting.map((x) => <li key={x.topicId}>{x.topic} <span className="text-muted">({x.chapter})</span></li>)}</ul></details>}
      </div>

      <div>
        <h3 className={heading}>{t('learn.chapters')}</h3>
        {finished.length ? <ul lang="en" className="list-disc pl-6">{finished.map((c) => <li key={c.chapter}>{c.chapter}</li>)}</ul> : <p className="text-muted">{t('learn.noChapters')}</p>}
      </div>

      <div>
        <h3 className={heading}>{t('work.ofStudent')}</h3>
        {work.error && <ErrorNote message={work.error} onRetry={work.reload} />}
        {work.data && (work.data.length === 0 ? <p className="text-muted">{t('work.noneForStudent')}</p> : (
          <ul className="space-y-2">
            {work.data.map((a) => {
              const at = a.students.find((s) => s.id === studentId)?.submittedAt
              return <li key={a.id}><Link lang="en" to="/assignments" className="text-link underline">{a.title}</Link> <span className="text-sm text-muted">{at ? t('work.submitted', { time: time(at) }) : t('work.waiting')}</span></li>
            })}
          </ul>
        ))}
      </div>

      <details>
        <summary className="min-h-11 py-2 font-medium text-link">{t('learn.history')}</summary>
        {data.activity.length === 0 ? <p className="text-muted">{t('learn.noHistory')}</p> : (
          <ol className="mt-2 space-y-2">
            {data.activity.map((a) => <li key={`${a.kind}/${a.at}`}>{t(`learn.kind.${a.kind}`)}: <span lang="en">{a.topic}</span> <span className="text-sm text-muted">{[date(a.at), a.minutes !== null && t('learn.minutes', { n: a.minutes }), a.answers > 0 && t('learn.right', { correct: a.correct, n: a.answers })].filter(Boolean).join(', ')}</span></li>)}
          </ol>
        )}
        {data.rescues.length > 0 && (
          <>
            <h3 className="mt-6 mb-2 text-lg">{t('learn.rescues')}</h3>
            <ol className="space-y-2">{data.rescues.map((r) => <li key={r.at}>{t('learn.rescueLine', { gap: r.gap, concept: r.concept })} <span className="text-sm text-muted">{t(r.resolved ? 'learn.rescued' : 'learn.notRescued')}, {date(r.at)}</span></li>)}</ol>
          </>
        )}
      </details>
      {editing && <StatusDialog topic={editing} onSave={(status, reason) => decide(editing.topicId, status, reason)} onClose={() => setEditing(null)} />}
    </section>
  )
}

function StatusDialog({ topic, onSave, onClose }: { topic: TopicLearning; onSave: (status: LearningStatus, reason: string) => Promise<string | null>; onClose: () => void }) {
  const t = useWords()
  const [status, setStatus] = useState<LearningStatus>(topic.status ?? 'On track')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const problem = await onSave(status, reason)
    setBusy(false)
    if (problem) setError(problem)
    else onClose()
  }
  return (
    <Dialog title={t('learn.changeFor', { topic: topic.topic })} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {topic.suggested && <p>{t('learn.suggested', { status: t(`term.${topic.suggested}`) })}</p>}
        <fieldset>
          <legend className="font-medium">{t('learn.status')}</legend>
          {LEARNING_STATUSES.map((s) => <label key={s} className="flex min-h-11 items-center gap-3"><input type="radio" name="status" className="size-5 accent-link" checked={status === s} onChange={() => setStatus(s)} />{t(`term.${s}`)}</label>)}
        </fieldset>
        <Field label={t('learn.reason')} hint={t('learn.reasonHint')}>{(p) => <textarea {...p} required={status !== topic.suggested} rows={3} maxLength={1000} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary" disabled={busy}>{t('common.save')}</Button></div>
      </form>
    </Dialog>
  )
}
