import { LANGUAGE_NAMES } from '../../../shared/portal.ts'
import { Field } from '../ui/Field.tsx'

/** A labelled dropdown with typed options. */
export function Choice<V extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: V; options: Record<V, string>; onChange: (value: V) => void }) {
  return (
    <Field label={label} hint={hint}>
      {(p) => <select {...p} className="field" value={value} onChange={(e) => onChange(e.target.value as V)}>{(Object.entries(options) as [V, string][]).map(([k, name]) => <option key={k} value={k} lang={options === (LANGUAGE_NAMES as unknown) ? k : undefined}>{name}</option>)}</select>}
    </Field>
  )
}
