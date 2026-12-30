import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { AskPanel } from '../components/AskPanel.tsx'
import { Player } from '../components/Player.tsx'
import { Quiz } from '../components/Quiz.tsx'
import { StudentFeedback } from '../components/StudentFeedback.tsx'
import { Button } from '../components/ui/Button.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Bar, Note } from '../components/ui/bits.tsx'
import { chapterById, topicById, useCatalogue } from '../content/catalogue.ts'
import { L, type Lesson, type Topic } from '../content/types.ts'
import { Explorer } from '../explore/Explorer.tsx'
import { C, useT } from '../i18n/index.ts'
import { getRecord, learn, useRecord } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { loadLesson, NotAvailableOffline } from '../services/lessons.ts'
import { percent, STEPS, type Step } from '../shared.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  steps: L('Steps of this lesson', 'या धड्याच्या पायऱ्या', 'इस पाठ के कदम'), step: L('Step {n}: {x}', 'पायरी {n}: {x}', 'कदम {n}: {x}'), done: L('done', 'झाले', 'हो गया'),
  listen: L('Press Play the lesson when you are ready. Nothing starts by itself.', 'तयार असाल तेव्हा धडा सुरू करा दाबा. आपोआप काही सुरू होणार नाही.', 'तैयार हो तो पाठ चलाओ दबाओ। अपने आप कुछ शुरू नहीं होगा।'),
  exploreIntro: L('Explore the lesson by sound and touch. Start with the first button.', 'आवाज आणि स्पर्शाने धडा शोधा. पहिल्या बटणापासून सुरू करा.', 'आवाज़ और स्पर्श से पाठ खोजो। पहले बटन से शुरू करो।'),
  checkIntro: L('Short questions. You can try as often as you like.', 'छोटे प्रश्न. कितीही वेळा प्रयत्न करता येतो.', 'छोटे प्रश्न। जितनी बार चाहो कोशिश करो।'),
  recheck: L('You are back at the question you left. Try it again now.', 'तुम्ही सोडलेल्या प्रश्नावर परत आला आहात. आता पुन्हा प्रयत्न करा.', 'तुम उसी प्रश्न पर लौट आए हो जो छोड़ा था। अब फिर कोशिश करो।'),
  resume: L('You are back where you stopped.', 'तुम्ही जिथे थांबला होता तिथे परत आला आहात.', 'तुम वहीं लौट आए हो जहाँ रुके थे।'),
  a: [L('Go to a step: Listen, Explore or Check yourself.', 'पायरी निवडा: ऐका, शोधा किंवा स्वतःला तपासा.', 'कदम चुनो: सुनो, खोजो या खुद को जाँचो।'), L('Bookmark this topic, or open the next or previous topic at the end of the page.', 'हा विषय बुकमार्क करा, किंवा पानाच्या शेवटी पुढचा किंवा मागचा विषय उघडा.', 'इस विषय को बुकमार्क करो, या पृष्ठ के अंत में अगला या पिछला विषय खोलो।')],
  mark: L('Bookmark this topic', 'हा विषय बुकमार्क करा', 'इस विषय को बुकमार्क करो'), marked: L('Bookmarked', 'बुकमार्क केले', 'बुकमार्क किया'), unmarked: L('Bookmark removed', 'बुकमार्क काढले', 'बुकमार्क हटाया'),
  finished: L('You finished the questions. This lesson is complete. Well done!', 'सर्व प्रश्न झाले. हा धडा पूर्ण झाला. छान!', 'सब प्रश्न हो गए। यह पाठ पूरा हुआ। शाबाश!'), almost: L('You finished the questions. To complete the lesson, also listen to every part and explore the activity.', 'सर्व प्रश्न झाले. धडा पूर्ण करण्यासाठी सर्व भाग ऐका आणि शोधा ही पायरीही करा.', 'सब प्रश्न हो गए। पाठ पूरा करने के लिए सब भाग सुनो और खोजो वाला कदम भी करो।'),
  again: L('Answer again', 'पुन्हा उत्तरे द्या', 'फिर से उत्तर दो'), nextStep: L('Go on to: {x}', 'पुढे जा: {x}', 'आगे बढ़ो: {x}'), prevTopic: L('Previous topic', 'मागचा विषय', 'पिछला विषय'), nextTopic: L('Next topic', 'पुढचा विषय', 'अगला विषय'), progress: L('Progress in this lesson', 'या धड्यातील प्रगती', 'इस पाठ में प्रगति'),
  offline: L('This lesson is not saved on your device', 'हा धडा तुमच्या उपकरणावर जतन नाही', 'यह पाठ तुम्हारे उपकरण पर सहेजा नहीं है'), offlineIntro: L('There is no internet, so it cannot open now. Open Offline Lessons to see the lessons you have saved.', 'इंटरनेट नाही, म्हणून तो आत्ता उघडणार नाही. जतन केलेले धडे पाहण्यासाठी ऑफलाइन धडे उघडा.', 'इंटरनेट नहीं है, इसलिए यह अभी नहीं खुलेगा। सहेजे हुए पाठ देखने के लिए ऑफ़लाइन पाठ खोलो।'),
  failed: L('This lesson did not open', 'हा धडा उघडला नाही', 'यह पाठ नहीं खुला'), failedIntro: L('Something went wrong. Try again, or go back.', 'काहीतरी चुकले. पुन्हा प्रयत्न करा किंवा मागे जा.', 'कुछ गड़बड़ हुई। फिर कोशिश करो या पीछे जाओ।'),
}
export function LessonPage() {
  const { id } = useParams()
  useCatalogue()
  const topic = topicById(id)
  return topic ? <Load key={topic.id} topic={topic} /> : <Navigate to="/learn" replace />
}
function Load({ topic }: { topic: Topic }) {
  const t = useT()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [problem, setProblem] = useState<'offline' | 'failed' | null>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    loadLesson(topic.id).then((l) => { if (live) { learn.open(l); setLesson(l) } }, (e) => { if (live) setProblem(e instanceof NotAvailableOffline ? 'offline' : 'failed') })
    return () => { live = false }
  }, [topic.id, tries])
  if (problem) return <Problem title={t(S[problem])} intro={t(problem === 'offline' ? S.offlineIntro : S.failedIntro)} onRetry={() => { setProblem(null); setTries(tries + 1) }} />
  return lesson ? <LessonView topic={topic} lesson={lesson} /> : <p role="status">{t(C.loading)}</p>
}
function Problem({ title, intro, onRetry }: { title: string; intro: string; onRetry: () => void }) {
  const t = useT()
  usePage({ view: 'problem', title, intro, actions: [t(C.offline)], commands: {} })
  return <><PageHeader view="problem" title={title} intro={intro} /><div className="flex flex-wrap gap-3"><Button variant="primary" onClick={onRetry}>{t(C.retry)}</Button><Link to="/offline" className={buttonStyles.secondary}>{t(C.offline)}</Link></div></>
}

