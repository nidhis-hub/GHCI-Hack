import { Mic, Send, Volume2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { say } from '../audio/index.ts'
import { L } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { messageOf } from '../services/api.ts'
import { useConfig } from '../services/config.ts'
import { newId } from '../services/ids.ts'
import { useOnline } from '../services/online.ts'
import { ask, sendToTeacher, useQuestions } from '../services/questions.ts'
import type { AskedQuestion } from '../shared.ts'
import { dictate } from '../voice/dictation.ts'
import { earFor } from '../voice/recognition.ts'
import { Button } from './ui/Button.tsx'
import { Panel } from './ui/bits.tsx'

const S = {
  title: L('Ask a question', 'प्रश्न विचारा', 'प्रश्न पूछो'), label: L('Your question about this lesson', 'या धड्याबद्दल तुमचा प्रश्न', 'इस पाठ के बारे में तुम्हारा प्रश्न'),
  hint: L('If your teacher’s approved lesson has the answer, you get it at once. Otherwise your question goes to your teacher.', 'शिक्षकांनी मंजूर केलेल्या धड्यात उत्तर असेल तर ते लगेच मिळते. नसेल तर प्रश्न शिक्षकांकडे जातो.', 'शिक्षक के मंज़ूर किए पाठ में उत्तर हो तो वह तुरंत मिलता है। नहीं तो प्रश्न शिक्षक के पास जाता है।'),
  speak: L('Say my question', 'प्रश्न बोलून सांगा', 'प्रश्न बोलकर बताओ'), send: L('Send my question', 'प्रश्न पाठवा', 'प्रश्न भेजो'), sending: L('Sending', 'पाठवत आहे', 'भेज रहे हैं'),
  took: L('I wrote: {x}. Press Send my question if that is right.', 'मी लिहिले: {x}. बरोबर असेल तर प्रश्न पाठवा दाबा.', 'मैंने लिखा: {x}। सही हो तो प्रश्न भेजो दबाओ।'), empty: L('Type or say your question first.', 'आधी प्रश्न लिहा किंवा बोला.', 'पहले प्रश्न लिखो या बोलो।'),
  offline: L('Asking needs the internet.', 'प्रश्न विचारण्यासाठी इंटरनेट लागते.', 'प्रश्न पूछने के लिए इंटरनेट चाहिए।'),
  approved: L('From your approved lesson:', 'तुमच्या मंजूर धड्यातून:', 'तुम्हारे मंज़ूर पाठ से:'),
  declined: L('That question does not seem to be about this lesson, so I cannot answer it here. You can still send it to your teacher.', 'हा प्रश्न या धड्याबद्दल वाटत नाही, म्हणून इथे उत्तर देता येत नाही. तरीही तो शिक्षकांकडे पाठवता येईल.', 'यह प्रश्न इस पाठ के बारे में नहीं लगता, इसलिए यहाँ उत्तर नहीं दे सकते। फिर भी इसे शिक्षक को भेज सकते हो।'),
  teacher: L('Your question went to your teacher. The reply will appear in My Learning Twin.', 'तुमचा प्रश्न शिक्षकांकडे गेला. उत्तर माझा लर्निंग ट्विन मध्ये दिसेल.', 'तुम्हारा प्रश्न शिक्षक के पास गया। उत्तर मेरा लर्निंग ट्विन में दिखेगा।'),
  toTeacher: L('Ask my teacher instead', 'शिक्षकांनाच विचारा', 'शिक्षक से ही पूछो'), hear: L('Hear the answer again', 'उत्तर पुन्हा ऐका', 'उत्तर फिर सुनो'),
}
/** Asks about one lesson. Answers are approved sentences, a teacher's reply, or a polite no. Never an invented one. */
export function AskPanel({ topicId }: { topicId: string }) {
  const t = useT()
  const online = useOnline()
  const canSpeak = earFor(useConfig().hearing && online) !== null
  const field = useId()
  // Kept until it has arrived, so sending again after a lost connection does not ask twice.
  const [draft, setDraft] = useState(() => ({ id: newId(), text: '' }))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [askedId, setAskedId] = useState<string | null>(null)
  const asked = useQuestions().find((q) => q.id === askedId)
  const textOf = (q: AskedQuestion) => (q.route === 'approved' ? `${t(S.approved)} ${q.answer.map((a) => t(a)).join(' ')}` : t(q.route === 'declined' ? S.declined : S.teacher))

  async function run(work: () => Promise<AskedQuestion>) {
    setBusy(true)
    setProblem('')
    try {
      const q = await work()
      setAskedId(q.id)
      setDraft({ id: newId(), text: '' })
      say('feedback', textOf(q))
    } catch (error) {
      setProblem(t(messageOf(error)))
      say('feedback', t(messageOf(error)))
    }
    setBusy(false)
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const text = draft.text.trim()
    if (busy) return
    if (!text) { document.getElementById(field)?.focus(); say('feedback', t(S.empty)); return }
    void run(() => ask(draft.id, topicId, text))
  }
  return (
    <Panel title={t(S.title)}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor={field} className="font-medium">{t(S.label)}</label><p id={`${field}-hint`} className="mb-2 text-sm text-muted">{t(online ? S.hint : S.offline)}</p>
          <textarea id={field} aria-describedby={`${field}-hint`} rows={2} maxLength={500} className="field" value={draft.text} onChange={(e) => setDraft({ id: newId(), text: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-3">
          {canSpeak && <Button onClick={() => dictate((text) => { setDraft({ id: newId(), text: text.slice(0, 500) }); say('feedback', t(S.took, { x: text })) })}><Mic aria-hidden className="size-5" />{t(S.speak)}</Button>}
          <Button type="submit" variant="primary" disabled={busy || !online}><Send aria-hidden className="size-5" />{t(busy ? S.sending : S.send)}</Button>
        </div>
      </form>
      {problem && <p className="mt-4 rounded-xl bg-bad-soft p-4 text-bad">{problem}</p>}
      {asked && (
        <div className="mt-4 rounded-xl bg-sky p-4">
          <p className="font-medium text-heading">{asked.question}</p>
          <p className="mt-2">{textOf(asked)}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={() => say('explain', textOf(asked))}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button>
            {asked.route !== 'teacher' && <Button disabled={busy || !online} onClick={() => void run(() => sendToTeacher(asked.id))}>{t(S.toTeacher)}</Button>}
          </div>
        </div>
      )}
    </Panel>
  )
}
