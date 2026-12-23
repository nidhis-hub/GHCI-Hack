import { useState, type FormEvent } from 'react'
import type { Assignment, AssignmentInput, CatalogueChapter, StudentRecord, Submission } from '../../shared/portal.ts'
import { Button } from '../components/ui/Button.tsx'
import { Dialog } from '../components/ui/Dialog.tsx'
import { Empty, ErrorNote, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useLive } from '../hooks/useLive.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, messageOf } from '../lib/api.ts'
import { en } from '../i18n/en.ts'

export function AssignmentsPage() {
  const t = useWords()
  const { date } = useDates()
  const { notify } = useSession()
  const { data, error, reload } = useResource<Assignment[]>('/teacher/assignments')
  const students = useResource<StudentRecord[]>('/teacher/students')
  const chapters = useResource<CatalogueChapter[]>('/catalogue')
  useLive(reload)
  const [view, setView] = useState<Assignment['status']>('Open')
  const [form, setForm] = useState<Assignment | 'new' | null>(null)
  const [reading, setReading] = useState<Assignment | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const failed = error ?? students.error ?? chapters.error
  if (!data || !students.data || !chapters.data) return <Loading error={failed} onRetry={() => { reload(); students.reload(); chapters.reload() }} />
  const shown = data.filter((a) => a.status === view)

  async function setStatus(a: Assignment, status: Assignment['status']) {
    setProblem(null)
    try {
      await api.patch(`/teacher/assignments/${a.id}`, { status })
      notify('work.saved')
      reload()
    } catch (e) {
      setProblem(messageOf(e))
    }
  }

  return (
    <>
      <PageHeader title={t('nav.assignments')} intro={t('assign.intro')} actions={<Button variant="primary" disabled={students.data.length === 0} onClick={() => setForm('new')}>{t('work.new')}</Button>} />
      {students.data.length === 0 && <p className="mb-6 text-muted">{t('work.noStudents')}</p>}
      <div role="group" aria-label={t('work.show')} className="mb-6 flex gap-2">
        {(['Open', 'Closed'] as const).map((s) => <Button key={s} variant={view === s ? 'primary' : 'secondary'} aria-pressed={view === s} onClick={() => setView(s)}>{t(s === 'Open' ? 'work.open' : 'work.closed')} ({data.filter((a) => a.status === s).length})</Button>)}
      </div>
      {problem && <div className="mb-4"><ErrorNote message={problem} /></div>}
      {shown.length === 0 ? <Empty>{t('work.none')}</Empty> : (
        <ul className="max-w-3xl space-y-4">
          {shown.map((a) => (
            <li key={a.id} className="panel p-5">
              <h2 className="text-lg">{a.title}</h2>
              <p className="mt-1 text-sm text-muted"><span lang="en">{a.topic}</span>{a.dueOn && `. ${t('work.dueOn', { date: date(a.dueOn) })}`}</p>
              {a.prerequisite && <p className="mt-2">{t('work.reviseFirst', { topic: a.prerequisite })}</p>}
              <p className="mt-2 whitespace-pre-wrap">{a.instructions}</p>
              <p className="mt-3 font-medium">{t('work.handedIn', { done: a.students.filter((s) => s.submittedAt).length, n: a.students.length })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button aria-label={t('work.seeFor', { title: a.title })} onClick={() => setReading(a)}>{t('work.see')}</Button>
                {a.status === 'Open' && <Button aria-label={`${t('work.edit')}: ${a.title}`} onClick={() => setForm(a)}>{t('work.edit')}</Button>}
                <Button aria-label={`${t(a.status === 'Open' ? 'work.close' : 'work.reopen')}: ${a.title}`} onClick={() => void setStatus(a, a.status === 'Open' ? 'Closed' : 'Open')}>{t(a.status === 'Open' ? 'work.close' : 'work.reopen')}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4"><SampleNote>{t('work.demo')}</SampleNote></div>
      {form && <AssignmentDialog assignment={form === 'new' ? null : form} students={students.data} chapters={chapters.data} onClose={() => setForm(null)} onSaved={() => { notify(form === 'new' ? 'work.assigned' : 'work.saved'); setForm(null); setView('Open'); reload() }} />}
      {reading && <WorkDialog assignment={reading} onClose={() => setReading(null)} />}
    </>
  )
}

function AssignmentDialog({ assignment, students, chapters, onSaved, onClose }: { assignment: Assignment | null; students: StudentRecord[]; chapters: CatalogueChapter[]; onSaved: () => void; onClose: () => void }) {
  const t = useWords()
  const [form, setForm] = useState({
    title: assignment?.title ?? '', instructions: assignment?.instructions ?? '', topicId: assignment?.topicId ?? '', prerequisiteTopicId: assignment?.prerequisiteTopicId ?? '',
    dueOn: assignment?.dueOn ?? '', studentIds: assignment?.students.map((s) => s.id) ?? [],
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const topics = (except = '') => chapters.map((c) => <optgroup key={c.name} label={c.name}>{c.topics.filter((x) => x.id !== except).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>)
  const all = form.studentIds.length === students.length

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!form.studentIds.length) return setError(en['msg.error.students'])
    setBusy(true)
    setError(null)
    const body: AssignmentInput = { ...form, prerequisiteTopicId: form.prerequisiteTopicId || null, dueOn: form.dueOn || null }
    try {
      await (assignment ? api.patch(`/teacher/assignments/${assignment.id}`, body) : api.post('/teacher/assignments', body))
      onSaved()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  return (
    <Dialog wide title={t(assignment ? 'work.edit' : 'work.new')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t('assign.title')}>{(p) => <input {...p} required maxLength={120} className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('work.topic')}>{(p) => <select {...p} required className="field" value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value, prerequisiteTopicId: form.prerequisiteTopicId === e.target.value ? '' : form.prerequisiteTopicId })}><option value="">{t('work.chooseTopic')}</option>{topics()}</select>}</Field>
          <Field label={t('work.prerequisite')}>{(p) => <select {...p} className="field" value={form.prerequisiteTopicId} onChange={(e) => setForm({ ...form, prerequisiteTopicId: e.target.value })}><option value="">{t('work.noPrerequisite')}</option>{topics(form.topicId)}</select>}</Field>
        </div>
        <Field label={t('work.instructions')}>{(p) => <textarea {...p} required rows={5} maxLength={3000} className="field" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />}</Field>
        <div className="max-w-60"><Field label={t('work.due')}>{(p) => <input {...p} type="date" className="field" value={form.dueOn} onChange={(e) => setForm({ ...form, dueOn: e.target.value })} />}</Field></div>
        <fieldset>
          <legend className="font-medium">{t('work.students')}</legend>
          <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-link" checked={all} onChange={() => setForm({ ...form, studentIds: all ? [] : students.map((s) => s.id) })} />{t('work.selectAll')}</label>
          <div className="grid gap-x-6 sm:grid-cols-2">
            {students.map((s) => <label key={s.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-link" checked={form.studentIds.includes(s.id)} onChange={(e) => setForm({ ...form, studentIds: e.target.checked ? [...form.studentIds, s.id] : form.studentIds.filter((x) => x !== s.id) })} />{s.alias}</label>)}
          </div>
        </fieldset>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary" disabled={busy}>{t(assignment ? 'common.save' : 'work.submit')}</Button></div>
      </form>
    </Dialog>
  )
}

function WorkDialog({ assignment, onClose }: { assignment: Assignment; onClose: () => void }) {
  const t = useWords()
  const { time } = useDates()
  const { data, error, reload } = useResource<Submission[]>(`/teacher/assignments/${assignment.id}/submissions`)
  return (
    <Dialog wide title={assignment.title} onClose={onClose}>
      {!data ? <Loading error={error} onRetry={reload} /> : (
        <ul className="divide-y divide-line">
          {assignment.students.map((s) => {
            const work = data.filter((w) => w.studentId === s.id)
            return (
              <li key={s.id} className="py-4">
                <h3 className="font-medium">{s.alias}</h3>
                {work.length === 0 ? <p className="text-muted">{t('work.waiting')}</p> : work.map((w) => <div key={w.id} className="mt-2 border-l-4 border-cyan pl-4"><p className="whitespace-pre-wrap">{w.kind === 'text' ? w.body : t('work.voiceLater')}</p><p className="text-sm text-muted">{t('work.submitted', { time: time(w.at) })}</p></div>)}
              </li>
            )
          })}
        </ul>
      )}
    </Dialog>
  )
}
