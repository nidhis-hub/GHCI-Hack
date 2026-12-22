import type { StudentRecord } from '../../../shared/portal.ts'
import { classProgress } from '../../../shared/progress.ts'
import { useWords } from '../../hooks/language.ts'

const RADIUS = 40
const GAP = 1.4 // Percent of the ring left open at each join.

/** One ring: how much of their current chapters the students have finished, on average. */
export function ClassProgress({ students }: { students: StudentRecord[] }) {
  const t = useWords()
  const done = classProgress(students)
  if (done === null) return null
  const rest = 100 - done
  const whole = done === 0 || rest === 0
  const arc = (from: number, length: number) =>
    whole ? { strokeDasharray: '100 0' } : { strokeDasharray: `${Math.max(length - GAP, 0.6)} 100`, strokeDashoffset: -(from + GAP / 2) }
  return (
    <section aria-labelledby="class-progress" className="panel mt-8 flex flex-col items-center gap-x-10 gap-y-5 p-6 sm:flex-row sm:p-8">
      <div className="relative size-52 shrink-0">
        <svg viewBox="0 0 100 100" role="img" aria-label={t('chart.label', { done, rest })} className="size-full -rotate-90">
          {rest > 0 && <circle cx="50" cy="50" r={RADIUS} pathLength={100} fill="none" strokeWidth="13" className="stroke-mark" style={arc(done, rest)} />}
          {done > 0 && <circle cx="50" cy="50" r={RADIUS} pathLength={100} fill="none" strokeWidth="13" className="stroke-brand" style={arc(0, done)} />}
        </svg>
        <p aria-hidden className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
          <span className="text-4xl font-semibold text-heading">{done}%</span>
          <span className="text-sm text-muted">{t('chart.completed')}</span>
        </p>
      </div>
      <div className="max-sm:text-center">
        <h2 id="class-progress" className="text-2xl">{t('chart.title')}</h2>
        <p className="mt-2 max-w-sm text-muted">{t('chart.note', { n: students.length, rest })}</p>
      </div>
    </section>
  )
}
