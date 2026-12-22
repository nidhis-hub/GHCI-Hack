import { useCallback, useSyncExternalStore } from 'react'
import { LANGUAGES, type Language } from '../../shared/portal.ts'
import { serverText, type Scope } from '../i18n/serverText.ts'
import { translate, type Translate } from '../i18n/translate.ts'

// One language for the whole page, sign-in included. It is remembered on this
// device and, once signed in, follows the account.
const STORAGE = 'echoshala-language'
const listeners = new Set<() => void>()

function remembered(): Language {
  try {
    const saved = localStorage.getItem(STORAGE)
    return LANGUAGES.find((l) => l === saved) ?? 'en'
  } catch {
    return 'en'
  }
}
let current = remembered()
document.documentElement.lang = current

export const currentLanguage = () => current

export function setLanguage(language: Language) {
  if (language === current) return
  current = language
  document.documentElement.lang = language
  try {
    localStorage.setItem(STORAGE, language)
  } catch {
    // Private browsing can block storage. The account still keeps the choice.
  }
  listeners.forEach((tell) => tell())
}

const subscribe = (tell: () => void) => {
  listeners.add(tell)
  return () => void listeners.delete(tell)
}
export const useLanguage = () => useSyncExternalStore(subscribe, currentLanguage)

/** Interface text in the chosen language. */
export function useWords(): Translate {
  const language = useLanguage()
  return useCallback((key, vars) => translate(language, key, vars), [language])
}

/** Text written by the server, such as errors and activity entries, in the chosen language. */
export function useServerWords() {
  const language = useLanguage()
  return useCallback((scope: Scope, text: string) => serverText(language, scope, text), [language])
}

/** Dates in the chosen language, with 0 to 9 as on the rest of the page. */
export function useDates() {
  const language = useLanguage()
  return dates[language]
}
const formatter = (language: Language) => {
  const locale = `${language}-IN-u-nu-latn`
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' })
  // Hindi and Marathi say "morning" or "evening" instead of the English am and pm.
  const time = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...(language === 'en' ? {} : { dayPeriod: 'short' as const }) })
  return { date: (iso: string) => day.format(new Date(iso)), time: (iso: string) => time.format(new Date(iso)) }
}
const dates: Record<Language, ReturnType<typeof formatter>> = { en: formatter('en'), hi: formatter('hi'), mr: formatter('mr') }
