// Finds what changed between two versions of an EchoMap, field by field. Items are
// matched by id, so moving one is not reported as removing and adding it.
import { SECTION_KEYS, type ContentChange, type EchoMapContent, type SectionKey } from './echomap.ts'

type Item = { id: string } & Record<string, unknown>
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isItems = (v: unknown): v is Item[] => Array.isArray(v) && v.length > 0 && v.every((x) => isObject(x) && typeof x.id === 'string')

/** Deep comparison that ignores the order of fields. */
export function same(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (isObject(a) && isObject(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => same(a[k], b[k]))
  return a === b
}

const nameOf = (item: Item): string => {
  const { name, title, label, concept, mistake, question, from, relation, to } = item as Record<string, string | undefined>
  return name || title || label || concept || mistake || question || [from, relation, to].filter(Boolean).join(' ') || item.id
}

type Found = Pick<ContentChange, 'change' | 'field' | 'before' | 'after'>
function compare(before: unknown, after: unknown, field: string): Found[] {
  if (same(before, after)) return []
  if ((isItems(before) || isItems(after)) && Array.isArray(before) && Array.isArray(after)) {
    const at = (item: Item) => `${field}.${nameOf(item)}`
    const [old, now] = [before as Item[], after as Item[]]
    return [
      ...old.flatMap((o) => {
        const n = now.find((x) => x.id === o.id)
        return n ? compare(o, n, at(o)) : [{ change: 'removed' as const, field: at(o), before: o, after: null }]
      }),
      ...now.filter((n) => !old.some((o) => o.id === n.id)).map((n) => ({ change: 'added' as const, field: at(n), before: null, after: n })),
    ]
  }
  if (isObject(before) && isObject(after)) return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap((k) => compare(before[k], after[k], field ? `${field}.${k}` : k))
  return [{ change: 'changed', field, before: before ?? null, after: after ?? null }]
}

export function diffContent(before: EchoMapContent, after: EchoMapContent): ContentChange[] {
  return SECTION_KEYS.flatMap((section: SectionKey) => {
    const [a, b] = [before[section], after[section]] as unknown as Record<string, Item[]>[]
    return Object.keys(b).flatMap((list): ContentChange[] => {
      const [old, now] = [a[list] ?? [], b[list]]
      const row = (item: Item, found: Found): ContentChange => ({ section, itemId: item.id, itemName: nameOf(item), ...found })
      return [
        ...old.flatMap((o) => {
          const n = now.find((x) => x.id === o.id)
          return n ? compare(o, n, '').map((f) => row(n, f)) : [row(o, { change: 'removed', field: '', before: o, after: null })]
        }),
        ...now.filter((n) => !old.some((o) => o.id === n.id)).map((n) => row(n, { change: 'added', field: '', before: null, after: n })),
      ]
    })
  })
}
