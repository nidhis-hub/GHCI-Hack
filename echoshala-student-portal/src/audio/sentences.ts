import type { Language } from '../content/types.ts'

/** Short pieces keep pause and resume precise, and avoid a Chrome fault with long speech. */
export const sentences = (text: string): string[] => (text.match(/(?:[^.!?।]|\.(?=\d))+[.!?।]*/g) ?? []).map((s) => s.trim()).filter(Boolean)

/** An English voice is silent at Hindi and Marathi letters, so they are separated from the English around them. `own` is their language, if it is known. */
export function voiced(sentence: string, lang: Language, own?: Language): { text: string; lang: Language }[] {
  const other = own && own !== 'en' ? own : lang === 'en' ? 'hi' : lang
  const devanagari = /[\u0900-\u097F]/
  if (!devanagari.test(sentence)) return [{ text: sentence, lang: /[A-Za-z]/.test(sentence) ? 'en' : lang }]
  if (lang !== 'en') return [{ text: sentence, lang: other }]
  return (sentence.match(/[\u0900-\u097F][^A-Za-z]*|[^\u0900-\u097F]+/g) ?? []).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s)).map((text) => ({ text, lang: devanagari.test(text) ? other : 'en' }))
}
