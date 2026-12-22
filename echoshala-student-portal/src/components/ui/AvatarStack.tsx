// The Teacher Portal's Avatar Stack, adapted: here it shows the student's own milestones,
// so it never reveals other students.
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'

const tones = ['bg-avatar text-white', 'bg-cyan text-navy', 'bg-[#05699b] text-white', 'bg-[#cfd8ea] text-navy']
export interface StackItem { id: string; label: string; icon?: LucideIcon }
const initials = (name: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name)].slice(0, 1).map((s) => s.segment).join('')

export function AvatarStack({ items, label, max = 4 }: { items: StackItem[]; label: string; max?: number }) {
  const shown = items.slice(0, max)
  const more = items.length - shown.length
  return (
    <ul className="avatar-stack relative h-14" style={{ '--n': shown.length + (more ? 1 : 0) } as CSSProperties} aria-label={label}>
      {shown.map(({ id, label: name, icon: Icon }, i) => (
        <li key={id} title={name} className="absolute top-0 left-0" style={{ '--i': i } as CSSProperties}>
          <span className={`grid size-13 place-items-center rounded-full text-lg font-semibold ring-3 ring-surface ${tones[i % tones.length]}`}>{Icon ? <Icon aria-hidden className="size-6" /> : <span aria-hidden>{initials(name)}</span>}</span>
          <span className="sr-only">{name}</span>
        </li>
      ))}
      {more > 0 && <li className="absolute top-0 left-0" style={{ '--i': shown.length } as CSSProperties}><span className="grid size-13 place-items-center rounded-full bg-sky font-semibold text-heading ring-3 ring-surface">+{more}</span></li>}
    </ul>
  )
}
