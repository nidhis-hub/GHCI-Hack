import { CircleCheck, CircleX, LifeBuoy, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { L, type Concept, type Question } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { missingFor, tested } from '../learning/insights.ts'
import { getRecord, learn } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { matchOption, rescueReason, type AnswerContext } from '../shared.ts'
import { useSettings } from '../state/settings.ts'
import { useGuideLayer } from '../voice/guide.ts'
import { Button } from './ui/Button.tsx'
import { Words } from './ui/bits.tsx'
import { buttonStyles } from './ui/buttonStyles.ts'

const S = {
  count: L('Question {n} of {all}', 'प्रश्न {n}, एकूण {all}', 'प्रश्न {n}, कुल {all}'), option: L('Option {n}', 'पर्याय {n}', 'विकल्प {n}'),
  hear: L('Hear the question', 'प्रश्न ऐका', 'प्रश्न सुनो'), next: L('Next question', 'पुढचा प्रश्न', 'अगला प्रश्न'), finish: L('Finish', 'पूर्ण करा', 'पूरा करो'),
  right: L('Correct.', 'बरोबर.', 'सही।'), wrong: L('Not quite.', 'अजून बरोबर नाही.', 'अभी सही नहीं।'),
  retry: L('Think again and choose another option.', 'पुन्हा विचार करा आणि दुसरा पर्याय निवडा.', 'फिर सोचो और दूसरा विकल्प चुनो।'),
  retryKnown: L('Now choose the right option.', 'आता योग्य पर्याय निवडा.', 'अब सही विकल्प चुनो।'),
  a1: L('Choose an answer: press a button, press its number, or say its number or the answer. There is no time limit.', 'उत्तर निवडा: बटण दाबा, आकडा दाबा, किंवा आकडा किंवा उत्तर बोला. वेळेची मर्यादा नाही.', 'उत्तर चुनो: बटन दबाओ, संख्या दबाओ, या संख्या या उत्तर बोलो। समय की सीमा नहीं है।'),
  unsure: L('I am not sure which answer you mean. Say its number again, or press a button.', 'तुम्हाला कोणते उत्तर म्हणायचे आहे ते नीट कळले नाही. त्याचा आकडा पुन्हा बोला किंवा बटण दाबा.', 'तुम कौन सा उत्तर कहना चाहते हो, यह साफ़ नहीं हुआ। उसकी संख्या फिर बोलो या बटन दबाओ।'),
  a2: L('Hear the question again.', 'प्रश्न पुन्हा ऐका.', 'प्रश्न फिर सुनो।'),
  rests: L('This question rests on an earlier idea: {x}. Concept Rescue can explain it, and then bring you back to this question.', 'हा प्रश्न आधीच्या कल्पनेवर अवलंबून आहे: {x}. कॉन्सेप्ट रेस्क्यू ती समजावेल आणि मग तुम्हाला याच प्रश्नावर परत आणेल.', 'यह प्रश्न पहले की एक बात पर टिका है: {x}। कॉन्सेप्ट रेस्क्यू उसे समझाएगा और फिर तुम्हें इसी प्रश्न पर वापस लाएगा।'),
  rescue: L('Get help with: {x}', 'यासाठी मदत घ्या: {x}', 'इसमें मदद लो: {x}'),
}

interface Props {
  questions: Question[]
  context: AnswerContext | 'activity'
  index: number
  onIndex: (index: number) => void
  onPassed?: (question: Question) => void
  onAnswer?: (question: Question, correct: boolean, choice: number) => void
  onFinish: () => void
  /** One try each, with no help: used to find out what is known. */
  oneTry?: boolean
  /** Extra address parts that lead back here from Concept Rescue. */
  returnTo?: (question: Question) => string
  /** Another way to answer, shown above the options, such as a picture to touch. */
  picture?: ComponentType<{ question: Question; onChoose: (option: number) => void }>
}

/** One question at a time. Every result is shown, and either spoken or read by the screen reader. */
export function Quiz(props: Props) {
  const q = props.questions[props.index]
  return q ? <Ask key={q.id} {...props} q={q} /> : null
}

function Ask({ q, questions, context, index, onIndex, onPassed, onAnswer, onFinish, oneTry, returnTo, picture: Picture }: Props & { q: Question }) {
  const t = useT()
  const { mode } = useSettings()
  const [picked, setPicked] = useState<number | null>(null)
  const [misses, setMisses] = useState(0)
  const [help, setHelp] = useState<Concept[]>([])
  const box = useRef<HTMLDivElement>(null)
  const right = picked === q.answer
  const done = right || (oneTry && picked !== null)
  const explained = misses >= 2
  const spokenQuestion = `${t(S.count, { n: index + 1, all: questions.length })}. ${t(q.question)} ${q.options.map((o, i) => `${t(S.option, { n: i + 1 })}: ${t(o)}.`).join(' ')}`
  const hear = () => say('explain', spokenQuestion)
  // The page has already introduced the first question's screen. Later ones introduce themselves.
  const arrived = useRef(index)
  useEffect(() => { if (mode !== 'reader' && arrived.current > 0) say('feedback', spokenQuestion) }, [mode, spokenQuestion])

  const why = (i: number) => (q.why ? `${t(q.why[i])} ` : '')
  const result = picked === null ? '' : right ? `${t(S.right)} ${t(q.explain)}` : oneTry ? `${t(S.wrong)} ${t(q.explain)}` : `${t(S.wrong)} ${why(picked)}${explained ? `${t(q.explain)} ${t(S.retryKnown)}` : t(S.retry)}`
  const helpText = help.length ? t(S.rests, { x: help.map((c) => t(c.name)).join(', ') }) : ''

  function choose(i: number, via: 'button' | 'voice' = 'button') {
    if (done || i >= q.options.length) return
    const correct = i === q.answer
    // Once the answer has been explained, choosing it no longer shows what the student knows.
    if (!explained) { if (context !== 'activity') learn.answer(q, i, context, via); onAnswer?.(q, correct, i) }
    if (correct) onPassed?.(q)
    vibrate(correct ? 'double' : 'long')
    const missed = correct ? misses : misses + 1
    const rescue = correct || oneTry || !returnTo || !rescueReason(tested(getRecord(), q.conceptId)) ? [] : missingFor(q.conceptId, getRecord())
    setPicked(i)
    setMisses(missed)
    setHelp(rescue)
    if (mode !== 'reader') {
      const text = correct ? `${t(S.right)} ${t(q.explain)}` : oneTry ? `${t(S.wrong)} ${t(q.explain)}` : `${t(S.wrong)} ${why(i)}${missed >= 2 ? `${t(q.explain)} ${t(S.retryKnown)}` : t(S.retry)}`
      say('feedback', rescue.length ? `${text} ${t(S.rests, { x: rescue.map((c) => t(c.name)).join(', ') })}` : text)
    }
    // Focus goes to the result, so a screen reader reads it and the next button follows.
    requestAnimationFrame(() => box.current?.focus())
  }
  const advance = () => (index + 1 < questions.length ? onIndex(index + 1) : onFinish())
  useGuideLayer({ actions: [t(S.a1), t(S.a2)], commands: { repeat: hear, ...(done ? { next: advance } : {}) }, unsure: done ? undefined : t(S.unsure),
    hear: (sentence) => { const i = done ? null : matchOption(sentence, q.options.map((o) => t(o))); if (i !== null) choose(i, 'voice'); return i !== null } })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (/^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as Element).closest('input:not([type=radio], [type=checkbox]), textarea, dialog')) choose(Number(e.key) - 1) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <div className="panel p-5 sm:p-7">
      <p className="font-medium text-muted">{t(S.count, { n: index + 1, all: questions.length })}</p>
      <h3 className="mt-1 mb-4 text-xl sm:text-2xl"><Words>{t(q.question)}</Words></h3>
      <Button onClick={hear} className="mb-5"><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button>
      {Picture && <Picture question={q} onChoose={(i) => choose(i)} />}
      <ol className="space-y-3">
        {q.options.map((o, i) => {
          const mark = picked === i ? (i === q.answer ? 'border-good bg-good-soft' : 'border-bad bg-bad-soft') : 'border-control not-aria-disabled:hover:bg-sky'
          return (
            <li key={i}>
              <button type="button" aria-disabled={done || undefined} onClick={() => choose(i)} className={`flex min-h-14 w-full items-center gap-4 rounded-xl border-2 px-4 py-3 text-left ${mark}`}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-sky font-semibold text-heading">{i + 1}</span>
                <span className="sr-only">{t(S.option, { n: i + 1 })}: </span><span className="flex-1"><Words>{t(o)}</Words></span>
                {picked === i && (i === q.answer ? <CircleCheck aria-hidden className="size-6 text-good" /> : <CircleX aria-hidden className="size-6 text-bad" />)}
              </button>
            </li>
          )
        })}
      </ol>
      {picked !== null && (
        <div ref={box} tabIndex={-1} className={`mt-5 rounded-xl p-4 ${right ? 'bg-good-soft' : 'bg-warn-soft'}`}>
          <p>{result}</p>
          {helpText && <p className="mt-2">{helpText}</p>}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {done && <Button variant="primary" onClick={advance}>{t(index + 1 < questions.length ? S.next : S.finish)}</Button>}
        {!done && help.map((c) => <Link key={c.id} to={`/rescue/${c.id}?for=${q.conceptId}${returnTo!(q)}`} className={buttonStyles.primary}><LifeBuoy aria-hidden className="size-5" />{t(S.rescue, { x: t(c.name) })}</Link>)}
      </div>
    </div>
  )
}
