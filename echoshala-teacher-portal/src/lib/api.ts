import { en } from '../i18n/en.ts'

// Errors keep the server's English. ErrorNote shows them in the chosen language.
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, en['msg.error.network'])
  }
  const data = await response.json().catch(() => null)
  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me') window.dispatchEvent(new Event('session-ended'))
  if (!response.ok || data === null) throw new ApiError(response.status, data?.error ?? en['msg.error.noReply'])
  return data as T
}

export const api = {
  get: <T>(path: string) => send<T>('GET', path),
  post: <T>(path: string, body: unknown = {}) => send<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => send<T>('PATCH', path, body),
}

export const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : en['msg.error.generic'])
