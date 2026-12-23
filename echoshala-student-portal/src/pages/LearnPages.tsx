import { BookOpen, Bookmark, Calculator, Download, FlaskConical } from 'lucide-react'
import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { Button } from '../components/ui/Button.tsx'
import { LinkCard } from '../components/ui/LinkCard.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Note, StatusBadge } from '../components/ui/bits.tsx'
import { chapterById, chaptersIn, subjectById, topicById, topicsIn, topicsOfSubject, useCatalogue } from '../content/catalogue.ts'
import { L, type Chapter } from '../content/types.ts'
import { C, formatDate, useT, type T } from '../i18n/index.ts'
import { averageOf, lastLesson } from '../learning/insights.ts'
import { learn, useRecord } from '../learning/record.ts'
import { download, isOutdated, useDownloads } from '../services/downloads.ts'
import { useOnline } from '../services/online.ts'
import { percent, statusOf } from '../shared.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  intro: L('Choose a subject. There are {n}.', 'विषय निवडा. एकूण {n} आहेत.', 'विषय चुनो। कुल {n} हैं।'), topics: L('{n} topics', '{n} विषय', '{n} विषय'), last: L('Your last lesson', 'तुमचा शेवटचा धडा', 'तुम्हारा पिछला पाठ'), marks: L('Bookmarks', 'बुकमार्क', 'बुकमार्क'),
  subjectIntro: L('Choose a chapter. There are {n}.', 'धडा निवडा. एकूण {n} आहेत.', 'अध्याय चुनो। कुल {n} हैं।'),
  chapterIntro: L('Choose a topic. There are {n} in this chapter.', 'विषय निवडा. या धड्यात {n} आहेत.', 'विषय चुनो। इस अध्याय में {n} हैं।'), opened: L('last opened {d}', 'शेवटचे उघडले {d}', 'पिछली बार खोला {d}'),
  empty: L('Your teacher has not approved any lessons yet. Look again later.', 'शिक्षकांनी अजून कोणताही धडा मंजूर केलेला नाही. नंतर पुन्हा पाहा.', 'शिक्षक ने अभी कोई पाठ मंज़ूर नहीं किया है। बाद में फिर देखो।'),
  save: L('Save this chapter for offline use', 'हा धडा ऑफलाइनसाठी जतन करा', 'यह अध्याय ऑफ़लाइन के लिए सहेजो'), saved: L('This chapter is saved on this device.', 'हा धडा या उपकरणावर जतन आहे.', 'यह अध्याय इस उपकरण पर सहेजा है।'), saveFailed: L('Some lessons were not saved. Open Offline Lessons to try again.', 'काही धडे जतन झाले नाहीत. पुन्हा प्रयत्न करण्यासाठी ऑफलाइन धडे उघडा.', 'कुछ पाठ सहेजे नहीं गए। फिर कोशिश करने के लिए ऑफ़लाइन पाठ खोलो।'),
  a1: L('Open a subject.', 'विषय उघडा.', 'विषय खोलो।'), a2: L('Continue your last lesson, or open a bookmark.', 'शेवटचा धडा पुढे सुरू करा किंवा बुकमार्क उघडा.', 'पिछला पाठ जारी रखो या बुकमार्क खोलो।'), aN: L('Say a number to open that item.', 'आकडा बोलून तो उघडा.', 'संख्या बोलकर उसे खोलो।'),
}
const label = (c: Chapter, t: T) => (c.number ? `${t(C.chapter, { n: c.number })}: ${t(c.title)}` : t(c.title))
const more = (c: Chapter, t: T) => (c.preparing ? ` ${t(C.preparing, { n: c.preparing })}.` : '')

