import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { STATUSES, type MapStatus } from '../../shared/echomap.ts'
import type { MapSummary } from '../../shared/portal.ts'
import { Badge } from '../components/ui/Badge.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { Empty, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useResource } from '../hooks/useResource.ts'
import type { Key } from '../i18n/en.ts'

const sorts: Record<string, [Key, (a: MapSummary, b: MapSummary) => number]> = {
  date: ['maps.newest', (a, b) => b.updatedAt.localeCompare(a.updatedAt)],
  chapter: ['ref.chapterNumber', (a, b) => a.reference.chapterNumber - b.reference.chapterNumber],
  status: ['maps.status', (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)],
}

export function LibraryPage() {
  const t = useWords()
  const { date } = useDates()
  const { data, error, reload } = useResource<MapSummary[]>('/maps')
  // Filters live in the address, so a filtered view can be linked and survives "back".
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const set = (key: string, value: string) => setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p }, { replace: true })
  const [query, subject, textbook, status, sort] = ['q', 'subject', 'textbook', 'status', 'sort'].map(get)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data ?? [])
      .filter((m) => !q || (/^\d+$/.test(q) ? m.reference.chapterNumber === Number(q) : `${m.reference.chapterName} ${m.reference.topic}`.toLowerCase().includes(q)))
      .filter((m) => (!subject || m.reference.subject === subject) && (!textbook || m.reference.textbook === textbook) && (!status || m.status === status))
      .sort((sorts[sort] ?? sorts.date)[1])
  }, [data, query, subject, textbook, status, sort])

  if (!data) return <Loading error={error} onRetry={reload} />
  const choices = (key: 'subject' | 'textbook') => [...new Set(data.map((m) => m.reference[key]))].sort()
  const filter = (label: string, key: string, value: string, options: string[], show = (o: string) => <option key={o} lang="en">{o}</option>) => (
    <Field label={label}>{(p) => <select {...p} className="field" value={value} onChange={(e) => set(key, e.target.value)}><option value="">{t('common.all')}</option>{options.map((o) => show(o))}</select>}</Field>
  )

  return (
    <>
      <PageHeader title={t('nav.echomaps')} intro={t('maps.intro')} actions={<FlowButton to="/echomaps/new">{t('maps.draft')}</FlowButton>} />
      <search className="mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Field label={t('maps.search')}>{(p) => <input {...p} type="search" className="field" value={query} onChange={(e) => set('q', e.target.value)} />}</Field>
        {filter(t('ref.subject'), 'subject', subject, choices('subject'))}
        {filter(t('ref.textbook'), 'textbook', textbook, choices('textbook'))}
        {filter(t('maps.status'), 'status', status, [...STATUSES], (o) => <option key={o} value={o}>{t(`term.${o as MapStatus}`)}</option>)}
        <Field label={t('maps.sort')}>{(p) => <select {...p} className="field" value={sort || 'date'} onChange={(e) => set('sort', e.target.value)}>{Object.entries(sorts).map(([k, [label]]) => <option key={k} value={k}>{t(label)}</option>)}</select>}</Field>
      </search>
      <p role="status" className="mb-3 text-muted">{t('count.maps', { n: shown.length })}</p>
      {shown.length === 0 ? <Empty>{t('maps.none')}</Empty> : (
        <ul className="panel divide-y divide-line">
          {shown.map((m) => (
            <li key={m.id} className="grid gap-x-6 gap-y-3 p-5 md:grid-cols-[1fr_auto_auto] md:items-center">
              <div className="min-w-0">
                <h2 lang="en" className="text-lg">{m.reference.topic}</h2>
                <p>{t('ref.chapter', { n: m.reference.chapterNumber })} <span lang="en">{m.reference.chapterName}</span></p>
                <p className="text-sm text-muted"><span lang="en">{m.reference.subject}, {m.reference.textbook}.</span> {t('maps.generated', { generated: date(m.generatedAt), changed: date(m.updatedAt) })}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
                <Badge status={m.status} />
                {m.openFlags > 0 && <span className="text-sm text-warn">{t('count.openFlags', { n: m.openFlags })}</span>}
                {m.publishedVersion && m.publishedVersion !== m.version && <span className="text-sm text-good">{t('maps.live', { n: m.publishedVersion })}</span>}
              </div>
              <Link to={`/echomaps/${m.id}`} aria-label={t(m.status === 'Approved' || m.status === 'Rejected' ? 'maps.viewOne' : 'maps.reviewOne', { topic: m.reference.topic })} className={`${buttonStyles.secondary} md:min-w-28`}>{t(m.status === 'Approved' || m.status === 'Rejected' ? 'maps.view' : 'maps.review')}</Link>
            </li>
          ))}
        </ul>
      )}
      {data.some((m) => m.synthetic) && <div className="mt-4"><SampleNote>{t('maps.demo')}</SampleNote></div>}
    </>
  )
}
