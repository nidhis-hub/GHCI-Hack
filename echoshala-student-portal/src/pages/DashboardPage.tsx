import { Calculator, Download, FlaskConical, LifeBuoy, MessageCircle, Volume2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { sections } from '../components/layout/sections.ts'
import { AvatarStack } from '../components/ui/AvatarStack.tsx'
import { Button } from '../components/ui/Button.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Bar, Panel, StatusBadge } from '../components/ui/bits.tsx'
import { chaptersIn, topicById, topicsIn, topicsOfSubject, useCatalogue } from '../content/catalogue.ts'
import { L } from '../content/types.ts'
import { C, formatDate, useT } from '../i18n/index.ts'
import { averageOf, lastLesson, overall, recommend, subjectPercent } from '../learning/insights.ts'
import { milestones } from '../learning/milestones.ts'
import { useRecord } from '../learning/record.ts'
import { progressSummary } from '../learning/summary.ts'
import { useDownloads } from '../services/downloads.ts'
import { useOnline } from '../services/online.ts'
import { useQuestions } from '../services/questions.ts'
import { percent, statusOf } from '../shared.ts'
import { useStore } from '../state/createStore.ts'
import { sessionStore } from '../state/settings.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  hello: L('Hello, {name}', 'नमस्कार, {name}', 'नमस्ते, {name}'),
  introLast: L('You have finished {n} percent. Your last lesson is {x}. Press Continue learning, or explore the sections below.', 'तुमचे {n} टक्के पूर्ण झाले आहे. शेवटचा धडा: {x}. पुढे शिका दाबा किंवा खालील विभाग पाहा.', 'तुम्हारा {n} प्रतिशत पूरा हुआ है। पिछला पाठ: {x}। आगे सीखो दबाओ या नीचे के भाग देखो।'),
  introNew: L('This is your starting point. Press Start learning to choose a subject.', 'इथून सुरुवात करा. विषय निवडण्यासाठी शिकायला सुरू करा दाबा.', 'यहाँ से शुरू करो। विषय चुनने के लिए सीखना शुरू करो दबाओ।'),
  cont: L('Continue learning', 'पुढे शिका', 'आगे सीखो'), start: L('Start learning', 'शिकायला सुरू करा', 'सीखना शुरू करो'), read: L('Hear my progress', 'माझी प्रगती ऐका', 'मेरी प्रगति सुनो'),
  about: L('Class {g}. Student ID {id}.', 'इयत्ता {g}. विद्यार्थी क्रमांक {id}.', 'कक्षा {g}। विद्यार्थी क्रमांक {id}।'), aboutId: L('Student ID {id}.', 'विद्यार्थी क्रमांक {id}.', 'विद्यार्थी क्रमांक {id}।'), overall: L('Overall progress', 'एकूण प्रगती', 'कुल प्रगति'),
  subjects: L('Your subjects', 'तुमचे विषय', 'तुम्हारे विषय'), topicsDone: L('{c} of {all} topics complete', '{all} पैकी {c} विषय पूर्ण', '{all} में से {c} विषय पूरे'), chapters: L('Chapter progress', 'धड्यांची प्रगती', 'अध्यायों की प्रगति'),
  suggested: L('Suggested for you', 'तुमच्यासाठी सूचना', 'तुम्हारे लिए सुझाव'), recent: L('Recent lessons', 'अलीकडचे धडे', 'हाल के पाठ'), noRecent: L('Lessons you open will appear here.', 'तुम्ही उघडलेले धडे इथे दिसतील.', 'जो पाठ खोलोगे, वे यहाँ दिखेंगे।'),
  milestones: L('Your milestones', 'तुमचे टप्पे', 'तुम्हारी उपलब्धियाँ'), noMilestones: L('Finish a lesson to reach your first milestone.', 'पहिला टप्पा गाठण्यासाठी एक धडा पूर्ण करा.', 'पहली उपलब्धि के लिए एक पाठ पूरा करो।'),
  offline: L('Offline', 'ऑफलाइन', 'ऑफ़लाइन'), saved: L('{n} lessons are saved on this device.', 'या उपकरणावर {n} धडे जतन आहेत.', 'इस उपकरण पर {n} पाठ सहेजे हैं।'), noNet: L('There is no internet now. Saved lessons still open.', 'आत्ता इंटरनेट नाही. जतन केलेले धडे उघडतात.', 'अभी इंटरनेट नहीं है। सहेजे हुए पाठ खुलेंगे।'),
  all: L('All sections', 'सर्व विभाग', 'सभी भाग'),
  a: [L('Continue your last lesson.', 'शेवटचा धडा पुढे सुरू करा.', 'पिछला पाठ जारी रखो।'), L('Open a subject: Science or Mathematics.', 'विषय उघडा: विज्ञान किंवा गणित.', 'विषय खोलो: विज्ञान या गणित।'), L('Hear your progress.', 'तुमची प्रगती ऐका.', 'अपनी प्रगति सुनो।'), L('Open Concept Rescue, My Learning Twin, Offline Lessons, or Profile and Settings.', 'कॉन्सेप्ट रेस्क्यू, माझा लर्निंग ट्विन, ऑफलाइन धडे किंवा प्रोफाइल आणि सेटिंग्ज उघडा.', 'कॉन्सेप्ट रेस्क्यू, मेरा लर्निंग ट्विन, ऑफ़लाइन पाठ या प्रोफ़ाइल और सेटिंग्स खोलो।')],
}
export function DashboardPage() {
  const t = useT()
  const r = useRecord()
  const online = useOnline()
  const downloads = Object.values(useDownloads()).filter((d) => d.state === 'downloaded').length
  const { subjects } = useCatalogue()
  const student = useStore(sessionStore)
  const reply = useQuestions().find((q) => q.unread)
  const last = lastLesson(r)
  const n = overall(r)
  const intro = `${reply ? `${t(C.replied)} ` : ''}${last ? t(S.introLast, { n, x: t(last.title) }) : t(S.introNew)}`
  const title = t(S.hello, { name: student?.name ?? '' })
  usePage({ view: 'home', title: `${t(C.dashboard)}. ${title}`, intro, actions: S.a.map((a) => t(a)), commands: {} })
  const recs = recommend(r)
  const recent = Object.entries(r.lessons).filter(([id]) => topicById(id)).sort((a, b) => b[1].lastAt.localeCompare(a[1].lastAt)).slice(0, 3)
  const marks = milestones(r)
  return (
    <>
      <PageHeader view="home" title={title} intro={intro}><div className="flex flex-wrap items-center gap-3"><Button onClick={() => say('explain', progressSummary(r, t))}><Volume2 aria-hidden className="size-5" />{t(S.read)}</Button><FlowButton to={last ? `/lesson/${last.id}` : '/learn'}>{t(last ? S.cont : S.start)}</FlowButton></div></PageHeader>
      {reply && <div className="mb-6"><LinkCard to="/twin" title={t(C.replied)} icon={<MessageCircle className="size-6" />}><span className="text-muted">{reply.question}</span></LinkCard></div>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title={t(S.overall)} className="lg:col-span-1"><Bar value={n} label={t(S.overall)} /><p className="mt-4 text-muted">{t(student?.grade ? S.about : S.aboutId, { g: student?.grade?.replace(/\D/g, '') ?? '', id: student?.code ?? '' })}</p></Panel>
        <Panel title={t(S.milestones)}>{marks.length ? <AvatarStack label={t(S.milestones)} items={marks.map((m) => ({ id: m.id, label: t(m.label), icon: m.icon }))} /> : <p>{t(S.noMilestones)}</p>}{marks[0] && <p aria-hidden className="mt-3 text-muted">{t(marks[0].label)}</p>}</Panel>
        <Panel title={t(S.offline)}><p>{online ? '' : `${t(S.noNet)} `}{t(S.saved, { n: downloads })}</p><Link to="/offline" className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium text-link underline"><Download aria-hidden className="size-5" />{t(C.offline)}</Link></Panel>
      </div>
      {recs.length > 0 && <section aria-labelledby="recs" className="mt-10"><h2 id="recs" className="mb-4 text-2xl">{t(S.suggested)}</h2><ul className="grid gap-4 md:grid-cols-2">{recs.slice(0, 4).map((x) => <li key={x.id}><LinkCard to={x.to} title={`${x.kind === 'rescue' ? `${t(C.rescue)}: ` : ''}${t(x.title)}`} icon={x.kind === 'rescue' ? <LifeBuoy className="size-6" /> : <Volume2 className="size-6" />}><span className="text-muted">{t(x.reason)}</span></LinkCard></li>)}</ul></section>}
      <section aria-labelledby="subj" className="mt-10"><h2 id="subj" className="mb-4 text-2xl">{t(S.subjects)}</h2>
        <ul className="grid gap-4 md:grid-cols-2">{subjects.map((s) => { const all = topicsOfSubject(s.id); return <li key={s.id}><LinkCard to={`/learn/${s.id}`} title={t(s.title)} icon={s.id === 'science' ? <FlaskConical className="size-6" /> : <Calculator className="size-6" />}><span className="text-muted">{t(S.topicsDone, { c: all.filter((x) => statusOf(r.lessons[x.id]) === 'completed').length, all: all.length })}. {t(C.percent, { n: subjectPercent(r, s.id) })}</span></LinkCard></li> })}</ul>
      </section>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Panel title={t(S.chapters)}><ul className="space-y-4">{subjects.flatMap((s) => chaptersIn(s.id)).map((c) => <li key={c.id}><p className="mb-1 font-medium">{t(c.title)}</p><Bar value={averageOf(r, topicsIn(c.id).map((x) => x.id))} label={t(c.title)} /></li>)}</ul></Panel>
        <Panel title={t(S.recent)}>{recent.length ? <ul className="divide-y divide-line">{recent.map(([id, p]) => <li key={id} className="flex flex-wrap items-center gap-3 py-3"><Link to={`/lesson/${id}`} className="min-w-0 flex-1 font-medium text-link underline underline-offset-4">{t(topicById(id)!.title)}</Link><StatusBadge status={statusOf(p)} /><span className="text-sm text-muted">{formatDate(p.lastAt)}, {percent(p)}%</span></li>)}</ul> : <p>{t(S.noRecent)}</p>}</Panel>
      </div>
      <section aria-labelledby="all" className="mt-10"><h2 id="all" className="mb-4 text-2xl">{t(S.all)}</h2><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sections.slice(1).map(({ to, name, icon: Icon }) => <li key={to}><LinkCard to={to} title={t(name)} icon={<Icon className="size-6" />} /></li>)}</ul></section>
    </>
  )
}
