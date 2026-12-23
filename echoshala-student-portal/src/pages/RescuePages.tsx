import { CircleCheck, LifeBuoy, Stethoscope, Volume2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { AskPanel } from '../components/AskPanel.tsx'
import { Quiz } from '../components/Quiz.tsx'
import { Button } from '../components/ui/Button.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Panel, Words } from '../components/ui/bits.tsx'
import { conceptById, getCatalogue, topicById, useCatalogue } from '../content/catalogue.ts'
import { L, type Idea, type Lesson, type Topic } from '../content/types.ts'
import { C, formatDate, useT } from '../i18n/index.ts'
import { gaps, missingFor } from '../learning/insights.ts'
import { getRecord, learn, useRecord } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { loadLesson, NotAvailableOffline } from '../services/lessons.ts'
import type { RescueSession } from '../shared.ts'
import { useGuideLayer, usePage } from '../voice/guide.ts'

const S = {
  intro: L('When something feels hard, an earlier idea is often missing. Find it here, learn it, and go back to your lesson.', 'काही अवघड वाटले तर बहुतेक वेळा आधीची एखादी कल्पना राहिलेली असते. ती इथे शोधा, शिका आणि धड्याकडे परत जा.', 'कुछ कठिन लगे तो अक्सर पहले की कोई बात छूटी होती है। उसे यहाँ खोजो, सीखो और पाठ पर लौट जाओ।'),
  now: L('Ideas to strengthen', 'पक्क्या करायच्या कल्पना', 'पक्की करने वाली बातें'), none: L('Nothing needs rescue now. Take a quick check to be sure.', 'आत्ता मदतीची गरज नाही. खात्रीसाठी झटपट तपासणी करा.', 'अभी मदद की ज़रूरत नहीं है। पक्का करने के लिए झटपट जाँच करो।'), helps: L('Helps with: {x}', 'यासाठी मदत: {x}', 'इसमें मदद: {x}'),
  quick: L('Quick check before a topic', 'विषयाआधी झटपट तपासणी', 'विषय से पहले झटपट जाँच'), quickText: L('A few short questions about the ideas a topic rests on.', 'विषय ज्या कल्पनांवर उभा आहे त्यांवर काही छोटे प्रश्न.', 'विषय जिन बातों पर टिका है, उन पर कुछ छोटे प्रश्न।'),
  past: L('Your rescues', 'तुम्ही घेतलेली मदत', 'तुमने ली हुई मदद'), out: { learning: L('Not finished', 'अपूर्ण', 'अधूरा'), practised: L('Practised', 'सराव केला', 'अभ्यास किया'), resolved: L('Solved', 'सुटले', 'सुलझा'), 'still-hard': L('Needs more time', 'अजून वेळ हवा', 'और समय चाहिए') } satisfies Record<RescueSession['outcome'], unknown>,
  a: [L('Open an idea to learn it.', 'शिकण्यासाठी एक कल्पना उघडा.', 'सीखने के लिए एक बात खोलो।'), L('Take a quick check.', 'झटपट तपासणी करा.', 'झटपट जाँच करो।')],
  checkTitle: L('Quick check: {x}', 'झटपट तपासणी: {x}', 'झटपट जाँच: {x}'), checkIntro: L('{n} short questions. This is not a test. It shows which ideas are ready.', '{n} छोटे प्रश्न. ही परीक्षा नाही. कोणत्या कल्पना तयार आहेत ते यातून कळते.', '{n} छोटे प्रश्न। यह परीक्षा नहीं है। इससे पता चलता है कि कौन सी बातें तैयार हैं।'),
  known: L('You are ready with: {x}.', 'या कल्पना तयार आहेत: {x}.', 'ये बातें तैयार हैं: {x}।'), learnThese: L('Learn first: {x}.', 'आधी हे शिका: {x}.', 'पहले यह सीखो: {x}।'), result: L('Your result', 'तुमचा निकाल', 'तुम्हारा परिणाम'), ready: L('You are ready for the lesson.', 'तुम्ही धड्यासाठी तयार आहात.', 'तुम पाठ के लिए तैयार हो।'), open: L('Open the lesson', 'धडा उघडा', 'पाठ खोलो'),
  ideaIntro: L('A short lesson, then practice.', 'छोटा धडा, मग सराव.', 'छोटा पाठ, फिर अभ्यास।'), ideaFor: L('This helps with “{x}”.', 'हे “{x}” साठी मदत करते.', 'यह “{x}” में मदद करता है।'), returns: L('Your place in the lesson is kept.', 'धड्यातील तुमची जागा जपून ठेवली आहे.', 'पाठ में तुम्हारी जगह सँभालकर रखी है।'),
  why: L('Why it matters', 'हे का महत्त्वाचे', 'यह क्यों ज़रूरी है'), explain: L('The idea', 'कल्पना', 'बात'), example: L('An example', 'एक उदाहरण', 'एक उदाहरण'), hear: L('Hear the mini-lesson', 'छोटा धडा ऐका', 'छोटा पाठ सुनो'),
  full: L('Open the full lesson: {x}', 'संपूर्ण धडा उघडा: {x}', 'पूरा पाठ खोलो: {x}'), noLesson: L('Your teacher has not approved a lesson about this idea yet. You can ask about it below.', 'या कल्पनेवरचा धडा शिक्षकांनी अजून मंजूर केलेला नाही. त्याबद्दल खाली प्रश्न विचारता येईल.', 'इस बात का पाठ शिक्षक ने अभी मंज़ूर नहीं किया है। इसके बारे में नीचे पूछ सकते हो।'), noPractice: L('There are no approved practice questions for this idea yet.', 'या कल्पनेसाठी मंजूर सराव प्रश्न अजून नाहीत.', 'इस बात के लिए मंज़ूर अभ्यास प्रश्न अभी नहीं हैं।'),
  offline: L('This help is not saved on your device', 'ही मदत तुमच्या उपकरणावर जतन नाही', 'यह मदद तुम्हारे उपकरण पर सहेजी नहीं है'), failed: L('This help did not open', 'ही मदत उघडली नाही', 'यह मदद नहीं खुली'), openIntro: L('Check the internet and try again. Saved lessons bring their help with them.', 'इंटरनेट तपासा आणि पुन्हा प्रयत्न करा. जतन केलेल्या धड्यांसोबत त्यांची मदतही जतन होते.', 'इंटरनेट जाँचो और फिर कोशिश करो। सहेजे हुए पाठों के साथ उनकी मदद भी सहेजी जाती है।'),
  practice: L('Practice', 'सराव', 'अभ्यास'),
  done: L('Well done. You have practised {x}.', 'छान. तुम्ही {x} याचा सराव केला.', 'शाबाश। तुमने {x} का अभ्यास किया।'), back: L('Return to my question', 'माझ्या प्रश्नाकडे परत जा', 'मेरे प्रश्न पर लौटो'), backHome: L('Return to Concept Rescue', 'कॉन्सेप्ट रेस्क्यूकडे परत जा', 'कॉन्सेप्ट रेस्क्यू पर लौटो'), also: L('Another idea that helps: {x}', 'आणखी एक उपयोगी कल्पना: {x}', 'एक और काम की बात: {x}'),
  ai: [L('Hear the mini-lesson, then practise.', 'छोटा धडा ऐका, मग सराव करा.', 'छोटा पाठ सुनो, फिर अभ्यास करो।'), L('After practice, return to your question.', 'सरावानंतर तुमच्या प्रश्नाकडे परत जा.', 'अभ्यास के बाद अपने प्रश्न पर लौटो।')],
}
/** Loads the lesson that needs an idea. Its saved copy holds the ideas too, so this also works offline. */
function WithLesson({ topicId, children }: { topicId: string; children: (lesson: Lesson) => ReactNode }) {
  const t = useT()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [problem, setProblem] = useState<'offline' | 'failed' | null>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    loadLesson(topicId).then((l) => { if (live) setLesson(l) }, (e: unknown) => { if (live) setProblem(e instanceof NotAvailableOffline ? 'offline' : 'failed') })
    return () => { live = false }
  }, [topicId, tries])
  if (problem) return <><PageHeader view={problem} title={t(S[problem])} intro={t(S.openIntro)} /><Button variant="primary" onClick={() => { setProblem(null); setTries(tries + 1) }}>{t(C.retry)}</Button></>
  return lesson ? children(lesson) : <p role="status">{t(C.loading)}</p>
}
/** Topics whose earlier ideas have approved questions, so a quick check is possible. */
const canCheck = (topic: Topic) => {
  const { concepts } = getCatalogue()
  const visit = (id: string, path: string[]): boolean => (conceptById(id)?.needs ?? []).some((n) => !path.includes(n) && ((conceptById(n)?.questions ?? 0) > 0 || visit(n, [...path, n])))
  return concepts.some((c) => c.topicId === topic.id && visit(c.id, [c.id]))
}

