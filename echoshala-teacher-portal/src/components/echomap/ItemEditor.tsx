import { Plus, Trash2 } from 'lucide-react'
import { useWords } from '../../hooks/language.ts'
import type { Key } from '../../i18n/en.ts'
import { Button } from '../ui/Button.tsx'
import { Field } from '../ui/Field.tsx'
import { newItem, read, write, type FieldSpec, type Item, type ListSpec } from './fields.ts'

type Change = (item: Item) => void

function FieldInput({ spec, item, onChange }: { spec: FieldSpec; item: Item; onChange: Change }) {
  const t = useWords()
  const value = read(item, spec.path)
  const set = (next: unknown) => onChange(write(item, spec.path, next))
  return (
    <div className={spec.kind === 'area' ? 'sm:col-span-2' : ''}>
      <Field label={t(spec.label)}>
        {(p) => {
          if (spec.kind === 'area') return <textarea {...p} lang={spec.lang ?? 'en'} rows={2} className="field" value={String(value ?? '')} onChange={(e) => set(e.target.value)} />
          if (spec.kind === 'select') return <select {...p} className="field" value={String(value)} onChange={(e) => set(e.target.value)}>{spec.options!.map((o) => <option key={o} value={o}>{t(`opt.${o}` as Key)}</option>)}</select>
          if (spec.kind === 'answer') return <select {...p} lang="en" className="field" value={String(value)} onChange={(e) => set(Number(e.target.value))}>{(item.options as string[]).map((o, i) => <option key={i} value={i}>{`${i + 1}. ${o || t('item.blank')}`}</option>)}</select>
          if (spec.kind === 'number') return <input {...p} type="number" step="any" className="field" value={Number(value)} onChange={(e) => set(Number.isNaN(e.target.valueAsNumber) ? 0 : e.target.valueAsNumber)} />
          return <input {...p} lang={spec.lang ?? 'en'} className="field" value={String(value ?? '')} onChange={(e) => set(e.target.value)} />
        }}
      </Field>
    </div>
  )
}

function TableEditor({ item, onChange }: { item: Item; onChange: Change }) {
  const t = useWords()
  const headings = item.headings as string[]
  const rows = item.rows as string[][]
  const set = (nextHeadings: string[], nextRows: string[][]) => onChange({ ...item, headings: nextHeadings, rows: nextRows })
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{t('table.legend')}</legend>
      <div className="overflow-x-auto pb-2">
        <table className="min-w-full">
          <thead>
            <tr>
              {headings.map((h, c) => (
                <th key={c} scope="col" className="min-w-36 p-1 align-top">
                  <input aria-label={t('table.heading', { n: c + 1 })} lang="en" className="field font-medium" value={h} onChange={(e) => set(headings.map((x, i) => (i === c ? e.target.value : x)), rows)} />
                  {headings.length > 1 && <button type="button" className="min-h-8 text-sm text-bad underline" onClick={() => set(headings.filter((_, i) => i !== c), rows.map((r) => r.filter((_, i) => i !== c)))}>{t('table.removeColumn', { n: c + 1 })}</button>}
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {headings.map((h, c) => <td key={c} className="p-1"><input aria-label={t('table.cell', { n: r + 1, heading: h || t('table.column', { n: c + 1 }) })} lang="en" className="field" value={row[c] ?? ''} onChange={(e) => set(headings, rows.map((x, i) => (i === r ? headings.map((_, k) => (k === c ? e.target.value : (x[k] ?? ''))) : x)))} /></td>)}
                <td><button type="button" aria-label={t('table.removeRow', { n: r + 1 })} className="grid size-11 place-items-center rounded-lg text-bad hover:bg-bad-soft" onClick={() => set(headings, rows.filter((_, i) => i !== r))}><Trash2 aria-hidden className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => set(headings, [...rows, headings.map(() => '')])}><Plus aria-hidden className="size-4" />{t('table.addRow')}</Button>
        <Button onClick={() => set([...headings, ''], rows.map((r) => [...r, '']))}><Plus aria-hidden className="size-4" />{t('table.addColumn')}</Button>
      </div>
    </fieldset>
  )
}

function OptionsEditor({ item, onChange }: { item: Item; onChange: Change }) {
  const t = useWords()
  const options = item.options as string[]
  const answer = item.answer as number
  const remove = (index: number) => onChange({ ...item, options: options.filter((_, i) => i !== index), answer: index < answer ? answer - 1 : index === answer ? 0 : answer })
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-medium">{t('options.legend')}</legend>
      {options.map((o, i) => (
        <div key={i} className="flex gap-2">
          <input aria-label={t('options.nth', { n: i + 1 })} lang="en" className="field" value={o} onChange={(e) => onChange({ ...item, options: options.map((x, k) => (k === i ? e.target.value : x)) })} />
          <button type="button" aria-label={t('options.remove', { n: i + 1 })} className="grid size-11 shrink-0 place-items-center rounded-lg text-bad hover:bg-bad-soft" onClick={() => remove(i)}><Trash2 aria-hidden className="size-4" /></button>
        </div>
      ))}
      <Button onClick={() => onChange({ ...item, options: [...options, ''] })}><Plus aria-hidden className="size-4" />{t('options.add')}</Button>
    </fieldset>
  )
}

export function ItemEditor({ spec, item, onChange }: { spec: ListSpec; item: Item; onChange: Change }) {
  const t = useWords()
  const groups = [...new Set(spec.fields.map((f) => f.group))]
  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const inputs = spec.fields.filter((f) => f.group === group).map((f) => <FieldInput key={f.path} spec={f} item={item} onChange={onChange} />)
        return group ? (
          <fieldset key={group} className="rounded-xl border border-line p-4">
            <legend className="px-1 font-medium">{t(group)}</legend>
            <div className="grid gap-4 sm:grid-cols-2">{inputs}</div>
          </fieldset>
        ) : <div key="main" className="grid gap-4 sm:grid-cols-2">{inputs}</div>
      })}
      {spec.extra === 'table' && <TableEditor item={item} onChange={onChange} />}
      {spec.extra === 'options' && <OptionsEditor item={item} onChange={onChange} />}
      {spec.lists?.map((list) => {
        const children = item[list.key] as Item[]
        const set = (next: Item[]) => onChange({ ...item, [list.key]: next })
        return (
          <fieldset key={list.key} className="space-y-3">
            <legend className="mb-2 font-medium">{t(list.title)}</legend>
            {children.map((child, i) => (
              <div key={child.id ?? i} role="group" aria-label={t('item.nth', { noun: t(list.noun), n: i + 1 })} className="rounded-xl border border-line bg-canvas p-4">
                <ItemEditor spec={list} item={child} onChange={(next) => set(children.map((c, k) => (k === i ? next : c)))} />
                <button type="button" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-bad underline" onClick={() => set(children.filter((_, k) => k !== i))}>{t('item.remove', { name: list.name(child) || t('item.nth', { noun: t(list.noun), n: i + 1 }) })}</button>
              </div>
            ))}
            <Button onClick={() => set([...children, list.key === 'points' || list.key === 'symbols' ? (list.create() as Item) : newItem(list)])}><Plus aria-hidden className="size-4" />{t('item.add', { noun: t(list.noun) })}</Button>
          </fieldset>
        )
      })}
    </div>
  )
}
