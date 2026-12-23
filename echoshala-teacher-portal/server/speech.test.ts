// Checks the requests sent to the speech services against their documentation. The
// services themselves are not called.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createSpeech } from './speech.ts'

function intercept(t: TestContext, reply: (url: string) => [number, unknown]) {
  const sent: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: { headers: Record<string, string>; body: string }) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) })
    const [status, body] = reply(url)
    return new Response(JSON.stringify(body), { status })
  })
  return sent
}

test('Sarvam: request, audio and errors', async (t) => {
  let status = 200
  const sent = intercept(t, () => [status, { request_id: 'x', audios: [Buffer.from('sound').toString('base64')] }])
  const [sarvam] = createSpeech({ SARVAM_API_KEY: 'key' })
  const { bytes, mime } = await sarvam.speak('नमस्कार', 'mr')
  assert.deepEqual([bytes.toString(), mime], ['sound', 'audio/mpeg'])
  assert.equal(sent[0].url, 'https://api.sarvam.ai/text-to-speech')
  assert.equal(sent[0].headers['api-subscription-key'], 'key')
  assert.deepEqual(sent[0].body, { text: 'नमस्कार', language_code: 'mr-IN', model: 'bulbul:v3', output_audio_codec: 'mp3' })
  status = 429
  await assert.rejects(sarvam.speak('x', 'en'), /429/)
})

test('Bhashini: finds the service first, then asks it to speak', async (t) => {
  const sent = intercept(t, (url) => [200, url.includes('getModelsPipeline')
    ? { pipelineResponseConfig: [{ taskType: 'tts', config: [{ serviceId: 'voice-1' }] }], pipelineInferenceAPIEndPoint: { callbackUrl: 'https://compute.example/pipeline', inferenceApiKey: { name: 'Authorization', value: 'secret' } } }
    : { pipelineResponse: [{ audio: [{ audioContent: Buffer.from('sound').toString('base64') }] }] }])
  const [bhashini] = createSpeech({ BHASHINI_USER_ID: 'u', BHASHINI_API_KEY: 'k', BHASHINI_PIPELINE_ID: 'p' })
  assert.equal((await bhashini.speak('नमस्ते', 'hi')).bytes.toString(), 'sound')
  assert.deepEqual([sent[1].url, sent[1].headers.Authorization], ['https://compute.example/pipeline', 'secret'])
  assert.deepEqual(sent[1].body.inputData, { input: [{ source: 'नमस्ते' }] })
})

test('no key means no service, and half a set-up is refused', () => {
  assert.deepEqual(createSpeech({}), [])
  assert.throws(() => createSpeech({ BHASHINI_USER_ID: 'u' }), /BHASHINI_API_KEY/)
  assert.deepEqual(createSpeech({ SARVAM_API_KEY: 'a', BHASHINI_USER_ID: 'u', BHASHINI_API_KEY: 'k', BHASHINI_PIPELINE_ID: 'p' }).map((s) => s.name), ['sarvam', 'bhashini'])
})
