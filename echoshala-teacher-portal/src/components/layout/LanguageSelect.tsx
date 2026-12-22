import { LANGUAGES, LANGUAGE_NAMES, type Language, type Teacher } from '../../../shared/portal.ts'
import { useLanguage, useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { api } from '../../lib/api.ts'

/** Changes the whole portal at once and saves the choice to the account. */
export function LanguageSelect({ id }: { id?: string }) {
  const { teacher, setTeacher, notify } = useSession()
  const language = useLanguage()
  const t = useWords()
  async function choose(next: Language) {
    setTeacher({ ...teacher, settings: { ...teacher.settings, language: next } })
    try {
      await api.patch<Teacher>('/me', { settings: { language: next } })
      notify('language.changed')
    } catch {
      // The page already uses the new language, and this device remembers it.
      notify('language.notSaved')
    }
  }
  return (
    <select id={id} aria-label={id ? undefined : t('common.language')} className="field" value={language} onChange={(e) => void choose(e.target.value as Language)}>
      {LANGUAGES.map((code) => <option key={code} value={code} lang={code}>{LANGUAGE_NAMES[code]}</option>)}
    </select>
  )
}
