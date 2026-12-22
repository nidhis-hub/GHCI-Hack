// Progress through a chapter, calculated from lesson-completion records.
// It says how far a student has got, never how well they did.
import type { Chapter, ChapterProgress, LessonCompletion, Student } from './portal.ts'

export function chapterProgress(student: Pick<Student, 'id' | 'chapterId'>, chapters: Chapter[], completions: LessonCompletion[]): ChapterProgress {
  const chapter = chapters.find((c) => c.id === student.chapterId)
  if (!chapter) return { chapter: null, done: 0, total: 0, percent: 0 }
  const finished = new Set(completions.filter((c) => c.studentId === student.id).map((c) => c.lessonId))
  const done = chapter.lessons.filter((l) => finished.has(l.id)).length
  const total = chapter.lessons.length
  return { chapter: chapter.name, done, total, percent: total ? Math.round((done / total) * 100) : 0 }
}

/** The average of the students' own percentages. Every student counts once, including those at 0%. */
export function classProgress(students: { progress: ChapterProgress }[]): number | null {
  if (!students.length) return null
  return Math.round(students.reduce((sum, s) => sum + s.progress.percent, 0) / students.length)
}
