// Demonstration only: plays the part of the Student Portal by signing up the next
// mock student. It takes no input and does not exist in production.
import { z } from 'zod'
import { doc, errors, type Api } from '../context.ts'
import { DEMO_EMAIL } from '../data/seed.ts'
import { toRegistration, waitingSignUps } from '../data/registrations.ts'
import type { Database } from '../db/database.ts'
import { HttpError } from '../errors.ts'
import { notify } from '../repositories/activity.ts'
import { register } from '../repositories/students.ts'

const signedUp = z.object({ id: z.string(), code: z.string(), name: z.string() })

export function demoRoutes(app: Api, db: Database) {
  app.post('/demo/signup', { schema: { ...doc('Demonstration', 'Sign up the next mock student. Development only', signedUp), response: { 201: signedUp, ...errors } } }, async (_request, reply) => {
    const next = await db.tx(async (sql) => {
      const teachers = (await sql.query<{ id: string }>('select id from teachers where email = $1', [DEMO_EMAIL])).map((t) => t.id)
      for (const mock of waitingSignUps) {
        const id = await register(sql, toRegistration(mock, teachers), mock.chapterId)
        if (!id) continue
        await notify(sql, teachers, 'students', `${mock.name} signed up`, `/students/${id}`)
        return { id, code: mock.code, name: mock.name }
      }
      throw new HttpError(409, 'Every demonstration student has already signed up.')
    })
    return reply.code(201).send(next)
  })
}
