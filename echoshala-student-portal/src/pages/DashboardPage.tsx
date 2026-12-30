import { Calculator, FlaskConical, Volume2 } from 'lucide-react'
import { say } from '../audio/index.ts'
import { AccessDemo } from '../components/AccessDemo.tsx'
import { Button } from '../components/ui/Button.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Bar, Panel } from '../components/ui/bits.tsx'
import { topicsOfSubject, useCatalogue } from '../content/catalogue.ts'
import { L } from '../content/types.ts'
import { C, useT } from '../i18n/index.ts'
import { lastLesson, overall, subjectPercent } from '../learning/insights.ts'
import { useRecord } from '../learning/record.ts'
import { progressSummary } from '../learning/summary.ts'
import { useQuestions } from '../services/questions.ts'
import { percent, statusOf } from '../shared.ts'
import { useStore } from '../state/createStore.ts'
import { sessionStore } from '../state/settings.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  hello: L('Hello, {name}', 'नमस्कार, {name}', 'नमस्ते, {name}'),
  introLast: L('You have finished {n} percent. Your last lesson is {x}. Hear your progress, continue learning, or choose a subject.', 'तुमचे {n} टक्के पूर्ण झाले आहे. शेवटचा धडा: {x}. प्रगती ऐका, पुढे शिका किंवा विषय निवडा.', 'तुम्हारा {n} प्रतिशत पूरा हुआ है। पिछला पाठ: {x}। अपनी प्रगति सुनो, आगे सीखो या विषय चुनो।'),
  introNew: L('You have finished {n} percent. Hear your progress, or choose a subject.', 'तुमचे {n} टक्के पूर्ण झाले आहे. प्रगती ऐका किंवा विषय निवडा.', 'तुम्हारा {n} प्रतिशत पूरा हुआ है। अपनी प्रगति सुनो या विषय चुनो।'),
  /** Follows "Your teacher replied to a question." */
  reply: L('The reply is in My Learning Twin.', 'उत्तर माझा लर्निंग ट्विन मध्ये आहे.', 'उत्तर मेरा लर्निंग ट्विन में है।'),
  progress: L('Hear my progress', 'माझी प्रगती ऐका', 'मेरी प्रगति सुनो'), read: L('Read my progress aloud', 'माझी प्रगती वाचून दाखवा', 'मेरी प्रगति पढ़कर सुनाओ'),
  cont: L('Continue learning', 'पुढे शिका', 'आगे सीखो'), resume: L('Continue: {x}', 'पुढे सुरू करा: {x}', 'जारी रखो: {x}'), done: L('You have finished {n} percent of this lesson.', 'या धड्याचे {n} टक्के पूर्ण झाले आहेत.', 'इस पाठ का {n} प्रतिशत पूरा हुआ है।'),
  nothing: L('You have no unfinished lesson. Choose a subject to start one.', 'तुमचा कोणताही धडा अपूर्ण नाही. नवीन धडा सुरू करण्यासाठी विषय निवडा.', 'तुम्हारा कोई पाठ अधूरा नहीं है। नया पाठ शुरू करने के लिए विषय चुनो।'),
  subjects: L('Your subjects', 'तुमचे विषय', 'तुम्हारे विषय'), topicsDone: L('{c} of {all} topics complete', '{all} पैकी {c} विषय पूर्ण', '{all} में से {c} विषय पूरे'),
  a: [L('Hear your progress.', 'तुमची प्रगती ऐका.', 'अपनी प्रगति सुनो।'), L('Continue your last lesson.', 'शेवटचा धडा पुढे सुरू करा.', 'पिछला पाठ जारी रखो।'), L('Open a subject.', 'विषय उघडा.', 'विषय खोलो।')],
}
/** Three sections, each with one thing to do. Everything else is one step away in the main sections. */
export function DashboardPage() {
  const t = useT()
  const r = useRecord()
  const { subjects, topics } = useCatalogue()
  const student = useStore(sessionStore)
  const reply = useQuestions().some((q) => q.unread)
  const last = lastLesson(r)
  const n = overall(r)
  const finished = (list: { id: string }[]) => t(S.topicsDone, { c: list.filter((x) => statusOf(r.lessons[x.id]) === 'completed').length, all: list.length })
  const intro = `${reply ? `${t(C.replied)} ${t(S.reply)} ` : ''}${last ? t(S.introLast, { n, x: t(last.title) }) : t(S.introNew, { n })}`
  const title = t(S.hello, { name: student?.name ?? '' })
  usePage({ view: 'home', title: `${t(C.dashboard)}. ${title}`, intro, actions: S.a.filter((_, i) => last || i !== 1).map((a) => t(a)), commands: {} })
  return (
    <>
      <PageHeader view="home" title={title} intro={intro}><AccessDemo /></PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t(S.progress)}>
          <Bar value={n} label={t(S.progress)} />
          <p className="mt-3 mb-5 text-muted">{finished(topics)}</p>
          <Button onClick={() => say('explain', progressSummary(r, t))}><Volume2 aria-hidden className="size-5" />{t(S.read)}</Button>
        </Panel>
        <Panel title={t(S.cont)}>
          {last ? <><p className="mb-5 text-muted">{t(S.done, { n: percent(r.lessons[last.id]) })}</p><FlowButton to={`/lesson/${last.id}`}>{t(S.resume, { x: t(last.title) })}</FlowButton></> : <p>{t(S.nothing)}</p>}
        </Panel>
      </div>
      <section aria-labelledby="subj" className="mt-10"><h2 id="subj" className="mb-4 text-2xl">{t(S.subjects)}</h2>
        <ul className="grid gap-4 md:grid-cols-2">{subjects.map((s) => <li key={s.id} className="md:only:col-span-2"><LinkCard to={`/learn/${s.id}`} title={t(s.title)} icon={s.id === 'science' ? <FlaskConical className="size-6" /> : <Calculator className="size-6" />}><span className="text-muted">{finished(topicsOfSubject(s.id))}. {t(C.percent, { n: subjectPercent(r, s.id) })}</span></LinkCard></li>)}</ul>
      </section>
    </>
  )
}
