import { Ear, Hand, Headphones, BookOpen, Volume2, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { TeacherPanel } from '../components/TeacherPanel.tsx'
import { StudentFeedback } from '../components/StudentFeedback.tsx'
import { Button } from '../components/ui/Button.tsx'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Bar, Panel, StatusBadge } from '../components/ui/bits.tsx'
import { chaptersIn, conceptById, topicById, topicsIn, useCatalogue } from '../content/catalogue.ts'
import { L, type Text } from '../content/types.ts'
import { C, formatDate, useT } from '../i18n/index.ts'
import { averageOf, formatUse, gaps, improvements, overall, recommend, strengths, subjectPercent, type Insight } from '../learning/insights.ts'
import { milestones } from '../learning/milestones.ts'
import { usePending, useRecord } from '../learning/record.ts'
import { progressSummary } from '../learning/summary.ts'
import { useQuestions } from '../services/questions.ts'
import { FORMATS, statusOf, type Format, type Status } from '../shared.ts'
import { usePage } from '../voice/guide.ts'

const formats: Record<Format, [Text, LucideIcon]> = { touch: [L('Touch', 'स्पर्श', 'स्पर्श'), Hand], sound: [L('Sound graphs', 'आवाजातील आलेख', 'ध्वनि आलेख'), Ear], audio: [L('Spoken explanations', 'बोलून स्पष्टीकरण', 'बोलकर समझाना'), Headphones], story: [L('Examples and stories', 'उदाहरणे आणि गोष्टी', 'उदाहरण और कहानियाँ'), BookOpen] }
const S = {
  intro: L('See how your learning is going, what is strong, and what to do next. Press Hear my summary for a short version.', 'तुमचे शिकणे कसे चालले आहे, काय पक्के आहे आणि पुढे काय करायचे ते पाहा. थोडक्यात ऐकण्यासाठी माझा सारांश ऐका दाबा.', 'देखो कि तुम्हारी पढ़ाई कैसी चल रही है, क्या पक्का है और आगे क्या करना है। संक्षेप में सुनने के लिए मेरा सारांश सुनो दबाओ।'),
  hear: L('Hear my summary', 'माझा सारांश ऐका', 'मेरा सारांश सुनो'), progress: L('Progress', 'प्रगती', 'प्रगति'), overall: L('Overall', 'एकूण', 'कुल'), topics: L('Topics', 'विषय', 'विषय'),
  strong: L('What you do well', 'तुम्ही चांगले करता ते', 'जो तुम अच्छा करते हो'), noStrong: L('Not enough answers yet. Answer at least 2 questions on an idea.', 'अजून पुरेशी उत्तरे नाहीत. एका कल्पनेवर किमान 2 प्रश्नांची उत्तरे द्या.', 'अभी पर्याप्त उत्तर नहीं हैं। किसी एक बात पर कम से कम 2 प्रश्नों के उत्तर दो।'), better: L('Improved', 'सुधारणा', 'सुधार'),
  look: L('Worth another look', 'पुन्हा पाहण्यासारखे', 'फिर से देखने लायक'), noLook: L('No difficulties recorded now.', 'आत्ता कोणतीही अडचण नोंदलेली नाही.', 'अभी कोई कठिनाई दर्ज नहीं है।'), score: L('{r} of {n} right', '{n} पैकी {r} बरोबर', '{n} में से {r} सही'), growing: L('Everyone needs a second look at some ideas. These change as you practise.', 'काही कल्पना सर्वांनाच पुन्हा पाहाव्या लागतात. सरावाने हे बदलते.', 'कुछ बातें सबको दोबारा देखनी पड़ती हैं। अभ्यास से यह बदलता है।'),
  how: L('How you have been learning', 'तुम्ही कसे शिकत आहात', 'तुम कैसे सीख रहे हो'), times: L('{n} times', '{n} वेळा', '{n} बार'), most: L('Lately you have used “{x}” the most. This can change, and you can always choose any way.', 'अलीकडे तुम्ही “{x}” सर्वांत जास्त वापरले. हे बदलू शकते, आणि तुम्ही कोणतीही पद्धत निवडू शकता.', 'हाल में तुमने “{x}” सबसे ज़्यादा इस्तेमाल किया। यह बदल सकता है, और तुम कोई भी तरीका चुन सकते हो।'), few: L('There is not enough information yet to see a pattern.', 'नमुना दिसण्यासाठी अजून पुरेशी माहिती नाही.', 'पैटर्न दिखने के लिए अभी पर्याप्त जानकारी नहीं है।'),
  next: L('What to do next, and why', 'पुढे काय करायचे, आणि का', 'आगे क्या करना है, और क्यों'), history: L('History', 'इतिहास', 'इतिहास'), noHistory: L('Your activity will appear here.', 'तुमच्या कृती इथे दिसतील.', 'तुम्हारी गतिविधियाँ यहाँ दिखेंगी।'),
  right: L('Right answer: {x}', 'बरोबर उत्तर: {x}', 'सही उत्तर: {x}'), wrong: L('Practised: {x}', 'सराव: {x}', 'अभ्यास: {x}'), rescued: L('Concept Rescue: {x}', 'कॉन्सेप्ट रेस्क्यू: {x}', 'कॉन्सेप्ट रेस्क्यू: {x}'), finished: L('Finished: {x}', 'पूर्ण केले: {x}', 'पूरा किया: {x}'),
  gone: L('an earlier lesson', 'आधीचा एक धडा', 'पहले का एक पाठ'),
  marks: L('Milestones', 'टप्पे', 'उपलब्धियाँ'), noMarks: L('None yet.', 'अजून नाही.', 'अभी नहीं।'),
  teacher: L('Your teacher', 'तुमचे शिक्षक', 'तुम्हारे शिक्षक'), shared: L('Your teacher can see your progress, the ideas that need support, and your questions.', 'तुमची प्रगती, मदत हवी असलेल्या कल्पना आणि तुमचे प्रश्न शिक्षकांना दिसतात.', 'तुम्हारी प्रगति, मदद वाली बातें और तुम्हारे प्रश्न शिक्षक देख सकते हैं।'), waiting: L('{n} things are waiting on this device to be sent.', '{n} नोंदी पाठवायच्या बाकी आहेत.', '{n} रिकॉर्ड भेजने बाकी हैं।'),
  a: [L('Hear your summary.', 'तुमचा सारांश ऐका.', 'अपना सारांश सुनो।'), L('Open a suggestion.', 'एखादी सूचना उघडा.', 'कोई सुझाव खोलो।'), L('Tell us how learning feels.', 'शिकताना कसे वाटते ते सांगा.', 'बताओ कि सीखना कैसा लग रहा है।')],
}
export function TwinPage() {
  const t = useT()
  const r = useRecord()
  const pending = usePending()
  const { subjects, topics } = useCatalogue()
  const unread = useQuestions().some((q) => q.unread)
  const [first] = useState(unread)
  const hear = () => say('explain', progressSummary(r, t))
  usePage({ view: 'twin', title: t(C.twin), intro: `${first ? `${t(C.replied)} ` : ''}${t(S.intro)}`, actions: S.a.map((a) => t(a)), commands: { start: hear, whole: hear } })
  const [strong, weak, up, use] = [strengths(r), gaps(r), improvements(r), formatUse(r)]
  const row = ({ concept, right, total }: Insight) => <li key={concept.id} className="flex flex-wrap justify-between gap-2 py-2.5"><span className="font-medium">{t(concept.name)}</span><span className="text-muted">{t(S.score, { r: right, n: total })}</span></li>
  // Something may have been renamed or withdrawn since. The lesson's name is then used, if it is still there.
  const nameOf = (concept: string | null, lesson: string) => { const x = conceptById(concept)?.name ?? topicById(lesson)?.title; return x ? t(x) : t(S.gone) }
  const history = [
    ...r.attempts.map((a) => ({ at: a.at, text: t(a.correct ? S.right : S.wrong, { x: nameOf(a.conceptId, a.lessonId) }) })),
    ...r.rescues.map((x) => ({ at: x.startedAt, text: t(S.rescued, { x: nameOf(x.ideaId, x.lessonId) }) })),
    ...Object.entries(r.lessons).filter(([, p]) => p.completedAt).map(([id, p]) => ({ at: p.completedAt!, text: t(S.finished, { x: nameOf(null, id) }) })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
  const marks = milestones(r)
  return (
    <>
      <PageHeader view="twin" title={t(C.twin)} intro={t(S.intro)}><Button variant="primary" onClick={hear}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button></PageHeader>
      {first && <div className="mb-6"><TeacherPanel /></div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t(S.progress)}><ul className="space-y-4"><li><p className="mb-1 font-semibold">{t(S.overall)}</p><Bar value={overall(r)} label={t(S.overall)} /></li>{subjects.map((s) => <li key={s.id}><p className="mb-1 font-medium">{t(s.title)}</p><Bar value={subjectPercent(r, s.id)} label={t(s.title)} /><ul className="mt-3 space-y-2 border-l-2 border-line pl-4">{chaptersIn(s.id).map((c) => <li key={c.id}><p className="text-sm text-muted">{t(c.title)}</p><Bar value={averageOf(r, topicsIn(c.id).map((x) => x.id))} label={t(c.title)} /></li>)}</ul></li>)}</ul></Panel>
        <Panel title={t(S.topics)}>{(['ongoing', 'completed', 'new'] as Status[]).map((s) => { const list = topics.filter((x) => statusOf(r.lessons[x.id]) === s); return list.length > 0 && <div key={s} className="mb-5"><StatusBadge status={s} /><ul className="mt-2 space-y-1">{list.map((x) => <li key={x.id}><Link to={`/lesson/${x.id}`} className="inline-flex min-h-10 items-center text-link underline underline-offset-4">{t(x.title)}</Link></li>)}</ul></div> })}</Panel>
        <Panel title={t(S.strong)}>{strong.length ? <ul className="divide-y divide-line">{strong.map(row)}</ul> : <p>{t(S.noStrong)}</p>}{up.length > 0 && <p className="mt-3"><strong className="font-medium">{t(S.better)}:</strong> {up.map((x) => t(x.concept.name)).join(', ')}</p>}</Panel>
        <Panel title={t(S.look)}>{weak.length ? <><p className="mb-2 text-muted">{t(S.growing)}</p><ul className="divide-y divide-line">{weak.map(row)}</ul></> : <p>{t(S.noLook)}</p>}</Panel>
      </div>
      <section aria-labelledby="next" className="mt-10"><h2 id="next" className="mb-4 text-2xl">{t(S.next)}</h2><ul className="grid gap-4 md:grid-cols-2">{recommend(r).map((x) => <li key={x.id}><LinkCard to={x.to} title={`${x.kind === 'rescue' ? `${t(C.rescue)}: ` : ''}${t(x.title)}`}><span className="text-muted">{t(x.reason)}</span></LinkCard></li>)}</ul></section>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Panel title={t(S.how)}><ul className="space-y-3">{FORMATS.map((f) => { const [name, Icon] = formats[f]; return <li key={f} className="flex items-center gap-3"><Icon aria-hidden className="size-6 text-link" /><span className="flex-1">{t(name)}</span><span className="text-muted">{t(S.times, { n: use.counts[f] })}</span></li> })}</ul><p className="mt-4">{use.most ? t(S.most, { x: t(formats[use.most][0]) }) : t(S.few)}</p></Panel>
        <Panel title={t(S.marks)}>{marks.length ? <ul className="space-y-3">{marks.map(({ id, label, icon: Icon }) => <li key={id} className="flex items-center gap-3"><Icon aria-hidden className="size-6 text-link" />{t(label)}</li>)}</ul> : <p>{t(S.noMarks)}</p>}</Panel>
        <Panel title={t(S.history)}>{history.length ? <ul className="divide-y divide-line">{history.map((h) => <li key={h.at + h.text} className="flex flex-wrap justify-between gap-x-4 py-2.5"><span className="min-w-0">{h.text}</span><span className="shrink-0 text-muted">{formatDate(h.at)}</span></li>)}</ul> : <p>{t(S.noHistory)}</p>}</Panel>
        <Panel title={t(S.teacher)}><p>{t(S.shared)}{pending > 0 && ` ${t(S.waiting, { n: pending })}`}</p></Panel>
      </div>
      {!first && <div className="mt-6"><TeacherPanel /></div>}
      <div className="mt-6"><StudentFeedback lessonId={null} diagram /></div>
    </>
  )
}
