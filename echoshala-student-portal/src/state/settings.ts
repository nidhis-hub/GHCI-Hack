// Lightweight preferences, kept in localStorage on this device.
import type { Language } from '../content/types.ts'
import type { StudentMe, StudentPreferences } from '../shared.ts'
import { createStore, useStore } from './createStore.ts'

/** reader: TalkBack or VoiceOver speaks. voice: EchoShala speaks and taps are announced first. visual: normal taps. */
export type Mode = 'reader' | 'voice' | 'visual'
export interface Settings {
  language: Language
  mode: Mode | null
  guidance: boolean
  speakFocus: boolean
  guidanceRate: number
  lessonRate: number
  detail: 'short' | 'detailed'
  voices: Partial<Record<Language, string>>
  haptics: boolean
  /** The short sounds of finger exploring. Kept on this device. */
  exploreSounds: boolean
  /** The heart's tutorial has been offered, and was heard or skipped. */
  heartTourSeen: boolean
  micNoticeSeen: boolean
  theme: 'system' | 'light' | 'dark'
  textSize: 'normal' | 'large' | 'largest'
  reduceMotion: boolean
}
export const DEFAULTS: Settings = {
  language: 'mr', mode: null, guidance: true, speakFocus: true, guidanceRate: 1, lessonRate: 1, detail: 'detailed', voices: {}, haptics: true, exploreSounds: true, heartTourSeen: false,
  micNoticeSeen: false, theme: 'system', textSize: 'normal', reduceMotion: false,
}
export const RATES = [0.6, 0.8, 1, 1.25, 1.5, 2]

const load = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }
const save = (key: string) => (value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage can be blocked. The app still works for this visit. */ } }

const KEY = 'echoshala-student-settings'
export const settingsStore = createStore<Settings>({ ...DEFAULTS, ...load(KEY) }, save(KEY))
export const useSettings = () => useStore(settingsStore)
export const changeSettings = (changes: Partial<Settings>) => settingsStore.set((s) => ({ ...s, ...changes }))

/** Settings that follow the student to another device. Voices and the microphone notice belong to this one. */
const SHARED = ['mode', 'guidance', 'speakFocus', 'guidanceRate', 'lessonRate', 'detail', 'haptics', 'theme', 'textSize', 'reduceMotion'] as const satisfies (keyof StudentPreferences)[]
export const sharedSettings = (s = settingsStore.get()): { language: Language; preferences: StudentPreferences } =>
  ({ language: s.language, preferences: Object.fromEntries(SHARED.flatMap((k) => (s[k] === null ? [] : [[k, s[k]]]))) })

const SESSION = 'echoshala-student-session'
const saved = load(SESSION) as StudentMe | null
/** Who is signed in on this device, kept so that saved lessons open without the internet. The session itself is a cookie. */
export const sessionStore = createStore<StudentMe | null>(saved?.id && saved.code ? saved : null, save(SESSION))
/** The student ID of someone whose session ended by itself, so the sign-in page can say so. */
export const expiredStore = createStore<string | null>(null)

const WELCOMED = 'echoshala-welcomed'
const welcomed = () => { try { return sessionStorage.getItem(WELCOMED) === '1' } catch { return false } }
/** Every time the app is opened, the language page comes first. Loading the page again in the same tab is not a new opening, so a lesson is not interrupted. */
export const welcomedStore = createStore(welcomed(), (yes) => { try { sessionStorage.setItem(WELCOMED, yes ? '1' : '') } catch { /* It then comes first after a reload too. */ } })
/** Nobody is signed in, so the next student may be someone else. They are guided as on a first visit, whatever the last student chose. */
export const startAfresh = () => { changeSettings({ mode: null, guidance: true }); welcomedStore.set(false) }
if (!sessionStore.get()) startAfresh()
