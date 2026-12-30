import { Play, Volume2, X } from 'lucide-react'
import { useState } from 'react'
import { audio } from '../../audio/index.ts'
import { Button } from '../../components/ui/Button.tsx'
import { useT } from '../../i18n/index.ts'
import { changeSettings, useSettings } from '../../state/settings.ts'
import { CUE_NAMES, playCue, teachCues, tell, useEscape } from './tell.ts'
import { W } from './words.ts'

const SOUNDS = 2
export function SoundsList() {
  const t = useT()
  return (
    <div>
      <p>{t(W.soundsHow)}</p>
      <ul className="mt-2 space-y-2">
        {CUE_NAMES.map((name) => <li key={name} className="flex flex-wrap items-center gap-3"><Button aria-label={`${t(W.play)}: ${t(W.cues[name])}`} onClick={() => playCue(name)}><Play aria-hidden className="size-5" />{t(W.play)}</Button><span aria-hidden className="min-w-0 flex-1">{t(W.cues[name])}</span></li>)}
      </ul>
      <Button className="mt-3" onClick={() => teachCues()}><Volume2 aria-hidden className="size-5" />{t(W.playAll)}</Button>
    </div>
  )
}

/** Offered once on this device. It can always be heard again. */
export function HeartTour() {
  const t = useT()
  const { heartTourSeen, mode } = useSettings()
  const [at, setAt] = useState<number | null>(null)
  const steps = W.tourSteps
  function show(i: number) {
    setAt(i)
    // With a screen reader the sounds have their own buttons, so they are not lost under its voice.
    if (i === SOUNDS && mode !== 'reader') teachCues(t(steps[i]))
    else tell(`${t(W.stepOf, { n: i + 1, all: steps.length })}. ${t(steps[i])}`)
  }
  const close = () => { audio.stop(); setAt(null); changeSettings({ heartTourSeen: true }) }
  useEscape(at !== null, close)
  if (at === null) return (
    <section aria-label={t(W.tour)} className={heartTourSeen ? '' : 'rounded-2xl bg-sky p-4'}>
      {!heartTourSeen && <p className="mb-3">{t(W.tourOffer)}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant={heartTourSeen ? 'secondary' : 'primary'} onClick={() => show(0)}><Volume2 aria-hidden className="size-5" />{t(heartTourSeen ? W.tour : W.tourStart)}</Button>
        {!heartTourSeen && <Button onClick={close}>{t(W.tourSkip)}</Button>}
      </div>
    </section>
  )
  return (
    <section aria-label={t(W.tour)} className="rounded-2xl bg-sky p-4">
      <h3 className="text-lg">{t(W.tour)}</h3>
      <p className="text-sm text-muted">{t(W.stepOf, { n: at + 1, all: steps.length })}</p>
      <p className="my-3">{t(steps[at])}</p>
      {at === SOUNDS && <div className="mb-4"><SoundsList /></div>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={at === 0} onClick={() => show(at - 1)}>{t(W.tourBack)}</Button>
        <Button variant="primary" onClick={() => (at + 1 < steps.length ? show(at + 1) : close())}>{t(at + 1 < steps.length ? W.tourNext : W.tourDone)}</Button>
        <Button onClick={close}><X aria-hidden className="size-5" />{t(W.tourSkip)}</Button>
      </div>
    </section>
  )
}
