import { Award, BookOpenCheck, Ear, LifeBuoy, Sparkles, type LucideIcon } from 'lucide-react'
import { topicById } from '../content/catalogue.ts'
import { L, type Text } from '../content/types.ts'
import { improvements } from './insights.ts'
import type { LearningRecord } from './model.ts'

/** Milestones are worked out from the record, never awarded for show. */
export function milestones(r: LearningRecord): { id: string; label: Text; icon: LucideIcon }[] {
  const done = Object.entries(r.lessons).filter(([, p]) => p.completedAt).map(([id]) => topicById(id)!).filter(Boolean)
  const right = r.attempts.filter((a) => a.correct).length
  const sound = r.usage.filter((u) => u.format === 'sound').length
  return [
    ...done.map((x) => ({ id: `done-${x.id}`, icon: BookOpenCheck, label: L(`Finished: ${x.title.en}`, `पूर्ण केले: ${x.title.mr}`, `पूरा किया: ${x.title.hi}`) })),
    ...(sound ? [{ id: 'sound', icon: Ear, label: L('Heard your first graph', 'पहिला आलेख ऐकला', 'पहला आलेख सुना') }] : []),
    ...improvements(r).map(({ concept: c }) => ({ id: `up-${c.id}`, icon: Sparkles, label: L(`Improved in: ${c.name.en}`, `यात सुधारणा: ${c.name.mr}`, `इसमें सुधार: ${c.name.hi}`) })),
    ...r.rescues.filter((x) => x.outcome === 'resolved').slice(0, 1).map(() => ({ id: 'rescue', icon: LifeBuoy, label: L('Solved a difficulty with Concept Rescue', 'कॉन्सेप्ट रेस्क्यूने अडचण सोडवली', 'कॉन्सेप्ट रेस्क्यू से कठिनाई सुलझाई') })),
    ...(right >= 10 ? [{ id: 'ten', icon: Award, label: L('10 right answers', '10 बरोबर उत्तरे', '10 सही उत्तर') }] : []),
  ]
}
