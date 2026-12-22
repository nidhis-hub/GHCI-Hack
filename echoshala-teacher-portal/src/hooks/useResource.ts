import { useCallback, useEffect, useState } from 'react'
import { api, messageOf } from '../lib/api.ts'

/** Loads one API path. `data` stays in place while it reloads. */
export function useResource<T>(path: string) {
  const [state, setState] = useState<{ path: string; data: T | null; error: string | null }>({ path, data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    api.get<T>(path).then(
      (data) => current && setState({ path, data, error: null }),
      (error) => current && setState((s) => ({ path, data: s.path === path ? s.data : null, error: messageOf(error) })),
    )
    return () => {
      current = false
    }
  }, [path, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const setData = useCallback((data: T) => setState({ path, data, error: null }), [path])
  const fresh = state.path === path
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload, setData }
}