export function RescuePage() {
  const t = useT()
  const r = useRecord()
  const { topics } = useCatalogue()
  const checks = topics.filter(canCheck)
  const list = gaps(r).flatMap(({ concept }) => missingFor(concept.id, r).map((need) => ({ need, concept })))
  usePage({ view: 'rescue', title: t(C.rescue), intro: `${t(S.intro)} ${list.length ? `${t(S.now)}: ${list.map((x) => t(x.need.name)).join(', ')}.` : t(S.none)}`, actions: S.a.map((a) => t(a)), commands: {} })
  return (
    <>
      <PageHeader view="rescue" title={t(C.rescue)} intro={t(S.intro)} />
      <section aria-labelledby="now"><h2 id="now" className="mb-4 text-2xl">{t(S.now)}</h2>{list.length ? <ul className="grid gap-4 md:grid-cols-2">{list.map(({ need, concept }) => <li key={need.id + concept.id}><LinkCard to={`/rescue/${need.id}?for=${concept.id}`} title={t(need.name)} icon={<LifeBuoy className="size-6" />}><span className="text-muted">{t(S.helps, { x: t(concept.name) })}</span></LinkCard></li>)}</ul> : <p>{t(S.none)}</p>}</section>
      {checks.length > 0 && <section aria-labelledby="quick" className="mt-10"><h2 id="quick" className="text-2xl">{t(S.quick)}</h2><p className="mb-4 text-muted">{t(S.quickText)}</p><ul className="grid gap-4 md:grid-cols-2">{checks.map((x) => <li key={x.id}><LinkCard to={`/rescue/check/${x.id}`} title={t(x.title)} icon={<Stethoscope className="size-6" />} /></li>)}</ul></section>}
      {r.rescues.length > 0 && <Panel title={t(S.past)} className="mt-10"><ul className="divide-y divide-line">{[...r.rescues].reverse().map((x) => <li key={x.id} className="flex flex-wrap gap-x-4 py-3"><span className="flex-1 font-medium">{t(conceptById(x.ideaId)?.name ?? topicById(x.lessonId)?.title ?? C.rescue)}</span><span>{t(S.out[x.outcome])}</span><span className="text-muted">{formatDate(x.startedAt)}</span></li>)}</ul></Panel>}
    </>
  )
}

