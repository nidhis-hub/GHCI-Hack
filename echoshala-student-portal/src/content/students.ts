// Demonstration students. The PINs are not secret, and there are no real accounts.
import type { Attempt, LearningRecord, Usage } from '../learning/model.ts'
import { L, type Student } from './types.ts'

export const students: Student[] = [
  { id: 'ES-01', pin: '1234', name: L('Asha', 'आशा', 'आशा'), grade: '9', school: '', accessibility: 'Blind',
    teacherNote: L('Well done with the hand pump, Asha. Listen to the flat part of the bus graph once more.', 'आशा, हातपंपाचा धडा छान केलास. बसच्या आलेखाचा सपाट भाग पुन्हा एकदा ऐक.', 'आशा, हैंडपंप का पाठ बहुत अच्छा किया। बस के आलेख का सपाट भाग एक बार फिर सुनो।') },
  { id: 'ES-06', pin: '1234', name: L('Nikhil', 'निखिल', 'निखिल'), grade: '9', school: '', accessibility: null, teacherNote: null },
]

const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

/** Made-up history for Asha, so her progress pages have something to show. Nikhil starts with none. */
export function sampleRecord(studentId: string): LearningRecord | null {
  if (studentId !== 'ES-01') return null
  const a = (days: number, questionId: string, conceptId: string, lessonId: string, correct: boolean): Attempt => ({ at: ago(days), questionId, conceptId, lessonId, correct, context: 'check' })
  const u = (days: number, format: Usage['format'], lessonId: string): Usage => ({ at: ago(days), format, lessonId })
  return {
    studentId, sample: true, bookmarks: ['pump'],
    lessons: {
      pump: { mapVersion: 1, step: 'check', index: 2, heard: ['s1', 's2', 's3'], explored: true, passed: ['pump-1', 'pump-2', 'pump-3'], totals: { sections: 3, questions: 3 }, startedAt: ago(6), lastAt: ago(5), completedAt: ago(5) },
      bus: { mapVersion: 1, step: 'explore', index: 0, heard: ['s1', 's2', 's3', 's4'], explored: false, passed: [], totals: { sections: 4, questions: 3 }, startedAt: ago(2), lastAt: ago(0.4), completedAt: null },
    },
    attempts: [
      a(5.2, 'pump-1', 'pump-parts', 'pump', true), a(5.1, 'pump-2', 'pump-rise', 'pump', false), a(5.05, 'pump-2', 'pump-rise', 'pump', true), a(5, 'pump-3', 'pump-parts', 'pump', true),
      a(1, 'bus-2', 'velocity', 'bus', false), a(0.9, 'bus-2', 'velocity', 'bus', false),
    ],
    rescues: [],
    usage: [u(6, 'audio', 'pump'), u(5.5, 'touch', 'pump'), u(5.4, 'touch', 'pump'), u(2, 'audio', 'bus'), u(1.5, 'sound', 'bus')],
    feedback: [{ at: ago(5), lessonId: 'pump', kind: 'understood' }],
  }
}
