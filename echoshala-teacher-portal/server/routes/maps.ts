// EchoMaps: the library, drafting, review and approval. Every change goes through maps.ts.
import { z } from 'zod'
import { SECTION_KEYS, SECTION_LABELS, STATUSES, contentSchema, decisionSchema, echoMapSchema, editSchema, mapLanguagesSchema, mapVersionSchema, referenceSchema, reportSchema, type ContentChange, type EchoMap, type EchoMapContent, type SectionKey } from '../../shared/echomap.ts'
import { LANGUAGES, auditSchema, catalogueSchema, draftJobSchema, mapFiltersSchema, mapPageSchema, type Teacher } from '../../shared/portal.ts'
import { redraftSection, tryVerify, type Calls } from '../ai/pipeline.ts'
import { byId, doc, errors, notFound, text, type Api, type Context } from '../context.ts'
import { samples } from '../data/samples.ts'
import type { Sql } from '../db/database.ts'
import { HttpError } from '../errors.ts'
import { AI_FAILED, findJob } from '../jobs.ts'
import { queueLesson } from '../lessons.ts'
import * as maps from '../maps.ts'
import { historyOf, log, notify, teacherIds } from '../repositories/activity.ts'
import { SORTS, addMap, ensureTopic, findMaps, loadMap, mapFilters, publishedMaps, saveLatest } from '../repositories/maps.ts'
import { addAttempts, addDecision, addEdits, addReport, decisionsOf, editsOf, reportsOf } from '../repositories/review.ts'
import { catalogue } from '../repositories/students.ts'

const section = z.enum(SECTION_KEYS)
const names = (keys: SectionKey[]) => keys.map((k) => SECTION_LABELS[k]).join(', ')
const optional = z.string().trim().max(200).default('')
const emptyContent = (): EchoMapContent => ({
  concepts: { items: [], relationships: [] }, diagrams: { items: [] }, graphs: { items: [] }, equations: { items: [] }, tables: { items: [] }, prerequisites: { items: [] }, learning: { mistakes: [], questions: [] },
})

const detailSchema = z.object({ map: echoMapSchema, audit: z.array(auditSchema), reports: z.array(reportSchema).describe('Newest first'), decisions: z.array(decisionSchema).describe('Newest first') })
const lessonSchema = z.object({ reference: referenceSchema, passage: z.string().trim().min(40).max(12_000), languages: mapLanguagesSchema.default([...LANGUAGES]) })
const created = z.object({ id: z.string() })
export const publishedSchema = mapVersionSchema.pick({ version: true, schemaVersion: true, languages: true, reference: true, content: true, verifiedBy: true, approvedAt: true }).extend({ id: z.string() })
export const published = async (sql: Sql) => (await publishedMaps(sql)).map(({ id, version: v }) => ({
  id, version: v.version, schemaVersion: v.schemaVersion, languages: v.languages, reference: v.reference, content: v.content, verifiedBy: v.verifiedBy, approvedAt: v.approvedAt,
}))