export function DiagnosticPage() {
  const topic = topicById(useParams().topicId)
  return topic ? <WithLesson key={topic.id} topicId={topic.id}>{(lesson) => <Diagnostic topic={topic} lesson={lesson} />}</WithLesson> : <Navigate to="/rescue" replace />
}
function Diagnostic({ topic, lesson }: { topic: Topic; lesson: Lesson }) {
  const t = useT()
  const ideas = lesson.ideas.filter((i) => i.practice.length)
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<string, boolean>>({})
  const [done, setDone] = useState(false)
  const questions = ideas.map((i) => i.practice[0])
  const title = t(S.checkTitle, { x: t(topic.title) })
  const intro = t(S.checkIntro, { n: questions.length })
  usePage({ view: `check-${topic.id}`, title, intro, actions: [], commands: {} })
  const good = ideas.filter((c) => results[c.practice[0].id])
  const missing = ideas.filter((c) => results[c.practice[0].id] === false)
  const names = (l: Idea[]) => l.map((c) => t(c.name)).join(', ')
  const text = [good.length ? t(S.known, { x: names(good) }) : '', missing.length ? t(S.learnThese, { x: names(missing) }) : t(S.ready)].filter(Boolean).join(' ')
  return (
    <>
      <PageHeader view={`check-${topic.id}`} title={title} intro={intro} />
      {!done ? <Quiz oneTry questions={questions} context="diagnostic" index={index} onIndex={setIndex} onAnswer={(q, ok) => setResults((x) => ({ ...x, [q.id]: ok }))} onFinish={() => { setDone(true); say('feedback', text) }} />
        : <Panel title={t(S.result)}><p className="mb-5 text-lg">{text}</p><div className="flex flex-wrap gap-3">{missing.map((c) => <Link key={c.id} to={`/rescue/${c.id}?for=${c.id}&lesson=${topic.id}`} className={buttonStyles.primary}><LifeBuoy aria-hidden className="size-5" />{t(c.name)}</Link>)}<Link to={`/lesson/${topic.id}`} className={missing.length ? buttonStyles.secondary : buttonStyles.primary}>{t(S.open)}</Link></div></Panel>}
    </>
  )
}

