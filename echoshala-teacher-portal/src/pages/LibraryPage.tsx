import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { STATUSES, type MapStatus } from '../../shared/echomap.ts'
import type { MapFilters, MapPage } from '../../shared/portal.ts'
import { Badge } from '../components/ui/Badge.tsx'
import { Button } from '../components/ui/Button.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { Empty, ErrorNote, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useResource } from '../hooks/useResource.ts'
import type { Key } from '../i18n/en.ts'

const SORTS: Record<string, Key> = { date: 'maps.newest', chapter: 'ref.chapterNumber', status: 'maps.status' }
const FILTERS = ['q', 'subject', 'textbook', 'status', 'sort', 'page']

export function LibraryPage() {
  const t = useWords()
  const { data: filters } = useResource<MapFilters>('/echomaps/filters')
  // Filters live in the address, so a filtered view can be linked and survives "back".
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const set = (key: string, value: string) => setParams((p) => { if (value) p.set(key, value); else p.delete(key); if (key !== 'page') p.delete('page'); return p }, { replace: true })
  const wanted = new URLSearchParams(FILTERS.flatMap((k) => (get(k) ? [[k, get(k)]] : []))).toString()

  // The address changes a moment after each key press, so the box keeps its own text.
  // `sent` tells our own change to the address from someone else's, such as a link.
  const inAddress = get('q')
  const [text, setText] = useState(inAddress)
  const [sent, setSent] = useState(inAddress)
  const [seen, setSeen] = useState(inAddress)
  if (inAddress !== seen) {
    setSeen(inAddress)
    if (inAddress !== sent) {
      setSent(inAddress)
      setText(inAddress)
    }
  }
  useEffect(() => {
    if (text === sent) return
    const timer = window.setTimeout(() => {
      setSent(text)
      setParams((p) => { if (text) p.set('q', text); else p.delete('q'); p.delete('page'); return p }, { replace: true })
    }, 200)
    return () => window.clearTimeout(timer)
  }, [text, sent, setParams])

  const filter = (label: string, key: string, options: string[], show = (o: string) => <option key={o} lang="en">{o}</option>) => (
    <Field label={label}>{(p) => <select {...p} className="field" value={get(key)} onChange={(e) => set(key, e.target.value)}><option value="">{t('common.all')}</option>{options.map((o) => show(o))}</select>}</Field>
  )

  return (
    <>
      <PageHeader title={t('nav.echomaps')} intro={t('maps.intro')} actions={<FlowButton to="/echomaps/new">{t('maps.draft')}</FlowButton>} />
      <search className="mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Field label={t('maps.search')}>{(p) => <input {...p} type="search" maxLength={200} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
        {filter(t('ref.subject'), 'subject', filters?.subjects ?? [])}
        {filter(t('ref.textbook'), 'textbook', filters?.textbooks ?? [])}
        {filter(t('maps.status'), 'status', [...STATUSES], (o) => <option key={o} value={o}>{t(`term.${o as MapStatus}`)}</option>)}
        <Field label={t('maps.sort')}>{(p) => <select {...p} className="field" value={get('sort') || 'date'} onChange={(e) => set('sort', e.target.value)}>{Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{t(label)}</option>)}</select>}</Field>
      </search>
      <Results query={wanted} onPage={(n) => set('page', n > 1 ? String(n) : '')} />
      {filters?.demo && <div className="mt-4"><SampleNote>{t('maps.demo')}</SampleNote></div>}
    </>
  )
}

function Results({ query, onPage }: { query: string; onPage: (page: number) => void }) {
  const t = useWords()
  const { date } = useDates()
  const { data: fresh, error, reload } = useResource<MapPage>(`/echomaps?${query}`)
  // The last results stay on screen while the next ones load.
  const [data, setData] = useState(fresh)
  if (fresh && fresh !== data) setData(fresh)
  const list = useRef<HTMLDivElement>(null)
  if (!data) return <Loading error={error} onRetry={reload} />
  const go = (page: number) => {
    onPage(page)
    list.current?.focus()
  }

  return (
    <div ref={list} tabIndex={-1} className="outline-none">
      {error && <div className="mb-3"><ErrorNote message={error} onRetry={reload} /></div>}
      <p role="status" className="mb-3 text-muted">{t('count.maps', { n: data.total })}{data.pages > 1 && `. ${t('maps.page', { n: data.page, pages: data.pages })}`}</p>
      {data.total === 0 ? <Empty>{t('maps.none')}</Empty> : (
        <ul className="panel divide-y divide-line">
          {data.items.map((m) => (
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
      {data.pages > 1 && (
        <nav aria-label={t('maps.pages')} className="mt-4 flex items-center justify-between gap-3">
          <Button disabled={data.page <= 1} onClick={() => go(data.page - 1)}>{t('maps.previous')}</Button>
          <Button disabled={data.page >= data.pages} onClick={() => go(data.page + 1)}>{t('maps.next')}</Button>
        </nav>
      )}
    </div>
  )
}
