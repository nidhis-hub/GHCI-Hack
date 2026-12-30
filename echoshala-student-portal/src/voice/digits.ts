// Turns a spoken number, such as a student ID or a PIN, into digits. It understands figures and number words in three languages.
const DEVANAGARI = '०१२३४५६७८९'
const WORDS: Record<string, string> = Object.fromEntries([
  'zero nought शून्य ज़ीरो झिरो', 'one वन एक', 'two टू दोन दो', 'three थ्री तीन', 'four फोर फ़ोर चार', 'five फाइव फ़ाइव पाच पाँच पांच', 'six सिक्स सहा छह छः छे', 'seven सेवन सेव्हन सात', 'eight एट आठ', 'nine नाइन नऊ नौ',
].flatMap((words, n) => words.split(' ').map((w) => [w.normalize('NFC'), String(n)])))
const TEENS = 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
/** Words that sound like a digit. They count only beside a real one. */
const ALIKE: Record<string, string> = { oh: '0', o: '0', won: '1', to: '2', too: '2', tree: '3', for: '4', ate: '8' }

export function digitsIn(spoken: string): string {
  const text = spoken.normalize('NFC').toLowerCase().replace(/[०-९]/g, (d) => String(DEVANAGARI.indexOf(d)))
  const words = text.match(/\d+|[\p{L}\p{M}ः]+/gu) ?? []
  const sure = words.some((w) => /\d/.test(w) || w in WORDS || TEENS.includes(w) || TENS.includes(w))
  if (!sure) return ''
  let out = ''
  let times = 1
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (w === 'double' || w === 'डबल') { times = 2; continue }
    if (w === 'triple' || w === 'ट्रिपल') { times = 3; continue }
    let digits = /\d/.test(w) ? w : WORDS[w] ?? ALIKE[w] ?? (TEENS.includes(w) ? String(10 + TEENS.indexOf(w)) : '')
    if (TENS.includes(w)) {
      const unit = WORDS[words[i + 1]]
      digits = `${TENS.indexOf(w) + 2}${unit && unit !== '0' ? unit : '0'}`
      if (unit && unit !== '0') i++
    }
    out += digits.length === 1 ? digits.repeat(times) : digits
    times = 1
  }
  return out
}

export type SignInField = 'id' | 'pin'
/** Which field a sentence names, if it names one. */
export const fieldNamed = (spoken: string): SignInField | null => (/\bpin\b|पिन/i.test(spoken) ? 'pin' : /\bi\.?\s?d\b|student|विद्यार्थी|क्रमांक|आयडी|आईडी/i.test(spoken) ? 'id' : null)
export const asksToSignIn = (spoken: string) => /\b(sign|log)[\s-]?in\b|सा[इई]न\s?[इई]न|लॉग\s?[इई]न/i.test(spoken)
