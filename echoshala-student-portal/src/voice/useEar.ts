import { useConfig } from '../services/config.ts'
import { useOnline } from '../services/online.ts'
import { useStore } from '../state/createStore.ts'
import { sessionStore } from '../state/settings.ts'
import { earFor } from './recognition.ts'

/** Which way of listening works right now, if any. The speech service is only for signed-in students. */
export function useEar() {
  const signedIn = useStore(sessionStore) !== null
  const online = useOnline()
  const { hearing } = useConfig()
  return earFor(hearing && signedIn && online)
}
