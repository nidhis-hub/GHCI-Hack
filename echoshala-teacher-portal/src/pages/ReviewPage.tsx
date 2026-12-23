import { CircleCheck, CircleDashed, PencilLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { SECTION_KEYS, type Decision, type EchoMap, type EchoMapContent, type SectionKey, type VerificationReport } from '../../shared/echomap.ts'
import type { AuditEntry } from '../../shared/portal.ts'
import { ApproveDialog, ChangesDialog, RejectDialog } from '../components/echomap/DecisionDialogs.tsx'
import { CompareDialog, EditsDialog } from '../components/echomap/ChangeList.tsx'
import { AudioPanel } from '../components/echomap/AudioPanel.tsx'
import { LessonPreview } from '../components/echomap/LessonPreview.tsx'
import { ReportPanel } from '../components/echomap/ReportPanel.tsx'
import { SectionPanel } from '../components/echomap/SectionPanel.tsx'
import { Badge } from '../components/ui/Badge.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Dialog } from '../components/ui/Dialog.tsx'
import { ErrorNote, Loading, SampleNote } from '../components/ui/Feedback.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useServerWords, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, messageOf } from '../lib/api.ts'
import type { Key } from '../i18n/en.ts'
import type { Vars } from '../i18n/translate.ts'

interface Detail { map: EchoMap; audit: AuditEntry[]; reports: VerificationReport[]; decisions: Decision[] }

/** Finds a quote even if spacing or capitals differ. */
function locate(passage: string, quote: string): [number, number] | null {
  if (!quote.trim()) return null
  const pattern = quote.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')
  const match = new RegExp(pattern, 'i').exec(passage)
  return match && [match.index, match.index + match[0].length]
}

export function ReviewPage() {
  const { id } = useParams()
  const { data, error, reload, setData } = useResource<Detail>(`/echomaps/${id}`)
  if (!data) return <Loading error={error} onRetry={reload} />
  return <Workspace key={data.map.id} detail={data} onDetail={setData} />
}

function Workspace({ detail, onDetail }: { detail: Detail; onDetail: (detail: Detail) => void }) {
  const t = useWords()
  const say = useServerWords()
  const { time } = useDates()
  const { config, notify } = useSession()
  const { map, audit, reports } = detail
  const version = map.versions.at(-1)!
  const { reference, reviews } = version
  const [draft, setDraft] = useState<EchoMapContent | null>(null)
  const [section, setSection] = useState<SectionKey>('concepts')
  const [quote, setQuote] = useState('')
  const [dialog, setDialog] = useState<'approve' | 'reject' | 'changes' | 'preview' | 'edits' | 'compare' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const passage = useRef<HTMLDivElement>(null)
  const sectionHeading = useRef<HTMLHeadingElement>(null)

  const content = draft ?? version.content
  const dirty = draft !== null
  const closed = version.status === 'Approved' || version.status === 'Rejected'
  const live = config.ai.mode === 'live'
  const openFlags = (k: SectionKey) => version.flags.filter((f) => f.section === k && !f.dismissed).length
  const verified = SECTION_KEYS.filter((k) => reviews[k].state === 'verified').length
  const marked = SECTION_KEYS.filter((k) => reviews[k].state === 'changes')
  const ready = verified === SECTION_KEYS.length
  const published = map.versions.findLast((v) => v.status === 'Approved')
  const blocker = useBlocker(dirty)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  /** Runs one server action, or saves the edits if `path` is empty. Returns an error message, or null if it worked. */
  async function act(path: string, body: object, ...done: [Key, Vars?]): Promise<string | null> {
    setBusy(true)
    setError(null)
    try {
      onDetail(await (path ? api.post<Detail>(`/echomaps/${map.id}/${path}`, body) : api.patch<Detail>(`/echomaps/${map.id}`, body)))
      notify(...done)
      return null
    } catch (e) {
      return messageOf(e)
    } finally {
      setBusy(false)
    }
  }
  const run = async (path: string, body: object, ...done: [Key, Vars?]) => {
    const problem = await act(path, body, ...done)
    setError(problem)
    return !problem
  }

  async function save() {
    if (await run('', { content: draft, baseUpdatedAt: version.updatedAt }, closed ? 'review.savedVersion' : 'review.savedDraft', { n: version.version + 1 })) setDraft(null)
  }
  async function verify() {
    if (!(await run('review', { section, verified: true }, 'review.sectionVerified', { section: t(`section.${section}`) }))) return
    const next = SECTION_KEYS.find((k) => k !== section && reviews[k].state !== 'verified')
    if (next) openSection(next)
  }
  async function requestChanges(body: { sections: { section: SectionKey; comment: string }[]; reason: string }) {
    const problem = await act('request-revision', body, 'review.requested')
    if (!problem && live) void run('redraft', {}, 'review.redraftReady')
    return problem
  }
  function openSection(next: SectionKey) {
    setSection(next)
    requestAnimationFrame(() => sectionHeading.current?.focus())
  }
  function showSource(text: string) {
    setQuote(text)
    requestAnimationFrame(() => {
      passage.current?.focus()
      passage.current?.querySelector('mark')?.scrollIntoView({ block: 'nearest' })
    })
  }

  const range = locate(version.passage, quote)
  const review = reviews[section]

  return (
    <>
      <PageHeader
        title={reference.topic}
        titleLang="en"
        above={<Link to="/echomaps" className="mb-2 inline-block min-h-8 font-medium text-link hover:underline">{t('review.back')}</Link>}
        intro={<>{t('ref.chapter', { n: reference.chapterNumber })} <span lang="en">{reference.chapterName}. {reference.textbook}</span>, {t('ref.pageOf')} <span lang="en">{reference.page}</span></>}
        actions={<Button onClick={() => setDialog('preview')}>{t('review.preview')}</Button>}
      />

      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Badge status={version.status} />
          <span>{t('review.version', { n: version.version })}</span>
          <span className="text-muted">{t('review.changed', { time: time(version.updatedAt) })}</span>
          {published && published !== version && <span className="font-medium text-good">{t('review.stillHave', { n: published.version })}</span>}
        </div>
        {version.status === 'Approved' && <p>{t('review.verifiedBy', { name: version.verifiedBy ?? '', time: time(version.approvedAt!) })} {t('review.editStarts')}</p>}
        {!closed && version.submittedAt && <p>{t('review.submittedBy', { name: version.submittedBy ?? '', time: time(version.submittedAt) })}</p>}
        {version.status === 'Rejected' && <p><strong className="font-medium">{t('review.rejected')}</strong> {version.rejectionReason}</p>}
        {version.generator.mode === 'sample' && <SampleNote>{t('review.demo')}</SampleNote>}
        {error && <ErrorNote message={error} />}
        {marked.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-warn-soft px-4 py-3">
            <p className="flex-1">{t('review.waiting', { sections: marked.map((k) => t(`section.${k}`)).join(', ') })} {live ? '' : t('review.byHand')}</p>
            {live && <Button disabled={busy || dirty} onClick={() => void run('redraft', {}, 'review.redraftReady')}>{t(busy ? 'review.working' : 'review.redraft')}</Button>}
          </div>
        )}
      </div>

      <div className="mb-6 space-y-3">
        {reports[0] && <ReportPanel report={reports[0]} closed={closed} busy={busy || dirty} onCheck={() => void run('verify', {}, 'report.done')} />}
        {published && <AudioPanel key={published.version} mapId={map.id} />}
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-6 xl:self-start">
          <div ref={passage} tabIndex={0} role="region" aria-label={t('review.passageLabel')} className="panel max-h-72 overflow-y-auto p-5 xl:max-h-[calc(100vh-3rem)]">
            <h2 className="mb-3 text-lg">{t('new.passage')}</h2>
            <p lang="en" className="leading-8">{range ? <>{version.passage.slice(0, range[0])}<mark className="rounded bg-mark px-0.5 text-ink">{version.passage.slice(...range)}</mark>{version.passage.slice(range[1])}</> : version.passage}</p>
            {quote && !range && <p role="status" className="mt-3 text-warn">{t('review.quoteMissing')}</p>}
          </div>
        </div>

        <div className="min-w-0">
          <nav aria-label={t('review.sections')} className="mb-6">
            <p className="mb-2 text-muted">{t('review.verifiedCount', { done: verified, n: SECTION_KEYS.length })}</p>
            <ul className="flex flex-wrap gap-2">
              {SECTION_KEYS.map((k) => {
                const state = reviews[k].state
                const Icon = state === 'verified' ? CircleCheck : state === 'changes' ? PencilLine : CircleDashed
                const count = openFlags(k)
                return (
                  <li key={k}>
                    <button type="button" aria-current={section === k} onClick={() => openSection(k)} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1.5 font-medium ${section === k ? 'border-heading bg-brand text-on-brand' : 'border-control bg-surface hover:bg-sky'}`}>
                      <Icon aria-hidden className={`size-4 ${section === k ? '' : state === 'verified' ? 'text-good' : state === 'changes' ? 'text-warn' : 'text-muted'}`} />
                      {t(`section.${k}`)}
                      <span className="sr-only">, {t(state === 'verified' ? 'review.stateVerified' : state === 'changes' ? 'review.stateChanges' : 'review.stateNot')}</span>
                      {count > 0 && <span className="rounded-full bg-warn-soft px-2 text-sm text-warn">{t('count.flags', { n: count })}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <h2 ref={sectionHeading} tabIndex={-1} className="mb-4 text-2xl outline-none">{t(`section.${section}`)}</h2>
          {review.comment && <p className="mb-4 rounded-xl bg-sky px-4 py-3"><strong className="font-medium">{t('review.comment')}</strong> {review.comment}</p>}
          <SectionPanel key={section} section={section} content={content} flags={version.flags.filter((f) => f.section === section)} flagsLocked={dirty || closed || busy} onChange={setDraft} onToggleFlag={(f) => void run('flag', { flagId: f.id, dismissed: !f.dismissed }, f.dismissed ? 'review.flagReopened' : 'review.flagDismissed')} onShowSource={showSource} />

          <div className="z-10 mt-8 md:sticky md:bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-canvas py-4">
            {dirty ? (
              <>
                <p className="flex-1 font-medium">{t('review.unsaved')}</p>
                <Button disabled={busy} onClick={() => setDraft(null)}>{t('review.discard')}</Button>
                <Button variant="primary" disabled={busy} onClick={() => void save()}>{t(closed ? 'review.saveNew' : 'review.saveDraft')}</Button>
              </>
            ) : closed ? (
              <p className="text-muted">{t('review.editToStart', { n: version.version + 1 })}</p>
            ) : (
              <>
                {review.state === 'verified'
                  ? <Button disabled={busy} onClick={() => void run('review', { section, verified: false }, 'review.sectionReopened', { section: t(`section.${section}`) })}>{t('review.reopen')}</Button>
                  : <Button variant={ready ? 'secondary' : 'primary'} disabled={busy || openFlags(section) > 0} onClick={() => void verify()}>{t('review.verify', { section: t(`section.${section}`).toLowerCase() })}</Button>}
                <p className="min-w-56 flex-1 text-sm text-muted">{openFlags(section) > 0 ? t('review.fixFlags') : ready ? t('review.allVerified') : ''}</p>
                <Button variant="danger" disabled={busy} onClick={() => setDialog('reject')}>{t('review.reject')}</Button>
                <Button disabled={busy} onClick={() => setDialog('changes')}>{t('review.request')}</Button>
                {!version.submittedAt && marked.length === 0 && <Button disabled={busy} onClick={() => void run('submit', {}, 'review.submitted')}>{t('review.submit')}</Button>}
                <Button variant={ready ? 'primary' : 'secondary'} disabled={busy || !ready} onClick={() => setDialog('approve')}>{t('review.approve')}</Button>
              </>
            )}
          </div>

          <details className="mt-6">
            <summary className="min-h-11 py-2 font-medium text-link">{t('review.history', { versions: t('count.versions', { n: map.versions.length }) })}</summary>
            <div className="mt-2 mb-4 flex flex-wrap gap-3">
              <Button onClick={() => setDialog('edits')}>{t('edits.show')}</Button>
              {map.versions.length > 1 && <Button onClick={() => setDialog('compare')}>{t('compare.show')}</Button>}
            </div>
            <ol className="space-y-3">
              {audit.map((a) => <li key={a.id} className="border-l-2 border-control pl-4"><p className="font-medium">{say('action', a.action)}</p><p className="break-words">{say('detail', a.detail)}</p><p className="text-sm text-muted">{a.by}, {time(a.at)}</p></li>)}
              {[...map.versions].reverse().map((v) => <li key={v.version} className="border-l-2 border-control pl-4"><p className="font-medium">{t('review.versionStatus', { n: v.version, status: t(`term.${v.status}`) })}</p><p className="text-sm text-muted">{v.generator.mode === 'manual' ? t('review.manual', { time: time(v.generatedAt) }) : v.generator.mode === 'sample' ? t('review.fromSample', { time: time(v.generatedAt) }) : t('review.drafted', { time: time(v.generatedAt), model: v.generator.model })}</p></li>)}
            </ol>
          </details>
        </div>
      </div>

      {dialog === 'preview' && <LessonPreview topic={reference.topic} content={content} onClose={() => setDialog(null)} />}
      {dialog === 'edits' && <EditsDialog mapId={map.id} onClose={() => setDialog(null)} />}
      {dialog === 'compare' && <CompareDialog versions={map.versions} onClose={() => setDialog(null)} />}
      {dialog === 'approve' && <ApproveDialog onClose={() => setDialog(null)} onSubmit={(b) => act('approve', b, 'review.approvedDone')} />}
      {dialog === 'reject' && <RejectDialog onClose={() => setDialog(null)} onSubmit={(b) => act('reject', b, 'review.rejectedDone')} />}
      {dialog === 'changes' && <ChangesDialog initial={section} live={live} onClose={() => setDialog(null)} onSubmit={requestChanges} />}
      {blocker.state === 'blocked' && (
        <Dialog title={t('review.leaveTitle')} onClose={() => blocker.reset()}>
          <p>{t('review.leaveText')}</p>
          <div className="mt-6 flex justify-end gap-3"><Button variant="danger" onClick={() => blocker.proceed()}>{t('review.leave')}</Button><Button variant="primary" onClick={() => blocker.reset()}>{t('review.stay')}</Button></div>
        </Dialog>
      )}
    </>
  )
}
