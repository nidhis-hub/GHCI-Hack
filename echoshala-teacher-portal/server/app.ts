import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import cookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyRequest } from 'fastify'
import { z } from 'zod'
import { SECTION_KEYS, SECTION_LABELS, contentSchema, referenceSchema, type SectionKey } from '../shared/echomap.ts'
import { ACCESSIBILITY_PROFILES, GRADES, LANGUAGES, type Dashboard, type Student, type StudentDetail, type StudentRecord } from '../shared/portal.ts'
import { publicTeacher, registerAccount } from './account.ts'
import { draftContent, redraftSection, verifyContent } from './ai/pipeline.ts'
import type { AiProvider } from './ai/provider.ts'
import { Auth, SESSION_HOURS, describeDevice } from './auth.ts'
import { DEMO_EMAIL, DEMO_PASSWORD } from './data/seed.ts'
import { chapters } from './data/chapters.ts'
import { toRegistration, waitingSignUps } from './data/registrations.ts'
import { samples } from './data/samples.ts'
import { HttpError } from './errors.ts'
import * as maps from './maps.ts'
import { describeMaterials, explainedIn } from './materials.ts'
import type { Database, Store } from './store.ts'
import { completedLessons, register, withProgress } from './students.ts'

const COOKIE = 'echoshala_session'
const text = (max: number) => z.string().trim().min(1).max(max)
const section = z.enum(SECTION_KEYS)

const FORM_ERRORS: Record<string, string> = {
  passage: 'The passage must be at least a few sentences and no longer than two pages.',
  next: 'The new password must have at least 10 characters.',
  sections: 'Choose at least one section and say what should change.',
}

export interface AppOptions {
  store: Store
  ai: AiProvider | null
  production?: boolean
  showDemoLogin?: boolean
  staticDir?: string
}

