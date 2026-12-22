import { Link } from 'react-router-dom'
import { STATUSES } from '../../shared/echomap.ts'
import type { Dashboard } from '../../shared/portal.ts'
import { StudentTable } from '../components/students/StudentTable.tsx'
import { Badge } from '../components/ui/Badge.tsx'
import { Empty, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Rich } from '../components/ui/Rich.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useLive } from '../hooks/useLive.ts'
import { useResource } from '../hooks/useResource.ts'

export function DashboardPage() {
  const { teacher } = useSession()
  const t = useWords()
  const { date } = useDates()
  const { data, error, reload } = useResource<Dashboard>('/dashboard')
  useLive(reload)
  if (!data) return <Loading error={error} onRetry={reload} />
  const { counts, students } = data
  const toReview = counts.Pending + counts['In Review'] + counts['Needs Revision']
  const next = data.recent.find((m) => m.status !== 'Approved' && m.status !== 'Rejected')
  const intro = t('dash.intro', { name: teacher.name, maps: t('count.maps', { n: toReview }), questions: t('count.questions', { n: data.openQuestions }) })

  return (
    <>
      <PageHeader
        title={t('nav.dashboard')}
        intro={<p><Rich text={intro} link={(words) => <Link to="/questions" className="font-medium text-link underline">{words}</Link>} /></p>}
        actions={next ? <FlowButton to={`/echomaps/${next.id}`}>{t('dash.continue')}</FlowButton> : <FlowButton to="/echomaps/new">{t('maps.draft')}</FlowButton>}
      />

      <div className={`flex gap-10 ${teacher.settings.dashboardFirst === 'students' ? 'flex-col-reverse' : 'flex-col'}`}>
      <section aria-labelledby="maps-heading">
        <h2 id="maps-heading" className="mb-4 text-2xl">{t('nav.echomaps')}</h2>
        <ul className="panel grid grid-cols-2 overflow-hidden sm:grid-cols-3 lg:grid-cols-6">
          {(['total', ...STATUSES] as const).map((key) => (
            <li key={key}>
              <Link to={key === 'total' ? '/echomaps' : `/echomaps?status=${encodeURIComponent(key)}`} className="flex h-full flex-col px-5 py-4 -outline-offset-4 hover:bg-sky">
                <span className="order-2 text-muted">{key === 'total' ? t('dash.total') : t(`term.${key}`)}</span>
                <span className="text-3xl font-semibold text-heading">{counts[key]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="students-heading" className="min-w-0">
          <h2 id="students-heading" className="mb-4 text-2xl">{t('teach.students')}</h2>
          {students.length === 0 ? <Empty>{t('students.none')}</Empty> : <StudentTable students={students.slice(0, 5)} />}
          <Link to="/students" className="mt-3 inline-block min-h-11 py-2 font-medium text-link underline">{t('dash.allStudents')}</Link>
          {students.some((s) => s.synthetic) && <SampleNote>{t('students.demo')}</SampleNote>}
        </section>

        <section aria-labelledby="recent-heading" className="min-w-0">
          <h2 id="recent-heading" className="mb-4 text-2xl">{t('dash.recent')}</h2>
          <ul className="space-y-1">
            {data.recent.map((m) => (
              <li key={m.id}>
                <Link to={`/echomaps/${m.id}`} className="block rounded-xl px-4 py-3 hover:bg-sky">
                  <span lang="en" className="mb-1.5 block font-medium text-heading">{m.reference.topic}</span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge status={m.status} /><span className="text-sm text-muted">{date(m.updatedAt)}{m.openFlags > 0 && `, ${t('count.flags', { n: m.openFlags })}`}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      </div>
    </>
  )
}
