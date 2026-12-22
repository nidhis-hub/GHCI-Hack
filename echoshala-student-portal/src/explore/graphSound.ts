import type { Chunk } from '../audio/manager.ts'
export const pitch = (value: number, max: number, minHz: number, maxHz: number) => Math.round(minHz + (Math.max(0, Math.min(value, max)) / max) * (maxHz - minHz))
export const glide = (values: number[], max: number, minHz: number, maxHz: number): Chunk => ({ hz: values.map((v) => pitch(v, max, minHz, maxHz)), ms: 900 })
