// Sends what the student did and fetches what other devices did. Safe to repeat: every event has its
// own id, and the server saves each one once.
import { confirm, cursorNow, settle, unsent } from '../learning/record.ts'
import type { ServerEvent, StudentEvent, StudentMe, SyncResult } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { expiredStore, sessionStore, settingsStore, sharedSettings, startAfresh } from '../state/settings.ts'
import { api, ApiError, isNetwork, whenSignedOut } from './api.ts'
import { loadConfig } from './config.ts'
import { newId } from './ids.ts'
import { refreshCatalogue } from './library.ts'
import { refreshQuestions } from './questions.ts'

export interface SyncState { state: 'idle' | 'syncing' | 'synced' | 'offline' | 'failed'; refused: number; at: string | null }
const store = createStore<SyncState>({ state: 'idle', refused: 0, at: null })
export const useSync = () => useStore(store)

const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* Storage can be blocked. */ } }
const device = () => { const id = read('echoshala-device') ?? newId(); write('echoshala-device', id); return id }
const UNSAVED = 'echoshala-settings-unsaved'
const LEAVING = 'echoshala-sign-out'

async function exchange(me: StudentMe) {
  const still = () => sessionStore.get()?.id === me.id
  if (read(UNSAVED)) { write(UNSAVED, null); await api.patch('/me', sharedSettings()).catch((e: unknown) => { write(UNSAVED, '1'); throw e }) }
  let refused = 0
  for (let batch = unsent().slice(0, 200); batch.length && still(); batch = unsent().slice(0, 200)) {
    const { results } = await api.post<{ results: SyncResult[] }>('/sync', { deviceId: device(), events: batch })
    if (still()) refused += settle(results)
  }
  for (let more = true; more && still();) {
    const page = await api.get<{ events: (StudentEvent | ServerEvent)[]; cursor: number; more: boolean }>(`/events?after=${cursorNow()}`)
    if (still()) confirm(page.events, page.cursor)
    // Nothing moves on if the record is not open, so asking again would never end.
    more = page.more && cursorNow() === page.cursor
  }
  return refused
}
let running: Promise<void> | null = null
let again = false
export function sync(): Promise<void> {
  if (running) { again = true; return running }
  const me = sessionStore.get()
  if (!me) return Promise.resolve()
  store.set((s) => ({ ...s, state: 'syncing' }))
  running = exchange(me).then(
    (refused) => store.set((s) => ({ state: 'synced', refused: s.refused + refused, at: new Date().toISOString() })),
    (error: unknown) => store.set((s) => ({ ...s, state: isNetwork(error) ? 'offline' : 'failed' })),
  ).finally(() => { running = null; if (again) { again = false; soon() } })
  return running
}
let timer: ReturnType<typeof setTimeout> | undefined
const soon = () => { clearTimeout(timer); timer = setTimeout(() => void sync(), 1500) }

/** Brings everything up to date: work, new lessons and teachers' replies. */
export async function refresh() {
  // Someone signed out while there was no internet. The server hears about it now.
  if (read(LEAVING) && !sessionStore.get()) await api.post('/auth/logout').then(() => write(LEAVING, null), (e: unknown) => { if (!isNetwork(e)) write(LEAVING, null) })
  await loadConfig()
  if (!sessionStore.get()) return
  await Promise.allSettled([sync(), refreshCatalogue(), refreshQuestions(), api.get<StudentMe>('/me').then((me) => { if (sessionStore.get()?.id === me.id) sessionStore.set(me) })])
}
/** Starts once, with the app. */
export function installSync(onWork: (listener: () => void) => () => void) {
  whenSignedOut(() => { const me = sessionStore.get(); if (me) { expiredStore.set(me.code); sessionStore.set(null) } })
  const visible = () => { if (document.visibilityState === 'visible') void refresh() }
  const every = window.setInterval(visible, 60_000)
  addEventListener('online', visible)
  document.addEventListener('visibilitychange', visible)
  const stopWork = onWork(() => { if (unsent().length) soon() })
  let before = JSON.stringify(sharedSettings())
  const stopSettings = settingsStore.subscribe(() => {
    const now = JSON.stringify(sharedSettings())
    if (now === before) return
    before = now
    if (sessionStore.get()) { write(UNSAVED, '1'); soon() }
  })
  return () => { clearInterval(every); removeEventListener('online', visible); document.removeEventListener('visibilitychange', visible); stopWork(); stopSettings() }
}

/** `chosen`: language and way of use were picked on this device just now, so they win over the saved ones. */
export async function signIn(code: string, pin: string, chosen: boolean): Promise<StudentMe> {
  const me = await api.post<StudentMe>('/auth/login', { code, pin })
  write(LEAVING, null)
  settingsStore.set((s) => ({ ...s, ...me.preferences, ...(chosen ? { language: s.language, mode: s.mode } : { language: me.language, mode: me.preferences.mode ?? s.mode }) }))
  write(UNSAVED, '1')
  expiredStore.set(null)
  sessionStore.set(me)
  return me
}
export async function signOut() {
  write(LEAVING, '1')
  await api.post('/auth/logout').then(() => write(LEAVING, null), (e: unknown) => { if (e instanceof ApiError && !isNetwork(e)) write(LEAVING, null) })
  sessionStore.set(null)
  expiredStore.set(null)
  startAfresh()
}
