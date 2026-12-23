import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LANGUAGE_NAMES, type StudentDetail } from '../../shared/portal.ts'
import { Facts } from '../components/settings/Cards.tsx'
import { AccessibilityBadge } from '../components/students/AccessibilityBadge.tsx'
import { LearningPanel } from '../components/students/LearningPanel.tsx'
import { MaterialsPanel } from '../components/students/MaterialsPanel.tsx'
import { PinDialog } from '../components/students/PinDialog.tsx'
import { StudentDialog } from '../components/students/StudentDialog.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useLive } from '../hooks/useLive.ts'
import { useResource } from '../hooks/useResource.ts'

export function StudentPage() {
  const { id } = useParams()
  const t = useWords()
  const { date } = useDates()
  const { data, error, reload } = useResource<StudentDetail>(`/teacher/students/${id}`)
  useLive(reload)
  const [editing, setEditing] = useState(false)
  const [pin, setPin] = useState(false)
  if (!data) return <Loading error={error} onRetry={reload} />
  const { student, completed } = data
  const { chapter, done, total, percent } = student.progress
  const blind = student.accessibility === 'Blind'

  return (
    <div className="max-w-3xl">
      <PageHeader title={student.alias} above={<Link to="/students" className="mb-2 inline-block min-h-8 font-medium text-link hover:underline">{t('student.back')}</Link>} actions={<><Button onClick={() => setPin(true)}>{t('student.pin')}</Button><Button onClick={() => setEditing(true)}>{t('student.edit')}</Button></>} />
      <section aria-labelledby="chapter" className="panel p-6">
        <h2 id="chapter" className="text-base font-normal text-muted">{t('students.chapter')}</h2>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="text-2xl font-semibold text-heading">{chapter ? <span lang="en">{chapter}</span> : t('students.notStarted')}</p>
          <p className="text-3xl font-semibold text-heading">{percent}%</p>
        </div>
        {chapter && (
          <>
            <progress aria-label={t('students.progressIn', { chapter })} value={percent} max={100} className="mt-4 block h-2.5 w-full overflow-hidden rounded-full" />
            <p className="mt-2 text-muted">{t('student.doneOf', { done, n: total })}</p>
          </>
        )}
      </section>

      <section aria-labelledby="lessons" className="mt-10">
        <h2 id="lessons" className="mb-4 text-2xl">{t('student.lessons')}</h2>
        {completed.length === 0 ? <p className="text-muted">{t('student.noLessons')}</p> : (
          <ul className="panel divide-y divide-line">
            {completed.map((c) => (
              <li key={c.lesson} className="flex items-center gap-3 px-5 py-3">
                <CircleCheck aria-hidden className="size-5 shrink-0 text-good" />
                <span lang="en" className="min-w-0 flex-1">{c.lesson}</span>
                <span className="shrink-0 text-sm text-muted">{date(c.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <LearningPanel studentId={student.id} />

      <details className="mt-8">
        <summary className="min-h-11 py-2 font-medium text-link">{t(blind ? 'student.more' : 'student.moreShort')}</summary>
        <div className="mt-3 space-y-6">
          <div className="panel px-6 py-3">
            <Facts rows={[
              [t('student.id'), student.code], [t('students.class'), t(`term.${student.grade ?? 'Not specified'}`)], [t('student.language'), <span lang={student.language}>{LANGUAGE_NAMES[student.language]}</span>],
              [t('student.profile'), <AccessibilityBadge profile={student.accessibility} />], [t('student.signedUp'), student.registeredAt ? date(student.registeredAt) : t('account.notRecorded')],
            ]} />
          </div>
          {blind && <MaterialsPanel detail={data} />}
        </div>
      </details>
      {student.synthetic && <div className="mt-6"><SampleNote>{t('students.demo')}</SampleNote></div>}
      {pin && <PinDialog student={student} onClose={() => setPin(false)} />}
      {editing && <StudentDialog student={student} onSaved={reload} onClose={() => setEditing(false)} />}
    </div>
  )
}
