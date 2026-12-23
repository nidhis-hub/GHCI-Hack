import { useState } from 'react'
import { diffContent } from '../../../shared/diff.ts'
import type { ContentChange, Edit, MapVersion, SectionKey } from '../../../shared/echomap.ts'
import { useDates, useWords } from '../../hooks/language.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { Translate } from '../../i18n/translate.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Loading } from '../ui/Feedback.tsx'
import { Field } from '../ui/Field.tsx'
import { SECTION_LISTS, type FieldSpec, type ListSpec } from './fields.ts'

/** The label a teacher sees in the editor for a stored field, such as "text.mr.short". */
function labelOf(t: Translate, section: SectionKey, field: string): string {
  const lists = (specs: ListSpec[]): ListSpec[] => specs.flatMap((l) => [l, ...lists(l.lists ?? [])])
  const all = lists(SECTION_LISTS[section])
  const fits = (path: string) => field === path || field.endsWith(`.${path}`)
  const spec: FieldSpec | undefined = all.flatMap((l) => l.fields).filter((f) => fits(f.path)).sort((a, b) => b.path.length - a.path.length)[0]
  const inside = field.includes('.') && spec && field !== spec.path ? field.slice(field.indexOf('.') + 1, field.length - spec.path.length - 1) : ''
  if (spec) return [inside, spec.group && t(spec.group), t(spec.label)].filter(Boolean).join(', ')
  const list = all.find((l) => l.key === field.split('.')[0])
  return list ? [t(list.title), field.slice(list.key.length + 1)].filter(Boolean).join(', ') : field === 'headings' || field === 'rows' ? t('section.tables') : field
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return '–'
  if (Array.isArray(value)) return value.map((v) => (Array.isArray(v) ? v.join(', ') : show(v))).join('; ')
  if (typeof value === 'object') return Object.entries(value).filter(([k, v]) => k !== 'id' && v !== '' && typeof v !== 'object').map(([, v]) => String(v)).join(', ')
  return String(value)
}

function Change({ change: c }: { change: ContentChange }) {
  const t = useWords()
  return (
    <>
      <p className="font-medium">{t(`section.${c.section}`)}: <span lang="en">{c.itemName}</span></p>
      {c.change === 'changed' ? (
        <>
          <p className="text-sm text-muted">{labelOf(t, c.section, c.field)}</p>
          <dl className="mt-1 grid gap-x-6 gap-y-1 sm:grid-cols-2">
            <div><dt className="text-sm text-muted">{t('edits.before')}</dt><dd className="break-words">{show(c.before)}</dd></div>
            <div><dt className="text-sm text-muted">{t('edits.after')}</dt><dd className="break-words">{show(c.after)}</dd></div>
          </dl>
        </>
      ) : <p>{t(c.change === 'added' ? 'edits.added' : 'edits.removed')}{c.field && `: ${labelOf(t, c.section, c.field)}`}</p>}
    </>
  )
}

export function EditsDialog({ mapId, onClose }: { mapId: string; onClose: () => void }) {
  const t = useWords()
  const { time } = useDates()
  const { data, error, reload } = useResource<{ items: Edit[]; total: number }>(`/echomaps/${mapId}/edits?size=100`)
  return (
    <Dialog wide title={t('edits.title')} onClose={onClose}>
      {!data ? <Loading error={error} onRetry={reload} /> : data.items.length === 0 ? <p>{t('edits.none')}</p> : (
        <>
          {data.total > data.items.length && <p className="mb-4 text-muted">{t('edits.more', { shown: data.items.length, n: data.total })}</p>}
          <ol className="space-y-4">
            {data.items.map((e) => (
              <li key={e.id} className="border-l-2 border-control pl-4">
                <Change change={e} />
                <p className="mt-1 text-sm text-muted">{t('review.version', { n: e.version })}. {e.origin === 'ai' ? t('edits.byAi', { name: e.by }) : e.by}, {time(e.at)}</p>
              </li>
            ))}
          </ol>
        </>
      )}
    </Dialog>
  )
}

export function CompareDialog({ versions, onClose }: { versions: MapVersion[]; onClose: () => void }) {
  const t = useWords()
  const last = versions.at(-1)!.version
  const [from, setFrom] = useState(last - 1)
  const [to, setTo] = useState(last)
  const content = (n: number) => versions.find((v) => v.version === n)!.content
  const changes = diffContent(content(from), content(to))
  const pick = (label: 'compare.from' | 'compare.to', value: number, set: (n: number) => void) => (
    <Field label={t(label)}>{(p) => <select {...p} className="field" value={value} onChange={(e) => set(Number(e.target.value))}>{versions.map((v) => <option key={v.version} value={v.version}>{t('review.versionStatus', { n: v.version, status: t(`term.${v.status}`) })}</option>)}</select>}</Field>
  )
  return (
    <Dialog wide title={t('compare.show')} onClose={onClose}>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">{pick('compare.from', from, setFrom)}{pick('compare.to', to, setTo)}</div>
      {changes.length === 0 ? <p>{t('compare.none')}</p> : <ol className="space-y-4">{changes.map((c) => <li key={`${c.section}/${c.itemId}/${c.field}`} className="border-l-2 border-control pl-4"><Change change={c} /></li>)}</ol>}
    </Dialog>
  )
}
