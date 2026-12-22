import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useWords } from '../../hooks/language.ts'

export function PageHeader({ title, titleLang, intro, actions, above }: { title: string; titleLang?: string; intro?: ReactNode; actions?: ReactNode; above?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const t = useWords()
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`
  }, [title, t])
  // Only a new page moves the focus. Changing the language must not.
  useEffect(() => heading.current?.focus(), [pathname])
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-2xl min-w-0">
        {above}
        <h1 ref={heading} lang={titleLang} tabIndex={-1} className="text-3xl tracking-tight sm:text-4xl">{title}</h1>
        {intro && <div className="mt-2 text-lg text-muted">{intro}</div>}
      </div>
      {actions && <div className="flex max-w-full min-w-0 flex-wrap gap-3">{actions}</div>}
    </header>
  )
}
