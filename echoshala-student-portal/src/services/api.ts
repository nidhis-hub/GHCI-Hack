// The only place that talks to the server. The session is an HttpOnly cookie, which this code cannot read.
import { L, type Language, type Text } from '../content/types.ts'

export type ErrorCode = 'network' | 'server' | 'signed_out' | 'wrong_details' | 'locked' | 'too_many' | 'not_available' | 'no_speech' | 'not_heard' | 'bad_audio' | 'not_found' | 'conflict'
export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode
  constructor(status: number, code: ErrorCode) { super(code); this.status = status; this.code = code }
}
const BASE = '/api/v1/student'
let onSignedOut = () => {}
/** Called when the server says the session is over. */
export const whenSignedOut = (run: () => void) => { onSignedOut = run }

async function send<T>(method: string, path: string, body?: BodyInit, type?: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, { method, body, headers: type ? { 'content-type': type } : undefined, signal: AbortSignal.timeout(60_000) })
  } catch { throw new ApiError(0, 'network') }
  const data = await response.json().catch(() => null) as (T & { code?: ErrorCode }) | null
  if (response.ok && data !== null) return data
  // A proxy or a stopped server answers without our own code.
  const code = data?.code ?? (response.status === 429 ? 'too_many' : response.status === 502 || response.status === 504 ? 'network' : 'server')
  if (code === 'signed_out') onSignedOut()
  throw new ApiError(response.status, code)
}
const json = (body: unknown) => JSON.stringify(body)
export const api = {
  get: <T>(path: string) => send<T>('GET', path),
  post: <T>(path: string, body: unknown = {}) => send<T>('POST', path, json(body), 'application/json'),
  patch: <T>(path: string, body: unknown) => send<T>('PATCH', path, json(body), 'application/json'),
  /** Turns one short recording into text. The server passes it on and keeps nothing. */
  hear: (sound: Blob, language: Language) => send<{ text: string }>('POST', `/voice?language=${language}`, sound, sound.type || 'audio/webm'),
  async file(path: string): Promise<Blob> {
    const response = await fetch(BASE + path, { signal: AbortSignal.timeout(60_000) }).catch(() => { throw new ApiError(0, 'network') })
    if (!response.ok) throw new ApiError(response.status, 'server')
    return response.blob()
  },
}
export const audioUrl = (id: string) => `${BASE}/audio/${id}`

const messages: Partial<Record<ErrorCode, Text>> & { server: Text } = {
  network: L('EchoShala’s server cannot be reached. Check the internet and try again.', 'इकोशालाच्या सर्व्हरशी संपर्क होत नाही. इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.', 'इकोशाला के सर्वर से संपर्क नहीं हो रहा। इंटरनेट जाँचो और फिर कोशिश करो।'),
  server: L('Something went wrong on the server. Try again in a moment.', 'सर्व्हरवर काहीतरी चुकले. थोड्या वेळाने पुन्हा प्रयत्न करा.', 'सर्वर पर कुछ गड़बड़ हुई। थोड़ी देर बाद फिर कोशिश करो।'),
  wrong_details: L('That student ID or PIN is not right. Check both with your teacher and type them again.', 'विद्यार्थी क्रमांक किंवा पिन बरोबर नाही. दोन्ही शिक्षकांकडून तपासा आणि पुन्हा लिहा.', 'विद्यार्थी क्रमांक या पिन सही नहीं है। दोनों शिक्षक से जाँचो और फिर लिखो।'),
  locked: L('There were too many wrong tries. Wait 15 minutes, or ask your teacher for a new PIN.', 'खूप वेळा चुकीची माहिती लिहिली गेली. 15 मिनिटे थांबा किंवा शिक्षकांकडून नवीन पिन घ्या.', 'बहुत बार गलत जानकारी लिखी गई। 15 मिनट रुको या शिक्षक से नया पिन लो।'),
  too_many: L('That was too many tries at once. Wait a minute and try again.', 'खूप वेळा प्रयत्न झाला. एक मिनिट थांबा आणि पुन्हा प्रयत्न करा.', 'एक साथ बहुत बार कोशिश हुई। एक मिनट रुको और फिर कोशिश करो।'),
  signed_out: L('Your sign-in has ended. Please sign in again.', 'तुमचे साइन इन संपले आहे. पुन्हा साइन इन करा.', 'तुम्हारा साइन इन खत्म हो गया है। फिर से साइन इन करो।'),
  not_available: L('That lesson is not available now.', 'तो धडा आत्ता उपलब्ध नाही.', 'वह पाठ अभी उपलब्ध नहीं है।'),
}
export const messageOf = (error: unknown): Text => (error instanceof ApiError && messages[error.code]) || messages.server
export const isNetwork = (error: unknown) => error instanceof ApiError && error.code === 'network'
