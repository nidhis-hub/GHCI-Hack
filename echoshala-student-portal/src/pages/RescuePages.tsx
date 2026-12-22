import { CircleCheck, LifeBuoy, Stethoscope, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { Quiz } from '../components/Quiz.tsx'
import { Button } from '../components/ui/Button.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Panel } from '../components/ui/bits.tsx'
import { topicById, topics } from '../content/catalogue.ts'
import { conceptById, concepts } from '../content/concepts.ts'
import { L, type Concept, type Lesson, type Question, type Topic } from '../content/types.ts'
import { Explorer } from '../explore/Explorer.tsx'
import { C, formatDate, useT } from '../i18n/index.ts'
import { gaps, missingFor } from '../learning/insights.ts'
import type { RescueSession } from '../learning/model.ts'
import { getRecord, learn, useRecord } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { loadLesson } from '../services/lessons.ts'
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
  explore: L('Explore: {x}', 'शोधा: {x}', 'खोजो: {x}'), practice: L('Practice', 'सराव', 'अभ्यास'),
  done: L('Well done. You have practised {x}.', 'छान. तुम्ही {x} याचा सराव केला.', 'शाबाश। तुमने {x} का अभ्यास किया।'), back: L('Return to my question', 'माझ्या प्रश्नाकडे परत जा', 'मेरे प्रश्न पर लौटो'), backHome: L('Return to Concept Rescue', 'कॉन्सेप्ट रेस्क्यूकडे परत जा', 'कॉन्सेप्ट रेस्क्यू पर लौटो'), also: L('Another idea that helps: {x}', 'आणखी एक उपयोगी कल्पना: {x}', 'एक और काम की बात: {x}'),
  ai: [L('Hear the mini-lesson, then practise.', 'छोटा धडा ऐका, मग सराव करा.', 'छोटा पाठ सुनो, फिर अभ्यास करो।'), L('After practice, return to your question.', 'सरावानंतर तुमच्या प्रश्नाकडे परत जा.', 'अभ्यास के बाद अपने प्रश्न पर लौटो।')],
}
/** Every earlier idea a topic rests on, basics first. */
function prerequisitesOf(topic: Topic): Concept[] {
  const found: Concept[] = []
  const visit = (c: Concept) => { for (const n of c.needs) { const x = conceptById(n)!; visit(x); if (x.rescue && !found.includes(x)) found.push(x) } }
  concepts.filter((c) => c.mapId === topic.mapId).forEach(visit)
  return found
}

export function RescuePage() {
  const t = useT()
  const r = useRecord()
  const list = gaps(r).flatMap(({ concept }) => missingFor(concept.id, r).map((need) => ({ need, concept })))
  usePage({ view: 'rescue', title: t(C.rescue), intro: `${t(S.intro)} ${list.length ? `${t(S.now)}: ${list.map((x) => t(x.need.name)).join(', ')}.` : t(S.none)}`, actions: S.a.map((a) => t(a)), commands: {} })
  return (
    <>
      <PageHeader view="rescue" title={t(C.rescue)} intro={t(S.intro)} />
      <section aria-labelledby="now"><h2 id="now" className="mb-4 text-2xl">{t(S.now)}</h2>{list.length ? <ul className="grid gap-4 md:grid-cols-2">{list.map(({ need, concept }) => <li key={need.id + concept.id}><LinkCard to={`/rescue/${need.id}?for=${concept.id}`} title={t(need.name)} icon={<LifeBuoy className="size-6" />}><span className="text-muted">{t(S.helps, { x: t(concept.name) })}</span></LinkCard></li>)}</ul> : <p>{t(S.none)}</p>}</section>
      <section aria-labelledby="quick" className="mt-10"><h2 id="quick" className="text-2xl">{t(S.quick)}</h2><p className="mb-4 text-muted">{t(S.quickText)}</p><ul className="grid gap-4 md:grid-cols-2">{topics.filter((x) => prerequisitesOf(x).length).map((x) => <li key={x.id}><LinkCard to={`/rescue/check/${x.id}`} title={t(x.title)} icon={<Stethoscope className="size-6" />} /></li>)}</ul></section>
      {r.rescues.length > 0 && <Panel title={t(S.past)} className="mt-10"><ul className="divide-y divide-line">{[...r.rescues].reverse().map((x) => <li key={x.id} className="flex flex-wrap gap-x-4 py-3"><span className="flex-1 font-medium">{t(conceptById(x.conceptId)!.name)}</span><span>{t(S.out[x.outcome])}</span><span className="text-muted">{formatDate(x.startedAt)}</span></li>)}</ul></Panel>}
    </>
  )
}

