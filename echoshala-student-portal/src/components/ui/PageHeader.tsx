import { useEffect, useRef, type ReactNode } from 'react'
/** Moves focus to the heading when the view changes. The introduction is read with it. */
export function PageHeader({ title, intro, view, children }: { title: string; intro: string; view: string; children?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = `${title} | EchoShala`
  }, [title])
  useEffect(() => {
    window.scrollTo(0, 0)
    ref.current?.focus({ preventScroll: true })
  }, [view])
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0 max-w-2xl">
        <h1 ref={ref} tabIndex={-1} aria-describedby="page-intro" className="text-3xl sm:text-4xl">{title}</h1>
        <p id="page-intro" className="mt-2 text-lg text-muted">{intro}</p>
      </div>
      {children}
    </header>
  )
}
