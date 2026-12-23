import { Link } from 'react-router-dom'
import type { StudentRecord } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { Avatar } from '../ui/AvatarStack.tsx'

/** Name, current chapter and how much of it is done, with the topics where help is needed. */
export function StudentTable({ students, all = students }: { students: StudentRecord[]; all?: StudentRecord[] }) {
  const t = useWords()
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b border-line text-sm text-muted">
          <tr>{(['students.name', 'students.chapter', 'students.progress'] as const).map((k) => <th key={k} scope="col" className="px-1 py-3 font-medium first:pl-3 last:pr-3 last:text-right sm:px-5 sm:first:pl-5 sm:last:pr-5">{t(k)}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {students.map((s) => (
            <tr key={s.id} className="hover:bg-sky">
              <th scope="row" className="py-3 pr-1 pl-3 font-medium sm:px-5">
                <span className="flex flex-wrap items-center gap-x-3">
                  <span className="max-sm:hidden"><Avatar student={s} index={all.indexOf(s)} className="size-9 text-sm" /></span>
                  <Link to={`/students/${s.id}`} className="py-1.5 text-heading underline decoration-line underline-offset-4 hover:decoration-heading">{s.alias}</Link>
                  {s.needsBasics.length > 0 && <span className="text-sm font-normal text-warn">{t('students.needsBasics', { topics: s.needsBasics.join(', ') })}</span>}
                </span>
              </th>
              <td className="px-1 py-3 sm:px-5">{s.progress.chapter ? <span lang="en">{s.progress.chapter}</span> : <span className="text-muted">{t('students.notStarted')}</span>}</td>
              <td className="py-3 pr-3 pl-1 text-right font-semibold text-heading sm:px-5 sm:text-lg">{s.progress.percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
