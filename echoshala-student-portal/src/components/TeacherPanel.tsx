import { MessageCircle, Volume2 } from 'lucide-react'
import { say } from '../audio/index.ts'
import { L } from '../content/types.ts'
import { formatDate, useT } from '../i18n/index.ts'
import { markSeen, useQuestions } from '../services/questions.ts'
import type { AskedQuestion } from '../shared.ts'
import { Button } from './ui/Button.tsx'
import { Panel } from './ui/bits.tsx'

const S = {
  title: L('Your questions and your teacher', 'तुमचे प्रश्न आणि तुमचे शिक्षक', 'तुम्हारे प्रश्न और तुम्हारे शिक्षक'), none: L('You have not asked anything yet. Every lesson has a place to ask.', 'तुम्ही अजून काही विचारलेले नाही. प्रत्येक धड्यात प्रश्न विचारण्याची जागा आहे.', 'तुमने अभी कुछ नहीं पूछा है। हर पाठ में प्रश्न पूछने की जगह है।'),
  fresh: L('New reply', 'नवीन उत्तर', 'नया उत्तर'), waiting: L('Waiting for your teacher', 'शिक्षकांच्या उत्तराची वाट पाहत आहे', 'शिक्षक के उत्तर का इंतज़ार'), done: L('Answered', 'उत्तर मिळाले', 'उत्तर मिला'), closed: L('Closed', 'पूर्ण', 'बंद'),
  said: L('{who} replied: {x}', '{who} यांचे उत्तर: {x}', '{who} का उत्तर: {x}'), lesson: L('From your approved lesson: {x}', 'तुमच्या मंजूर धड्यातून: {x}', 'तुम्हारे मंज़ूर पाठ से: {x}'), declined: L('It was not about the lesson, so it was not answered.', 'तो धड्याबद्दल नव्हता, म्हणून उत्तर दिले नाही.', 'वह पाठ के बारे में नहीं था, इसलिए उत्तर नहीं दिया गया।'), wait: L('There is no reply yet.', 'अजून उत्तर आलेले नाही.', 'अभी उत्तर नहीं आया है।'),
  hear: L('Hear it', 'ऐका', 'सुनो'),
}
/** What the student asked, and what came back. Opening a question marks its reply as read. */
export function TeacherPanel() {
  const t = useT()
  const list = useQuestions()
  const state = (q: AskedQuestion) => (q.unread ? S.fresh : q.replies.length || q.route === 'approved' ? S.done : q.status === 'Resolved' ? S.closed : S.waiting)
  const lines = (q: AskedQuestion) => [
    ...(q.answer.length ? [t(S.lesson, { x: q.answer.map((a) => t(a)).join(' ') })] : []), ...q.replies.map((r) => t(S.said, { who: r.by, x: r.text })),
    ...(q.answer.length || q.replies.length ? [] : [t(q.route === 'declined' ? S.declined : S.wait)]),
  ]
  return (
    <Panel title={t(S.title)}>
      {!list.length ? <p>{t(S.none)}</p> : (
        <ul className="divide-y divide-line">
          {list.map((q) => (
            <li key={q.id}>
              <details onToggle={(e) => { if (e.currentTarget.open && q.unread) void markSeen(q.id).catch(() => { /* Offline: it stays marked as new until the next time. */ }) }}>
                <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 py-3">
                  <MessageCircle aria-hidden className={`size-5 shrink-0 ${q.unread ? 'text-good' : 'text-link'}`} /><span className="min-w-0 flex-1 basis-48 font-medium">{q.question}</span>
                  <span className={`rounded-full px-3 py-0.5 text-sm font-medium ${q.unread ? 'bg-good-soft text-good' : 'bg-canvas text-ink'}`}>{t(state(q))}</span><span className="text-sm text-muted">{formatDate(q.askedAt)}</span>
                </summary>
                <div className="space-y-3 pb-4">{lines(q).map((x) => <p key={x} className="rounded-xl bg-sky p-4">{x}</p>)}<Button onClick={() => say('explain', lines(q).join(' '))}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button></div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
