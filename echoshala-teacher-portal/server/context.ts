import type { IncomingMessage, ServerResponse } from 'node:http'
import type { FastifyBaseLogger, FastifyInstance, FastifyRequest, RawServerDefault } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import type { LearningRules } from '../shared/portal.ts'
import type { AiProvider } from './ai/provider.ts'
import type { Auth, SignedIn } from './auth.ts'
import type { Database } from './db/database.ts'
import { HttpError } from './errors.ts'
import type { DraftJobs } from './jobs.ts'
import type { LessonJobs } from './lessons.ts'
import type { StudentAccess } from './student/access.ts'

/** What the route files share. */
export interface Context {
  db: Database
  auth: Auth
  ai: AiProvider | null
  checker: AiProvider | null
  /** How often a reply from the AI may be asked for before giving up. */
  aiAttempts: number
  jobs: DraftJobs | null
  lessons: LessonJobs
  rules: LearningRules
  /** Gives students their PINs. */
  students: StudentAccess
  /** Who is signed in. Only for routes inside the signed-in area. */
  signedIn: (request: FastifyRequest) => SignedIn
}

/** A server whose routes are typed, checked and documented by their Zod schemas. */
export type Api = FastifyInstance<RawServerDefault, IncomingMessage, ServerResponse, FastifyBaseLogger, ZodTypeProvider>

export const text = (max: number) => z.string().trim().min(1).max(max)
export const byId = z.object({ id: z.uuid() })
const errorBody = z.object({ error: z.string().describe('A sentence that can be shown to the teacher'), code: z.string().optional().describe('Student routes only: a fixed word the Student Portal turns into its own sentence') })
/** The documentation of a route: its group, its purpose, and what it returns. */
export const doc = <T extends z.ZodType>(tag: string, summary: string, returns: T) => ({ tags: [tag], summary, response: { 200: returns, '4xx': errorBody, '5xx': errorBody } })
export const errors = { '4xx': errorBody, '5xx': errorBody }
export const okSchema = z.object({ ok: z.literal(true) })
export const ok = { ok: true } as const

export function notFound(what: 'EchoMap' | 'Student' | 'Question' | 'Draft' | 'Topic' | 'Assignment' | 'Recording'): never {
  throw new HttpError(404, `${what} not found.`)
}
