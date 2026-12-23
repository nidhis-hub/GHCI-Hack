import { Link } from 'react-router-dom'
import { STATUSES } from '../../shared/echomap.ts'
import type { Dashboard } from '../../shared/portal.ts'
import { MapList } from '../components/echomap/MapList.tsx'
import { StudentTable } from '../components/students/StudentTable.tsx'
import { Empty, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Rich } from '../components/ui/Rich.tsx'
import { useDates, useServerWords, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useLive } from '../hooks/useLive.ts'
import { useResource } from '../hooks/useResource.ts'

export function DashboardPage() {
  const { teacher } = useSession()
  const t = useWords()
  const say = useServerWords()
  const { time } = useDates()
  const { data, error, reload } = useResource<Dashboard>('/teacher/dashboard')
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
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
          {([['teach.students', data.totals.students], ['dash.chapters', data.totals.chapters], ['dash.topics', data.totals.topics], ['dash.assignments', data.openAssignments]] as const).map(([label, n]) => (
            <div key={label} className="flex items-baseline gap-2"><dt className="text-muted">{t(label)}</dt><dd className="text-xl font-semibold text-heading">{n}</dd></div>
          ))}
        </dl>
        <div className="mt-2"><SampleNote>{t('dash.demo')}</SampleNote></div>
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
          <MapList maps={data.recent} />
        </section>
      </div>

      <div className="grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="generated-heading" className="min-w-0">
          <h2 id="generated-heading" className="mb-4 text-2xl">{t('dash.generated')}</h2>
          <MapList maps={data.generated} by="generatedAt" />
        </section>
        <section aria-labelledby="approved-heading" className="min-w-0">
          <h2 id="approved-heading" className="mb-4 text-2xl">{t('dash.approved')}</h2>
          {data.approved.length === 0 ? <p className="text-muted">{t('dash.noApproved')}</p> : <MapList maps={data.approved} />}
        </section>
        <section aria-labelledby="activity-heading" className="min-w-0">
          <h2 id="activity-heading" className="mb-4 text-2xl">{t('dash.activity')}</h2>
          {data.activity.length === 0 ? <p className="text-muted">{t('activity.empty')}</p> : (
            <ol className="space-y-3">
              {data.activity.map((a) => (
                <li key={a.id} className="border-l-2 border-control pl-4">
                  <p className="font-medium">{say('action', a.action)}{a.topic && <>: <span lang="en">{a.topic}</span></>}{a.kind === 'students' && ` (${students.find((s) => s.id === a.target)?.alias ?? a.target})`}</p>
                  <p className="text-sm text-muted">{a.by}, {time(a.at)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      </div>
    </>
  )
}
