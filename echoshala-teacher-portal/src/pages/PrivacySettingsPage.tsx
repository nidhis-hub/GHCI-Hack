import { Bot, Database, FileText, KeyRound, UserRound, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { DataRequest, SessionInfo } from '../../shared/portal.ts'
import { ActivityList } from '../components/settings/ActivityList.tsx'
import { Card, Facts } from '../components/settings/Cards.tsx'
import { SettingsTabs } from '../components/settings/SettingsTabs.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Dialog } from '../components/ui/Dialog.tsx'
import { ErrorNote, Loading } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import type { Key } from '../i18n/en.ts'
import { useDates, useServerWords, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import { useResource } from '../hooks/useResource.ts'
import { api, messageOf } from '../lib/api.ts'

interface PrivacyData { sessions: SessionInfo[]; requests: DataRequest[] }
type Update = (data: PrivacyData) => void

const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1.5 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>

function useAction() {
  const { notify } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(work: () => Promise<void>, done: Key) {
    setBusy(true)
    setError(null)
    try {
      await work()
      notify(done)
      return true
    } catch (e) {
      setError(messageOf(e))
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

function PasswordForm({ onUpdate }: { onUpdate: Update }) {
  const t = useWords()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const { busy, error, run } = useAction()
  const mismatch = repeat !== '' && repeat !== next
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (next !== repeat) return
    if (await run(async () => onUpdate(await api.post<PrivacyData>('/me/password', { current, next })), 'security.changed')) { setCurrent(''); setNext(''); setRepeat('') }
  }
  const input = (value: string, set: (v: string) => void, autoComplete: string) => (p: { id: string }) => <input {...p} type="password" required minLength={autoComplete === 'new-password' ? 10 : undefined} maxLength={200} autoComplete={autoComplete} className="field" value={value} onChange={(e) => set(e.target.value)} />
  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label={t('security.current')}>{input(current, setCurrent, 'current-password')}</Field>
      <Field label={t('security.new')} hint={t('security.newHint')}>{input(next, setNext, 'new-password')}</Field>
      <Field label={t('security.repeat')}>{input(repeat, setRepeat, 'new-password')}</Field>
      {mismatch && <p role="alert" className="text-bad">{t('security.mismatch')}</p>}
      {error && <ErrorNote message={error} />}
      <Button type="submit" variant="primary" disabled={busy || mismatch}>{t('security.change')}</Button>
    </form>
  )
}

function Sessions({ sessions, onUpdate }: { sessions: SessionInfo[]; onUpdate: Update }) {
  const t = useWords()
  const say = useServerWords()
  const { time } = useDates()
  const { busy, error, run } = useAction()
  return (
    <>
      <ul className="divide-y divide-line">
        {sessions.map((s) => <li key={s.id} className="py-3"><p className="font-medium">{say('device', s.device)}{s.current && ` ${t('security.this')}`}</p><p className="text-sm text-muted">{t('security.times', { start: time(s.createdAt), last: time(s.lastSeenAt) })}</p></li>)}
      </ul>
      {error && <ErrorNote message={error} />}
      <Button disabled={busy || sessions.length < 2} onClick={() => void run(async () => onUpdate(await api.post<PrivacyData>('/me/sessions/end-others')), 'security.ended')}>{t('security.endOthers')}</Button>
      {sessions.length < 2 && <p className="text-sm text-muted">{t('security.onlyHere')}</p>}
    </>
  )
}

/** Export and deletion both ask for the password again. */
function ConfirmDialog({ kind, onUpdate, onClose }: { kind: 'export' | 'deletion'; onUpdate: Update; onClose: () => void }) {
  const t = useWords()
  const [password, setPassword] = useState('')
  const [detail, setDetail] = useState('')
  const { busy, error, run } = useAction()
  const exporting = kind === 'export'
  async function submit(event: FormEvent) {
    event.preventDefault()
    const ok = await run(async () => {
      if (!exporting) return onUpdate(await api.post<PrivacyData>('/me/requests', { kind, detail, password }))
      const data = await api.post<object>('/me/export', { password })
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const link = Object.assign(document.createElement('a'), { href: url, download: 'echoshala-account.json' })
      link.click()
      URL.revokeObjectURL(url)
    }, exporting ? 'privacy.exportDone' : 'privacy.deleteDone')
    if (ok) onClose()
  }
  return (
    <Dialog title={t(exporting ? 'privacy.exportTitle' : 'privacy.deleteTitle')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p>{exporting ? t('privacy.exportText') : t('privacy.deleteText')}</p>
        {!exporting && <Field label={t('privacy.deleteField')}>{(p) => <textarea {...p} rows={3} maxLength={1000} className="field" value={detail} onChange={(e) => setDetail(e.target.value)} />}</Field>}
        <Field label={t('privacy.confirm')}>{(p) => <input {...p} type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant={exporting ? 'primary' : 'danger'} disabled={busy}>{t(exporting ? 'privacy.exportSubmit' : 'privacy.deleteSubmit')}</Button></div>
      </form>
    </Dialog>
  )
}

function Requests({ requests, onUpdate }: { requests: DataRequest[]; onUpdate: Update }) {
  const t = useWords()
  const { time } = useDates()
  const [detail, setDetail] = useState('')
  const { busy, error, run } = useAction()
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await run(async () => onUpdate(await api.post<PrivacyData>('/me/requests', { kind: 'correction', detail })), 'privacy.correctDone')) setDetail('')
  }
  return (
    <>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t('privacy.correctField')}>{(p) => <textarea {...p} required rows={3} maxLength={1000} className="field" value={detail} onChange={(e) => setDetail(e.target.value)} />}</Field>
        <Button type="submit" disabled={busy}>{t('privacy.correctSubmit')}</Button>
      </form>
      {error && <ErrorNote message={error} />}
      {requests.length > 0 && (
        <div>
          <h3 className="mb-1 text-lg">{t('privacy.requests')}</h3>
          <ul className="divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="font-medium">{t(r.kind === 'deletion' ? 'privacy.kindDeletion' : 'privacy.kindCorrection', { status: t(`term.${r.status}`) })}</p>{r.detail && <p className="break-words">{r.detail}</p>}<p className="text-sm text-muted">{time(r.at)}</p></div>
                {r.status !== 'Withdrawn' && <Button disabled={busy} onClick={() => void run(async () => onUpdate(await api.post<PrivacyData>(`/me/requests/${r.id}/withdraw`)), 'privacy.withdrawn')}>{t('privacy.withdraw')}</Button>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

export function PrivacySettingsPage() {
  const t = useWords()
  const { teacher, config } = useSession()
  const { data, error, reload, setData } = useResource<PrivacyData>('/me/privacy')
  const [dialog, setDialog] = useState<'export' | 'deletion' | null>(null)
  if (!data) return <Loading error={error} onRetry={reload} />
  const live = config.ai.mode === 'live'

  return (
    <>
      <PageHeader title={t('nav.privacy')} intro={t('privacy.intro')} />
      <SettingsTabs label={t('nav.privacy')} sections={[
        { key: 'visibility', label: t('privacy.you'), icon: UserRound, content: (
          <Card title={t('privacy.youTitle')} intro={t('privacy.youIntro')}>
            <Facts rows={[
              [t('privacy.onlyYou'), t('privacy.onlyYouText')],
              [t('privacy.others'), t('privacy.othersText')],
              [t('privacy.admins'), t('privacy.adminsText')],
              [t('privacy.needed'), t('privacy.neededText')],
            ]} />
            <p className="text-sm text-muted">{t('privacy.team')}</p>
          </Card>
        ) },
        { key: 'students', label: t('privacy.students'), icon: Users, content: (
          <Card title={t('privacy.studentsTitle')}>
            <List items={[
              t('privacy.students1'),
              t('privacy.students2'),
              t('privacy.students3'),
              t('privacy.students4'),
              t('privacy.students5'),
              t('privacy.students6'),
            ]} />
            <p className="text-sm text-muted">{t('privacy.studentsNote')}</p>
          </Card>
        ) },
        { key: 'ai', label: t('privacy.ai'), icon: Bot, content: (
          <>
            <Card title={live ? t('privacy.aiSent', { provider: config.ai.provider ?? '' }) : t('privacy.aiWould')} intro={live ? t('privacy.aiSentIntro') : t('privacy.aiWouldIntro')}>
              <List items={[t('privacy.ai1'), t('privacy.ai2'), t('privacy.ai3'), t('privacy.ai4')]} />
              <p>{t('privacy.aiNote')}</p>
            </Card>
            <Card title={t('privacy.notSent')}>
              <List items={[t('privacy.not1'), t('privacy.not2'), t('privacy.not3')]} />
              <p>{t('privacy.notNote')}</p>
            </Card>
            <Card title={t('privacy.provider')}>
              <p>{t('privacy.providerText')}</p>
            </Card>
            <Card title={t('privacy.speech')}>
              <p>{t('privacy.speechText')}</p>
            </Card>
          </>
        ) },
        { key: 'data', label: t('privacy.manage'), icon: Database, content: (
          <>
            <Card title={t('privacy.review')} intro={t('privacy.reviewIntro')}>
              <div className="flex flex-wrap gap-3"><Link to="/settings/general?section=account" className="inline-flex min-h-11 items-center font-medium text-link underline">{t('privacy.reviewLink')}</Link><Button onClick={() => setDialog('export')}>{t('privacy.download')}</Button></div>
            </Card>
            <Card title={t('privacy.correct')} intro={t('privacy.correctIntro')}><Requests requests={data.requests} onUpdate={setData} /></Card>
            <Card title={t('privacy.delete')} intro={t('privacy.deleteIntro')}><Button variant="danger" onClick={() => setDialog('deletion')}>{t('privacy.deleteSubmit')}</Button></Card>
          </>
        ) },
        { key: 'security', label: t('security.tab'), icon: KeyRound, content: (
          <>
            <Card title={t('security.change')} intro={t('security.changeIntro')}><PasswordForm onUpdate={setData} /></Card>
            <Card title={t('security.where')} intro={t('security.whereIntro')}><Sessions sessions={data.sessions} onUpdate={setData} /></Card>
            <Card title={t('security.recent')} intro={t('security.recentIntro')}><ActivityList kinds={['security', 'privacy']} /></Card>
          </>
        ) },
        { key: 'about', label: t('about.tab'), icon: FileText, content: (
          <Card title={t('about.title')} intro={t('about.intro')}>
            <Facts rows={[
              [t('about.what'), t('about.whatText')],
              [t('about.why'), t('about.whyText')],
              [t('about.how'), t('about.howText')],
              [t('about.who'), t(teacher.access === 'admin' ? 'about.whoAdmin' : 'about.whoTeacher')],
              [t('about.long'), t('about.longText')],
              [t('about.change'), t('about.changeText')],
            ]} />
          </Card>
        ) },
      ]} />
      {dialog && <ConfirmDialog kind={dialog} onUpdate={setData} onClose={() => setDialog(null)} />}
    </>
  )
}
