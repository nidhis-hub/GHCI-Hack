import { createHash } from 'node:crypto'

/** Demonstration records keep the same id in every database, so links and tests can name them. */
export function demoId(name: string): string {
  const h = createHash('sha256').update(`echoshala-demo:${name}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}
