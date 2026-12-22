import type { Diagram, Graph } from '../../../shared/echomap.ts'
import { useWords } from '../../hooks/language.ts'
import type { Key } from '../../i18n/en.ts'
import { read, type Item, type ListSpec } from './fields.ts'
import { DiagramPreview, GraphPreview } from './Previews.tsx'

const skip = new Set(['sourceQuote', 'answer', 'title', 'name', 'xLabel', 'yLabel', 'xUnit', 'yUnit'])

/** Plain-language view of one item. The name and source are shown by the card around it. */
export function ItemView({ spec, item }: { spec: ListSpec; item: Item }) {
  const t = useWords()
  const heading = spec.name(item)
  const fields = spec.fields.filter((f) => !skip.has(f.path) && !f.path.startsWith('region.'))
  const groups = [...new Set(fields.map((f) => f.group))]
  return (
    <div className="space-y-4">
      {spec.preview === 'diagram' && <DiagramPreview diagram={item as unknown as Diagram} />}
      {spec.preview === 'graph' && <GraphPreview graph={item as unknown as Graph} />}
      {groups.map((group) => {
        const rows = fields.filter((f) => f.group === group && String(read(item, f.path) ?? '').trim() && read(item, f.path) !== heading)
        if (!rows.length) return null
        return (
          <div key={group ?? 'main'}>
            {group && <h4 className="mb-1 font-medium text-heading">{t(group)}</h4>}
            <dl className="space-y-1.5">
              {rows.map((f) => (
                <div key={f.path} className="sm:grid sm:grid-cols-[11rem_1fr] sm:gap-3">
                  <dt className="text-sm leading-6 text-muted">{t(f.label)}</dt>
                  <dd lang={f.kind === 'select' ? undefined : (f.lang ?? 'en')}>{f.kind === 'select' ? t(`opt.${String(read(item, f.path))}` as Key) : String(read(item, f.path))}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      })}
      {spec.extra === 'options' && (
        <ol className="list-decimal space-y-1 pl-5">
          {(item.options as string[]).map((o, i) => <li key={i} className={i === item.answer ? 'font-medium text-good' : ''}><span lang="en">{o}</span>{i === item.answer && ` ${t('item.right')}`}</li>)}
        </ol>
      )}
      {spec.extra === 'table' && (
        <div className="overflow-x-auto">
          <table lang="en" className="w-full text-left">
            <thead><tr>{(item.headings as string[]).map((h, i) => <th key={i} scope="col" className="border-b border-control px-3 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>{(item.rows as string[][]).map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} className="border-b border-line px-3 py-2">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {spec.lists?.map((list) => {
        const children = item[list.key] as Item[]
        if (!children.length) return null
        return (
          <div key={list.key}>
            <h4 className="mb-1 font-medium text-heading">{t(list.title)}</h4>
            <ul className="space-y-1.5">
              {children.map((child, i) => (
                <li key={child.id ?? i}>
                  <span lang="en">{list.name(child)}</span>
                  {list.key === 'parts' && <span className="text-muted"><span lang="en">{`: ${String(child.function)}. ${String(child.position)}.`}</span>{` ${t('item.vibration', { kind: t(`opt.${String(child.vibration)}` as Key) })}`}</span>}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
