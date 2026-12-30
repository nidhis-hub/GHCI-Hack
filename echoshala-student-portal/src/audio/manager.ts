// The one place that makes sound. Speech and graph tones share a single slot,
// so two sources can never play at once.
import type { Language } from '../content/types.ts'
import type { Recording } from '../services/recordings.ts'

/** `recording` is played instead of the device's voice when it can be.
 * Tones glide through `hz`, spending `ms` on each step. One value is a steady note. */
export type Chunk = { text: string; lang: Language; recording?: Recording; /** A recording that is part of the app. */ file?: string } | { hz: number[]; ms: number; label?: string } | { cue: CueName; at: Spot; label?: string }
/** Short sounds that say what is under a finger. They are not speech, so they may play quietly beneath it. */
export type CueName = 'chamber' | 'wall' | 'valve' | 'vessel' | 'outside' | 'off' | 'select'
/** Across and down the picture, each from 0 to 1. Left and right are heard in stereo, and higher sounds higher. */
export interface Spot { x: number; y: number }
/** guidance: the app helping. feedback: results. lesson and explain: what the student asked to hear. */
export type Channel = 'guidance' | 'feedback' | 'explain' | 'lesson'
export interface Job {
  channel: Channel; chunks: Chunk[]; key?: string; onDone?: () => void
  /** Tells the student what to do. What a finger passes over never cuts it off. */
  instruction?: boolean
  /** Said only because a finger passed over something. */
  passing?: boolean
}

export interface Engine {
  /** Plays one chunk, calls `done` when it ends, and returns a way to cut it off. */
  play: (chunk: Chunk, rate: number, done: (result: 'ended' | 'blocked') => void) => () => void
  cue?: (name: CueName, at: Spot, volume: number) => void
  hum?: (at: Spot, volume: number) => { move: (at: Spot, volume: number) => void; stop: () => void }
}
export interface AudioState { status: 'idle' | 'speaking' | 'paused' | 'listening'; channel: Channel | null; key: string | null; caption: string; index: number }
export interface Preferences { guidance: boolean; reader: boolean; guidanceRate: number; lessonRate: number; /** Exploring sounds. On unless turned off. */ sounds?: boolean }

const IDLE: AudioState = { status: 'idle', channel: null, key: null, caption: '', index: 0 }
const words = (c: Chunk) => ('text' in c ? c.text : (c.label ?? ''))
export const textOf = (chunks: Chunk[]) => chunks.map(words).filter(Boolean).join(' ')

export class AudioManager {
  private job: Job | null = null
  private index = 0
  private cut: (() => void) | null = null
  /** A lesson set aside while a control's name is spoken. */
  private aside: { job: Job; index: number } | null = null
  private last: Job | null = null
  private lastInstruction: Job | null = null
  private humming: ReturnType<NonNullable<Engine['hum']>> | null = null
  private blocked = false
  private count = 0
  private listeners = new Set<() => void>()
  private state: AudioState = IDLE
  private readonly engine: Engine
  private readonly preferences: () => Preferences
  private readonly announce: (text: string) => void

  /** `announce` hands text to the screen reader instead of speaking it. */
  constructor(engine: Engine, preferences: () => Preferences, announce: (text: string) => void) {
    this.engine = engine
    this.preferences = preferences
    this.announce = announce
  }

