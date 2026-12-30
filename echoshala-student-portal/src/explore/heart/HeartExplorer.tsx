// The heart lesson's Explore step. It needs every part of the drawing. Older lessons with fewer parts use DiagramExplorer.
import { useRef, useState } from 'react'
import { audio } from '../../audio/index.ts'
import { Choices, Words } from '../../components/ui/bits.tsx'
import type { Diagram, LessonRef } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { learn } from '../../learning/record.ts'
import { vibrate } from '../../services/haptics.ts'
import { HEART, partById } from '../../shared.ts'
import { FollowBlood } from './FollowBlood.tsx'
import { HeartParts, type Met } from './HeartParts.tsx'
import { HeartQuiz } from './HeartQuiz.tsx'
import { HeartTour } from './HeartTour.tsx'
import { lessonWords } from './tell.ts'
import { W } from './words.ts'

const CHAMBERS = HEART.filter((p) => p.kind === 'chamber').map((p) => p.id)

export function HeartExplorer({ diagram: d, lesson, onExplored }: { diagram: Diagram; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const [doing, setDoing] = useState<'explore' | 'follow' | 'check'>('explore')
  const met = useRef(new Set<string>())
  const words = lessonWords(d)
  const own = (id: string) => d.parts.find((p) => p.shape === id)!.id
  /** Exploring is done once all four chambers have been met, in any way. */
  const onMet: Met = (id, how) => {
    const before = CHAMBERS.every((c) => met.current.has(c))
    if (how === 'met') vibrate(partById(id)!.vibration)
    if (how !== 'passed') learn.part(lesson, d.id, own(id), how === 'again' ? 'replayed' : met.current.has(id) ? 'revisited' : 'selected')
    met.current.add(id)
    if (!before && CHAMBERS.every((c) => met.current.has(c))) onExplored()
  }
  return (
    <div className="panel min-w-0 space-y-6 p-5 sm:p-6">
      <h3 className="text-xl"><Words>{d.title === W.title.en ? t(W.title) : d.title}</Words></h3>
      <HeartTour />
      <Choices legend={t(W.view)} value={doing} options={[['explore', t(W.explore)], ['follow', t(W.follow)], ['check', t(W.check)]]} onChange={(v) => { audio.stop(); setDoing(v) }} />
      {doing === 'explore' ? <HeartParts words={words} onMet={onMet} /> : doing === 'follow' ? <FollowBlood words={words} onMet={onMet} />
        : <HeartQuiz lesson={lesson} onAnswer={(part, choice) => learn.partAnswer(lesson, d.id, own(part), own(choice))} />}
    </div>
  )
}
