import { useState } from 'react'
import { Choices } from '../components/ui/bits.tsx'
import { HEART } from '../shared.ts'
import { L, type Activity, type Diagram, type Lesson } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { DiagramExplorer } from './DiagramExplorer.tsx'
import { ChemicalExplorer, FormulaExplorer } from './EquationExplorer.tsx'
import { HeartExplorer } from './heart/HeartExplorer.tsx'
import { GraphExplorer } from './GraphExplorer.tsx'
import { TableExplorer } from './TableExplorer.tsx'

const S = { choose: L('Activities in this lesson', 'या धड्यातील कृती', 'इस पाठ की गतिविधियाँ') }
/** Which activities of a lesson were explored since the app was opened. */
const explored = new Map<string, Set<string>>()

/** All of a lesson's activities. The step is done when each one has been explored. */
export function Explorer({ lesson, onExplored }: { lesson: Lesson; onExplored: () => void }) {
  const t = useT()
  const { activities } = lesson
  const [id, setId] = useState(activities[0].id)
  const a = activities.find((x) => x.id === id) ?? activities[0]
  const done = () => {
    const key = `${lesson.topicId}/${lesson.version}`
    const all = (explored.get(key) ?? new Set()).add(a.id)
    explored.set(key, all)
    if (activities.every((x) => all.has(x.id))) onExplored()
  }
  return (
    <div className="space-y-6">
      {activities.length > 1 && <Choices legend={t(S.choose)} value={a.id} options={activities.map((x) => [x.id, x.title])} onChange={setId} />}
      <Show key={a.id} activity={a} lesson={lesson} onExplored={done} />
    </div>
  )
}
/** Every part of the drawing, once each. */
const wholeHeart = (d: Diagram) => d.art === 'heart' && d.parts.length === HEART.length && new Set(d.parts.map((p) => p.shape)).size === HEART.length
function Show({ activity: a, ...rest }: { activity: Activity; lesson: Lesson; onExplored: () => void }) {
  switch (a.kind) {
    case 'diagram': return wholeHeart(a) ? <HeartExplorer diagram={a} {...rest} /> : <DiagramExplorer diagram={a} {...rest} />
    case 'graph': return <GraphExplorer graph={a} {...rest} />
    case 'formula': return <FormulaExplorer formula={a} {...rest} />
    case 'chemical': return <ChemicalExplorer equation={a} {...rest} />
    case 'table': return <TableExplorer table={a} {...rest} />
  }
}
