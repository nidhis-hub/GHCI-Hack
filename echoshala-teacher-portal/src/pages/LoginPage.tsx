import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { LANGUAGE_NAMES, type Language, type Teacher } from '../../shared/portal.ts'
import { ErrorNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { Logo } from '../components/ui/Logo.tsx'
import { setLanguage, useLanguage, useWords } from '../hooks/language.ts'
import type { Config } from '../hooks/session.ts'
import { api, messageOf } from '../lib/api.ts'

export function LoginPage({ config, onSignIn }: { config: Config; onSignIn: (teacher: Teacher) => void }) {
  const language = useLanguage()
  const t = useWords()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { document.title = `${t('login.signIn')} · ${t('app.name')}` }, [t])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onSignIn(await api.post<Teacher>('/auth/login', { email, password, language }))
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-[1.1fr_1fr]">
      <section className="relative isolate flex flex-col justify-center overflow-hidden bg-navy px-6 py-12 text-white sm:px-12 lg:px-16">
        <svg aria-hidden viewBox="0 0 600 300" className="absolute inset-x-0 bottom-0 -z-10 hidden w-full opacity-35 lg:block" fill="none" stroke="#079FE8" strokeWidth="26">
          {[70, 140, 210, 280].map((r) => <path key={r} d={`M${300 - r} 310a${r} ${r} 0 0 1 ${2 * r} 0`} />)}
        </svg>
        <h1 className="max-w-xl text-3xl leading-tight text-white sm:text-5xl">{t('login.welcome')}</h1>
        <p className="mt-5 max-w-lg text-lg text-[#d5e4f5]">{t('login.intro')}</p>
        <div className="hidden h-56 lg:block" />
      </section>
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Logo width={220} />
          <form onSubmit={submit} className="mt-10 space-y-5">
            <Field label={t('common.language')}>
              {(p) => (
                <select {...p} className="field" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                  {Object.entries(LANGUAGE_NAMES).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
                </select>
              )}
            </Field>
            <Field label={t('login.email')}>{(p) => <input {...p} type="email" required autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
            <Field label={t('login.password')}>
              {(p) => (
                <div className="relative">
                  <input {...p} type={visible ? 'text' : 'password'} required autoComplete="current-password" className="field pr-12" value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" onClick={() => setVisible(!visible)} aria-label={t(visible ? 'login.hide' : 'login.show')} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-muted">
                    {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                  </button>
                </div>
              )}
            </Field>
            {error && <ErrorNote message={error} />}
            <FlowButton type="submit" disabled={busy} className="w-full">{t('login.signIn')}</FlowButton>
            <a href="/reset-password" className="inline-block min-h-11 py-2 font-medium text-link underline">{t('login.forgot')}</a>
          </form>
          {config.demoLogin && (
            <div className="mt-8 rounded-xl bg-sky p-4 text-sm">
              <p className="font-medium">{t('login.demo')}</p>
              <p className="mt-1 break-words">{config.demoLogin.email}<br />{config.demoLogin.password}</p>
              <button type="button" className="mt-2 min-h-8 font-medium text-link underline" onClick={() => { setEmail(config.demoLogin!.email); setPassword(config.demoLogin!.password) }}>{t('login.fill')}</button>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
