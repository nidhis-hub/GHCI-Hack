import { useSyncExternalStore } from 'react'
import { langOf, type Language } from '../content/types.ts'
import { settingsStore } from '../state/settings.ts'
import { createStore } from '../state/createStore.ts'
import { browserEngine } from './engine.ts'
import { AudioManager, type Channel, type Chunk } from './manager.ts'
import { sentences } from './sentences.ts'

/** Read out by TalkBack or VoiceOver through the live region in AppRoot. */
export const announcement = createStore({ text: '', id: 0 })
const announce = (text: string) => announcement.set((a) => ({ text, id: a.id + 1 }))

export const audio = new AudioManager(browserEngine, () => {
  const s = settingsStore.get()
  return { guidance: s.guidance, reader: s.mode === 'reader', guidanceRate: s.guidanceRate, lessonRate: s.lessonRate, sounds: s.exploreSounds }
}, announce)

export const useAudio = () => useSyncExternalStore(audio.subscribe, audio.getState)

/** Some approved text exists in English only. An English voice reads those sentences. */
export const speech = (text: string, lang: Language = settingsStore.get().language): Chunk[] => sentences(text).map((s) => ({ text: s, lang: langOf(s) ?? lang }))
/** The usual way to talk to the student, in their language. */
export const say = (channel: Channel, text: string, options: { key?: string; onDone?: () => void } = {}) => audio.play({ channel, chunks: speech(text), ...options })
