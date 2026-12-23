import { useState } from 'react'
import { GRADES, type StudentRecord } from '../../shared/portal.ts'
import { ClassProgress } from '../components/students/ClassProgress.tsx'
import { StudentTable } from '../components/students/StudentTable.tsx'
import { AvatarStack } from '../components/ui/AvatarStack.tsx'
import { Empty, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useLive } from '../hooks/useLive.ts'
import { useResource } from '../hooks/useResource.ts'

/** Students appear here by signing up in the Student Portal. Teachers follow them, and never add them. */
export function StudentsPage() {
  const t = useWords()
  const { data, error, reload } = useResource<StudentRecord[]>('/teacher/students')
  useLive(reload)
  const [query, setQuery] = useState('')
  const [grade, setGrade] = useState<string>(useSession().teacher.settings.defaultGrade)
  if (!data) return <Loading error={error} onRetry={reload} />
  const q = query.trim().toLowerCase()
  const inClass = data.filter((s) => !grade || s.grade === grade)
  const shown = inClass.filter((s) => !q || `${s.alias} ${s.code}`.toLowerCase().includes(q))

  return (
    <>
      <PageHeader title={t('nav.students')} intro={t('students.intro')} actions={data.length > 0 && <AvatarStack students={data.slice(0, 6)} />} />
      {data.length === 0 ? <Empty>{t('students.none')}</Empty> : (
        <>
          <search className="mb-6 grid max-w-2xl gap-4 sm:grid-cols-[2fr_1fr]">
            <Field label={t('students.search')}>{(p) => <input {...p} type="search" className="field" value={query} onChange={(e) => setQuery(e.target.value)} />}</Field>
            <Field label={t('students.class')}>{(p) => <select {...p} className="field" value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">{t('common.all')}</option>{GRADES.map((g) => <option key={g} value={g}>{t(`term.${g}`)}</option>)}</select>}</Field>
          </search>
          {shown.length === 0 ? <Empty>{t('students.noMatch')}</Empty> : <StudentTable students={shown} all={data} />}
          <ClassProgress students={inClass} />
        </>
      )}
      {data.some((s) => s.synthetic) && <div className="mt-4"><SampleNote>{t('students.demo')}</SampleNote></div>}
    </>
  )
}
