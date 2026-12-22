// Mock Student Portal records. The portals are not connected yet: these stand in
// for the sign-ups and finished lessons that the Student Portal will send later.
import type { LessonCompletion, Registration } from '../../shared/portal.ts'
import { chapters } from './chapters.ts'

const DAY = 86_400_000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString()

type Mock = Omit<Registration, 'registeredAt'> & { signedUp: number; chapterId: string | null; lessonsDone: number }
const common = { teacherIds: ['t1'], synthetic: true, grade: 'Class 9' as const, accessibility: null }

const signedUp: Mock[] = [
  { ...common, id: 'ES-01', name: 'Asha Patil', language: 'mr', accessibility: 'Blind', signedUp: 21, chapterId: 'life', lessonsDone: 5 }, // Blind: stated in the PRD
  { ...common, id: 'ES-02', name: 'Rohan Jadhav', language: 'mr', signedUp: 20, chapterId: 'motion', lessonsDone: 5 },
  { ...common, id: 'ES-03', name: 'Meera Kulkarni', language: 'hi', signedUp: 20, chapterId: 'force', lessonsDone: 3 },
  { ...common, id: 'ES-04', name: 'Imran Shaikh', language: 'hi', signedUp: 18, chapterId: 'force', lessonsDone: 1 },
  { ...common, id: 'ES-05', name: 'Kavita More', language: 'en', signedUp: 15, chapterId: 'matter', lessonsDone: 6 },
  { ...common, id: 'ES-06', name: 'Rahul Sharma', language: 'hi', signedUp: 9, chapterId: 'motion', lessonsDone: 2 },
  { ...common, id: 'ES-07', name: 'Priya Deshmukh', language: 'mr', signedUp: 8, chapterId: 'matter', lessonsDone: 9 },
]
/** Students who have not signed up yet. `npm run demo:signup` signs up the next one. */
const waiting: Mock[] = [
  { ...common, id: 'ES-08', name: 'Sunil Pawar', language: 'mr', signedUp: 0, chapterId: null, lessonsDone: 0 },
  { ...common, id: 'ES-09', name: 'Fatima Sayyed', language: 'hi', signedUp: 0, chapterId: null, lessonsDone: 0 },
  { ...common, id: 'ES-10', name: 'Ganesh Shinde', language: 'mr', signedUp: 0, chapterId: null, lessonsDone: 0 },
]

export const toRegistration = ({ id, name, language, grade, accessibility, teacherIds, synthetic, signedUp }: Mock): Registration =>
  ({ id, name, language, grade, accessibility, teacherIds, synthetic, registeredAt: daysAgo(signedUp) })

export const mockSignUps = signedUp
export const waitingSignUps = waiting

/** Finished lessons, one record each, spread over the days since sign-up. */
export const mockCompletions = (): LessonCompletion[] =>
  signedUp.flatMap((m) => {
    const lessons = chapters.find((c) => c.id === m.chapterId)?.lessons.slice(0, m.lessonsDone) ?? []
    return lessons.map((l, i) => ({ studentId: m.id, lessonId: l.id, at: daysAgo(m.signedUp - ((i + 1) * (m.signedUp - 0.5)) / (lessons.length + 0.5)) }))
  })
