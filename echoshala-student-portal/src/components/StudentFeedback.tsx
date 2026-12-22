import { say } from '../audio/index.ts'
import { L, type Text } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { FEEDBACK, type FeedbackKind } from '../learning/model.ts'
import { learn } from '../learning/record.ts'
import { Button } from './ui/Button.tsx'
import { Panel } from './ui/bits.tsx'

const names: Record<FeedbackKind, Text> = {
  understood: L('I understood this', 'मला हे समजले', 'मुझे यह समझ आया'), again: L('I need another explanation', 'मला अजून समजावून हवे', 'मुझे और समझना है'), helpful: L('This explanation was helpful', 'हे स्पष्टीकरण उपयोगी होते', 'यह समझाना काम आया'),
  'diagram-hard': L('I found the diagram difficult', 'आकृती अवघड वाटली', 'चित्र कठिन लगा'), practise: L('I want to practise more', 'मला अजून सराव हवा', 'मुझे और अभ्यास करना है'),
}
const S = {
  title: L('Tell us how it went', 'कसे वाटले ते सांगा', 'बताओ कैसा रहा'), saved: L('Thank you. Saved on this device: {x}.', 'धन्यवाद. या उपकरणावर जतन केले: {x}.', 'धन्यवाद। इस उपकरण पर सहेजा: {x}।'),
}
export function StudentFeedback({ lessonId, diagram }: { lessonId: string | null; diagram: boolean }) {
  const t = useT()
  return <Panel title={t(S.title)}><ul className="flex flex-wrap gap-3">{FEEDBACK.filter((k) => diagram || k !== 'diagram-hard').map((k) => <li key={k}><Button onClick={() => { learn.feedback({ lessonId, kind: k }); say('feedback', t(S.saved, { x: t(names[k]) })) }}>{t(names[k])}</Button></li>)}</ul></Panel>
}