export function mapRoutes(api: Api, { db, ai, checker, aiAttempts, jobs, lessons, signedIn }: Context) {
  // ---- Library ----
  const querySchema = z.object({
    q: optional, subject: optional, textbook: optional, status: z.enum(['', ...STATUSES]).default(''),
    sort: z.enum(Object.keys(SORTS) as [keyof typeof SORTS]).default('date'), page: z.coerce.number().int().min(1).max(100_000).default(1), size: z.coerce.number().int().min(1).max(100).default(20),
  })
  api.get('/echomaps', { schema: { ...doc('EchoMaps', 'Search, filter, sort and page through the library', mapPageSchema), querystring: querySchema } }, async (request) => findMaps(db, request.query))
  api.get('/echomaps/filters', { schema: doc('EchoMaps', 'What the library can be filtered by', mapFiltersSchema) }, async () => mapFilters(db))
  api.get('/echomaps/published', { schema: doc('EchoMaps', 'The last approved version of each EchoMap', z.array(publishedSchema)) }, async () => published(db))
  api.get('/catalogue', { schema: doc('EchoMaps', 'Chapters and topics', z.array(catalogueSchema)) }, async () => catalogue(db))

  // ---- Drafting ----
  api.get('/samples', { schema: doc('EchoMaps', 'Saved sample passages', z.array(z.object({ key: z.string(), reference: referenceSchema, passage: z.string() }))) }, async () =>
    samples.map(({ key, reference, passage }) => ({ key, reference, passage })))

  async function addDraft(teacher: Teacher, map: EchoMap, note: string) {
    await db.tx(async (sql) => {
      await addMap(sql, map, teacher.id)
      await addReport(sql, map, 'EchoShala', 'not set up', null)
      await notify(sql, await teacherIds(sql), 'echomaps', `${maps.latest(map).reference.topic} is waiting for verification`, `/echomaps/${map.id}`)
      await log(sql, teacher, 'echomaps', 'Draft created', map.id, note)
    })
    return { id: map.id }
  }
  api.post('/echomaps', { schema: { ...doc('EchoMaps', 'Start an empty EchoMap to fill in by hand', created), response: { 201: created, ...errors }, body: lessonSchema } }, async (request, reply) => {
    const map = maps.createMap({ ...request.body, content: emptyContent(), aiFlags: [], generator: { provider: 'teacher', model: 'none', mode: 'manual' } })
    return reply.code(201).send(await addDraft(signedIn(request).teacher, map, 'Started by hand. No AI was called.'))
  })

  /** With an AI provider this starts a job (202). In sample mode the saved draft is ready at once (201). */
  const started = z.object({ jobId: z.string() })
  api.post('/echomaps/generate', { schema: { ...doc('EchoMaps', 'Draft an EchoMap from a passage. 202: an AI job was started. 201: a saved sample was used', created), response: { 201: created, 202: started, ...errors }, body: lessonSchema } }, async (request, reply) => {
    const { teacher } = signedIn(request)
    const lesson = request.body
    if (jobs) return reply.code(202).send({ jobId: await jobs.add(teacher, lesson) })
    const sample = samples.find((s) => s.passage === lesson.passage)
    if (!sample) throw new HttpError(503, 'No AI key is set up yet, so only the saved sample passages can be drafted. Choose one from “Use a sample passage”.')
    const map = maps.createMap({ ...lesson, content: structuredClone(sample.content), aiFlags: [], generator: { provider: 'sample', model: 'saved sample reply', mode: 'sample' } })
    return reply.code(201).send(await addDraft(teacher, map, 'From a saved sample reply. No AI was called.'))
  })
  api.get('/jobs/:id', { schema: { ...doc('EchoMaps', 'How far a drafting job has got', draftJobSchema), params: byId } }, async (request) => (await findJob(db, signedIn(request).teacher, request.params.id)) ?? notFound('Draft'))

  // ---- Review ----
  async function detail(id: string) {
    const map = (await loadMap(db, id)) ?? notFound('EchoMap')
    return { map, audit: await historyOf(db, id), reports: await reportsOf(db, map), decisions: await decisionsOf(db, id) }
  }
  api.get('/echomaps/:id', { schema: { ...doc('EchoMaps', 'One EchoMap with its passage, versions, reports and history', detailSchema), params: byId } }, async (request) => detail(request.params.id))

  const versionSchema = mapVersionSchema.pick({ version: true, status: true, generatedAt: true, updatedAt: true, verifiedBy: true, approvedAt: true, rejectionReason: true })
  api.get('/echomaps/:id/versions', { schema: { ...doc('EchoMaps', 'Every version, without its content', z.array(versionSchema)), params: byId } }, async (request) => ((await loadMap(db, request.params.id)) ?? notFound('EchoMap')).versions)
  const editPage = z.object({ items: z.array(editSchema), total: z.number().int() })
  api.get('/echomaps/:id/edits', { schema: { ...doc('EchoMaps', 'Every edit: the old value, the new value, who and when', editPage), params: byId, querystring: z.object({ page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(100).default(50) }) } }, async (request) =>
    editsOf(db, request.params.id, request.query.page, request.query.size))

  interface Outcome { note: string; changes?: ContentChange[]; origin?: 'teacher' | 'ai'; after?: (sql: Sql, map: EchoMap) => Promise<void> }
  /** Locks the map, applies one lifecycle rule, and saves it together with its records and notices. */
  async function change(teacher: Teacher, id: string, label: string, run: (map: EchoMap) => Outcome | null) {
    await db.tx(async (sql) => {
      const map = (await loadMap(sql, id, true)) ?? notFound('EchoMap')
      const before = maps.latest(map).status
      const outcome = run(map)
      if (!outcome) return
      await saveLatest(sql, map)
      if (outcome.changes) await addEdits(sql, map, outcome.changes, teacher, outcome.origin ?? 'teacher')
      await outcome.after?.(sql, map)
      await log(sql, teacher, 'echomaps', label, id, outcome.note)
      const { status, reference } = maps.latest(map)
      if (status !== before) await notify(sql, await teacherIds(sql, teacher.id), 'echomaps', `${reference.topic} is now ${status}`, `/echomaps/${id}`)
    })
    return detail(id)
  }
  const action = <T extends z.ZodType>(path: string, summary: string, body: T, label: string, run: (map: EchoMap, body: z.output<T>, teacher: Teacher) => Outcome | null) =>
    api.post(`/echomaps/:id/${path}`, { schema: { ...doc('Review', summary, detailSchema), params: byId, body: body as z.ZodType } }, async (request) => {
      const { teacher } = signedIn(request)
      return change(teacher, request.params.id, label, (map) => run(map, request.body as z.output<T>, teacher))
    })
  const nothing = z.object({}).nullish()

  api.patch('/echomaps/:id', { schema: { ...doc('Review', 'Save edits. Editing an approved EchoMap starts a new version', detailSchema), params: byId, body: z.object({ content: contentSchema, baseUpdatedAt: z.string().describe('updatedAt of the version that was edited. If it has changed, nothing is saved') }) } }, async (request) =>
    change(signedIn(request).teacher, request.params.id, 'Draft saved', (map) => {
      const { changed, changes, newVersion } = maps.saveContent(map, request.body.content, request.body.baseUpdatedAt)
      return changed.length ? { changes, note: `Edited: ${names(changed)}${newVersion ? `. Started version ${maps.latest(map).version}` : ''}` } : null
    }))

  action('review', 'Verify or reopen one section', z.object({ section, verified: z.boolean() }), 'Section reviewed', (map, body, { name }) => {
    maps.reviewSection(map, body.section, body.verified, name)
    return { note: `${SECTION_LABELS[body.section]}: ${body.verified ? 'verified' : 'reopened'}` }
  })

  action('flag', 'Dismiss or reopen a flag', z.object({ flagId: z.string(), dismissed: z.boolean() }), 'Flag decision', (map, body, { name }) => {
    const flag = maps.setFlag(map, body.flagId, body.dismissed, name)
    return { note: `${body.dismissed ? 'Dismissed' : 'Reopened'} on ${flag.itemName}: ${flag.message}` }
  })

  action('submit', 'Tell the other teachers this draft is ready', nothing, 'Submitted for approval', (map, _body, teacher) => {
    maps.submit(map, teacher.name)
    return { note: '', after: async (sql) => {
      await addDecision(sql, map, teacher, 'Submitted')
      await notify(sql, await teacherIds(sql, teacher.id), 'echomaps', `${maps.latest(map).reference.topic} was submitted for approval`, `/echomaps/${map.id}`)
    } }
  })

  const revision = z.object({ sections: z.array(z.object({ section, comment: text(2000) })).min(1), reason: z.string().trim().max(2000).default('').describe('Why, overall. The comments are used if it is empty') })
  action('request-revision', 'Mark sections that must change', revision, 'Changes requested', (map, body, teacher) => {
    maps.requestChanges(map, body.sections, teacher.name)
    const comments = body.sections.map((s) => `${SECTION_LABELS[s.section]}: ${s.comment}`).join(' | ')
    return { note: comments, after: (sql) => addDecision(sql, map, teacher, 'Changes requested', body.reason || comments, body.sections) }
  })

  const lessonOf = (v: ReturnType<typeof maps.latest>) => ({ reference: v.reference, passage: v.passage, languages: v.languages })

  // The checker works on a copy. The result is used only if nobody edited the map in the meantime.
  api.post('/echomaps/:id/verify', { schema: { ...doc('Review', 'Check again, with the rules and with the AI if one is set up', detailSchema), params: byId } }, async (request) => {
    const { teacher } = signedIn(request)
    const { id } = request.params
    const v = maps.latest((await loadMap(db, id)) ?? notFound('EchoMap'))
    const calls: Calls = { attempts: aiAttempts, record: [] }
    const { flags, status } = checker && v.status !== 'Approved' && v.status !== 'Rejected' ? await tryVerify(checker, lessonOf(v), v.content, calls) : { flags: null, status: 'not set up' as const }
    await addAttempts(db, calls.record, { mapId: id })
    return change(teacher, id, 'Checked again', (map) => {
      maps.applyCheck(map, v.updatedAt, flags)
      return { note: status === 'checked' ? 'By rules and AI' : status === 'failed' ? 'By rules. The AI check failed.' : 'By rules only', after: (sql) => addReport(sql, map, teacher.name, status, checker?.model ?? null) }
    })
  })

  api.post('/echomaps/:id/redraft', { schema: { ...doc('Review', 'Let the AI redraft the sections marked for changes', detailSchema), params: byId } }, async (request) => {
    const { teacher } = signedIn(request)
    if (!ai || !checker) throw new HttpError(503, 'No AI key is set up yet. Edit the marked sections by hand instead.')
    const { id } = request.params
    const v = maps.latest((await loadMap(db, id)) ?? notFound('EchoMap'))
    const marked = SECTION_KEYS.filter((k) => v.reviews[k].state === 'changes')
    if (!marked.length) throw new HttpError(409, 'No sections are marked for changes.')
    const calls: Calls = { attempts: aiAttempts, record: [] }
    const result = await (async () => {
      const parts = await Promise.all(marked.map(async (k) => [k, await redraftSection(ai, k, { ...lessonOf(v), content: v.content }, v.reviews[k].comment, calls)] as const))
      const content = { ...v.content, ...Object.fromEntries(parts) }
      return { content, ...(await tryVerify(checker, lessonOf(v), content, calls)) }
    })().catch((error: unknown) => {
      console.error('AI redraft failed:', error instanceof Error ? error.message : error)
      return null
    })
    await addAttempts(db, calls.record, { mapId: id })
    if (!result) throw new HttpError(502, AI_FAILED)
    return change(teacher, id, 'AI redraft', (map) => ({
      changes: maps.applyRedraft(map, v.updatedAt, result.content, marked, result.flags), origin: 'ai', note: `Redrafted: ${names(marked)}`,
      after: async (sql) => {
        await addReport(sql, map, 'EchoShala', result.status, checker.model)
        await notify(sql, [teacher.id], 'ai', `The AI finished redrafting ${v.reference.topic}`, `/echomaps/${id}`)
      },
    }))
  })

  action('reject', 'Reject this version. A reason is required', z.object({ reason: text(2000) }), 'Rejected', (map, { reason }, teacher) => {
    maps.reject(map, reason)
    return { note: reason, after: (sql) => addDecision(sql, map, teacher, 'Rejected', reason) }
  })

  // The approval, its record and the lesson job are saved together, or none of them is.
  api.post('/echomaps/:id/approve', { schema: { ...doc('Review', 'Approve this version, so students receive it', detailSchema), params: byId } }, async (request) => {
    const { teacher } = signedIn(request)
    const result = await change(teacher, request.params.id, 'Approved', (map) => {
      maps.approve(map, teacher.name)
      return { note: `Version ${maps.latest(map).version} approved. Lesson generation queued.`, after: async (sql) => {
        await addDecision(sql, map, teacher, 'Approved')
        await ensureTopic(sql, map)
        await queueLesson(sql, map)
      } }
    })
    lessons.wake()
    return result
  })
}
