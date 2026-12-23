// The student's own questions and the replies to them. Saved on the device, so replies can be read offline.
import type { AskedQuestion } from '../shared.ts'
import { createStore, useStore } from '../state/createStore.ts'
import { sessionStore } from '../state/settings.ts'
import { api } from './api.ts'
import { idb } from './idb.ts'

const store = createStore<AskedQuestion[]>([])
export const useQuestions = () => useStore(store)
const keep = (items: AskedQuestion[]) => { store.set(items); const me = sessionStore.get(); if (me) void idb.put('cache', `questions/${me.id}`, items).catch(() => {}) }
const change = (q: AskedQuestion) => { keep([q, ...store.get().filter((x) => x.id !== q.id)].sort((a, b) => b.askedAt.localeCompare(a.askedAt))); return q }

export const openQuestions = async (studentId: string) => store.set(await idb.get<AskedQuestion[]>('cache', `questions/${studentId}`).catch(() => undefined) ?? [])
export const closeQuestions = () => store.set([])
export async function refreshQuestions() {
  const me = sessionStore.get()?.id
  const { items } = await api.get<{ items: AskedQuestion[] }>('/questions?size=50')
  if (sessionStore.get()?.id === me) keep(items)
}
/** `id` is made by the page, so pressing Send again after a lost connection asks only once. */
export const ask = async (id: string, topicId: string, text: string) => change(await api.post<AskedQuestion>('/questions', { id, topicId, text }))
export const sendToTeacher = async (id: string) => change(await api.post<AskedQuestion>(`/questions/${id}/teacher`))
export const markSeen = async (id: string) => { change(await api.post<AskedQuestion>(`/questions/${id}/seen`)) }
