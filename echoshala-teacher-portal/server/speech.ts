// Text to speech. Sarvam AI first, Bhashini as the backup. Keys are read from the server
// environment only. Requests follow the providers' public documentation (read December 2026):
//   https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert
//   https://dibd-bhashini.gitbook.io/bhashini-apis/pipeline-config-call
import { z } from 'zod'
import type { Language } from '../shared/portal.ts'

export interface Recording { bytes: Buffer; mime: string }
export interface SpeechProvider {
  name: string
  speak(text: string, language: Language): Promise<Recording>
}

const TIMEOUT = 60_000
async function post(name: string, url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT) })
  // The reply can repeat the request, so only a short part is kept, and only on the server.
  if (!response.ok) throw new Error(`${name} answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
  return response.json()
}

function audio(name: string, base64: string | undefined, mime: string): Recording {
  const bytes = Buffer.from(base64 ?? '', 'base64')
  if (!bytes.length) throw new Error(`${name} returned no audio`)
  return { bytes, mime }
}

export function sarvam(key: string, { speaker, model = 'bulbul:v3' }: { speaker?: string; model?: string } = {}): SpeechProvider {
  const reply = z.object({ audios: z.array(z.string()).min(1) })
  return {
    name: 'sarvam',
    async speak(text, language) {
      const body = { text, language_code: `${language}-IN`, model, output_audio_codec: 'mp3', ...(speaker && { speaker }) }
      return audio('Sarvam', reply.parse(await post('Sarvam', 'https://api.sarvam.ai/text-to-speech', { 'api-subscription-key': key }, body)).audios[0], 'audio/mpeg')
    },
  }
}

/** Not confirmed against the live service: its documentation leaves out the HTTP method and error replies. */
// ---- Speech to text ----
export interface HearingProvider {
  name: string
  /** What was said, or an empty text. The recording is not kept anywhere. */
  hear(sound: { bytes: Buffer; mime: string }, language: Language): Promise<string>
}
/** https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe (read December 2026). At most 30 seconds of sound. */
export function sarvamHearing(key: string, model = 'saaras:v4'): HearingProvider {
  const reply = z.object({ transcript: z.string() })
  return {
    name: 'sarvam',
    async hear({ bytes, mime }, language) {
      const form = new FormData()
      form.set('file', new Blob([new Uint8Array(bytes)], { type: mime }), `answer.${mime.split('/')[1]}`)
      form.set('model', model)
      form.set('mode', 'transcribe')
      form.set('language_code', `${language}-IN`)
      const response = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', headers: { 'api-subscription-key': key }, body: form, signal: AbortSignal.timeout(20_000) })
      if (!response.ok) throw new Error(`Sarvam answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
      return reply.parse(await response.json()).transcript.trim()
    },
  }
}
export const createHearing = (env: Record<string, string | undefined>): HearingProvider | null => (env.SARVAM_API_KEY ? sarvamHearing(env.SARVAM_API_KEY) : null)

export function bhashini({ userId, apiKey, pipelineId, gender = 'female' }: { userId: string; apiKey: string; pipelineId: string; gender?: string }): SpeechProvider {
  const configReply = z.object({
    pipelineResponseConfig: z.array(z.object({ taskType: z.string(), config: z.array(z.object({ serviceId: z.string() })).min(1) })).min(1),
    pipelineInferenceAPIEndPoint: z.object({ callbackUrl: z.url({ protocol: /^https$/ }), inferenceApiKey: z.object({ name: z.string(), value: z.string() }) }),
  })
  const computeReply = z.object({ pipelineResponse: z.array(z.object({ audio: z.array(z.object({ audioContent: z.string() })).min(1) })).min(1) })
  return {
    name: 'bhashini',
    async speak(text, language) {
      const config = configReply.parse(await post('Bhashini', 'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline', { userID: userId, ulcaApiKey: apiKey }, {
        pipelineTasks: [{ taskType: 'tts', config: { language: { sourceLanguage: language } } }], pipelineRequestConfig: { pipelineId },
      }))
      const { callbackUrl, inferenceApiKey } = config.pipelineInferenceAPIEndPoint
      const { serviceId } = config.pipelineResponseConfig[0].config[0]
      const result = computeReply.parse(await post('Bhashini', callbackUrl, { [inferenceApiKey.name]: inferenceApiKey.value }, {
        pipelineTasks: [{ taskType: 'tts', config: { language: { sourceLanguage: language }, serviceId, gender } }], inputData: { input: [{ source: text }] },
      }))
      return audio('Bhashini', result.pipelineResponse[0].audio[0].audioContent, 'audio/wav')
    },
  }
}

/** The services that are set up, in the order they are tried. An empty list means no recordings are made. */
export function createSpeech(env: Record<string, string | undefined>): SpeechProvider[] {
  const { SARVAM_API_KEY, SARVAM_SPEAKER, BHASHINI_USER_ID, BHASHINI_API_KEY, BHASHINI_PIPELINE_ID } = env
  const backup = [BHASHINI_USER_ID, BHASHINI_API_KEY, BHASHINI_PIPELINE_ID]
  if (backup.some(Boolean) && !backup.every(Boolean)) throw new Error('Bhashini needs BHASHINI_USER_ID, BHASHINI_API_KEY and BHASHINI_PIPELINE_ID.')
  return [
    ...(SARVAM_API_KEY ? [sarvam(SARVAM_API_KEY, { speaker: SARVAM_SPEAKER || undefined })] : []),
    ...(BHASHINI_USER_ID && BHASHINI_API_KEY && BHASHINI_PIPELINE_ID ? [bhashini({ userId: BHASHINI_USER_ID, apiKey: BHASHINI_API_KEY, pipelineId: BHASHINI_PIPELINE_ID })] : []),
  ]
}
