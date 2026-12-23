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

/** Returns null when no provider is set up. The portal then uses saved samples, and says so. */
export function createProvider(env: Record<string, string | undefined>): AiProvider | null {
  const name = env.AI_PROVIDER?.trim().toLowerCase()
  if (!name || name === 'sample') return null
  if (name === 'claude') return claude(env.AI_MODEL || 'claude-opus-5-6')
  if (name === 'gemini') {
    if (!env.GEMINI_API_KEY || !env.AI_MODEL) throw new Error('AI_PROVIDER=gemini needs GEMINI_API_KEY and AI_MODEL')
    return gemini(env.AI_MODEL, env.GEMINI_API_KEY)
  }
  throw new Error(`Unknown AI_PROVIDER "${name}". Use claude, gemini or sample.`)
}

/** The checking pass can use a different model from the same provider, set with AI_CHECK_MODEL. */
export const createChecker = (env: Record<string, string | undefined>): AiProvider | null =>
  createProvider(env.AI_CHECK_MODEL ? { ...env, AI_MODEL: env.AI_CHECK_MODEL } : env)