export function DiagnosticPage() {
  const topic = topicById(useParams().topicId)
  return topic ? <Diagnostic key={topic.id} topic={topic} /> : <Navigate to="/rescue" replace />
}
function Diagnostic({ topic }: { topic: Topic }) {
  const t = useT()
  const [ideas] = useState(() => prerequisitesOf(topic))
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<string, boolean>>({})
  const [done, setDone] = useState(false)
  const questions: Question[] = ideas.map((c) => c.rescue!.practice[0])
  const title = t(S.checkTitle, { x: t(topic.title) })
  const intro = t(S.checkIntro, { n: questions.length })
  usePage({ view: `check-${topic.id}`, title, intro, actions: [], commands: {} })
  const good = ideas.filter((c) => results[c.id])
  const missing = ideas.filter((c) => results[c.id] === false)
  const names = (l: Concept[]) => l.map((c) => t(c.name)).join(', ')
  const text = [good.length ? t(S.known, { x: names(good) }) : '', missing.length ? t(S.learnThese, { x: names(missing) }) : t(S.ready)].filter(Boolean).join(' ')
  return (
    <>
      <PageHeader view={`check-${topic.id}`} title={title} intro={intro} />
      {!done ? <Quiz oneTry questions={questions} lessonId={topic.id} context="diagnostic" index={index} onIndex={setIndex} onAnswer={(q, ok) => setResults((x) => ({ ...x, [q.conceptId]: ok }))} onFinish={() => { setDone(true); say('feedback', text) }} />
        : <Panel title={t(S.result)}><p className="mb-5 text-lg">{text}</p><div className="flex flex-wrap gap-3">{missing.map((c) => <Link key={c.id} to={`/rescue/${c.id}`} className={buttonStyles.primary}><LifeBuoy aria-hidden className="size-5" />{t(c.name)}</Link>)}<Link to={`/lesson/${topic.id}`} className={missing.length ? buttonStyles.secondary : buttonStyles.primary}>{t(S.open)}</Link></div></Panel>}
    </>
  )
}

export function ConceptPage() {
  const concept = conceptById(useParams().conceptId ?? '')
  return concept?.rescue ? <Rescue key={concept.id} concept={concept} /> : <Navigate to="/rescue" replace />
}
function Rescue({ concept }: { concept: Concept }) {
  const t = useT()
  const [params] = useSearchParams()
  const rescue = concept.rescue!
  const target = conceptById(params.get('for') ?? '')
  const lessonId = topicById(params.get('lesson') ?? undefined)?.id ?? null
  const questionId = params.get('q')
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [exploring, setExploring] = useState(false)
  const [extra, setExtra] = useState<Lesson | null>(null)
  useEffect(() => { learn.startRescue({ conceptId: concept.id, lessonId, questionId }) }, [concept.id, lessonId, questionId])
  useEffect(() => { if (rescue.explore) loadLesson(rescue.explore).then(setExtra, () => { /* Offline and not saved: the mini-lesson still stands on its own. */ }) }, [rescue.explore])
  const intro = `${target ? `${t(S.ideaFor, { x: t(target.name) })} ` : ''}${t(S.ideaIntro)}${lessonId ? ` ${t(S.returns)}` : ''}`
  const view = `rescue-${concept.id}`
  usePage({ view, title: t(concept.name), intro, actions: S.ai.map((a) => t(a)), commands: {} })
  const hear = () => say('lesson', `${t(rescue.why)} ${t(rescue.explain)} ${t(rescue.example)}`, { key: view })
  useGuideLayer({ actions: [], commands: { start: hear, explain: hear } })
  const others = target ? missingFor(target.id, getRecord()).filter((c) => c.id !== concept.id) : []
  const back = lessonId ? `/lesson/${lessonId}${questionId ? `?recheck=${questionId}` : ''}` : '/rescue'
  const query = params.toString()
  const blocks = [[S.why, rescue.why], [S.explain, rescue.explain], [S.example, rescue.example]] as const
  return (
    <>
      <PageHeader view={view} title={t(concept.name)} intro={intro} />
      <div className="panel space-y-5 p-5 sm:p-7">
        <Button variant="primary" onClick={hear}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button>
        {blocks.map(([h, text]) => <section key={h.en}><h2 className="text-xl">{t(h)}</h2><p className="mt-1 text-lg">{t(text)}</p></section>)}
      </div>
      {extra && <details className="mt-6" onToggle={(e) => setExploring(e.currentTarget.open)}><summary className="flex min-h-12 items-center font-medium text-link">{t(S.explore, { x: t(topicById(extra.id)!.title) })}</summary>{exploring && <div className="mt-4"><Explorer lesson={extra} onExplored={() => { /* Counted only inside the lesson itself. */ }} /></div>}</details>}
      <section aria-labelledby="practice" className="mt-8"><h2 id="practice" className="mb-4 text-2xl">{t(S.practice)}</h2>
        {!done ? <Quiz questions={rescue.practice} lessonId={concept.mapId} context="rescue" index={index} onIndex={setIndex} returnTo={() => (lessonId ? `&lesson=${lessonId}${questionId ? `&q=${questionId}` : ''}` : '')} onFinish={() => { learn.practised(concept.id); setDone(true); vibrate('done'); say('feedback', `${t(S.done, { x: t(concept.name) })} ${t(lessonId ? S.back : S.backHome)}.`) }} />
          : <div className="panel space-y-5 p-6"><p className="flex items-center gap-3 text-lg"><CircleCheck aria-hidden className="size-7 shrink-0 text-good" />{t(S.done, { x: t(concept.name) })}</p><div className="flex flex-wrap gap-3"><Link to={back} className={buttonStyles.primary}>{t(lessonId ? S.back : S.backHome)}</Link>{others.map((c) => <Link key={c.id} to={`/rescue/${c.id}?${query}`} className={buttonStyles.secondary}>{t(S.also, { x: t(c.name) })}</Link>)}</div></div>}
      </section>
    </>
  )
}