export function buildApp({ store, ai, production = false, showDemoLogin = false, staticDir }: AppOptions) {
  const app = Fastify({ logger: production, bodyLimit: 1024 * 1024 })
  const auth = new Auth(store)
  const db = store.data
  app.register(cookie)
  app.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith('/api')) reply.header('Cache-Control', 'no-store')
  })

  app.setErrorHandler((error: Error & { statusCode?: number }, _request, reply) => {
    if (error instanceof HttpError) return reply.code(error.status).send({ error: error.message })
    if (error instanceof z.ZodError) {
      return reply.code(400).send({ error: FORM_ERRORS[String(error.issues[0].path[0])] ?? 'Something in the form is missing or not valid. Check it and try again.' })
    }
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: error.message })
    console.error(error)
    return reply.code(500).send({ error: 'Something went wrong on the server. Please try again.' })
  })

  const identify = (request: FastifyRequest) => {
    const found = auth.find(request.cookies[COOKIE])
    if (!found) throw new HttpError(401, 'Please sign in again.')
    return found
  }
  const teacherOf = (request: FastifyRequest) => identify(request).teacher

  // Teachers see only their own students. Every student route goes through these two.
  type Account = Database['teachers'][number]
  const inScope = (teacher: Account, student: Student) => teacher.access === 'admin' || student.teacherIds.includes(teacher.id)
  const studentsOf = (teacher: Account) => db.students.filter((s) => inScope(teacher, s))
  const findMap = (id: string) => db.maps.find((m) => m.id === id) ?? fail('EchoMap')
  const findStudent = (teacher: Account, id: string) => studentsOf(teacher).find((s) => s.id === id) ?? fail('Student')
  const record = (student: Student): StudentRecord => withProgress(student, db.completions)
  function fail(what: 'EchoMap' | 'Student' | 'Question'): never {
    throw new HttpError(404, `${what} not found.`)
  }

  // Runs an AI call and turns provider failures into a message a teacher can act on.
  async function callAi<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run()
    } catch (error) {
      console.error('AI request failed:', error instanceof Error ? error.message : error)
      throw new HttpError(502, 'The AI service did not return a usable draft. Nothing was changed. Please try again.')
    }
  }

  app.get('/api/config', async () => ({
    ai: ai ? { mode: 'live', provider: ai.name, model: ai.model } : { mode: 'sample' },
    demoLogin: showDemoLogin ? { email: DEMO_EMAIL, password: DEMO_PASSWORD } : null,
  }))

  // Demonstration only: plays the part of the Student Portal by signing up the
  // next mock student. It takes no input and does not exist in production.
  if (showDemoLogin) {
    app.post('/api/demo/signup', async (_request, reply) => {
      const next = waitingSignUps.find((m) => !db.students.some((s) => s.id === m.id))
      if (!next) throw new HttpError(409, 'Every demonstration student has already signed up.')
      const student = register(db, toRegistration(next), next.chapterId)!
      store.notify(db.teachers.filter((t) => student.teacherIds.includes(t.id)), 'students', `${student.alias} signed up`, `/students/${student.id}`)
      store.save()
      return reply.code(201).send({ id: student.id, name: student.alias })
    })
  }

  app.post('/api/login', async (request, reply) => {
    const body = z.object({ email: text(200), password: z.string().min(1).max(200), language: z.enum(LANGUAGES) }).parse(request.body)
    const result = auth.login(body.email, body.password, request.ip, request.headers['user-agent'])
    if (result === 'locked') throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.')
    if (!result) throw new HttpError(401, 'That email and password do not match.')
    const { teacher } = result
    teacher.settings.language = body.language
    store.log(teacher, 'security', 'Signed in', teacher.id, describeDevice(request.headers['user-agent']))
    store.save()
    reply.setCookie(COOKIE, result.token, { path: '/', httpOnly: true, sameSite: 'strict', secure: production, maxAge: SESSION_HOURS * 60 * 60 })
    return publicTeacher(teacher)
  })

  // Everything below requires a signed-in teacher.
  app.register(async (api) => {
    api.addHook('onRequest', async (request) => void teacherOf(request))

    api.post('/logout', async (request, reply) => {
      const { teacher, session } = identify(request)
      auth.end((s) => s.id === session.id)
      store.log(teacher, 'security', 'Signed out', teacher.id, session.device)
      store.save()
      reply.clearCookie(COOKIE, { path: '/' })
      return { ok: true }
    })
    registerAccount(api, { store, auth, identify })

    api.get('/dashboard', async (request): Promise<Dashboard> => {
      const students = studentsOf(teacherOf(request))
      const ids = new Set(students.map((s) => s.id))
      const all = db.maps.map(maps.summarise)
      const count = (status: string) => all.filter((m) => m.status === status).length
      return {
        counts: { total: all.length, Pending: count('Pending'), 'In Review': count('In Review'), 'Needs Revision': count('Needs Revision'), Approved: count('Approved'), Rejected: count('Rejected') },
        recent: all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5),
        students: students.map(record),
        openQuestions: db.questions.filter((q) => q.status === 'Open' && ids.has(q.studentId)).length,
      }
    })

    // ---- EchoMaps ----
    api.get('/maps', async () => db.maps.map(maps.summarise))
    api.get('/samples', async () => samples.map(({ key, reference, passage }) => ({ key, reference, passage })))

    api.post('/maps', async (request, reply) => {
      const teacher = teacherOf(request)
      const { reference, passage } = z.object({
        reference: referenceSchema,
        passage: z.string().trim().min(40).max(12_000),
      }).parse(request.body)

      let map
      if (ai) {
        const { content, aiFlags } = await callAi(async () => {
          const content = await draftContent(ai, reference, passage)
          return { content, aiFlags: await verifyContent(ai, reference, passage, content) }
        })
        map = maps.createMap({ reference, passage, content, aiFlags, generator: { provider: ai.name, model: ai.model, mode: 'live' } })
      } else {
        const sample = samples.find((s) => s.passage === passage)
        if (!sample) throw new HttpError(503, 'No AI key is set up yet, so only the saved sample passages can be drafted. Choose one from “Use a sample passage”.')
        map = maps.createMap({ reference, passage, content: structuredClone(sample.content), aiFlags: [], generator: { provider: 'sample', model: 'saved sample reply', mode: 'sample' } })
      }
      db.maps.push(map)
      if (ai) store.notify([teacher], 'ai', `The AI finished drafting ${reference.topic}`, `/echomaps/${map.id}`)
      store.notify(db.teachers, 'echomaps', `${reference.topic} is waiting for verification`, `/echomaps/${map.id}`)
      store.log(teacher, 'echomaps', 'Draft created', map.id, map.synthetic ? 'From a saved sample reply. No AI was called.' : 'Drafted and checked by AI')
      store.save()
      return reply.code(201).send({ id: map.id })
    })

    const detail = (id: string) => ({
      map: findMap(id),
      audit: db.audit.filter((a) => a.target === id).reverse(),
      lessonJob: db.lessonJobs.findLast((j) => j.mapId === id) ?? null,
    })
    type IdRoute = { Params: { id: string } }
    api.get<IdRoute>('/maps/:id', async (request) => detail(request.params.id))

    // Each action loads the map, applies one lifecycle rule, logs it and returns the new state.
    const action = <T>(path: string, schema: z.ZodType<T>, run: (map: ReturnType<typeof findMap>, body: T, by: string) => string | null | Promise<string | null>, label: string) =>
      api.post<IdRoute>(`/maps/:id/${path}`, async (request) => {
        const teacher = teacherOf(request)
        const map = findMap(request.params.id)
        const before = maps.latest(map).status
        const note = await run(map, schema.parse(request.body ?? {}), teacher.name)
        if (note !== null) store.log(teacher, 'echomaps', label, map.id, note)
        const { status, reference } = maps.latest(map)
        const others = db.teachers.filter((t) => t.id !== teacher.id)
        if (status !== before) store.notify(others, 'echomaps', `${reference.topic} is now ${status}`, `/echomaps/${map.id}`)
        if (path === 'redraft') store.notify([teacher], 'ai', `The AI finished redrafting ${reference.topic}`, `/echomaps/${map.id}`)
        store.save()
        return detail(map.id)
      })

    const names = (keys: SectionKey[]) => keys.map((k) => SECTION_LABELS[k]).join(', ')

    action('content', z.object({ content: contentSchema, baseUpdatedAt: z.string() }), (map, body) => {
      const { changed, newVersion } = maps.saveContent(map, body.content, body.baseUpdatedAt)
      if (!changed.length) return null
      return `Edited: ${names(changed)}${newVersion ? `. Started version ${maps.latest(map).version}` : ''}`
    }, 'Draft saved')

    action('review', z.object({ section, verified: z.boolean() }), (map, body, by) => {
      maps.reviewSection(map, body.section, body.verified, by)
      return `${SECTION_LABELS[body.section]}: ${body.verified ? 'verified' : 'reopened'}`
    }, 'Section reviewed')

    action('flag', z.object({ flagId: z.string(), dismissed: z.boolean() }), (map, body, by) => {
      const flag = maps.setFlag(map, body.flagId, body.dismissed, by)
      return `${body.dismissed ? 'Dismissed' : 'Reopened'} on ${flag.itemName}: ${flag.message}`
    }, 'Flag decision')

    async function redraft(map: ReturnType<typeof findMap>) {
      if (!ai) throw new HttpError(503, 'No AI key is set up yet. Edit the marked sections by hand instead.')
      const v = structuredClone(maps.latest(map))
      const marked = SECTION_KEYS.filter((k) => v.reviews[k].state === 'changes')
      if (!marked.length) throw new HttpError(409, 'No sections are marked for changes.')
      const { content, flags } = await callAi(async () => {
        const parts = await Promise.all(marked.map(async (k) => [k, await redraftSection(ai, k, { ...v, comment: v.reviews[k].comment })] as const))
        const content = { ...v.content, ...Object.fromEntries(parts) }
        return { content, flags: await verifyContent(ai, v.reference, v.passage, content) }
      })
      maps.applyRedraft(map, v.updatedAt, content, marked, flags)
      return `Redrafted: ${names(marked)}`
    }

    action('request-changes', z.object({ sections: z.array(z.object({ section, comment: text(2000) })).min(1) }), (map, body, by) => {
      maps.requestChanges(map, body.sections, by)
      return body.sections.map((s) => `${SECTION_LABELS[s.section]}: ${s.comment}`).join(' | ')
    }, 'Changes requested')
    action('redraft', z.object({}), (map) => redraft(map), 'AI redraft')

    action('reject', z.object({ reason: text(2000) }), (map, body) => {
      maps.reject(map, body.reason)
      return body.reason
    }, 'Rejected')

    action('approve', z.object({}), (map, _body, by) => {
      maps.approve(map, by)
      const { version, approvedAt } = maps.latest(map)
      db.lessonJobs.push({ id: randomUUID(), mapId: map.id, version, status: 'queued', at: approvedAt! })
      return `Version ${version} approved. Lesson generation queued.`
    }, 'Approved')

    // The only content the student app may read: the last approved version of each map.
    api.get('/published', async () =>
      db.maps.flatMap((m) => {
        const v = maps.published(m)
        return v ? [{ id: m.id, version: v.version, reference: v.reference, content: v.content, verifiedBy: v.verifiedBy, approvedAt: v.approvedAt }] : []
      }),
    )

    // ---- Students and questions ----
    // Students add themselves by signing up in the Student Portal. There is no route for adding one here.
    api.get('/students', async (request): Promise<StudentRecord[]> => studentsOf(teacherOf(request)).map(record))

    const studentSchema = z.object({ alias: text(60), grade: z.enum(GRADES).nullable(), language: z.enum(LANGUAGES), accessibility: z.enum(ACCESSIBILITY_PROFILES).nullable() })
    const label = (profile: Student['accessibility']) => profile ?? 'Not specified'

    api.get<IdRoute>('/students/:id', async (request): Promise<StudentDetail> => {
      const student = findStudent(teacherOf(request), request.params.id)
      const about = { student: record(student), completed: completedLessons(student.id, db.completions) }
      if (student.accessibility !== 'Blind') return { ...about, materials: [] }
      const lessons = chapters.find((c) => c.id === student.chapterId)?.lessons ?? []
      const materials = lessons.flatMap((lesson) => {
        const map = db.maps.find((m) => m.id === lesson.mapId)
        const v = map && maps.published(map)
        return v ? [{ topic: v.reference.topic, mapId: map.id, version: v.version, items: describeMaterials(v.content), explanationsInLanguage: explainedIn(v.content, student.language) }] : []
      })
      return { ...about, materials }
    })

    // Changes who the student is on record, never their progress.
    api.patch<IdRoute>('/students/:id', async (request) => {
      const teacher = teacherOf(request)
      const student = findStudent(teacher, request.params.id)
      const body = studentSchema.parse(request.body)
      if (body.accessibility !== student.accessibility) store.log(teacher, 'students', 'Accessibility profile changed', student.id, `${label(student.accessibility)} to ${label(body.accessibility)}`)
      if (body.alias !== student.alias || body.grade !== student.grade || body.language !== student.language) store.log(teacher, 'students', 'Student details changed', student.id)
      Object.assign(student, body)
      store.save()
      return record(student)
    })

    api.get('/questions', async (request) => {
      const ids = new Set(studentsOf(teacherOf(request)).map((s) => s.id))
      return db.questions.filter((q) => ids.has(q.studentId))
    })
    api.post<IdRoute>('/questions/:id/answer', async (request) => {
      const teacher = teacherOf(request)
      const body = z.object({ text: text(3000) }).parse(request.body)
      const question = db.questions.find((q) => q.id === request.params.id) ?? fail('Question')
      findStudent(teacher, question.studentId)
      question.response = { text: body.text, by: teacher.name, at: new Date().toISOString() }
      question.status = 'Answered'
      store.log(teacher, 'questions', 'Question answered', question.id)
      store.save()
      return question
    })
  }, { prefix: '/api' })

  if (staticDir && existsSync(staticDir)) {
    app.register(fastifyStatic, { root: staticDir })
    app.setNotFoundHandler((request, reply) =>
      request.method === 'GET' && !request.url.startsWith('/api') ? reply.sendFile('index.html') : reply.code(404).send({ error: 'Not found.' }),
    )
  }
  return app
}
