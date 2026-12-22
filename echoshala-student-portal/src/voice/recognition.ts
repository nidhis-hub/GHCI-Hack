// Push-to-talk speech recognition from the browser. EchoShala never keeps the sound.
import type { Language } from '../content/types.ts'

interface Recognition {
  lang: string; interimResults: boolean; maxAlternatives: number
  onresult: ((e: { results: { [i: number]: { [i: number]: { transcript: string } } } }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void; abort: () => void
}
const w = window as unknown as Record<string, (new () => Recognition) | undefined>
const Maker = w.SpeechRecognition ?? w.webkitSpeechRecognition
export const canListen = Boolean(Maker)
export type HearResult = { heard: string } | { failed: 'nothing' | 'denied' | 'network' }

let active: Recognition | null = null
export function listen(lang: Language, done: (result: HearResult) => void) {
  if (!Maker) return
  active?.abort()
  const r = new Maker()
  active = r
  let result: HearResult = { failed: 'nothing' }
  r.lang = `${lang}-IN`
  r.interimResults = false
  r.maxAlternatives = 1
  r.onresult = (e) => { result = { heard: e.results[0][0].transcript } }
  r.onerror = (e) => { result = { failed: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'network' ? 'network' : 'nothing' } }
  r.onend = () => { if (active === r) { active = null; done(result) } }
  r.start()
}
export const stopListening = () => { const r = active; active = null; r?.abort() }
