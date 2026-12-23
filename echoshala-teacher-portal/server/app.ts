import { existsSync } from 'node:fs'
import cookie from '@fastify/cookie'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import Fastify, { type FastifyRequest } from 'fastify'
import { jsonSchemaTransform, serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { DEFAULT_RULES } from '../shared/learning.ts'
import type { LearningRules } from '../shared/portal.ts'
import type { AiProvider } from './ai/provider.ts'
import { Auth, type SignedIn } from './auth.ts'
import { doc, ok, okSchema, type Api, type Context } from './context.ts'
import { DEMO_EMAIL, DEMO_PASSWORD, DEMO_STUDENTS } from './data/seed.ts'
import type { Database } from './db/database.ts'
import { HttpError, StudentError } from './errors.ts'
import type { Identity } from './identity.ts'
import { DraftJobs } from './jobs.ts'
import { LessonJobs } from './lessons.ts'
import { PREFIX } from './prefix.ts'
import { accountRoutes } from './routes/account.ts'
import { assignmentRoutes } from './routes/assignments.ts'
import { audioRoutes } from './routes/audio.ts'
import { demoRoutes } from './routes/demo.ts'
import { mapRoutes } from './routes/maps.ts'
import { sessionRoutes, signOutRoute } from './routes/session.ts'
import { studentPortalRoutes } from './routes/student.ts'
import { studentAppRoutes } from './routes/studentApp.ts'
import { dashboardRoutes, studentRoutes } from './routes/students.ts'
import type { HearingProvider, SpeechProvider } from './speech.ts'
import { StudentAccess } from './student/access.ts'
import { memoryStore, type AudioStore } from './storage.ts'

export { PREFIX }

const FORM_ERRORS: Record<string, string> = {
  passage: 'The passage must be at least a few sentences and no longer than two pages.',
  next: 'The new password must have at least 10 characters.',
  sections: 'Choose at least one section and say what should change.',
  studentIds: 'Choose at least one student.',
}

export interface AppOptions {
  db: Database
  identity: Identity
  ai: AiProvider | null
  /** Checks the drafts. The drafting provider is used if this is left out. */
  checker?: AiProvider | null
  aiAttempts?: number
  /** Speech services in the order they are tried. Without one, no recordings are made. */
  speech?: SpeechProvider[]
  /** Turns a student's speech into text. Without one, the Student Portal uses the browser's own. */
  hearing?: HearingProvider | null
  store?: AudioStore
  rules?: LearningRules
  /** Lets the Student Portal's server read approved lessons and replies. */
  studentAppKey?: string
  /** Requests allowed from one address in a minute. */
  requestsPerMinute?: number
  production?: boolean
  showDemoLogin?: boolean
  staticDir?: string
  /** Where teachers open the portal. Password reset links lead there. */
  portalUrl?: string
}

const configSchema = z.object({
  ai: z.object({ mode: z.enum(['live', 'sample']), provider: z.string().optional(), model: z.string().optional() }),
  speech: z.string().nullable(), demoLogin: z.object({ email: z.string(), password: z.string() }).nullable(),
})

export function buildApp({
  db, identity, ai, checker = ai, aiAttempts = 3, speech = [], hearing = null, store = memoryStore(), rules = DEFAULT_RULES, studentAppKey, requestsPerMinute = 300,
  production = false, showDemoLogin = false, staticDir, portalUrl = 'http://localhost:5173',
}: AppOptions) {
  // In production one proxy (the host's) stands in front. Only the visitor address it reports is believed.
  const app = Fastify({ logger: production, bodyLimit: 1024 * 1024, trustProxy: production ? (_address, hop) => hop === 0 : false })
  const auth = new Auth(db, identity)
  const jobs = ai && new DraftJobs(db, ai, checker ?? ai, aiAttempts)
  const lessons = new LessonJobs(db, speech, store)
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.register(cookie)
  app.register(rateLimit, { max: requestsPerMinute, timeWindow: '1 minute', allowList: (request) => !request.url.startsWith('/api'), errorResponseBuilder: () => new HttpError(429, 'Too many requests. Wait a minute and try again.') })
  // Other websites get no CORS headers, so browsers keep them out of the API.
  app.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith('/api')) reply.header('Cache-Control', 'no-store')
    reply.header('X-Content-Type-Options', 'nosniff')
  })
  app.addHook('onReady', async () => {
    jobs?.wake()
    lessons.wake()
  })
  app.addHook('onClose', async () => void (await Promise.all([jobs?.close(), lessons.close()])))

  app.setErrorHandler((error: Error & { statusCode?: number; validationContext?: string; validation?: { instancePath?: string }[] }, _request, reply) => {
    if (error instanceof HttpError) return reply.code(error.status).send({ error: error.message, ...(error instanceof StudentError && { code: error.code }) })
    if (error.validation) {
      // An address with an id that cannot exist.
      if (error.validationContext === 'params') return reply.code(404).send({ error: 'Not found.' })
      const field = error.validation[0]?.instancePath?.split('/')[1] ?? ''
      return reply.code(400).send({ error: FORM_ERRORS[field] ?? 'Something in the form is missing or not valid. Check it and try again.' })
    }
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: error.message })
    console.error(error)
    return reply.code(500).send({ error: 'Something went wrong on the server. Please try again.' })
  })

  app.register(async (root) => {
    await root.register(swagger, {
      openapi: { info: { title: 'EchoShala API', version: '1.0.0', description: 'Serves the Teacher Portal and the Student Portal. Teachers sign in with POST /api/v1/auth/login, students with POST /api/v1/student/auth/login. Each session is its own HttpOnly cookie, and neither opens the other’s routes.' } },
      transform: jsonSchemaTransform,
    })
    if (!production) await root.register(swaggerUi, { routePrefix: '/docs' })
    const open = root as unknown as Api
    open.get('/health', { schema: doc('Server', 'Whether the server and database answer', okSchema) }, async () => {
      await db.query('select 1')
      return ok
    })
    open.get('/config', { schema: doc('Server', 'What is set up', configSchema) }, async () => ({
      ai: ai ? { mode: 'live' as const, provider: ai.name, model: ai.model } : { mode: 'sample' as const },
      speech: lessons.provider, demoLogin: showDemoLogin ? { email: DEMO_EMAIL, password: DEMO_PASSWORD } : null,
    }))
    if (showDemoLogin) demoRoutes(open, db)
    sessionRoutes(open, { db, auth, secure: production, portalUrl })
    if (studentAppKey) root.register(async (api) => studentAppRoutes(api as unknown as Api, { db, lessons }, studentAppKey), { prefix: '/student-app' })

    root.register(async (api) => studentPortalRoutes(api as unknown as Api, { db, identity, ai, aiAttempts, lessons, hearing, secure: production, demo: showDemoLogin ? DEMO_STUDENTS : [] }), { prefix: '/student' })

    // Everything below requires a signed-in teacher.
    root.register(async (plain) => {
      const api = plain as unknown as Api
      const people = new WeakMap<FastifyRequest, SignedIn>()
      api.addHook('onRequest', async (request) => void people.set(request, await auth.identify(request)))
      const context: Context = { db, auth, ai, checker, aiAttempts, jobs, lessons, rules, students: new StudentAccess(db, identity), signedIn: (request) => people.get(request)! }
      signOutRoute(api, context)
      accountRoutes(api, context)
      dashboardRoutes(api, context)
      mapRoutes(api, context)
      audioRoutes(api, context)
      studentRoutes(api, context)
      assignmentRoutes(api, context)
    })
  }, { prefix: PREFIX })

  if (staticDir && existsSync(staticDir)) {
    app.register(fastifyStatic, { root: staticDir })
    app.setNotFoundHandler((request, reply) =>
      request.method === 'GET' && !request.url.startsWith('/api') ? reply.sendFile('index.html') : reply.code(404).send({ error: 'Not found.' }),
    )
  }
  return Object.assign(app, { jobs, lessons })
}
