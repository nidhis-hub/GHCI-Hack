import { audioUrl } from './api.ts'
import { idb } from './idb.ts'

export interface Recording { topicId: string; id: string }
export const recordingKey = (r: Recording) => `${r.topicId}/audio/${r.id}`
/** The saved recording if there is one. Otherwise the browser plays it from the server. */
export async function openRecording(r: Recording): Promise<{ url: string; close: () => void }> {
  const blob = await idb.get<Blob>('parts', recordingKey(r)).catch(() => undefined)
  if (!blob) return { url: audioUrl(r.id), close: () => {} }
  const url = URL.createObjectURL(blob)
  return { url, close: () => URL.revokeObjectURL(url) }
}
