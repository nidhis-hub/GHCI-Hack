// Checks the request sent to Groq against its documentation. Groq itself is not called.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { z } from 'zod'
import { contentSchema } from '../shared/echomap.ts'
import { ask, type Attempt } from './ai/pipeline.ts'
import { createProvider } from './ai/provider.ts'

interface Sent { url: string; auth: string; body: { model: string; max_completion_tokens: number; messages: { content: string }[]; response_format: { type: string } } }
function intercept(t: TestContext, reply: () => [number, unknown, Record<string, string>?]) {
  const sent: Sent[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: { headers: Record<string, string>; body: string }) => {
    sent.push({ url, auth: init.headers.Authorization, body: JSON.parse(init.body) as Sent['body'] })
    const [status, body, headers] = reply()
    return new Response(JSON.stringify(body), { status, headers })
  })
  return sent
}
const says = (content: string, finish_reason = 'stop'): [number, unknown] => [200, { choices: [{ finish_reason, message: { content } }] }]
const request = { system: 's', prompt: 'p', schema: z.object({ n: z.number().int().min(1) }) }

test('Groq: request, checked reply and errors', async (t) => {
  let reply = says('{"n":2}')
  const sent = intercept(t, () => reply)
  const ai = createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key' })!
  assert.deepEqual(await ai.generate(request), { n: 2 })
  assert.equal(sent[0].url, 'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(sent[0].auth, 'Bearer key')
  assert.equal(sent[0].body.model, 'openai/gpt-oss-120b')
  assert.equal(sent[0].body.response_format.type, 'json_object')

  assert.ok(sent[0].body.messages[0].content.endsWith('{"n":"integer"}'))

  // Limits are not sent, but they are still checked. Bad and cut-off replies are asked for again.
  for (const bad of [says('{"n":0}'), says('{"n":', 'length'), [400, { error: { message: 'Does not match', code: 'json_validate_failed' } }] as [number, unknown]]) {
    reply = bad
    const record: Attempt[] = []
    await assert.rejects(ask(ai, 'draft', request, { attempts: 2, record }))
    assert.deepEqual(record.map((r) => r.outcome), ['invalid output', 'invalid output'])
  }
  reply = [429, { error: { message: 'Rate limit reached' } }]
  const record: Attempt[] = []
  await assert.rejects(ask(ai, 'draft', request, { attempts: 3, record }), /429: Rate limit reached/)
  assert.deepEqual(record.map((r) => r.outcome), ['provider error'])
})

test('Groq: flat names become the nested lesson again', async (t) => {
  let reply = says('{"items":[{"text.en.short":"a","text.mr.short":"b"}],"meta.n":1}')
  intercept(t, () => reply)
  const words = z.object({ short: z.string() })
  const nested = { ...request, schema: z.object({ items: z.array(z.object({ text: z.object({ en: words, mr: words }) })), meta: z.object({ n: z.number() }) }) }
  const ai = createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key' })!
  const expected = { items: [{ text: { en: { short: 'a' }, mr: { short: 'b' } } }], meta: { n: 1 } }
  assert.deepEqual(await ai.generate(nested), expected)
  reply = says(JSON.stringify([expected]))
  assert.deepEqual(await ai.generate(nested), expected)
})

test('Groq: a short wait is waited for, a long one is not', async (t) => {
  const replies: [number, unknown, Record<string, string>?][] = [[429, {}, { 'retry-after': '0' }], says('{"n":2}'), [429, {}, { 'retry-after': '900' }]]
  const sent = intercept(t, () => replies.shift()!)
  const ai = createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key' })!
  assert.deepEqual(await ai.generate(request), { n: 2 })
  await assert.rejects(ai.generate(request), /429/)
  assert.equal(sent.length, 3)
})

test('Groq: a long lesson fits the limit per minute of the free plan, with room for the reply', async (t) => {
  const sent = intercept(t, () => says('{}'))
  const lesson = { ...request, schema: contentSchema, prompt: 'The heart pumps blood. '.repeat(120) }
  await assert.rejects(createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key' })!.generate(lesson))
  const { max_completion_tokens: room, messages } = sent[0].body
  assert.ok(room > 3500, `only ${room} tokens for the reply`)
  assert.ok(messages.reduce((sum, m) => sum + m.content.length, 0) / 3.5 + room <= 8000)
  assert.match(messages[0].content, /"text\.en\.short":"string: One simple sentence"/)

  await createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key', GROQ_TOKENS_PER_MINUTE: '250000' })!.generate(lesson).catch(() => {})
  assert.equal(sent[1].body.max_completion_tokens, 16_000)
  await assert.rejects(createProvider({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key' })!.generate({ ...lesson, prompt: 'x'.repeat(40_000) }), /too long/)
  assert.equal(sent.length, 2)
})

test('Groq without a key is refused at the start', () => {
  assert.throws(() => createProvider({ AI_PROVIDER: 'groq' }), /GROQ_API_KEY/)
})
