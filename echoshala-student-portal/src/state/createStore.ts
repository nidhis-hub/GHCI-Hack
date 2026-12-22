import { useSyncExternalStore } from 'react'

export interface Store<T> { get: () => T; set: (next: T | ((current: T) => T)) => void; subscribe: (listener: () => void) => () => void }

export function createStore<T>(initial: T, onChange?: (value: T) => void): Store<T> {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next) {
      value = typeof next === 'function' ? (next as (current: T) => T)(value) : next
      onChange?.(value)
      listeners.forEach((l) => l())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}
export const useStore = <T,>(store: Store<T>): T => useSyncExternalStore(store.subscribe, store.get)
