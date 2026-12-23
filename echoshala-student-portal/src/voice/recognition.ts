// Push-to-talk. The sound goes to EchoShala's speech service if one is set up, else to the browser's own
// recognition. EchoShala keeps neither.
import { api, ApiError } from '../services/api.ts'
import type { Language } from '../content/types.ts'

interface Recognition {
  lang: string; interimResults: boolean; maxAlternatives: number
  onresult: ((e: { results: { [i: number]: { [i: number]: { transcript: string } } } }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void; stop: () => void; abort: () => void
}
const w = window as unknown as Record<string, (new () => Recognition) | undefined>
const Maker = w.SpeechRecognition ?? w.webkitSpeechRecognition
export type Ear = 'service' | 'browser'
/** Which way of listening works here, if any. */
export const earFor = (service: boolean): Ear | null => (service && 'MediaRecorder' in window && navigator.mediaDevices ? 'service' : Maker ? 'browser' : null)
export type HearResult = { heard: string } | { failed: 'nothing' | 'denied' | 'network' | 'service' }

interface Listening { finish: () => void; abort: () => void }
let active: Listening | null = null

export function listen(ear: Ear, lang: Language, done: (result: HearResult) => void) {
  active?.abort()
  let self: Listening | null = null
  const finish = (result: HearResult) => { if (active === self) { active = null; done(result) } }
  self = active = ear === 'service' ? record(lang, finish) : recognise(lang, finish)
}
/** The student has said everything. What was heard is used. */
export const finishListening = () => active?.finish()
/** Forgets what was heard. */
export const stopListening = () => { const a = active; active = null; a?.abort() }

function recognise(lang: Language, done: (result: HearResult) => void): Listening {
  const r = new Maker!()
  let result: HearResult = { failed: 'nothing' }
  r.lang = `${lang}-IN`
  r.interimResults = false
  r.maxAlternatives = 1
  r.onresult = (e) => { result = { heard: e.results[0][0].transcript } }
  r.onerror = (e) => { result = { failed: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'network' ? 'network' : 'nothing' } }
  r.onend = () => done(result)
  r.start()
  return { finish: () => r.stop(), abort: () => r.abort() }
}

/** The speech service takes up to 30 seconds at a time. The student can speak again as often as they like. */
const LONGEST = 25_000
function record(lang: Language, done: (result: HearResult) => void): Listening {
  let recorder: MediaRecorder | null = null
  let ended: 'finish' | 'abort' | null = null
  const end = (how: 'finish' | 'abort') => { ended ??= how; if (recorder?.state === 'recording') recorder.stop() }
  void navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const release = () => stream.getTracks().forEach((t) => t.stop())
    if (ended) { release(); if (ended === 'finish') done({ failed: 'nothing' }); return }
    const pieces: Blob[] = []
    recorder = new MediaRecorder(stream)
    const limit = setTimeout(() => end('finish'), LONGEST)
    recorder.ondataavailable = (e) => { pieces.push(e.data) }
    recorder.onstop = () => {
      clearTimeout(limit)
      release()
      if (ended === 'abort') return
      const sound = new Blob(pieces, { type: recorder!.mimeType })
      if (!sound.size) return done({ failed: 'nothing' })
      void api.hear(sound, lang).then(({ text }) => done({ heard: text }), (e: unknown) => done({ failed: e instanceof ApiError && e.code === 'not_heard' ? 'nothing' : e instanceof ApiError && e.code === 'network' ? 'network' : 'service' }))
    }
    recorder.start()
  }, () => done({ failed: 'denied' }))
  return { finish: () => end('finish'), abort: () => end('abort') }
}