function useNumbered(paths: string[]) {
  const go = useNavigate()
  const open = (i: number) => () => { if (paths[i]) void go(paths[i]) }
  return { one: open(0), two: open(1), three: open(2), four: open(3) }
}
export function LearnPage() {
  const t = useT()
  const r = useRecord()
  const { subjects } = useCatalogue()
  const intro = t(subjects.length ? S.intro : S.empty, { n: subjects.length })
  usePage({ view: 'learn', title: t(C.learn), intro: `${intro} ${subjects.map((s, i) => `${i + 1}: ${t(s.title)}.`).join(' ')}`, actions: [t(S.a1), t(S.a2), t(S.aN)], commands: useNumbered(subjects.map((s) => `/learn/${s.id}`)) })
  const last = lastLesson(r)
  const marks = r.bookmarks.map((id) => topicById(id)).filter((x) => x !== undefined)
  return (
    <>
      <PageHeader view="learn" title={t(C.learn)} intro={intro} />
      <ol className="grid gap-4 md:grid-cols-2">{subjects.map((s) => <li key={s.id}><LinkCard to={`/learn/${s.id}`} title={t(s.title)} icon={s.id === 'science' ? <FlaskConical className="size-6" /> : <Calculator className="size-6" />}><span className="text-muted">{t(S.topics, { n: topicsOfSubject(s.id).length })}. {t(C.percent, { n: averageOf(r, topicsOfSubject(s.id).map((x) => x.id)) })}</span></LinkCard></li>)}</ol>
      {last && <section aria-labelledby="last" className="mt-10"><h2 id="last" className="mb-4 text-2xl">{t(S.last)}</h2><LinkCard to={`/lesson/${last.id}`} title={t(last.title)} icon={<BookOpen className="size-6" />}><span className="text-muted">{t(C.percent, { n: percent(r.lessons[last.id]) })}</span></LinkCard></section>}
      {marks.length > 0 && <section aria-labelledby="marks" className="mt-10"><h2 id="marks" className="mb-4 text-2xl">{t(S.marks)}</h2><ul className="grid gap-4 md:grid-cols-2">{marks.map((x) => <li key={x.id}><LinkCard to={`/lesson/${x.id}`} title={t(x.title)} icon={<Bookmark className="size-6" />} /></li>)}</ul></section>}
    </>
  )
}
export function SubjectPage() {
  const { subjectId } = useParams()
  useCatalogue()
  const subject = subjectById(subjectId)
  return subject ? <Subject key={subject.id} id={subject.id} /> : <Navigate to="/learn" replace />
}
function Subject({ id }: { id: string }) {
  const t = useT()
  const r = useRecord()
  const subject = subjectById(id)!
  const list = chaptersIn(id)
  const intro = t(S.subjectIntro, { n: list.length })
  usePage({ view: id, title: t(subject.title), intro: `${intro} ${list.map((c, i) => `${i + 1}: ${label(c, t)}.`).join(' ')}`, actions: [t(S.aN)], commands: useNumbered(list.map((c) => `/learn/${id}/${c.id}`)) })
  return (
    <>
      <PageHeader view={id} title={t(subject.title)} intro={intro} />
      <ol className="space-y-4">{list.map((c) => <li key={c.id}><LinkCard to={`/learn/${id}/${c.id}`} title={label(c, t)}><span className="text-muted">{t(S.topics, { n: topicsIn(c.id).length })}. {t(C.percent, { n: averageOf(r, topicsIn(c.id).map((x) => x.id)) })}{more(c, t)}</span></LinkCard></li>)}</ol>
    </>
  )
}
export function ChapterPage() {
  const { chapterId } = useParams()
  useCatalogue()
  const chapter = chapterById(chapterId)
  return chapter ? <ChapterView key={chapter.id} chapter={chapter} /> : <Navigate to="/learn" replace />
}
function ChapterView({ chapter }: { chapter: Chapter }) {
  const t = useT()
  const r = useRecord()
  const list = topicsIn(chapter.id)
  const downloads = useDownloads()
  const online = useOnline()
  useEffect(() => { learn.chapter(chapter.id) }, [chapter.id])
  const unsaved = list.filter((x) => downloads[x.id]?.state !== 'downloaded' || isOutdated(downloads[x.id]))
  const busy = list.some((x) => downloads[x.id]?.state === 'downloading')
  async function save() {
    let all = true
    for (const x of unsaved) all = await download(x.id) && all
    say('feedback', t(all ? S.saved : S.saveFailed))
  }
  const intro = `${t(S.chapterIntro, { n: list.length })}${more(chapter, t)}`
  usePage({ view: chapter.id, title: label(chapter, t), intro: `${intro} ${list.map((x, i) => `${i + 1}: ${t(x.title)}, ${t(C[statusOf(r.lessons[x.id])])}.`).join(' ')}`, actions: [t(S.aN)], commands: useNumbered(list.map((x) => `/lesson/${x.id}`)) })
  return (
    <>
      <PageHeader view={chapter.id} title={label(chapter, t)} intro={intro} />
      <ol className="space-y-4">{list.map((x) => { const p = r.lessons[x.id]; return <li key={x.id}><LinkCard to={`/lesson/${x.id}`} title={t(x.title)}><span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted"><StatusBadge status={statusOf(p)} /><span>{t(C.percent, { n: percent(p) })}{p && `, ${t(S.opened, { d: formatDate(p.lastAt) })}`}</span></span></LinkCard></li> })}</ol>
      {unsaved.length ? <Button className="mt-6" disabled={!online || busy} onClick={() => void save()}><Download aria-hidden className="size-5" />{t(S.save)}</Button> : <p className="mt-6 text-good">{t(S.saved)}</p>}
      {list.some((x) => x.demo) && <div className="mt-6"><Note>{t(C.sampleLesson)}</Note></div>}
    </>
  )
}
