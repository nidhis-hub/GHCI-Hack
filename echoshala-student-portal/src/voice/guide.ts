// What the assistance system knows about the current screen: its purpose, what can
// be done there, and what spoken commands mean there.
import { useEffect, useId } from 'react'
import { audio, say } from '../audio/index.ts'
import { settingsStore } from '../state/settings.ts'
import { arrive } from './navigate.ts'
import type { Command } from './commands.ts'

export type Commands = Partial<Record<Command, () => void>>
interface Layer {
  actions: string[]; commands: Commands
  /** Tries to use a spoken sentence, such as an answer. Returns true if it did. */
  hear?: (sentence: string) => boolean
  /** Said when a sentence is neither heard as an answer nor a command. */
  unsure?: string
}
interface Page extends Layer { title: string; intro: string }

let page: Page = { title: '', intro: '', actions: [], commands: {} }
const layers = new Map<string, Layer>()
let greeting = ''

export const getGuide = () => ({
  title: page.title, intro: page.intro,
  actions: [...[...layers.values()].flatMap((l) => l.actions), ...page.actions],
  commands: Object.assign({}, page.commands, ...[...layers.values()].map((l) => l.commands)) as Commands,
  hear: (sentence: string) => [...layers.values()].some((l) => l.hear?.(sentence)),
  unsure: [...layers.values()].find((l) => l.unsure)?.unsure,
})
/** Said together with the next page's introduction, for example "You are signed in". */
export const greetNextPage = (text: string) => { greeting = text }
export const speakPage = () => say('guidance', `${page.title}. ${page.intro}`)

/** `view` changes when the screen changes, and that is when it introduces itself. */
export function usePage(next: Page & { view: string }) {
  useEffect(() => { page = next })
  const { view } = next
  useEffect(() => {
    audio.leavePage()
    const hello = greeting
    // With a screen reader, focus moves to the heading and TalkBack reads it and the introduction.
    if (settingsStore.get().mode !== 'reader') say('guidance', `${hello ? `${hello} ` : ''}${page.title}. ${page.intro} ${arrive()}`)
    else if (hello) say('guidance', hello)
    const t = setTimeout(() => { greeting = '' }, 200)
    return () => { clearTimeout(t); audio.leavePage() }
  }, [view])
}
/** Adds a part's own actions and commands. They come before the page's. */
export function useGuideLayer(layer: Layer) {
  const id = useId()
  useEffect(() => { layers.set(id, layer) })
  useEffect(() => () => { layers.delete(id) }, [id])
}
