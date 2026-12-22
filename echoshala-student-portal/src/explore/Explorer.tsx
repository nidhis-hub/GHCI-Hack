import type { Lesson } from '../content/types.ts'
import { DiagramExplorer } from './DiagramExplorer.tsx'
import { ChemicalExplorer, FormulaExplorer } from './EquationExplorer.tsx'
import { GraphExplorer } from './GraphExplorer.tsx'
import { TableExplorer } from './TableExplorer.tsx'

export function Explorer({ lesson, onExplored }: { lesson: Lesson; onExplored: () => void }) {
  const { activity: a, id } = lesson
  switch (a.kind) {
    case 'diagram': return <DiagramExplorer diagram={a} lessonId={id} conceptId={lesson.questions[0].conceptId} onExplored={onExplored} />
    case 'graph': return <GraphExplorer graph={a} lessonId={id} onExplored={onExplored} />
    case 'formula': return <FormulaExplorer formula={a} lessonId={id} onExplored={onExplored} />
    case 'chemical': return <ChemicalExplorer equation={a} lessonId={id} onExplored={onExplored} />
    case 'table': return <TableExplorer table={a} lessonId={id} onExplored={onExplored} />
  }
}
