// Lesson scripts and recordings of approved EchoMaps.
import { z } from 'zod'
import { lessonAudioSchema } from '../../shared/portal.ts'
import { byId, doc, notFound, type Api, type Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { log } from '../repositories/activity.ts'

export function audioRoutes(api: Api, { db, lessons, signedIn }: Context) {
  const params = z.object({ echomapId: z.uuid() })
  const status = async (id: string) => (await lessons.status(id)) ?? notFound('Recording')
  api.get('/audio/:echomapId', { schema: { ...doc('Audio', 'The lesson script and recordings of the last approved version', lessonAudioSchema), params } }, async (request) => status(request.params.echomapId))

  api.post('/audio/:echomapId/generate', { schema: { ...doc('Audio', 'Make the recordings that are missing. Finished ones are kept', lessonAudioSchema), params } }, async (request) => {
    const { teacher } = signedIn(request)
    const before = await status(request.params.echomapId)
    if (!before.provider) throw new HttpError(503, 'No speech service is set up yet.')
    const missing = before.segments.some((s) => s.status !== 'ready') || before.compilation === 'failed'
    if (!missing || before.readiness === 'preparing') return before
    await log(db, teacher, 'echomaps', 'Recordings requested', before.mapId, `Version ${before.version}`)
    await lessons.retry(before.mapId, before.version)
    return status(before.mapId)
  })

  api.get('/audio/files/:id', { schema: { tags: ['Audio'], summary: 'One recording, as an audio file', params: byId } }, async (request, reply) => {
    const file = (await lessons.file(request.params.id)) ?? notFound('Recording')
    return reply.type(file.mime).send(file.bytes)
  })
}