export function ConceptPage() {
  const { conceptId = '' } = useParams()
  const [params] = useSearchParams()
  // The lesson the student came from, else the lesson of the concept this helps with, else any that needs it.
  const topic = topicById(params.get('lesson')) ?? topicById(conceptById(params.get('for'))?.topicId) ?? topicById(getCatalogue().concepts.find((c) => c.needs.includes(conceptId))?.topicId)
  if (!topic) return <Navigate to="/rescue" replace />
  return (
    <WithLesson key={topic.id} topicId={topic.id}>
      {(lesson) => { const idea = lesson.ideas.find((i) => i.id === conceptId); return idea ? <Rescue key={idea.id} idea={idea} lesson={lesson} /> : <Navigate to="/rescue" replace /> }}
    </WithLesson>
  )
}
function Rescue({ idea, lesson }: { idea: Idea; lesson: Lesson }) {
  const t = useT()
  const [params] = useSearchParams()
  const target = params.get('for') === idea.id ? undefined : conceptById(params.get('for'))
  const from = topicById(params.get('lesson'))?.id ?? null
  const questionId = params.get('q')
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const conceptId = target?.id ?? null
  /** Finds the rescue that opening this page began. */
  const begun = () => learn.startRescue(lesson, { ideaId: idea.id, conceptId, questionId })
  useEffect(() => { learn.startRescue(lesson, { ideaId: idea.id, conceptId, questionId }) }, [lesson, idea.id, conceptId, questionId])
  const intro = `${target ? `${t(S.ideaFor, { x: t(target.name) })} ` : ''}${t(S.ideaIntro)}${from ? ` ${t(S.returns)}` : ''}`
  const view = `rescue-${idea.id}`
  usePage({ view, title: t(idea.name), intro, actions: S.ai.map((a) => t(a)), commands: {} })
  const blocks = [[S.why, idea.why], ...(idea.lesson ? [[S.explain, `${t(idea.lesson.short)} ${t(idea.lesson.detailed)}`], [S.example, t(idea.lesson.example)]] as const : [])] as const
  const hear = () => say('lesson', [...blocks.map(([, text]) => text), ...(idea.lesson ? [] : [t(S.noLesson)])].join(' '), { key: view })
  useGuideLayer({ actions: [], commands: { start: hear, explain: hear } })
  const others = target ? missingFor(target.id, getRecord()).filter((c) => c.id !== idea.id) : []
  const back = from ? `/lesson/${from}${questionId ? `?recheck=${questionId}` : ''}` : '/rescue'
  const full = topicById(idea.lesson?.topicId)
  const links = <div className="flex flex-wrap gap-3"><Link to={back} className={buttonStyles.primary}>{t(from ? S.back : S.backHome)}</Link>{others.map((c) => <Link key={c.id} to={`/rescue/${c.id}?${params.toString()}`} className={buttonStyles.secondary}>{t(S.also, { x: t(c.name) })}</Link>)}</div>
  return (
    <>
      <PageHeader view={view} title={t(idea.name)} intro={intro} />
      <div className="panel space-y-5 p-5 sm:p-7">
        <Button variant="primary" onClick={hear}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button>
        {blocks.map(([h, text]) => <section key={h.en}><h2 className="text-xl">{t(h)}</h2><p className="mt-1 text-lg"><Words>{text}</Words></p></section>)}
        {!idea.lesson && <p className="rounded-xl bg-warn-soft p-4">{t(S.noLesson)}</p>}
        {full && full.id !== lesson.topicId && <Link to={`/lesson/${full.id}`} className="inline-flex min-h-12 items-center font-medium text-link underline">{t(S.full, { x: t(full.title) })}</Link>}
      </div>
      {!idea.lesson && <div className="mt-6"><AskPanel topicId={lesson.topicId} /></div>}
      <section aria-labelledby="practice" className="mt-8"><h2 id="practice" className="mb-4 text-2xl">{t(S.practice)}</h2>
        {!idea.practice.length ? <div className="panel space-y-5 p-6"><p>{t(S.noPractice)}</p>{links}</div>
          : !done ? <Quiz questions={idea.practice} context="rescue" index={index} onIndex={setIndex} returnTo={() => (from ? `&lesson=${from}${questionId ? `&q=${questionId}` : ''}` : '')} onFinish={() => { learn.practised(lesson, begun()); setDone(true); vibrate('done'); say('feedback', `${t(S.done, { x: t(idea.name) })} ${t(from ? S.back : S.backHome)}.`) }} />
          : <div className="panel space-y-5 p-6"><p className="flex items-center gap-3 text-lg"><CircleCheck aria-hidden className="size-7 shrink-0 text-good" />{t(S.done, { x: t(idea.name) })}</p>{links}</div>}
      </section>
    </>
  )
}
