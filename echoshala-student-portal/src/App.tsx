import { useEffect, useState, useSyncExternalStore } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { announcement } from './audio/index.ts'
import { AppShell } from './components/layout/AppShell.tsx'
import { Button } from './components/ui/Button.tsx'
import { C, useT } from './i18n/index.ts'
import { closeRecord, onPending, openRecord, useMaybeRecord } from './learning/record.ts'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { ChapterPage, LearnPage, SubjectPage } from './pages/LearnPages.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { OfflinePage } from './pages/OfflinePage.tsx'
import { ConceptPage, DiagnosticPage, RescuePage } from './pages/RescuePages.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { TwinPage } from './pages/TwinPage.tsx'
import { openDownloads } from './services/downloads.ts'
import { openCatalogue, useLibrary } from './services/library.ts'
import { closeQuestions, openQuestions } from './services/questions.ts'
import { installSync, refresh, sync } from './services/sync.ts'
import { useStore } from './state/createStore.ts'
import { sessionStore, useSettings, welcomedStore } from './state/settings.ts'
import { installNavigation } from './voice/navigate.ts'

/** The language page comes first at every opening, at any address. Signed-out students then sign in, and the others go on to where they were going. */
function Gate() {
  const t = useT()
  const student = useStore(sessionStore)
  const record = useMaybeRecord()
  const { ready, problem } = useLibrary()
  const chose = useStore(welcomedStore)
  if (!student || !chose) return <LoginPage key={student ? 'back' : 'new'} />
  if (record?.studentId === student.id && ready) return <AppShell />
  return problem ? <div role="alert" className="space-y-4 p-8"><p>{t(problem)}</p><Button onClick={() => void refresh()}>{t(C.retry)}</Button></div> : <p role="status" className="p-8">{t(C.loading)}</p>
}
/** On a device the student has not used before, their earlier work is fetched before anything is shown. */
async function openStudent(id: string) {
  void openCatalogue()
  void openQuestions(id)
  const known = await openRecord(id)
  const fetched = refresh()
  if (!known) await sync()
  void fetched
}
const Waiting = () => <p role="status" className="p-8">{useT()(C.loading)}</p>
const router = createBrowserRouter([{ element: <Gate />, children: [
  { path: '/', element: <DashboardPage /> }, { path: '/learn', element: <LearnPage /> }, { path: '/learn/:subjectId', element: <SubjectPage /> }, { path: '/learn/:subjectId/:chapterId', element: <ChapterPage /> },
  { path: '/lesson/:id', element: <LessonPage /> }, { path: '/rescue', element: <RescuePage /> }, { path: '/rescue/check/:topicId', element: <DiagnosticPage /> }, { path: '/rescue/:conceptId', element: <ConceptPage /> },
  { path: '/twin', element: <TwinPage /> }, { path: '/offline', element: <OfflinePage /> }, { path: '/settings', element: <SettingsPage /> }, { path: '*', element: <Navigate to="/" replace /> },
] }])

const darkQuery = matchMedia('(prefers-color-scheme: dark)')
const watchDark = (l: () => void) => { darkQuery.addEventListener('change', l); return () => darkQuery.removeEventListener('change', l) }

/** The only live region. It carries what EchoShala would otherwise say aloud. */
function Announcer() {
  const { text, id } = useStore(announcement)
  return <div aria-live="polite" role="status" className="sr-only"><p key={id}>{text}</p></div>
}
export default function App() {
  const s = useSettings()
  const studentId = useStore(sessionStore)?.id
  const [opened, setOpened] = useState<string>()
  const systemDark = useSyncExternalStore(watchDark, () => darkQuery.matches)
  useEffect(() => {
    const root = document.documentElement
    root.lang = s.language
    root.dataset.text = s.textSize
    root.dataset.explore = s.mode === 'voice' || s.mode === null ? 'on' : 'off'
    root.dataset.motion = s.reduceMotion ? 'reduce' : 'full'
    root.dataset.theme = s.theme === 'dark' || (s.theme === 'system' && systemDark) ? 'dark' : 'light'
  }, [s, systemDark])
  useEffect(installNavigation, [])
  useEffect(() => { void openDownloads(); void refresh() }, [])
  useEffect(() => installSync(onPending), [])
  useEffect(() => {
    if (studentId) void openStudent(studentId).then(() => setOpened(studentId))
    else { closeRecord(); closeQuestions(); void router.navigate('/', { replace: true }) }
  }, [studentId])
  return (
    <>
      {studentId && opened !== studentId ? <Waiting /> : <RouterProvider router={router} />}
      <Announcer />
    </>
  )
}
