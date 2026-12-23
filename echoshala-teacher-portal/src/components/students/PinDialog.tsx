import { useState } from 'react'
import type { Student } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { api, messageOf } from '../../lib/api.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { ErrorNote } from '../ui/Feedback.tsx'

/** Makes a new Student Portal PIN and shows it once. The server keeps no readable copy. */
export function PinDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const t = useWords()
  const [made, setMade] = useState<{ code: string; pin: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function make() {
    setBusy(true)
    setError(null)
    try { setMade(await api.post<{ code: string; pin: string }>(`/teacher/students/${student.id}/pin`)) } catch (e) { setError(messageOf(e)) }
    setBusy(false)
  }
  return (
    <Dialog title={t('student.pinTitle', { name: student.alias })} onClose={onClose}>
      {made ? (
        <div role="status" className="space-y-4">
          <p>{t('student.pinReady', { name: student.alias })}</p>
          <dl className="grid grid-cols-2 gap-4 rounded-xl bg-sky p-5">
            <div><dt className="text-muted">{t('student.id')}</dt><dd className="text-2xl font-semibold text-heading">{made.code}</dd></div>
            <div><dt className="text-muted">{t('student.pinLabel')}</dt><dd className="text-2xl font-semibold tracking-widest text-heading">{made.pin}</dd></div>
          </dl>
        </div>
      ) : <p>{t('student.pinText')}</p>}
      {error && <div className="mt-4"><ErrorNote message={error} /></div>}
      <div className="mt-6 flex justify-end gap-3">
        <Button onClick={onClose}>{t(made ? 'common.close' : 'common.cancel')}</Button>
        {!made && <Button variant="primary" disabled={busy} onClick={() => void make()}>{t('student.pinMake')}</Button>}
      </div>
    </Dialog>
  )
}
