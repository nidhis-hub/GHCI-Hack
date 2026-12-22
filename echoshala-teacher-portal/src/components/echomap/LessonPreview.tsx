import { useState } from 'react'
import type { EchoMapContent } from '../../../shared/echomap.ts'
import { LANGUAGE_NAMES, type Language } from '../../../shared/portal.ts'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Field } from '../ui/Field.tsx'

/** A reading script in lesson order. It is not the student player. */
export function LessonPreview({ topic, content, onClose }: { topic: string; content: EchoMapContent; onClose: () => void }) {
  const t = useWords()
  const [language, setLanguage] = useState<Language>(useSession().teacher.settings.explanationLanguage)
  const steps: { title: string; lines: string[]; translated?: boolean }[] = [
    ...content.concepts.items.map((c) => ({ title: `${language === 'en' ? c.name : language === 'mr' ? c.nameMr : c.nameHi}${language !== 'en' && c.keyTerm ? ` (${c.keyTerm})` : ''}`, lines: Object.values(c.text[language]), translated: true })),
    ...content.diagrams.items.map((d) => ({ title: `Explore: ${d.title}`, lines: [d.introduction, ...d.parts.map((p) => `${p.label}${language === 'mr' && p.labelMr ? ` (${p.labelMr})` : ''}. ${p.position}. ${p.function}.`)] })),
    ...content.graphs.items.map((g) => ({ title: `Listen: ${g.title}`, lines: [`${g.xLabel} in ${g.xUnit}, against ${g.yLabel} in ${g.yUnit}.`, g.pattern] })),
    ...content.equations.items.map((e) => ({ title: `Equation: ${e.title}`, lines: [e.spoken, e.operators, ...e.symbols.map((s) => `${s.symbol} is ${s.meaning}${s.unit ? `, in ${s.unit}` : ''}.`), e.example] })),
    ...content.tables.items.map((t) => ({ title: `Table: ${t.title}`, lines: [`Headings: ${t.headings.join(', ')}.`, t.pattern, ...t.rows.map((r) => `${r.join(', ')}.`)] })),
    ...content.learning.questions.map((q) => ({ title: 'Question', lines: [q.question, ...q.options.map((o, i) => `Press ${i + 1} for ${o}.`)] })),
  ]
  return (
    <Dialog wide title={t('preview.title', { topic })} onClose={onClose}>
      <p className="mb-4 text-muted">{t('preview.note')}</p>
      <div className="mb-6 max-w-56">
        <Field label={t('preview.language')}>{(p) => <select {...p} className="field" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>{Object.entries(LANGUAGE_NAMES).map(([k, v]) => <option key={k} value={k} lang={k}>{v}</option>)}</select>}</Field>
      </div>
      <ol className="space-y-5">
        {steps.map((step, i) => (
          <li key={i} lang={step.translated ? language : 'en'} className="border-l-4 border-cyan pl-4">
            <h3 className="text-lg">{step.title}</h3>
            {step.lines.filter(Boolean).map((line, k) => <p key={k}>{line}</p>)}
          </li>
        ))}
      </ol>
    </Dialog>
  )
}
