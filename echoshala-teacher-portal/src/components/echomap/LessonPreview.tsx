import { useState } from 'react'
import type { EchoMapContent } from '../../../shared/echomap.ts'
import { compileLesson } from '../../../shared/lesson.ts'
import { LANGUAGE_NAMES, type Language } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Field } from '../ui/Field.tsx'

/** The script the recordings are made from, in lesson order. It is not the student player. */
export function LessonPreview({ topic, content, onClose }: { topic: string; content: EchoMapContent; onClose: () => void }) {
  const t = useWords()
  const [language, setLanguage] = useState<Language>(useSession().teacher.settings.explanationLanguage)
  const steps = compileLesson(content, { topic }, language)
  return (
    <Dialog wide title={t('preview.title', { topic })} onClose={onClose}>
      <p className="mb-4 text-muted">{t('preview.note')}</p>
      <div className="mb-6 max-w-56">
        <Field label={t('preview.language')}>{(p) => <select {...p} className="field" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>{Object.entries(LANGUAGE_NAMES).map(([k, v]) => <option key={k} value={k} lang={k}>{v}</option>)}</select>}</Field>
      </div>
      <ol className="space-y-5">
        {steps.map((step) => (
          <li key={step.key} lang={step.spoken} className="border-l-4 border-cyan pl-4">
            <h3 className="text-lg">{step.title}</h3>
            {step.lines.map((line) => <p key={line.key}>{line.text}</p>)}
          </li>
        ))}
      </ol>
    </Dialog>
  )
}
