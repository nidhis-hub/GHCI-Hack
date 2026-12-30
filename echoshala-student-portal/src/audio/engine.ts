// Speech and tones. A lesson's own recording is used if there is one, else the device's voice.
import type { Language } from '../content/types.ts'
import { settingsStore } from '../state/settings.ts'
import { openRecording, type Recording } from '../services/recordings.ts'
import type { Chunk, CueName, Engine, Spot } from './manager.ts'
import { pronounce } from './pronounce.ts'
import { sentences } from './sentences.ts'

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
  const u = new SpeechSynthesisUtterance(pronounce(text))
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

/** If the recording cannot be played, for example offline, the device's voice reads the same words. */
/** The whole file is loaded first, because a saved copy can only be handed over whole. */
async function openFile(url: string) {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(String(answer.status))
  const local = URL.createObjectURL(await answer.blob())
  return { url: local, close: () => URL.revokeObjectURL(local) }
}
function playRecording(recording: Recording | string, text: string, lang: Language, rate: number, done: (r: 'ended' | 'blocked') => void) {
  const player = new Audio()
  let cut = () => player.pause()
  let over = false
  let close = () => {}
  const finish = (r: 'ended' | 'blocked') => { if (!over) { over = true; close(); done(r) } }
  let reading = false
  const read = () => {
    if (over || reading) return
    reading = true
    const parts = sentences(text)
    const next = (i: number) => { if (i >= parts.length) finish('ended'); else cut = speak(parts[i], lang, rate, (r) => { if (r === 'blocked') finish(r); else if (!over) next(i + 1) }) }
    next(0)
  }
  void (typeof recording === 'string' ? openFile(recording) : openRecording(recording)).then((file) => {
    close = file.close
    if (over) return close()
    player.onended = () => finish('ended')
    player.onerror = read
    player.src = file.url
    player.defaultPlaybackRate = player.playbackRate = rate
    player.play().catch((e: unknown) => { if (e instanceof DOMException && e.name === 'NotAllowedError') finish('blocked'); else read() })
  }).catch(read)
  return () => { over = true; cut(); close() }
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

/** Some browsers have no sound or no stereo. Exploring still works, because every part is also spoken. */
function output(): AudioContext | null {
  try { context ??= new AudioContext(); void context.resume(); return context } catch { return null }
}
/** Two octaves: low at the bottom of the picture and high at the top. */
const pitchAt = ({ y }: Spot) => 220 * 2 ** (2 * (1 - Math.min(1, Math.max(0, y))))
const panAt = ({ x }: Spot) => Math.min(1, Math.max(-1, (x - 0.5) * 1.8))
function voice(ctx: AudioContext, type: OscillatorType, at: Spot) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  gain.gain.value = 0
  const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null
  if (pan) { pan.pan.value = panAt(at); osc.connect(gain).connect(pan).connect(ctx.destination) } else osc.connect(gain).connect(ctx.destination)
  return { osc, gain, pan }
}
/** Each kind has its own shape, so it is known by its sound and not by its pitch. `beats` are start times. */
const CUES: Record<CueName, { type: OscillatorType; beats: number[]; length: number; loud: number; bend?: number; hz?: number }> = {
  chamber: { type: 'sine', beats: [0], length: 0.22, loud: 0.22 },
  wall: { type: 'square', beats: [0], length: 0.045, loud: 0.09 },
  valve: { type: 'triangle', beats: [0, 0.09], length: 0.05, loud: 0.24 },
  vessel: { type: 'triangle', beats: [0], length: 0.2, loud: 0.2, bend: 1.5 },
  outside: { type: 'sine', beats: [0], length: 0.12, loud: 0.2, hz: 110 },
  select: { type: 'sine', beats: [0, 0.07], length: 0.07, loud: 0.2, hz: 880 },
  off: { type: 'sawtooth', beats: [0], length: 0.1, loud: 0.07, hz: 140 },
}
function cue(name: CueName, at: Spot, volume: number): number {
  const ctx = output()
  const { type, beats, length, loud, bend, hz } = CUES[name]
  if (ctx) for (const beat of beats) {
    const { osc, gain } = voice(ctx, type, at)
    const t = ctx.currentTime + 0.01 + beat
    osc.frequency.setValueAtTime(hz ?? pitchAt(at), t)
    if (bend) osc.frequency.linearRampToValueAtTime((hz ?? pitchAt(at)) * bend, t + length)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(loud * volume, t + 0.008)
    gain.gain.linearRampToValueAtTime(0, t + length)
    osc.start(t)
    osc.stop(t + length + 0.02)
  }
  return (beats.at(-1)! + length) * 1000
}
function hum(at: Spot, volume: number) {
  const ctx = output()
  if (!ctx) return { move: () => {}, stop: () => {} }
  const { osc, gain, pan } = voice(ctx, 'sine', at)
  const move = (to: Spot, v: number) => {
    osc.frequency.setTargetAtTime(pitchAt(to), ctx.currentTime, 0.04)
    pan?.pan.setTargetAtTime(panAt(to), ctx.currentTime, 0.04)
    gain.gain.setTargetAtTime(0.1 * v, ctx.currentTime, 0.04)
  }
  osc.frequency.value = pitchAt(at)
  osc.start()
  move(at, volume)
  return { move, stop: () => { gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03); osc.stop(ctx.currentTime + 0.2) } }
}
/** A cue in a spoken list, such as the lesson that teaches the sounds. */
function cueChunk(name: CueName, at: Spot, done: (r: 'ended' | 'blocked') => void) {
  const end = window.setTimeout(() => done('ended'), cue(name, at, 1) + 250)
  return () => clearTimeout(end)
}

export const browserEngine: Engine = {
  cue, hum,
  play: (chunk: Chunk, rate, done) => ('text' in chunk ? (chunk.recording || chunk.file ? playRecording((chunk.file ?? chunk.recording)!, chunk.text, chunk.lang, rate, done) : speak(chunk.text, chunk.lang, rate, done)) : 'cue' in chunk ? cueChunk(chunk.cue, chunk.at, done) : tone(chunk.hz, chunk.ms, done)),
}
