import { L } from '../content/types.ts'
import { getCatalogue } from '../content/catalogue.ts'
import type { T } from '../i18n/index.ts'
import { gaps, overall, recommend, strengths } from './insights.ts'
import { statusOf, type LearningRecord } from '../shared.ts'

const S = {
  overall: L('You have finished {n} percent of all lessons. {c} of {all} topics are complete.', 'तुम्ही सर्व धड्यांपैकी {n} टक्के पूर्ण केले आहेत. {all} पैकी {c} विषय पूर्ण आहेत.', 'तुमने सभी पाठों का {n} प्रतिशत पूरा किया है। {all} में से {c} विषय पूरे हैं।'),
  strong: L('You are doing well in: {x}.', 'यात तुम्ही चांगले आहात: {x}.', 'इनमें तुम अच्छा कर रहे हो: {x}।'),
  gap: L('Worth another look: {x}.', 'पुन्हा पाहण्यासारखे: {x}.', 'फिर से देखने लायक: {x}।'),
  next: L('Next, I suggest: {x}. {why}', 'पुढची सूचना: {x}. {why}', 'अगला सुझाव: {x}। {why}'),
}
/** The same short summary wherever the student asks for progress. */
export function progressSummary(r: LearningRecord, t: T): string {
  const { topics } = getCatalogue()
  const names = (list: { concept: { name: Parameters<T>[0] } }[]) => list.map((x) => t(x.concept.name)).join(', ')
  const strong = strengths(r), weak = gaps(r), next = recommend(r)[0]
  return [
    t(S.overall, { n: overall(r), c: topics.filter((x) => statusOf(r.lessons[x.id]) === 'completed').length, all: topics.length }),
    strong.length ? t(S.strong, { x: names(strong) }) : '', weak.length ? t(S.gap, { x: names(weak) }) : '',
    next ? t(S.next, { x: t(next.title), why: t(next.reason) }) : '',
  ].filter(Boolean).join(' ')
}
