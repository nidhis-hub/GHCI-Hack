import { Flag as FlagIcon, Pencil, Plus, Quote, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { type EchoMapContent, type Flag, type SectionKey } from '../../../shared/echomap.ts'
import { useServerWords, useWords } from '../../hooks/language.ts'
import { Button } from '../ui/Button.tsx'
import { SECTION_LISTS, newItem, type Item } from './fields.ts'
import { ItemEditor } from './ItemEditor.tsx'
import { ItemView } from './ItemView.tsx'

function FlagRow({ flag, disabled, onToggle }: { flag: Flag; disabled: boolean; onToggle: (flag: Flag) => void }) {
  const t = useWords()
  const message = useServerWords()('flag', flag.message)
  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 ${flag.dismissed ? 'bg-canvas text-muted' : 'bg-warn-soft text-warn'}`}>
      <FlagIcon aria-hidden className="size-4 shrink-0" />
      <p className="min-w-48 flex-1"><strong className="font-medium">{t(`flag.${flag.kind}`)}{flag.itemId.includes('/') && <>, <span lang="en">{flag.itemName}</span></>}:</strong> {message}{flag.origin === 'ai' && ` ${t('flag.ai')}`}{flag.dismissed && ` ${t('flag.by', { name: flag.dismissed.by })}`}</p>
      {!disabled && <button type="button" onClick={() => onToggle(flag)} aria-label={t(flag.dismissed ? 'flag.reopenOne' : 'flag.dismissOne', { name: flag.itemName, message })} className="min-h-9 font-medium underline">{flag.dismissed ? t('flag.reopen') : t('common.dismiss')}</button>}
    </li>
  )
}

export function SectionPanel({ section, content, flags, flagsLocked, onChange, onToggleFlag, onShowSource }: {
  section: SectionKey
  content: EchoMapContent
  flags: Flag[]
  flagsLocked: boolean
  onChange: (content: EchoMapContent) => void
  onToggleFlag: (flag: Flag) => void
  onShowSource: (quote: string) => void
}) {
  const t = useWords()
  const [editing, setEditing] = useState<string | null>(null)
  const data = content[section] as unknown as Record<string, Item[]>
  const lists = SECTION_LISTS[section]
  const isEmpty = lists.every((l) => data[l.key].length === 0)
  const known = new Set(lists.flatMap((l) => data[l.key].map((i) => i.id)))
  const stray = flags.filter((f) => !known.has(f.itemId.split('/')[0]))

  return (
    <div className="space-y-8">
      {isEmpty && <p className="text-muted">{t('panel.empty', { section: t(`section.${section}`).toLowerCase() })}</p>}
      {section === 'learning' && <p className="text-muted">{t('panel.predictions')}</p>}
      {stray.length > 0 && <ul className="space-y-2">{stray.map((f) => <FlagRow key={f.id} flag={f} disabled={flagsLocked} onToggle={onToggleFlag} />)}</ul>}
      {lists.map((list) => {
        const items = data[list.key]
        const set = (next: Item[]) => onChange({ ...content, [section]: { ...data, [list.key]: next } } as EchoMapContent)
        return (
          <section key={list.key} aria-label={t(list.title)}>
            <h3 className={t(list.title) === t(`section.${section}`) ? 'sr-only' : 'mb-3 text-lg'}>{t(list.title)}</h3>
            <ul className="space-y-4">
              {items.map((item) => {
                const key = `${list.key}:${item.id}`
                const title = list.name(item)
                const name = title || t('item.new', { noun: t(list.noun) })
                const quote = typeof item.sourceQuote === 'string' ? item.sourceQuote : null
                const own = flags.filter((f) => f.itemId.split('/')[0] === item.id)
                const open = editing === key
                return (
                  <li key={item.id} className="panel p-5">
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                      <h4 lang={title ? 'en' : undefined} className="min-w-0 flex-1 text-lg font-semibold text-heading">{name}</h4>
                      <div className="flex gap-1">
                        <Button variant="quiet" aria-expanded={open} aria-label={t(open ? 'panel.doneOne' : 'panel.editOne', { name })} onClick={() => setEditing(open ? null : key)}><Pencil aria-hidden className="size-4" />{t(open ? 'panel.done' : 'panel.edit')}</Button>
                        <button type="button" aria-label={t('item.remove', { name })} className="grid size-11 place-items-center rounded-lg text-bad hover:bg-bad-soft" onClick={() => set(items.filter((i) => i.id !== item.id))}><Trash2 aria-hidden className="size-4" /></button>
                      </div>
                    </div>
                    {own.length > 0 && <ul className="mb-4 space-y-2" aria-label={t('panel.flags')}>{own.map((f) => <FlagRow key={f.id} flag={f} disabled={flagsLocked} onToggle={onToggleFlag} />)}</ul>}
                    {open ? <ItemEditor spec={list} item={item} onChange={(next) => set(items.map((i) => (i.id === item.id ? next : i)))} /> : <ItemView spec={list} item={item} />}
                    {!open && quote && (
                      <button type="button" onClick={() => onShowSource(quote)} className="mt-4 flex min-h-9 items-start gap-2 rounded-lg text-left text-link hover:underline">
                        <Quote aria-hidden className="mt-1 size-4 shrink-0" /><span><span className="sr-only">{t('panel.source')} </span><span lang="en">{quote}</span></span>
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            <Button className="mt-4" onClick={() => { const item = newItem(list); set([...items, item]); setEditing(`${list.key}:${item.id}`) }}><Plus aria-hidden className="size-4" />{t('item.add', { noun: t(list.noun) })}</Button>
          </section>
        )
      })}
    </div>
  )
}
