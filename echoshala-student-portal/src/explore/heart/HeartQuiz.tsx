import { Hand } from 'lucide-react'
import { useState } from 'react'
import { Quiz } from '../../components/Quiz.tsx'
import { Button } from '../../components/ui/Button.tsx'
import type { LessonRef, Question } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { vibrate } from '../../services/haptics.ts'
import { partById } from '../../shared.ts'
import { HeartPad } from './HeartPad.tsx'
import { heartQuestions, partsAsked } from './questions.ts'
import { instruct, pass, tell, useEscape } from './tell.ts'
import { W } from './words.ts'

/** The picture as a second way to answer: hear the parts under a finger, and tap twice to choose. */
function AnswerPicture({ question, onChoose }: { question: Question; onChoose: (option: number) => void }) {
  const t = useT()
  const [finger, setFinger] = useState(false)
  const [id, setId] = useState<string | null>(null)
  const parts = partsAsked(question.id)
  const set = (on: boolean) => { setFinger(on); instruct(t(on ? W.touchAnswer : W.fingerLeft)) }
  useEscape(finger, () => set(false))
  if (!parts) return null
  const nameOf = (x: string) => t(partById(x)!.name)
  return (
    <div className="mb-5 max-w-lg">
      {finger && <HeartPad on current={id} onReach={(r) => { setId(r.id); pass(r.id ? `${nameOf(r.id)}.` : t(W.outside)) }}
        onDouble={(x) => { const i = parts.indexOf(x); if (i < 0) tell(t(W.notOption, { x: nameOf(x) })); else onChoose(i) }} />}
      <Button data-direct className="mt-3 w-full" aria-pressed={finger} onClick={() => set(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? W.fingerOff : W.finger)}</Button>
      {finger && <p className="mt-2 text-sm text-muted">{t(W.touchAnswer)}</p>}
    </div>
  )
}

export function HeartQuiz({ lesson, onAnswer }: { lesson: LessonRef; onAnswer: (part: string, choice: string) => void }) {
  const t = useT()
  const [at, setAt] = useState(0)
  const questions = heartQuestions(lesson)
  if (at >= questions.length) return <div className="space-y-4"><p>{t(W.quizDone)}</p><Button variant="primary" onClick={() => setAt(0)}>{t(W.quizAgain)}</Button></div>
  return <Quiz questions={questions} context="activity" index={at} onIndex={setAt} picture={AnswerPicture}
    onAnswer={(q, _, choice) => { const parts = partsAsked(q.id); if (parts) onAnswer(parts[q.answer], parts[choice]) }} onFinish={() => { setAt(questions.length); vibrate('done'); tell(t(W.quizDone)) }} />
}
