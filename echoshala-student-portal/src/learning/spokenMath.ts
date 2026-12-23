// Turns a typed equation into words, by fixed rules, in three languages.
import type { Language } from '../content/types.ts'

type Words = Record<'eq' | 'plus' | 'minus' | 'times' | 'over' | 'sq' | 'cube' | 'root' | 'open' | 'close', string> & { power: (n: string) => string }
const words: Record<Language, Words> = {
  en: { eq: 'equals', plus: 'plus', minus: 'minus', times: 'times', over: 'divided by', sq: 'squared', cube: 'cubed', root: 'the square root of', open: 'open bracket', close: 'close bracket', power: (n) => `to the power ${n}` },
  mr: { eq: 'बरोबर', plus: 'अधिक', minus: 'वजा', times: 'गुणिले', over: 'भागिले', sq: 'चा वर्ग', cube: 'चा घन', root: 'वर्गमूळ', open: 'कंस सुरू', close: 'कंस पूर्ण', power: (n) => `चा घात ${n}` },
  hi: { eq: 'बराबर', plus: 'जोड़', minus: 'घटा', times: 'गुणा', over: 'भाग', sq: 'का वर्ग', cube: 'का घन', root: 'वर्गमूल', open: 'कोष्ठक शुरू', close: 'कोष्ठक बंद', power: (n) => `की घात ${n}` },
}
const units: Record<string, Record<Language, string>> = {
  'm/s': { en: 'metres per second', mr: 'मीटर प्रति सेकंद', hi: 'मीटर प्रति सेकंड' },
  'km/h': { en: 'kilometres per hour', mr: 'किलोमीटर प्रति तास', hi: 'किलोमीटर प्रति घंटा' },
}
const fractions: Record<string, Record<Language, string>> = {
  '1/2': { en: 'one half', mr: 'एक द्वितीयांश, म्हणजे अर्धा', hi: 'एक बटा दो, यानी आधा' },
  '3/4': { en: 'three quarters', mr: 'तीन चतुर्थांश, म्हणजे पाऊण', hi: 'तीन बटा चार, यानी पौन' },
}
const TOKENS = /sqrt|\d+(?:\.\d+)?\/\d+(?![\d.])|\d+(?:\.\d+)?|[A-Za-z]+|\^-?\d+|[=+\-×*/()]/g
/** False if the expression has a sign these rules do not know. It must then not be read by them. */
export const canSpeakMath = (expression: string) => (expression.match(TOKENS) ?? []).join('') === expression.replace(/\s+/g, '')
export function speakMath(expression: string, lang: Language): string {
  const w = words[lang]
  let rest = expression.trim()
  let unit = ''
  for (const u of Object.keys(units)) if (rest.endsWith(` ${u}`)) { unit = units[u][lang]; rest = rest.slice(0, -u.length).trim() }
  const tokens = rest.match(TOKENS) ?? []
  const out = tokens.map((t) => {
    if (t in fractions) return fractions[t][lang]
    if (/^\d.*\//.test(t)) return t.replace('/', ` ${w.over} `)
    if (t === '^2') return w.sq
    if (t === '^3') return w.cube
    if (t[0] === '^') return w.power(t[1] === '-' ? `${w.minus} ${t.slice(2)}` : t.slice(1))
    return ({ '=': w.eq, '+': w.plus, '-': w.minus, '×': w.times, '*': w.times, '/': w.over, '(': w.open, ')': w.close, sqrt: w.root } as Record<string, string>)[t] ?? t
  })
  return [...out, unit].filter(Boolean).join(' ')
}
