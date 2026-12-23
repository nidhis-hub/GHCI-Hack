import { useCallback, useEffect, useMemo, useState } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import type { Teacher } from '../shared/portal.ts'
import { AppShell } from './components/layout/AppShell.tsx'
import { ErrorNote } from './components/ui/Feedback.tsx'
import { SessionContext, type Config } from './hooks/session.ts'
import { setLanguage, useWords } from './hooks/language.ts'
import { showTheme, useSystemDark } from './hooks/theme.ts'
import type { Key } from './i18n/en.ts'
import type { Vars } from './i18n/translate.ts'
import { api, ApiError, messageOf } from './lib/api.ts'
import { AssignmentsPage } from './pages/AssignmentsPage.tsx'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { LibraryPage } from './pages/LibraryPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { NewMapPage } from './pages/NewMapPage.tsx'
import { GeneralSettingsPage } from './pages/GeneralSettingsPage.tsx'
import { PrivacySettingsPage } from './pages/PrivacySettingsPage.tsx'
import { ProfilePage } from './pages/ProfilePage.tsx'
import { QuestionsPage } from './pages/QuestionsPage.tsx'
import { ResetPasswordPage } from './pages/ResetPasswordPage.tsx'
import { ReviewPage } from './pages/ReviewPage.tsx'
import { StudentPage } from './pages/StudentPage.tsx'
import { StudentsPage } from './pages/StudentsPage.tsx'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/echomaps', element: <LibraryPage /> },
      { path: '/echomaps/new', element: <NewMapPage /> },
      { path: '/echomaps/:id', element: <ReviewPage /> },
      { path: '/students', element: <StudentsPage /> },
      { path: '/students/:id', element: <StudentPage /> },
      { path: '/assignments', element: <AssignmentsPage /> },
      { path: '/questions', element: <QuestionsPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/settings', element: <Navigate to="/settings/general" replace /> },
      { path: '/settings/general', element: <GeneralSettingsPage /> },
      { path: '/settings/privacy', element: <PrivacySettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  const [config, setConfig] = useState<Config | null>(null)
  const [teacher, setTeacher] = useState<Teacher | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<{ key: Key; vars?: Vars } | null>(null)
  const t = useWords()

  const start = useCallback(() => {
    const me = api.get<Teacher>('/auth/me').catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return null
      throw e
    })
    Promise.all([api.get<Config>('/config'), me]).then(
      ([c, t]) => { setConfig(c); setTeacher(t); setError(null) },
      (e: unknown) => setError(messageOf(e)),
    )
  }, [])
  useEffect(start, [start])

  useEffect(() => {
    const end = () => setTeacher(null)
    window.addEventListener('session-ended', end)
    return () => window.removeEventListener('session-ended', end)
  }, [])

  const settings = teacher?.settings
  useEffect(() => {
    if (!settings) return
    const root = document.documentElement.dataset
    root.text = settings.textSize
    root.motion = settings.reduceMotion ? 'reduce' : 'full'
    root.readable = settings.readable ? 'on' : 'off'
    root.density = settings.density
  }, [settings])

  const language = settings?.language
  useEffect(() => {
    if (language) setLanguage(language)
  }, [language])

  // Signed out, the page keeps the last language and theme used on this device.
  const theme = settings?.theme
  const systemDark = useSystemDark()
  useEffect(() => {
    if (theme) showTheme(theme, systemDark)
  }, [theme, systemDark])

  const notify = useCallback((key: Key, vars?: Vars) => setMessage({ key, vars }), [])
  const keepMessages = settings?.keepMessages
  useEffect(() => {
    if (keepMessages) return
    const timer = window.setTimeout(() => setMessage(null), 6000)
    return () => window.clearTimeout(timer)
  }, [message, keepMessages])

  const session = useMemo(() => (teacher && config ? { teacher, config, setTeacher, notify } : null), [teacher, config, notify])

  if (location.pathname === '/reset-password') return <ResetPasswordPage />
  if (error) return <main className="mx-auto max-w-xl p-8"><ErrorNote message={error} onRetry={start} /></main>
  if (!config) return <p role="status" className="p-8 text-muted">{t('common.loading')}</p>
  if (!session) return <LoginPage config={config} onSignIn={setTeacher} />
  return (
    <SessionContext value={session}>
      <RouterProvider router={router} />
      <div role="status" className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center">
        {message && (
          <p className="pointer-events-auto flex items-center gap-4 rounded-xl bg-brand px-5 py-3 text-on-brand shadow-lg">
            {t(message.key, message.vars)}
            {keepMessages && <button type="button" className="min-h-8 font-medium underline" onClick={() => setMessage(null)}>{t('common.dismiss')}</button>}
          </p>
        )}
      </div>
    </SessionContext>
  )
}
