import { useState, type FormEvent } from 'react'
import { SECTION_KEYS, type SectionKey } from '../../../shared/echomap.ts'
import { useWords } from '../../hooks/language.ts'
import { en } from '../../i18n/en.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { ErrorNote } from '../ui/Feedback.tsx'
import { Field } from '../ui/Field.tsx'

/** Resolves to an error message, or null when the action worked. */
type Submit<T> = (body: T) => Promise<string | null>

function useSubmit(onClose: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(work: Promise<string | null>) {
    setBusy(true)
    const problem = await work
    setBusy(false)
    if (problem) setError(problem)
    else onClose()
  }
  return { busy, error, setError, run }
}

export function RejectDialog({ onSubmit, onClose }: { onSubmit: Submit<{ reason: string }>; onClose: () => void }) {
  const t = useWords()
  const [reason, setReason] = useState('')
  const { busy, error, run } = useSubmit(onClose)
  const submit = (e: FormEvent) => { e.preventDefault(); void run(onSubmit({ reason })) }
  return (
    <Dialog title={t('reject.title')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p>{t('reject.text')}</p>
        <Field label={t('reject.reason')}>{(p) => <textarea {...p} required rows={4} maxLength={2000} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="danger" disabled={busy}>{t('reject.submit')}</Button></div>
      </form>
    </Dialog>
  )
}

export function ApproveDialog({ onSubmit, onClose }: { onSubmit: Submit<object>; onClose: () => void }) {
  const t = useWords()
  const { busy, error, run } = useSubmit(onClose)
  return (
    <Dialog title={t('approve.title')} onClose={onClose}>
      <p>{t('approve.text')}</p>
      {error && <div className="mt-4"><ErrorNote message={error} /></div>}
      <div className="mt-6 flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={busy} onClick={() => void run(onSubmit({}))}>{t('approve.submit')}</Button></div>
    </Dialog>
  )
}

export function ChangesDialog({ initial, live, onSubmit, onClose }: { initial: SectionKey; live: boolean; onSubmit: Submit<{ sections: { section: SectionKey; comment: string }[]; reason: string }>; onClose: () => void }) {
  const t = useWords()
  const [comments, setComments] = useState<Partial<Record<SectionKey, string>>>({ [initial]: '' })
  const [reason, setReason] = useState('')
  const { busy, error, setError, run } = useSubmit(onClose)
  const chosen = SECTION_KEYS.filter((k) => comments[k] !== undefined)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!chosen.length) setError(en['msg.error.sections'])
    else void run(onSubmit({ sections: chosen.map((section) => ({ section, comment: comments[section]! })), reason }))
  }
  return (
    <Dialog title={t('review.request')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p>{t(live ? 'changes.live' : 'changes.manual')}</p>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-medium">{t('changes.legend')}</legend>
          {SECTION_KEYS.map((k) => (
            <div key={k}>
              <label className="flex min-h-9 items-center gap-3">
                <input type="checkbox" className="size-5 accent-link" checked={comments[k] !== undefined} onChange={(e) => setComments({ ...comments, [k]: e.target.checked ? '' : undefined })} />
                {t(`section.${k}`)}
              </label>
              {comments[k] !== undefined && <textarea aria-label={t('changes.whatIn', { section: t(`section.${k}`) })} placeholder={t('changes.what')} required rows={2} maxLength={2000} className="field mt-1" value={comments[k]} onChange={(e) => setComments({ ...comments, [k]: e.target.value })} />}
            </div>
          ))}
        </fieldset>
        <Field label={t('changes.reason')}>{(p) => <textarea {...p} rows={2} maxLength={2000} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary" disabled={busy}>{t('review.request')}</Button></div>
      </form>
    </Dialog>
  )
}
