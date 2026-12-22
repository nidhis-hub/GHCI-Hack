// Interim version of the "Xevrion Avatar Stack": its source was not included in
// the prompt, so this follows the written behaviour (overlap, fan-out, hover).
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Student } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'

const tones = ['bg-avatar text-white', 'bg-cyan text-navy', 'bg-sky text-heading', 'bg-[#05699b] text-white', 'bg-[#cfd8ea] text-navy']

export function Avatar({ student, index, className = 'size-12' }: { student: Student; index: number; className?: string }) {
  if (student.avatarUrl) return <img src={student.avatarUrl} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  return <span aria-hidden className={`${className} ${tones[index % tones.length]} grid shrink-0 place-items-center rounded-full font-semibold`}>{student.alias.slice(0, 2)}</span>
}

export function AvatarStack({ students }: { students: Student[] }) {
  const t = useWords()
  return (
    <ul className="avatar-stack relative h-12" style={{ '--n': students.length } as CSSProperties} aria-label={t('students.listLabel')}>
      {students.map((s, i) => (
        <li key={s.id} className="absolute top-0 left-0" style={{ '--i': i } as CSSProperties}>
          <Link to={`/students/${s.id}`} aria-label={t('students.open', { name: s.alias })} className="peer block rounded-full ring-3 ring-surface">
            <Avatar student={s} index={i} />
          </Link>
          <span aria-hidden className="pointer-events-none absolute top-full left-1/2 mt-1.5 -translate-x-1/2 rounded-md whitespace-nowrap max-sm:hidden bg-brand px-2 py-0.5 text-sm text-on-brand opacity-0 transition-opacity peer-hover:opacity-100 peer-focus-visible:opacity-100">{s.alias}</span>
        </li>
      ))}
    </ul>
  )
}