  getState = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }

  /** Text is either spoken here or given to the screen reader. Never both. */
  play = (job: Job) => {
    const p = this.preferences()
    const helping = job.channel === 'guidance' || job.channel === 'feedback'
    if (job.passing && this.instructing()) return
    if (job.instruction) this.lastInstruction = job
    if (helping && job.chunks.some((c) => 'text' in c)) this.last = job
    if (helping && p.reader) {
      this.count++
      this.announce(textOf(job.chunks))
      job.onDone?.()
      return
    }
    if (job.channel === 'guidance') {
      if (!p.guidance || this.state.status === 'listening') return
      const busy = this.job ?? this.aside?.job
      if (busy && busy.channel !== 'guidance') return
    }
    this.count++
    this.clear()
    this.job = job
    if (!helping) this.last = job
    this.step(0)
  }

  /** Speaks a control's name when touched. A lesson that was playing is paused, not lost. */
  interject = (chunks: Chunk[]) => {
    const p = this.preferences()
    if (p.reader || this.state.status === 'listening') return
    this.count++
    const keep = this.aside ?? (this.job && this.job.channel !== 'guidance' ? { job: this.job, index: this.index } : null)
    this.clear()
    this.aside = keep
    this.job = { channel: 'guidance', chunks }
    this.step(0)
  }

  pause = () => {
    if (!this.job || this.state.status !== 'speaking') return
    this.cut?.()
    this.cut = null
    this.emit({ ...this.state, status: 'paused' })
  }
  /** Phones cannot pause speech reliably, so the current sentence starts again. */
  resume = () => {
    this.count++
    if (this.state.status !== 'paused' && !this.aside) return
    if (this.aside) { this.job = this.aside.job; this.index = this.aside.index; this.aside = null }
    if (this.job) this.step(this.index)
  }
  /** Always wins, whatever is playing. */
  stop = () => { this.hum(null); this.clear(); this.emit(IDLE) }
  repeat = () => { if (this.last) { const job = this.last; this.play(this.preferences().reader && (job.channel === 'guidance' || job.channel === 'feedback') ? job : { ...job, channel: job.channel === 'guidance' ? 'explain' : job.channel, onDone: undefined }) } }
  /** How many things have been asked for. It shows whether something was said since. */
  asked = () => this.count
  /** Sound was refused, and starts with the student's next touch or key. */
  waiting = () => this.blocked
  /** Something the student asked for is playing, or was interrupted. */
  lesson = () => this.aside !== null || (this.job !== null && this.job.channel !== 'guidance')
  /** A lesson is set aside while something short is said. */
  held = () => this.aside !== null
  heldKey = () => this.aside?.job.key ?? null
  hasLast = () => this.last !== null
  /** The last thing the student was told to do, even if other things were said since. */
  repeatInstruction = () => { if (this.lastInstruction) this.play({ ...this.lastInstruction, onDone: undefined }) }
  hasInstruction = () => this.lastInstruction !== null

  private instructing() { return this.job?.instruction === true && this.state.status === 'speaking' }
  /** Quieter under speech, so words stay clear. */
  private volume() { return this.state.status === 'speaking' ? 0.3 : 1 }
  /** A short exploring sound. Silent during an instruction, while listening, and when sounds are off. */
  cue = (name: CueName, at: Spot) => {
    if (this.preferences().sounds === false || this.state.status === 'listening' || this.instructing()) return
    this.engine.cue?.(name, at, this.volume())
  }
  /** A soft steady tone that follows a finger along a path. `null` ends it. */
  hum = (at: Spot | null) => {
    if (!at || this.preferences().sounds === false || this.state.status === 'listening' || this.instructing()) { this.humming?.stop(); this.humming = null; return }
    if (this.humming) this.humming.move(at, this.volume())
    else this.humming = this.engine.hum?.(at, this.volume()) ?? null
  }
  /** The student moved to another page, so what they heard before no longer applies. */
  leavePage = () => { this.stop(); this.last = null; this.lastInstruction = null }

  setListening = (on: boolean) => {
    if (on) { this.hum(null); this.clear(); this.emit({ ...IDLE, status: 'listening' }) } else if (this.state.status === 'listening') this.emit(IDLE)
  }
  /** Browsers refuse sound before the first tap. This starts whatever was refused, and says if there was any. */
  unlock = (): boolean => {
    if (!this.blocked || !this.job) return false
    this.blocked = false
    this.step(this.index)
    return true
  }

  private clear() { this.cut?.(); this.cut = null; this.job = null; this.aside = null; this.index = 0; this.blocked = false }
  private emit(state: AudioState) { this.state = state; this.listeners.forEach((l) => l()) }

  private step(index: number) {
    const job = this.job!
    this.cut?.()
    this.cut = null
    this.index = index
    if (index >= job.chunks.length) {
      this.job = null
      const { aside } = this
      this.emit(aside ? { status: 'paused', channel: aside.job.channel, key: aside.job.key ?? null, caption: words(aside.job.chunks[aside.index]), index: aside.index } : IDLE)
      job.onDone?.()
      return
    }
    const chunk = job.chunks[index]
    this.emit({ status: 'speaking', channel: job.channel, key: job.key ?? null, caption: words(chunk), index })
    const p = this.preferences()
    let over = false
    const cut = this.engine.play(chunk, job.channel === 'lesson' ? p.lessonRate : p.guidanceRate, (result) => {
      if (over || this.job !== job) return
      over = true
      if (result === 'blocked') { this.blocked = true; this.emit({ ...this.state, status: 'paused' }); return }
      this.cut = null
      this.step(index + 1)
    })
    if (!over) this.cut = () => { over = true; cut() }
  }
}
