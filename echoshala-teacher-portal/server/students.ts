// Turns sign-ups and lesson completions into the records the portal shows.
import type { LessonCompletion, Registration, Student, StudentRecord } from '../shared/portal.ts'
import { chapterProgress } from '../shared/progress.ts'
import { chapters } from './data/chapters.ts'
import type { Database } from './store.ts'

/** Adds a student who signed up. The same sign-up received twice adds nobody. */
export function register(db: Pick<Database, 'students'>, r: Registration, chapterId: string | null = null): Student | null {
  if (db.students.some((s) => s.id === r.id)) return null
  const student: Student = {
    id: r.id, alias: r.name, avatarUrl: null, language: r.language, grade: r.grade, accessibility: r.accessibility,
    teacherIds: r.teacherIds, synthetic: r.synthetic, registeredAt: r.registeredAt, chapterId,
  }
  db.students.push(student)
  return student
}

export const withProgress = (student: Student, completions: LessonCompletion[]): StudentRecord => ({ ...student, progress: chapterProgress(student, chapters, completions) })

/** Finished lessons, newest first. */
export function completedLessons(studentId: string, completions: LessonCompletion[]) {
  return completions
    .filter((c) => c.studentId === studentId)
    .sort((a, b) => b.at.localeCompare(a.at))
    .flatMap(({ lessonId, at }) => {
      const chapter = chapters.find((c) => c.lessons.some((l) => l.id === lessonId))
      return chapter ? [{ lesson: chapter.lessons.find((l) => l.id === lessonId)!.title, chapter: chapter.name, at }] : []
    })
}
