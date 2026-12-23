// Loads the catalogue: the saved copy first, then the server's.
import { setCatalogue } from '../content/catalogue.ts'
import type { Text } from '../content/types.ts'
import type { Catalogue } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { api, messageOf } from './api.ts'
import { idb } from './idb.ts'

const store = createStore<{ ready: boolean; problem: Text | null }>({ ready: false, problem: null })
export const useLibrary = () => useStore(store)
let last = ''
function show(c: Catalogue) {
  const now = JSON.stringify(c)
  if (now !== last) { last = now; setCatalogue(c) }
  store.set({ ready: true, problem: null })
}
export async function openCatalogue() {
  const saved = await idb.get<Catalogue>('cache', 'catalogue').catch(() => undefined)
  if (saved && !store.get().ready) show(saved)
}
export async function refreshCatalogue() {
  try {
    const c = await api.get<Catalogue>('/catalogue')
    show(c)
    await idb.put('cache', 'catalogue', c).catch(() => {})
  } catch (error) {
    if (!store.get().ready) store.set({ ready: false, problem: messageOf(error) })
    throw error
  }
}
