import { createStore, useStore } from '../state/createStore.ts'
import { api } from './api.ts'

/** What the server has set up. `demo` lists made-up students on a local test server, and is empty otherwise. */
export interface Config { hearing: boolean; demo: { code: string; pin: string }[] }
const store = createStore<Config>({ hearing: false, demo: [] })
export const useConfig = () => useStore(store)
export const getConfig = () => store.get()
/** Offline there is nothing to set up, and the buttons do everything. It is asked again later. */
export const loadConfig = () => api.get<Config>('/config').then(store.set, () => {})
