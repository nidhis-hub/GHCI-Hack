import { createContext, useContext } from 'react'
import type { Teacher } from '../../shared/portal.ts'
import type { Key } from '../i18n/en.ts'
import type { Vars } from '../i18n/translate.ts'

export interface Config {
  ai: { mode: 'live' | 'sample'; provider?: string; model?: string }
  demoLogin: { email: string; password: string } | null
}
export interface Session {
  teacher: Teacher
  config: Config
  setTeacher: (teacher: Teacher | null) => void
  /** Shows a short message and announces it to screen readers. */
  notify: (key: Key, vars?: Vars) => void
}
export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs a signed-in teacher')
  return session
}