function LessonView({ topic, lesson }: { topic: Topic; lesson: Lesson }) {
  const t = useT()
  const go = useNavigate()
  const r = useRecord()
  const [params, setParams] = useSearchParams()
  const { topics } = useCatalogue()
  const p = r.lessons[topic.id]
  // A lesson can have no activities or no questions. Its other steps still work.
  const steps = STEPS.filter((s) => (s === 'explore' ? lesson.activities.length : s === 'check' ? lesson.questions.length : true))
  const [finished, setFinished] = useState(false)
  // Set only when the student arrives here from Concept Rescue.
  const [recheck, setRecheck] = useState(() => { const q = params.get('recheck'); return lesson.questions.some((x) => x.id === q) ? q : null })
  const [resumed] = useState(() => p.heard.length > 0 || p.index > 0 || p.step !== 'listen')
  const wanted = params.get('step') as Step | null
  useEffect(() => {
    if (recheck) learn.place(lesson, 'check', lesson.questions.findIndex((x) => x.id === recheck))
    else if (wanted && steps.includes(wanted)) learn.place(lesson, wanted, 0)
    if (params.size) setParams({}, { replace: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- the address is read once, on arrival

  const step = recheck ? 'check' : steps.includes(p.step) ? p.step : 'listen'
  const toStep = (s: Step) => { setFinished(false); const open = lesson.questions.findIndex((q) => !p.passed.includes(q.id)); learn.place(lesson, s, s === 'check' ? Math.max(0, open) : 0) }
  const chapter = chapterById(topic.chapterId)!
  const stepIntro = step === 'listen' ? S.listen : step === 'explore' ? S.exploreIntro : recheck ? S.recheck : S.checkIntro
  const intro = `${t(S.step, { n: steps.indexOf(step) + 1, x: t(C[step]) })}. ${resumed && !recheck && !wanted && step === p.step ? `${t(S.resume)} ` : ''}${t(stepIntro)}`
  const at = topics.findIndex((x) => x.id === topic.id)
  const [before, after] = [topics[at - 1], topics[at + 1]]
  usePage({ view: `${topic.id}-${step}`, title: t(topic.title), intro, actions: S.a.map((a) => t(a)), commands: { ...(after ? { next: () => void go(`/lesson/${after.id}`) } : {}), ...(before ? { previous: () => void go(`/lesson/${before.id}`) } : {}) } })
  const marked = r.bookmarks.includes(topic.id)
  const nextStep = steps[steps.indexOf(step) + 1]
  const isDone: Record<Step, boolean> = { listen: p.heard.length >= p.totals.sections, explore: p.explored, check: p.passed.length >= p.totals.questions }

  function finish() {
    setFinished(true)
    setRecheck(null)
    vibrate('done')
    say('feedback', t(getRecord().lessons[topic.id].completedAt ? S.finished : S.almost))
  }
  return (
    <>
      <p className="mb-2 font-medium text-muted">{chapter.number ? `${t(C.chapter, { n: chapter.number })}: ` : ''}{t(chapter.title)}</p>
      <PageHeader view={`${topic.id}-${step}`} title={t(topic.title)} intro={intro}><Button data-late aria-pressed={marked} onClick={() => { learn.bookmark(topic.id); say('feedback', t(marked ? S.unmarked : S.marked)) }}>{marked ? <BookmarkCheck aria-hidden className="size-5" /> : <Bookmark aria-hidden className="size-5" />}{t(S.mark)}</Button></PageHeader>
      <div className="mb-6 max-w-md"><Bar value={percent(p)} label={t(S.progress)} /></div>
      <nav data-late aria-label={t(S.steps)} className="mb-6"><ol className="grid gap-2 sm:grid-cols-3">{steps.map((s, i) => <li key={s}><button type="button" aria-current={s === step ? 'step' : undefined} onClick={() => { setRecheck(null); toStep(s) }} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-medium ${s === step ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-heading hover:bg-sky'}`}><span className="flex-1">{i + 1}. {t(C[s])}</span>{isDone[s] && <><CircleCheck aria-hidden className="size-6" /><span className="sr-only">{t(S.done)}</span></>}</button></li>)}</ol></nav>
      {step === 'listen' && <Player sections={lesson.sections} lesson={lesson} index={p.step === 'listen' ? p.index : 0} onIndex={(i) => learn.place(lesson, 'listen', i)} />}
      {step === 'explore' && <Explorer lesson={lesson} onExplored={() => learn.explored(lesson)} />}
      {step === 'check' && (finished
        ? <div className="panel space-y-4 p-6"><p className="text-lg">{t(p.completedAt ? S.finished : S.almost)}</p><Button onClick={() => { setFinished(false); learn.place(lesson, 'check', 0) }}>{t(S.again)}</Button></div>
        : <Quiz questions={lesson.questions} context={recheck ? 'recheck' : 'check'} index={p.index} onIndex={(i) => { setRecheck(null); learn.place(lesson, 'check', i) }} onPassed={(q) => learn.passed(lesson, q.id)} onAnswer={(q, correct) => { if (recheck === q.id) learn.rechecked(lesson, q.id, correct) }} onFinish={finish} returnTo={(q) => `&lesson=${topic.id}&q=${q.id}`} />)}
      {nextStep && <Button variant="primary" className="mt-6" onClick={() => toStep(nextStep)}>{t(S.nextStep, { x: t(C[nextStep]) })}<ChevronRight aria-hidden className="size-5" /></Button>}
      <div className="mt-10"><AskPanel topicId={topic.id} /></div>
      <div className="mt-6"><StudentFeedback lessonId={topic.id} diagram={lesson.activities.some((a) => a.kind === 'diagram')} /></div>
      <div className="mt-8 flex flex-wrap justify-between gap-3">
        {before ? <Link to={`/lesson/${before.id}`} className={buttonStyles.secondary}><ChevronLeft aria-hidden className="size-5" />{t(S.prevTopic)}: {t(before.title)}</Link> : <span />}
        {after && <Link to={`/lesson/${after.id}`} className={buttonStyles.secondary}>{t(S.nextTopic)}: {t(after.title)}<ChevronRight aria-hidden className="size-5" /></Link>}
      </div>
      {topic.demo && <div className="mt-8"><Note>{t(C.sampleLesson)}</Note></div>}
    </>
  )
}
