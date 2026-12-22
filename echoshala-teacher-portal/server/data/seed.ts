// Synthetic demonstration data. No real students are described here.
import { SECTION_KEYS, type EchoMap } from '../../shared/echomap.ts'
import { DEFAULT_SETTINGS, type Student } from '../../shared/portal.ts'
import { hashPassword } from '../auth.ts'
import { createMap, freshReviews } from '../maps.ts'
import { initialNotifications, type Database } from '../store.ts'
import { register } from '../students.ts'
import { mockCompletions, mockSignUps, toRegistration } from './registrations.ts'
import { samples } from './samples.ts'

export const DEMO_EMAIL = 'patil@echoshala.demo'
export const DEMO_PASSWORD = 'echoshala-demo'

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

function seedMap(key: string, days: number): EchoMap {
  const sample = samples.find((s) => s.key === key)!
  const map = createMap({ reference: sample.reference, passage: sample.passage, content: structuredClone(sample.content), aiFlags: [], generator: { provider: 'sample', model: 'saved sample reply', mode: 'sample' } })
  map.id = key
  map.versions[0].generatedAt = map.versions[0].updatedAt = daysAgo(days)
  return map
}

function seedApproved(key: string, days: number): EchoMap {
  const map = seedMap(key, days)
  const v = map.versions[0]
  const at = daysAgo(days - 1)
  v.reviews = freshReviews()
  for (const k of SECTION_KEYS) v.reviews[k] = { state: 'verified', comment: '', by: 'Mr. Patil', at }
  v.flags = v.flags.map((f) => ({ ...f, dismissed: { by: 'Mr. Patil', at } }))
  Object.assign(v, { status: 'Approved', verifiedBy: 'Mr. Patil', approvedAt: at, updatedAt: at })
  return map
}

export function seed(password: string): Database {
  const pressure = seedMap('pressure', 5)
  pressure.versions[0].status = 'Needs Revision'
  pressure.versions[0].reviews.equations = { state: 'changes', comment: 'Please add a second worked example with a smaller area.', by: 'Mr. Patil', at: daysAgo(2) }
  pressure.versions[0].updatedAt = daysAgo(2)
  const rusting = seedMap('rusting', 3)
  rusting.versions[0].status = 'In Review'
  rusting.versions[0].reviews.concepts = { state: 'verified', comment: '', by: 'Mr. Patil', at: daysAgo(1) }
  rusting.versions[0].updatedAt = daysAgo(1)

  const maps = [seedMap('heart', 0.2), seedMap('well', 0.6), rusting, pressure, seedApproved('pump', 8), seedApproved('bus', 9)]

  const students: Student[] = []
  for (const m of mockSignUps) register({ students }, toRegistration(m), m.chapterId)

  const db: Database = {
    teachers: [{ id: 't1', email: DEMO_EMAIL, name: 'Mr. Patil', role: 'Special educator', subjects: 'Science', grades: ['Class 9'], experienceYears: null, school: '', access: 'teacher', status: 'Active', createdAt: new Date().toISOString(), settings: structuredClone(DEFAULT_SETTINGS), passwordHash: hashPassword(password) }],
    sessions: [],
    maps,
    students,
    completions: mockCompletions(),
    questions: [
      { id: 'sq1', studentId: 'ES-01', question: 'If the bus comes back to the village, does the line on the graph go down?', topic: 'Distance-time graph of a bus', mapId: 'bus', askedAt: daysAgo(0.4), routing: 'borderline', status: 'Open', response: null },
      { id: 'sq2', studentId: 'ES-04', question: 'Why does our hand pump need water poured in before it works in summer?', topic: 'How a hand pump works', mapId: 'pump', askedAt: daysAgo(1.1), routing: 'borderline', status: 'Open', response: null },
      { id: 'sq3', studentId: 'ES-05', question: 'Is this the same as the pump in the field?', topic: null, mapId: null, askedAt: daysAgo(2.2), routing: 'uncertain', status: 'Open', response: null },
    ],
    notifications: [],
    requests: [],
    lessonJobs: [],
    audit: [],
  }
  db.notifications = initialNotifications(db)
  return db
}
