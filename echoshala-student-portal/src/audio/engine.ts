// Speech and tones from the browser itself. No recording or server is involved.
import type { Language } from '../content/types.ts'
import { settingsStore } from '../state/settings.ts'
import type { Chunk, Engine } from './manager.ts'

const synth: SpeechSynthesis | undefined = window.speechSynthesis
const code: Record<Language, string> = { en: 'en', mr: 'mr', hi: 'hi' }

export const voicesFor = (lang: Language) => (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(code[lang]))

/** exact: a voice for this language. substitute: Marathi read by a Hindi voice. */
export function findVoice(lang: Language): { voice: SpeechSynthesisVoice | null; match: 'exact' | 'substitute' | 'none' } {
  const own = voicesFor(lang)
  const chosen = own.find((v) => v.name === settingsStore.get().voices[lang]) ?? own.find((v) => v.lang.endsWith('IN')) ?? own[0]
  if (chosen) return { voice: chosen, match: 'exact' }
  const hindi = lang === 'mr' ? voicesFor('hi')[0] : undefined
  return hindi ? { voice: hindi, match: 'substitute' } : { voice: null, match: 'none' }
}
export const onVoicesChange = (listener: () => void) => {
  synth?.addEventListener?.('voiceschanged', listener)
  return () => synth?.removeEventListener?.('voiceschanged', listener)
}

let current: SpeechSynthesisUtterance | null = null // Chrome drops the end event if nothing holds on to this.

function speak(text: string, lang: Language, rate: number, done: (r: 'ended' | 'blocked') => void) {
  if (!synth) { const t = window.setTimeout(() => done('ended'), 0); return () => clearTimeout(t) }
  // iPhones stay silent without saying so, so this is checked before speaking.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { done('blocked'); return () => {} }
  const u = new SpeechSynthesisUtterance(text)
  const { voice } = findVoice(lang)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? `${lang}-IN`
  u.rate = rate
  current = u
  let watch = 0
  const finish = (r: 'ended' | 'blocked') => { clearInterval(watch); done(r) }
  u.onend = () => finish('ended')
  u.onerror = (e) => finish(e.error === 'not-allowed' ? 'blocked' : 'ended')
  // Speaking straight after a cancel is ignored by some browsers.
  const start = window.setTimeout(() => {
    synth.resume()
    synth.speak(u)
    // Some phone voices never report that they finished.
    let quiet = 0
    watch = window.setInterval(() => { quiet = synth.speaking || synth.pending ? 0 : quiet + 1; if (quiet >= 3) finish('ended') }, 700)
  }, 50)
  return () => { clearTimeout(start); clearInterval(watch); u.onend = u.onerror = null; if (current === u) synth.cancel() }
}

let context: AudioContext | null = null
function tone(hz: number[], ms: number, done: (r: 'ended' | 'blocked') => void) {
  context ??= new AudioContext()
  const ctx = context
  void ctx.resume()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const seconds = (Math.max(1, hz.length - 1) * ms) / 1000
  const t = ctx.currentTime + 0.03
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(hz[0], t)
  hz.slice(1).forEach((f, i) => osc.frequency.linearRampToValueAtTime(f, t + ((i + 1) * ms) / 1000))
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(0.25, t + 0.03)
  gain.gain.setValueAtTime(0.25, t + seconds - 0.05)
  gain.gain.linearRampToValueAtTime(0, t + seconds)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + seconds)
  const end = window.setTimeout(() => done('ended'), seconds * 1000 + 60)
  return () => { clearTimeout(end); osc.stop(); osc.disconnect() }
}

export const browserEngine: Engine = {
  play: (chunk: Chunk, rate, done) => ('text' in chunk ? speak(chunk.text, chunk.lang, rate, done) : tone(chunk.hz, chunk.ms, done)),
}
