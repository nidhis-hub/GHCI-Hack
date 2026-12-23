import { useEffect, useState } from 'react'
import { LANGUAGE_NAMES, type Language, type LessonAudio } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { useResource } from '../../hooks/useResource.ts'
import { api, messageOf } from '../../lib/api.ts'
import { Button } from '../ui/Button.tsx'
import { ErrorNote } from '../ui/Feedback.tsx'

/** The lesson made from the approved version, and its recordings. */
export function AudioPanel({ mapId }: { mapId: string }) {
  const t = useWords()
  const { notify } = useSession()
  const { data, error, reload, setData } = useResource<LessonAudio>(`/audio/${mapId}`)
  const [language, setLanguage] = useState<Language>('en')
  const [problem, setProblem] = useState<string | null>(null)
  const preparing = data?.readiness === 'preparing'
  useEffect(() => {
    if (!preparing) return
    const timer = window.setInterval(reload, 3000)
    return () => window.clearInterval(timer)
  }, [preparing, reload])
  if (!data) return error ? <ErrorNote message={error} onRetry={reload} /> : null

  async function make() {
    setProblem(null)
    try {
      setData(await api.post<LessonAudio>(`/audio/${mapId}/generate`))
      notify('audio.started')
    } catch (e) {
      setProblem(messageOf(e))
    }
  }
  const ready = data.segments.filter((s) => s.status === 'ready' && s.language === language)
  return (
    <section aria-labelledby="audio-heading" className="panel space-y-3 px-5 py-4">
      <h2 id="audio-heading" className="text-lg">{t('audio.title', { n: data.version })}</h2>
      <p role="status">{preparing ? t('audio.preparing') : data.readiness === 'ready' ? t('audio.ready') : data.provider ? t('audio.textOnly') : t('audio.noService')}</p>
      {data.error && <ErrorNote message={data.error} />}
      {data.languages.length > 0 && data.provider && (
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
          {data.languages.map((l) => <li key={l.language}><span lang={l.language}>{LANGUAGE_NAMES[l.language]}</span>: {t('audio.count', { ready: l.ready, n: l.total })}</li>)}
        </ul>
      )}
      {problem && <ErrorNote message={problem} />}
      {data.readiness === 'text only' && data.provider && <Button onClick={() => void make()}>{t('audio.make')}</Button>}
      {data.segments.some((s) => s.status === 'ready') && (
        <details>
          <summary className="min-h-11 py-2 font-medium text-link">{t('audio.listen')}</summary>
          <div role="group" aria-label={t('common.language')} className="my-3 flex flex-wrap gap-2">
            {data.languages.map((l) => <Button key={l.language} lang={l.language} variant={language === l.language ? 'primary' : 'secondary'} aria-pressed={language === l.language} onClick={() => setLanguage(l.language)}>{LANGUAGE_NAMES[l.language]}</Button>)}
          </div>
          <ol className="max-h-96 divide-y divide-line overflow-y-auto">
            {ready.map((s) => (
              <li key={s.id} className="py-3">
                <p lang={s.spokenLanguage}>{s.text}</p>
                {s.spokenLanguage !== s.language && <p className="text-sm text-muted">{t('audio.english')}</p>}
                <audio controls preload="none" aria-label={s.text.slice(0, 80)} src={`/api/v1/audio/files/${s.id}`} className="mt-2 h-10 w-full max-w-md" />
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  )
}
