import { CircleCheck, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LANGUAGE_NAMES, type StudentDetail } from '../../../shared/portal.ts'
import { useServerWords, useWords } from '../../hooks/language.ts'

/** For a blind student: can each approved lesson be used without sight? */
export function MaterialsPanel({ detail: { student, materials } }: { detail: StudentDetail }) {
  const t = useWords()
  const say = useServerWords()
  const language = LANGUAGE_NAMES[student.language]
  return (
    <section aria-labelledby="materials" className="panel p-5">
      <h2 id="materials" className="text-2xl">{t('materials.title')}</h2>
      <p className="mt-1 mb-4 text-muted">{t('materials.intro', { name: student.alias })}</p>
      {materials.length === 0 ? <p>{t('materials.none')}</p> : (
        <ul className="space-y-5">
          {materials.map((m) => (
            <li key={m.mapId}>
              <h3 className="mb-1 text-lg"><Link lang="en" to={`/echomaps/${m.mapId}`} className="underline decoration-line underline-offset-4 hover:decoration-heading">{m.topic}</Link></h3>
              <ul className="space-y-1.5">
                {[
                  ...m.items.map((i) => ({ name: say('gap', i.name), note: i.gaps.length ? i.gaps.map((g) => say('gap', g)).join('; ') : t('materials.explained'), ok: i.gaps.length === 0 })),
                  { name: t('materials.explanations'), note: t(m.explanationsInLanguage ? 'materials.available' : 'materials.incomplete', { language }), ok: m.explanationsInLanguage },
                  ...(student.language !== 'en' && m.items.length ? [{ name: t('materials.wording'), note: t('materials.englishOnly', { language }), ok: false }] : []),
                  { name: t('materials.audio'), note: t('materials.noAudio'), ok: false },
                ].map(({ name, note, ok }) => (
                  <li key={name} className="flex gap-2">
                    {ok ? <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-good" /> : <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />}
                    <span><span className="sr-only">{t(ok ? 'materials.ready' : 'materials.attention')} </span><strong className="font-medium">{name}:</strong> {note}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
