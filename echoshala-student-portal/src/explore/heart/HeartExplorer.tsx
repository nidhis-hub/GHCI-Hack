// The heart lesson's Explore step: four layers of one drawing, one after another, and then something extra.
// It needs every part of the drawing. Older lessons with fewer parts use DiagramExplorer.
import { BookOpenCheck, ChevronRight, Volume2 } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { audio, say } from '../../audio/index.ts'
import { Button } from '../../components/ui/Button.tsx'
import { Choices, Words } from '../../components/ui/bits.tsx'
import type { Diagram, LessonRef } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { learn } from '../../learning/record.ts'
import { vibrate } from '../../services/haptics.ts'
import { BEAT, LAYERS, partById, type Level } from '../../shared.ts'
import { settingsStore } from '../../state/settings.ts'
import { FollowBlood } from './FollowBlood.tsx'
import { HeartParts, type Met } from './HeartParts.tsx'
import { HeartQuiz } from './HeartQuiz.tsx'
import { HeartTour } from './HeartTour.tsx'
import { layerOf, taught, type Stage } from './logic.ts'
import { lessonWords, stops, tell } from './tell.ts'
import { W } from './words.ts'

/** Where the student is in each lesson, and the parts they have met, until the app is closed. */
const kept = { stage: new Map<string, Stage>(), met: new Map<string, Set<string>>() }
const metIn = (key: string) => { const met = kept.met.get(key) ?? new Set<string>(); kept.met.set(key, met); return met }

export function HeartExplorer({ diagram: d, lesson, onExplored }: { diagram: Diagram; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const key = `${lesson.topicId}/${lesson.version}`
  const [stage, setStage] = useState<Stage>(() => kept.stage.get(key) ?? 1)
  const [following, setFollowing] = useState(true)
  const [checking, setChecking] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const words = lessonWords(d)
  const own = (id: string) => d.parts.find((p) => p.shape === id)!.id
  const layer = layerOf(stage)
  const titleOf = (s: Stage) => { const l = layerOf(s); return l ? t(W.layer, { n: l.level, x: t(l.title) }) : t(W.extra) }
  const introOf = (s: Stage) => { const l = layerOf(s); return l ? t(l.intro) : `${t(W.extraIntro)} ${t(BEAT)}` }
  const introduce = (s: Stage) => `${titleOf(s)}. ${introOf(s)} ${t(s === 4 ? W.how4 : W.a[0])}`

  /** Exploring is done once all fifteen structures have been met, in any way. Following the blood to its end meets them all. */
  const onMet: Met = (id, how) => {
    const met = metIn(key)
    const all = () => taught(4).every((x) => met.has(x))
    const before = all()
    if (how === 'met') vibrate(partById(id)!.vibration)
    if (how !== 'passed') learn.part(lesson, d.id, own(id), how === 'again' ? 'replayed' : met.has(id) ? 'revisited' : 'selected')
    met.add(id)
    if (!before && all()) onExplored()
  }
  function open(s: Stage, focus = false) {
    kept.stage.set(key, s)
    audio.stop()
    setStage(s)
    setFollowing(true)
    setChecking(false)
    if (focus) requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: 'start' }) })
    tell(introduce(s))
  }
  // The first layer introduces itself once the page has, unless the student has begun to do something.
  const first = useEffectEvent(() => say('guidance', stops(introduce(stage))))
  useEffect(() => {
    if (settingsStore.get().mode === 'reader') { const later = setTimeout(first, 1500); return () => clearTimeout(later) }
    let asked = 0
    let timer: ReturnType<typeof setTimeout>
    let leave = () => {}
    const check = () => {
      if (audio.asked() !== asked) { leave(); return }
      if (audio.getState().status !== 'idle') return
      leave()
      timer = setTimeout(() => { if (audio.asked() === asked) first() }, 300)
    }
    timer = setTimeout(() => { asked = audio.asked(); leave = audio.subscribe(check); check() }, 50)
    return () => { clearTimeout(timer); leave() }
  }, [])

  return (
    <div className="panel min-w-0 space-y-6 p-5 sm:p-6">
      <h3 className="text-xl"><Words>{d.title === W.title.en ? t(W.title) : d.title}</Words></h3>
      <HeartTour />
      <section data-stage={stage} aria-label={titleOf(stage)} className="space-y-6 border-t border-line pt-5">
        <div>
          <h4 ref={heading} tabIndex={-1} className="scroll-mt-24 rounded text-xl font-semibold text-heading">{titleOf(stage)}</h4>
          <p className="mt-2 max-w-3xl">{stops(introOf(stage))}</p>
          <Button className="mt-3" onClick={() => tell(introduce(stage))}><Volume2 aria-hidden className="size-5" />{t(W.intro)}</Button>
        </div>
        <div className="space-y-3">
          <Choices<Stage> even legend={t(W.layers)} value={stage} options={LAYERS.map((l): [Level, string] => [l.level, `${l.level}. ${t(l.title)}`])} onChange={(s) => open(s)} />
          <Button aria-pressed={stage === 'extra'} className={stage === 'extra' ? 'border-link bg-sky' : ''} onClick={() => open('extra')}>{t(W.extra)}</Button>
        </div>
        {stage === 4 && <Choices legend={t(W.view)} value={following ? 'follow' : 'explore'} options={[['follow', t(W.follow)], ['explore', t(W.explore)]]} onChange={(v) => { audio.stop(); setFollowing(v === 'follow') }} />}
        {stage === 4 && following ? <FollowBlood words={words} onMet={onMet} /> : <HeartParts key={stage} stage={stage} words={words} onMet={onMet} />}

        <div className="space-y-4 border-t border-line pt-5">
          {checking || <Button onClick={() => { audio.stop(); setChecking(true) }}><BookOpenCheck aria-hidden className="size-5" />{t(layer ? W.check : W.quiz)}</Button>}
          {checking && <HeartQuiz key={stage} lesson={lesson} stage={stage} onAnswer={(part, choice) => learn.partAnswer(lesson, d.id, own(part), own(choice))} />}
          {layer && layer.level < 4 && <div><Button variant="primary" onClick={() => open((layer.level + 1) as Level, true)}>{t(W.nextLayer, { x: titleOf((layer.level + 1) as Level) })}<ChevronRight aria-hidden className="size-5" /></Button></div>}
        </div>
      </section>
    </div>
  )
}
