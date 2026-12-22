import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
export function LinkCard({ to, title, icon, children }: { to: string; title: string; icon?: ReactNode; children?: ReactNode }) {
  return (
    <Link to={to} className="panel group flex h-full min-h-20 items-center gap-4 p-5 transition-colors hover:border-link hover:bg-sky">
      {icon && <span aria-hidden className="grid size-13 shrink-0 place-items-center rounded-2xl bg-sky text-link group-hover:bg-surface">{icon}</span>}
      <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-heading">{title}</span>{children}</span>
      <ChevronRight aria-hidden className="size-6 shrink-0 text-link transition-transform group-hover:translate-x-1" />
    </Link>
  )
}
