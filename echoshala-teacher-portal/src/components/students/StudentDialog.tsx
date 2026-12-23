import { useState, type FormEvent } from 'react'
import { ACCESSIBILITY_PROFILES, GRADES, LANGUAGE_NAMES, type AccessibilityProfile, type Grade, type Language, type Student } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { api, messageOf } from '../../lib/api.ts'
import { Choice } from '../settings/Choice.tsx'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { ErrorNote } from '../ui/Feedback.tsx'
import { Field } from '../ui/Field.tsx'

/** Edits a student who has already signed up. */
export function StudentDialog({ student, onSaved, onClose }: { student: Student; onSaved: () => void; onClose: () => void }) {
  const { notify } = useSession()
  const t = useWords()
  const [alias, setAlias] = useState(student.alias)
  const [grade, setGrade] = useState<Grade | ''>(student.grade ?? '')
  const [language, setLanguage] = useState<Language>(student.language)
  const [profile, setProfile] = useState<AccessibilityProfile | null>(student.accessibility)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.patch(`/teacher/students/${student.id}`, { alias, grade: grade || null, language, accessibility: profile })
      notify('student.saved')
      onSaved()
      onClose()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  const option = (value: AccessibilityProfile | null) => (
    <label key={value ?? 'none'} className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="radio" name="accessibility" className="size-5 accent-link" checked={profile === value} onChange={() => setProfile(value)} />{t(`term.${value ?? 'Not specified'}`)}
    </label>
  )
  return (
    <Dialog title={t('student.editTitle', { name: student.alias })} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label={t('student.nameLabel')}>{(p) => <input {...p} required maxLength={60} autoComplete="off" className="field" value={alias} onChange={(e) => setAlias(e.target.value)} />}</Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Choice<Grade | ''> label={t('students.class')} value={grade} options={{ '': t('term.Not specified'), ...(Object.fromEntries(GRADES.map((g) => [g, t(`term.${g}`)])) as Record<Grade, string>) }} onChange={setGrade} />
          <Choice label={t('student.language')} value={language} options={LANGUAGE_NAMES} onChange={setLanguage} />
        </div>
        <fieldset>
          <legend className="font-medium">{t('student.profile')}</legend>
          <p className="mb-1 text-sm text-muted">{t('student.profileHint')}</p>
          {[...ACCESSIBILITY_PROFILES, null].map(option)}
        </fieldset>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-3"><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary" disabled={busy}>{t('common.save')}</Button></div>
      </form>
    </Dialog>
  )
}
