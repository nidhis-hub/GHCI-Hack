// The server writes its messages in plain English, and records such as the
// activity list keep that English. This finds the matching entry in en.ts and
// returns its translation, with names and numbers carried over unchanged.
import type { Language } from '../../shared/portal.ts'
import { en, type Key } from './en.ts'
import { translate, type Vars } from './translate.ts'

export type Scope = 'error' | 'note' | 'action' | 'detail' | 'flag' | 'gap' | 'device'

// Slots that hold words from the dictionary. The entry matches only if they are known.
const vocabulary: Record<string, string> = { section: 'section', sections: 'section', settings: 'setting', parts: 'part', status: 'term', profile: 'term', profile2: 'term' }

const keys = Object.keys(en) as Key[]
const terms = new Map(keys.filter((k) => /^(section|setting|part|term)\./.test(k)).map((k) => [`${k.split('.')[0]}:${en[k]}`, k]))

interface Pattern { key: Key; test: RegExp; slots: string[] }
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const patterns = new Map<string, Pattern[]>()
for (const key of keys) {
  if (!key.startsWith('msg.')) continue
  const scope = key.split('.')[1]
  for (const text of en[key].split('||')) {
    const pieces = text.split(/\{(\w+)\}/)
    const slots = pieces.filter((_, i) => i % 2 === 1)
    const test = new RegExp(`^${pieces.map((p, i) => (i % 2 ? '(.+?)' : literal(p))).join('')}$`, 's')
    patterns.set(scope, [...(patterns.get(scope) ?? []), { key, test, slots }])
  }
}

/** Returns null when the text is not one of the server's own messages, such as a teacher's comment. */
export function findTranslation(language: Language, scope: Scope, text: string): string | null {
  for (const { key, test, slots } of patterns.get(scope) ?? []) {
    const match = test.exec(text)
    if (!match) continue
    const vars: Vars = {}
    const known = slots.every((slot, i) => {
      const value = match[i + 1]
      const words = vocabulary[slot]
      if (words) {
        const found = value.split(', ').map((v) => terms.get(`${words}:${v}`))
        if (found.includes(undefined)) return false
        vars[slot] = found.map((k) => translate(language, k!)).join(', ')
      } else if (slot === 'flag') vars[slot] = serverText(language, 'flag', value)
      else if (slot === 'atoms') vars[slot] = value.split('; ').map((v) => serverText(language, 'flag', v)).join('; ')
      else vars[slot] = slot === 'n' ? Number(value) : value
      return true
    })
    if (known) return translate(language, key, vars)
  }
  return null
}

export function serverText(language: Language, scope: Scope, text: string): string {
  if (language === 'en') return text
  const found = findTranslation(language, scope, text)
  if (found !== null) return found
  if (scope === 'error') return translate(language, 'msg.error.generic')
  if (scope === 'detail' && text.includes(' | ')) return text.split(' | ').map((t) => serverText(language, scope, t)).join(' | ')
  return text
}
