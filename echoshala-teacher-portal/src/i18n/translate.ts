// Looks up interface text. No text is translated while the page runs: every
// sentence comes from en.ts, hi.ts or mr.ts.
import type { Language } from '../../shared/portal.ts'
import { en, type Key } from './en.ts'
import { hi } from './hi.ts'
import { mr } from './mr.ts'

export type Vars = Record<string, string | number>
export type Translate = (key: Key, vars?: Vars) => string

const words: Record<Language, Record<Key, string>> = { en, hi, mr }

export function translate(language: Language, key: Key, vars: Vars = {}): string {
  let text = words[language][key]
  if (!text) {
    // The type check prevents this. If it ever happens, English is better than a gap.
    console.error(`Missing ${language} text for "${key}"`)
    text = en[key] ?? key
  }
  const [one, many = one] = text.split('||')
  return (vars.n === 1 ? one : many).replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole))
}
