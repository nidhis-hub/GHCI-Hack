import { FlaskConical, TriangleAlert } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useServerWords, useWords } from '../../hooks/language.ts'
import { Button } from './Button.tsx'

/** `message` is the server's own text. It is shown in the chosen language. */
export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useWords()
  const say = useServerWords()
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-bad bg-bad-soft px-4 py-3 text-bad">
      <TriangleAlert aria-hidden className="size-5 shrink-0" />
      <p className="flex-1">{say('error', message)}</p>
      {onRetry && <Button onClick={onRetry}>{t('common.retry')}</Button>}
    </div>
  )
}

export function Loading({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const t = useWords()
  useEffect(() => { document.title = t('app.name') }, [t])
  return error ? <ErrorNote message={error} onRetry={onRetry} /> : <p role="status" className="py-16 text-center text-muted">{t('common.loading')}</p>
}

/** Marks sample or synthetic information so it is never mistaken for real data. */
export function SampleNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-muted">
      <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="panel px-6 py-12 text-center text-muted">{children}</p>
