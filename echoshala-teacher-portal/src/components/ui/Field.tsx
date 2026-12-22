import { useId, type ReactNode } from 'react'

/** Label, optional hint and control, wired together for screen readers. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: (props: { id: string; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      {hint && <p id={`${id}-hint`} className="mb-1.5 text-sm text-muted">{hint}</p>}
      {children({ id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
    </div>
  )
}
