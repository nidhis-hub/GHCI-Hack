// Provider-agnostic structured generation. Change provider with AI_PROVIDER.
// Keys are read from the server environment only.
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'

export interface AiProvider {
  name: string
  model: string
  /** Returns data that has been validated against the schema, or throws. */
  generate<T>(request: { system: string; prompt: string; schema: z.ZodType<T> }): Promise<T>
}

function claude(model: string): AiProvider {
  const client = new Anthropic()
  return {
    name: 'claude',
    model,
    async generate({ system, prompt, schema }) {
      const stream = client.beta.messages.stream({
        model,
        max_tokens: 64000,
        system,
        messages: [{ role: 'user', content: prompt }],
        output_config: { effort: 'medium', format: betaZodOutputFormat(schema) },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      })
      const message = await stream.finalMessage()
      if (message.stop_reason !== 'end_turn' || !message.parsed_output) throw new Error(`No usable output (${message.stop_reason})`)
      return schema.parse(message.parsed_output)
    },
  }
}

function gemini(model: string, apiKey: string): AiProvider {
  const client = new GoogleGenAI({ apiKey })
  return {
    name: 'gemini',
    model,
    async generate({ system, prompt, schema }) {
      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config: { systemInstruction: system, responseMimeType: 'application/json', responseJsonSchema: z.toJSONSchema(schema) },
      })
      return schema.parse(JSON.parse(response.text ?? ''))
    },
  }
}

interface SchemaNode { type?: string; description?: string; enum?: string[]; items?: SchemaNode; properties?: Record<string, SchemaNode> }

/**
 * The shape of the reply as an example. It takes far fewer tokens than the schema.
 * Objects inside objects become names with dots, such as "text.en.short", because Groq's
 * models lose count of the brackets in a deeply nested lesson.
 */
function outline(node: SchemaNode): unknown {
  if (node.items) return [outline(node.items)]
  if (!node.properties) return [node.enum?.join(' | ') ?? node.type, node.description].filter(Boolean).join(': ')
  return Object.fromEntries(Object.entries(node.properties).flatMap(([key, value]) =>
    value.properties ? Object.entries(outline(value) as object).map(([inner, v]) => [`${key}.${inner}`, v]) : [[key, outline(value)]]))
}

/** Turns names with dots back into objects inside objects. */
function nest(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(nest)
  if (!value || typeof value !== 'object') return value
  const result: Record<string, unknown> = Object.create(null)
  for (const [name, inner] of Object.entries(value)) {
    const path = name.split('.')
    let target = result
    for (const key of path.slice(0, -1)) target = (target[key] ??= Object.create(null)) as Record<string, unknown>
    target[path.at(-1)!] = nest(inner)
  }
  return { ...result }
}

const LONGEST_WAIT = 60 // seconds
/** A cautious guess: about 3.5 letters a token in English, and one letter in Hindi and Marathi. */
const tokensIn = (text: string) => { const other = text.replace(/[\x20-\x7e\s]/g, '').length; return Math.ceil((text.length - other) / 3.5 + other) }

function groq(model: string, apiKey: string, perMinute: number): AiProvider {
  return {
    name: 'groq',
    model,
    async generate({ system, prompt, schema }) {
      const instructions = `${system}\nReply with one JSON object in exactly this flat shape. Names with dots are plain keys: do not nest them. Each value says what belongs there. Keep every key, also when a list or text is empty:\n${JSON.stringify(outline(z.toJSONSchema(schema) as SchemaNode))}`
      // Groq counts the question and the room for the reply against the limit per minute.
      const room = Math.min(16_000, Math.floor(perMinute * 0.97) - tokensIn(instructions + prompt))
      if (room < 500) throw Object.assign(new Error('The text is too long for the Groq limit per minute. See GROQ_TOKENS_PER_MINUTE.'), { status: 413 })
      const request = JSON.stringify({
        model,
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: prompt },
        ],
        max_completion_tokens: room,
        // Thinking counts towards the limit per minute.
        ...(model.startsWith('openai/gpt-oss') && { reasoning_effort: 'low' }),
        response_format: { type: 'json_object' },
      })
      for (let waits = 0; ; waits++) {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: request,
          signal: AbortSignal.timeout(180_000),
        })
        // The limit per minute is small on the free plan, and Groq says how long to wait.
        const wait = Number(response.headers.get('retry-after') ?? NaN)
        if (response.status === 429 && wait <= LONGEST_WAIT && waits < 4) {
          await new Promise((done) => setTimeout(done, wait * 1000 + 200))
          continue
        }
        const body = (await response.json().catch(() => ({}))) as { error?: { message?: string; code?: string }; choices?: { finish_reason: string; message: { content: string | null } }[] }
        if (!response.ok) {
          const error = new Error(`Groq ${response.status}: ${body.error?.message ?? 'no details'}`)
          // Groq refuses its own reply if it is not JSON. That is worth another try. A status marks errors that are not.
          throw body.error?.code === 'json_validate_failed' ? error : Object.assign(error, { status: response.status })
        }
        const choice = body.choices?.[0]
        if (choice?.finish_reason !== 'stop' || !choice.message.content) throw new Error(`No usable output (${choice?.finish_reason ?? 'empty reply'})`)
        const reply: unknown = JSON.parse(choice.message.content)
        // Now and then the object arrives inside a list.
        return schema.parse(nest(Array.isArray(reply) && reply.length === 1 ? reply[0] : reply))
      }
    },
  }
}

/** Returns null when no provider is set up. The portal then uses saved samples, and says so. */
export function createProvider(env: Record<string, string | undefined>): AiProvider | null {
  const name = env.AI_PROVIDER?.trim().toLowerCase()
  if (!name || name === 'sample') return null
  if (name === 'claude') return claude(env.AI_MODEL || 'claude-opus-5-6')
  if (name === 'gemini') {
    if (!env.GEMINI_API_KEY || !env.AI_MODEL) throw new Error('AI_PROVIDER=gemini needs GEMINI_API_KEY and AI_MODEL')
    return gemini(env.AI_MODEL, env.GEMINI_API_KEY)
  }
  if (name === 'groq') {
    if (!env.GROQ_API_KEY) throw new Error('AI_PROVIDER=groq needs GROQ_API_KEY')
    const perMinute = Number(env.GROQ_TOKENS_PER_MINUTE || 8000)
    if (!(perMinute >= 1000)) throw new Error('GROQ_TOKENS_PER_MINUTE must be a number of at least 1000')
    return groq(env.AI_MODEL || 'openai/gpt-oss-120b', env.GROQ_API_KEY, perMinute)
  }
  throw new Error(`Unknown AI_PROVIDER "${name}". Use claude, gemini, groq or sample.`)
}

/** The checking pass can use a different model from the same provider, set with AI_CHECK_MODEL. */
export const createChecker = (env: Record<string, string | undefined>): AiProvider | null =>
  createProvider(env.AI_CHECK_MODEL ? { ...env, AI_MODEL: env.AI_CHECK_MODEL } : env)
