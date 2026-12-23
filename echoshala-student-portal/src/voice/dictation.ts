// Lets a page ask for the student's next spoken sentence as text, for example to fill in a question.
// The bar at the bottom does the listening, so the microphone has one owner.
import { createStore } from '../state/createStore.ts'

type Receiver = (sentence: string) => void
let receiver: Receiver | null = null
export const dictation = createStore(0)
export const dictate = (to: Receiver) => { receiver = to; dictation.set((n) => n + 1) }
export const takeReceiver = (): Receiver | null => { const r = receiver; receiver = null; return r }
