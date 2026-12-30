// The journey of the blood, step by step with buttons, or with a finger that is told which way to go.
import { ChevronLeft, ChevronRight, Hand, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { audio } from '../../audio/index.ts'
import { Button } from '../../components/ui/Button.tsx'
import { useT } from '../../i18n/index.ts'
import { vibrate } from '../../services/haptics.ts'
import { JOURNEY, partById } from '../../shared.ts'
import { useSettings } from '../../state/settings.ts'
import { useGuideLayer } from '../../voice/guide.ts'
import { HeartPad } from './HeartPad.tsx'
import type { Met } from './HeartParts.tsx'
import { trace, type Point } from './logic.ts'
import { againOr, directions, instruct, pass, stops, tell, useEscape, type LessonWords } from './tell.ts'
import { W } from './words.ts'

const LAST = JOURNEY.length - 1
/** The step after this one that a finger can follow. */
const drawnFrom = (i: number) => { const n = JOURNEY.findIndex((s, k) => k >= i && s.line.length > 1); return n < 0 ? null : n }

export function FollowBlood({ words, onMet }: { words: LessonWords; onMet: Met }) {
  const t = useT()
  const { mode } = useSettings()
  const [at, setAt] = useState(-1)
  const [finger, setFinger] = useState(false)
  const run = useRef({ step: 0, done: 0, heard: false, on: false, off: 0, told: 0 })
  const title = (i: number) => t(W.step, { n: i + 1, all: JOURNEY.length, x: words.title(i) })
  const textOf = (i: number) => `${title(i)}. ${words.step(i)}`

  function show(i: number) {
    setAt(i)
    run.current = { ...run.current, step: i, done: 0, heard: true }
    if (partById(JOURNEY[i].id)) onMet(JOURNEY[i].id, 'met')
    tell(`${textOf(i)}${i === LAST ? ` ${t(W.journeyDone)}` : ''}`)
  }
  /** Puts the finger's next stretch in place. Its words come when the finger gets there. */
  function wait(i: number, ready = false) { setAt(i); run.current = { ...run.current, step: i, done: 0, heard: ready, on: false, off: 0, told: performance.now() } }
  const next = () => { if (at < LAST) { if (finger) begin(drawnFrom(at + 1)); else show(at + 1) } else tell(t(W.journeyDone)) }
  const previous = () => { if (finger) { let i = at - 1; while (i > 0 && !JOURNEY[i].line.length) i--; if (i > 0) begin(i) } else show(Math.max(0, at - 1)) }
  function begin(i: number | null) {
    if (i === null) { finish(); return }
    wait(i)
    instruct(`${title(i)}. ${words.position(JOURNEY[i].id)}.`)
  }
  function finish() { setFinger(false); vibrate('done'); setAt(LAST); instruct(`${words.step(LAST)} ${t(W.journeyDone)}`) }
  function setFingerMode(on: boolean) {
    setFinger(on)
    if (!on) { audio.hum(null); instruct(t(W.fingerLeft)); return }
    const i = drawnFrom(at > 0 && at < LAST ? at : 0)!
    wait(i)
    instruct(`${at <= 0 ? `${words.step(0)} ` : ''}${t(W.traceHow)} ${title(i)}. ${words.position(JOURNEY[i].id)}.${mode === 'reader' ? ` ${t(W.reader)}` : ''}`)
  }
  useEscape(finger, () => setFingerMode(false))

  function onMove(p: Point, scale: number, spot: { x: number; y: number }) {
    const r = run.current
    const step = JOURNEY[r.step]
    const now = performance.now()
    // Wide enough for a fingertip on a small screen.
    const k = trace(step.line, r.done, p, Math.max(30, 22 * scale))
    r.done = k.done
    if (k.on) {
      audio.hum(spot)
      r.on = true
      r.off = 0
      if (!r.heard) { r.heard = true; onMet(step.id, 'met'); vibrate('short'); pass(textOf(r.step)) }
      if (!k.finished) return
      const after = r.step + 1
      const to = drawnFrom(after)
      if (to === null) { audio.hum(null); finish(); return }
      wait(to)
      if (to !== after) { audio.hum(null); instruct(`${words.step(after)} ${t(W.gap)}`) }
      return
    }
    audio.hum(null)
    if (r.on) { r.on = false; r.off = now; audio.cue('off', spot) }
    if (now - r.told > 2500 && now - r.off > 500) { r.told = now; pass(directions(p, k.target)) }
  }
  useGuideLayer({ actions: [t(W.followHow)], commands: { start: () => show(0), next, previous, exit: () => (finger ? setFingerMode(false) : audio.stop()), explain: () => tell(at < 0 ? t(W.followHow) : textOf(at)) } })

  const id = JOURNEY[at]?.id
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0">
        <HeartPad on={finger} current={id && partById(id) ? id : null} path={JOURNEY[at]?.line} onMove={onMove} onLift={() => { run.current.on = false }} />
        <Button data-direct className="mt-3 w-full" aria-pressed={finger} onClick={() => setFingerMode(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? W.traceOff : W.trace)}</Button>
        {(finger || mode === 'reader') && <p className="mt-2 text-sm text-muted">{finger ? t(W.traceHow) : ''} {mode === 'reader' ? t(W.reader) : ''}</p>}
      </div>
      <div className="min-w-0 space-y-5">
        <p>{t(W.followHow)}</p>
        <div className="rounded-xl bg-canvas p-4">
          {at < 0 ? <Button variant="primary" onClick={() => show(0)}>{t(W.start)}</Button> : <><h4 className="text-lg font-semibold text-heading">{title(at)}</h4><p className="mt-2">{stops(words.step(at))}</p></>}
        </div>
        {at >= 0 && <div className="grid grid-cols-2 gap-3">
          <Button disabled={at < 1} onClick={previous}><ChevronLeft aria-hidden className="size-5" />{t(W.prevStep)}</Button>
          <Button variant="primary" aria-disabled={at === LAST || undefined} onClick={next}>{t(W.nextStep)}<ChevronRight aria-hidden className="size-5" /></Button>
        </div>}
        <div className="flex flex-wrap gap-3">
          {at >= 0 && <Button onClick={() => { setFinger(false); audio.hum(null); show(0) }}><RotateCcw aria-hidden className="size-5" />{t(W.restart)}</Button>}
          <Button onClick={() => againOr(t(W.followHow))}><RotateCcw aria-hidden className="size-5" />{t(W.again)}</Button>
        </div>
      </div>
    </div>
  )
}
