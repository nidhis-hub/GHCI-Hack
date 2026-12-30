import { Hand } from 'lucide-react'
import { useState } from 'react'
import { Quiz } from '../../components/Quiz.tsx'
import { Button } from '../../components/ui/Button.tsx'
import type { LessonRef, Question } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { vibrate } from '../../services/haptics.ts'
import { partById } from '../../shared.ts'
import { useSettings } from '../../state/settings.ts'
import { onPhone } from '../../voice/navigate.ts'
import { HeartPad } from './HeartPad.tsx'
import type { Stage } from './logic.ts'
import { heartQuestions, partsAsked, stageOf } from './questions.ts'
import { instruct, pass, tell, useEscape } from './tell.ts'
import { W } from './words.ts'

/** The picture as a second way to answer: hear the parts under a finger, and tap twice to choose. */
function AnswerPicture({ question, onChoose }: { question: Question; onChoose: (option: number) => void }) {
  const t = useT()
  const always = useSettings().mode === 'voice' && onPhone
  const [finger, setFinger] = useState(false)
  const [id, setId] = useState<string | null>(null)
  const parts = partsAsked(question.id)
  const set = (on: boolean) => { setFinger(on); instruct(t(on ? W.touchAnswer : W.fingerLeft)) }
  useEscape(finger, () => set(false))
  if (!parts) return null
  const stage = stageOf(question.id)
  const nameOf = (x: string) => t(partById(x)!.name)
  return (
    <div className="mb-5 max-w-lg">
      {(finger || always) && <HeartPad on current={id} stage={stage} onReach={(r) => { setId(r.id); pass(r.id ? `${nameOf(r.id)}.` : t(W.outside)) }}
        onDouble={(x) => { const i = parts.indexOf(x); if (i < 0) tell(t(W.notOption, { x: nameOf(x) })); else onChoose(i) }} />}
      {!always && <Button data-direct className="mt-3 w-full" aria-pressed={finger} onClick={() => set(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? W.fingerOff : W.finger)}</Button>}
      {(finger || always) && <p className="mt-2 text-sm text-muted">{t(W.touchAnswer)}</p>}
    </div>
  )
}

export function HeartQuiz({ lesson, stage, onAnswer }: { lesson: LessonRef; /** One layer's questions, or all of them. */ stage: Stage; onAnswer: (part: string, choice: string) => void }) {
  const t = useT()
  const [at, setAt] = useState(0)
  const questions = heartQuestions(lesson).filter((q) => stage === 'extra' || stageOf(q.id) === stage)
  if (at >= questions.length) return <div className="space-y-4"><p>{t(W.quizDone)}</p><Button variant="primary" onClick={() => setAt(0)}>{t(W.quizAgain)}</Button></div>
  return <Quiz questions={questions} context="activity" index={at} onIndex={setAt} picture={AnswerPicture}
    onAnswer={(q, _, choice) => { const parts = partsAsked(q.id); if (parts) onAnswer(parts[q.answer], parts[choice]) }} onFinish={() => { setAt(questions.length); vibrate('done'); tell(t(W.quizDone)) }} />
}
