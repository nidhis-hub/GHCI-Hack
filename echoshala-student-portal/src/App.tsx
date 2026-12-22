import { useEffect, useSyncExternalStore } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { announcement } from './audio/index.ts'
import { AppShell } from './components/layout/AppShell.tsx'
import { C, useT } from './i18n/index.ts'
import { closeRecord, openRecord, useMaybeRecord } from './learning/record.ts'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { ChapterPage, LearnPage, SubjectPage } from './pages/LearnPages.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { OfflinePage } from './pages/OfflinePage.tsx'
import { ConceptPage, DiagnosticPage, RescuePage } from './pages/RescuePages.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { TwinPage } from './pages/TwinPage.tsx'
import { openDownloads } from './services/downloads.ts'
import { useStore } from './state/createStore.ts'
import { sessionStore, useSettings } from './state/settings.ts'
import { installTapGuide } from './voice/tapGuide.ts'

/** Signed-out students see the welcome and sign-in, at any address. */
function Gate() {
  const t = useT()
  const student = useStore(sessionStore)
  const record = useMaybeRecord()
  if (!student) return <LoginPage />
  return record?.studentId === student ? <AppShell /> : <p role="status" className="p-8">{t(C.loading)}</p>
}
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
  const student = useStore(sessionStore)
  const systemDark = useSyncExternalStore(watchDark, () => darkQuery.matches)
  useEffect(() => {
    const root = document.documentElement
    root.lang = s.language
    root.dataset.text = s.textSize
    root.dataset.motion = s.reduceMotion ? 'reduce' : 'full'
    root.dataset.theme = s.theme === 'dark' || (s.theme === 'system' && systemDark) ? 'dark' : 'light'
  }, [s, systemDark])
  useEffect(installTapGuide, [])
  useEffect(() => { void openDownloads() }, [])
  useEffect(() => {
    if (student) void openRecord(student)
    else { closeRecord(); void router.navigate('/', { replace: true }) }
  }, [student])
  return (
    <>
      <RouterProvider router={router} />
      <Announcer />
    </>
  )
}
