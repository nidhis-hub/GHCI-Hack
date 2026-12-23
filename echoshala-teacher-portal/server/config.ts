// Reads the server's settings and fails early, with a clear message, if one is missing.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { DEFAULT_RULES } from '../shared/learning.ts'
import { learningRulesSchema } from '../shared/portal.ts'
import { connect, embedded, type Database } from './db/database.ts'
import { localIdentity, supabaseIdentity, type Identity } from './identity.ts'
import { createHearing, createSpeech } from './speech.ts'
import { folderStore, supabaseStore, type AudioStore } from './storage.ts'

export const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
if (existsSync(path('../.env'))) process.loadEnvFile(path('../.env'))
export const env = process.env
export const production = env.NODE_ENV === 'production'

const HOSTED = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY'] as const
/** Supabase when its settings are present. Otherwise a local database, for development only. */
export async function open(): Promise<{ db: Database; identity: Identity; store: AudioStore; hosted: boolean }> {
  const missing = HOSTED.filter((name) => !env[name])
  if (missing.length && (production || missing.length < HOSTED.length)) throw new Error(`Set ${missing.join(', ')}. See .env.example.`)
  if (!missing.length) {
    return { db: connect(env.DATABASE_URL!, env.DATABASE_CA_FILE), identity: supabaseIdentity(env.SUPABASE_URL!, env.SUPABASE_PUBLISHABLE_KEY!, env.SUPABASE_SECRET_KEY!), store: supabaseStore(env.SUPABASE_URL!, env.SUPABASE_SECRET_KEY!), hosted: true }
  }
  const db = await embedded(env.DATA_FOLDER || path('.data/postgres'))
  return { db, hosted: false, store: folderStore(path('.data/audio')), identity: await localIdentity(db, (link) => console.log(`Password reset link (development only, no email is sent):\n${link}`)) }
}

/** Settings that change how the server behaves. A wrong value stops the start, with its name. */
export function options() {
  const read = <T>(name: string, schema: z.ZodType<T>, value: unknown): T => {
    const result = schema.safeParse(value)
    if (!result.success) throw new Error(`${name} is not valid. ${z.prettifyError(result.error)}`)
    return result.data
  }
  const json = (name: string) => {
    try { return JSON.parse(env[name] || '{}') as object } catch { throw new Error(`${name} is not valid JSON.`) }
  }
  return {
    aiAttempts: read('AI_MAX_ATTEMPTS', z.coerce.number().int().min(1).max(10), env.AI_MAX_ATTEMPTS || 3),
    rules: read('LEARNING_RULES', learningRulesSchema.strict(), { ...DEFAULT_RULES, ...json('LEARNING_RULES') }),
    studentAppKey: env.STUDENT_APP_KEY ? read('STUDENT_APP_KEY', z.string().min(32), env.STUDENT_APP_KEY) : undefined,
    speech: createSpeech(env),
    hearing: createHearing(env),
  }
}
