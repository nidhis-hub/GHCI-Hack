import { useEffect, useState, type FormEvent } from 'react'
import { ErrorNote } from '../components/ui/Feedback.tsx'
import { Field } from '../components/ui/Field.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { Logo } from '../components/ui/Logo.tsx'
import { useWords } from '../hooks/language.ts'
import { api, messageOf } from '../lib/api.ts'

// The emailed link puts its one-time token after the #, so it is never sent to a server in an address.
function takeToken(): string {
  const token = new URLSearchParams(location.hash.slice(1)).get('access_token') ?? ''
  if (location.hash) history.replaceState(null, '', location.pathname)
  return token
}
const token = location.pathname === '/reset-password' ? takeToken() : ''

/** Asks for a link, or takes the new password when opened from one. */
export function ResetPasswordPage() {
  const t = useWords()
  const [value, setValue] = useState('')
  const [state, setState] = useState<'form' | 'busy' | 'done'>('form')
  const [error, setError] = useState<string | null>(null)
  const title = t(token ? 'reset.newTitle' : 'reset.title')
  useEffect(() => { document.title = `${title} · ${t('app.name')}` }, [title, t])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setState('busy')
    setError(null)
    try {
      if (token) await api.post('/auth/password/reset', { token, next: value })
      else await api.post('/auth/password/forgot', { email: value })
      setState('done')
    } catch (e) {
      setError(messageOf(e))
      setState('form')
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-surface px-6 py-12">
      <div className="w-full max-w-sm">
        <Logo width={220} />
        <h1 className="mt-10 text-2xl">{title}</h1>
        {state === 'done' ? <p role="status" className="mt-4">{t(token ? 'reset.done' : 'reset.sent')}</p> : (
          <form onSubmit={submit} className="mt-4 space-y-5">
            {!token && <p className="text-muted">{t('reset.intro')}</p>}
            {token
              ? <Field key="new" label={t('reset.new')}>{(p) => <input {...p} type="password" required minLength={10} maxLength={200} autoComplete="new-password" className="field" value={value} onChange={(e) => setValue(e.target.value)} />}</Field>
              : <Field key="email" label={t('login.email')}>{(p) => <input {...p} type="email" required autoComplete="username" className="field" value={value} onChange={(e) => setValue(e.target.value)} />}</Field>}
            {error && <ErrorNote message={error} />}
            <FlowButton type="submit" disabled={state === 'busy'} className="w-full">{t(token ? 'reset.save' : 'reset.send')}</FlowButton>
          </form>
        )}
        <a href="/" className="mt-6 inline-block min-h-11 py-2 font-medium text-link underline">{t('reset.back')}</a>
      </div>
    </main>
  )
}
