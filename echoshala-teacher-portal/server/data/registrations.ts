// Mock Student Portal records. The portals are not connected yet: these stand in
// for the sign-ups and finished lessons that the Student Portal will send later.
import type { LessonCompletion, Registration } from '../../shared/portal.ts'
import type { NewAnswer, NewSession } from '../repositories/learning.ts'
import { chapters } from './chapters.ts'
import { demoId } from './ids.ts'

const DAY = 86_400_000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString()

type Mock = Omit<Registration, 'registeredAt' | 'teacherIds'> & { signedUp: number; chapterId: string | null; lessonsDone: number }
const common = { synthetic: true, grade: 'Class 9' as const, accessibility: null }

const signedUp: Mock[] = [
  { ...common, code: 'ES-01', name: 'Asha Patil', language: 'mr', accessibility: 'Blind', signedUp: 21, chapterId: demoId('life'), lessonsDone: 5 }, // Blind: stated in the PRD
  { ...common, code: 'ES-02', name: 'Rohan Jadhav', language: 'mr', signedUp: 20, chapterId: demoId('motion'), lessonsDone: 5 },
  { ...common, code: 'ES-03', name: 'Meera Kulkarni', language: 'hi', signedUp: 20, chapterId: demoId('force'), lessonsDone: 3 },
  { ...common, code: 'ES-04', name: 'Imran Shaikh', language: 'hi', signedUp: 18, chapterId: demoId('force'), lessonsDone: 1 },
  { ...common, code: 'ES-05', name: 'Kavita More', language: 'en', signedUp: 15, chapterId: demoId('matter'), lessonsDone: 6 },
  { ...common, code: 'ES-06', name: 'Rahul Sharma', language: 'hi', signedUp: 9, chapterId: demoId('motion'), lessonsDone: 2 },
  { ...common, code: 'ES-07', name: 'Priya Deshmukh', language: 'mr', signedUp: 8, chapterId: demoId('matter'), lessonsDone: 9 },
]
/** Students who have not signed up yet. `npm run demo:signup` signs up the next one. */
const waiting: Mock[] = [
  { ...common, code: 'ES-08', name: 'Sunil Pawar', language: 'mr', signedUp: 0, chapterId: null, lessonsDone: 0 },
  { ...common, code: 'ES-09', name: 'Fatima Sayyed', language: 'hi', signedUp: 0, chapterId: null, lessonsDone: 0 },
  { ...common, code: 'ES-10', name: 'Ganesh Shinde', language: 'mr', signedUp: 0, chapterId: null, lessonsDone: 0 },
]

export const toRegistration = ({ code, name, language, grade, accessibility, synthetic, signedUp }: Mock, teacherIds: string[]): Registration =>
  ({ code, name, language, grade, accessibility, teacherIds, synthetic, registeredAt: daysAgo(signedUp) })

export const mockSignUps = signedUp
export const waitingSignUps = waiting

/** Finished lessons, one record each, spread over the days since sign-up. */
export const mockCompletions = (): LessonCompletion[] =>
  signedUp.flatMap((m) => {
    const lessons = chapters.find((c) => c.id === m.chapterId)?.lessons.slice(0, m.lessonsDone) ?? []
    return lessons.map((l, i) => ({ studentId: demoId(m.code), lessonId: l.id, at: daysAgo(m.signedUp - ((i + 1) * (m.signedUp - 0.5)) / (lessons.length + 0.5)) }))
  })

type MockSession = { session: NewSession; answers: NewAnswer[] }
/** Mock practice and Concept Rescue records, so the learning pages have something to show. */
export function mockLearning(): MockSession[] {
  /** `marks` lists the answers in order: + is right, - is wrong. */
  const practice = (code: string, topic: string, concept: string, marks: string, days: number, mistake?: string): MockSession => {
    const start = Date.now() - days * DAY
    return {
      session: { studentId: demoId(code), topicId: demoId(topic), kind: 'practice', startedAt: new Date(start).toISOString(), endedAt: new Date(start + 12 * 60_000).toISOString() },
      answers: [...marks].map((m, i) => ({ concept, correct: m === '+', ...(m === '-' && mistake && { mistake }), at: new Date(start + (i + 1) * 90_000).toISOString() })),
    }
  }
  const rescue = (code: string, topic: string, concept: string, gap: string, resolved: boolean, days: number): MockSession => {
    const start = Date.now() - days * DAY
    return { session: { studentId: demoId(code), topicId: demoId(topic), kind: 'rescue', startedAt: new Date(start).toISOString(), endedAt: new Date(start + 8 * 60_000).toISOString(), concept, gap, resolved }, answers: [] }
  }
  return [
    practice('ES-01', 'life-6', 'Layer 1: The four chambers', '++-+', 2.4, 'Thinks the atria pump blood to the body'),
    practice('ES-01', 'motion-4', 'Velocity', '--+-', 1.6, 'Uses speed and velocity as the same thing'),
    rescue('ES-01', 'motion-4', 'Velocity', 'Distance and displacement', false, 1.5),
    practice('ES-02', 'motion-5', 'Slope of the graph', '+++++', 1.2),
    practice('ES-02', 'motion-4', 'Velocity', '-+++', 4, 'Forgets the direction'),
    rescue('ES-02', 'motion-4', 'Velocity', 'Distance and displacement', true, 4.5),
    practice('ES-03', 'force-2', 'Pressure', '+-++', 3, 'Multiplies force by area'),
    practice('ES-04', 'force-3', 'Valves in the pump', '-+--', 1, 'Thinks the handle pushes water up from below'),
    practice('ES-05', 'matter-7', 'Evaporation', '++', 0.8),
  ]
}
