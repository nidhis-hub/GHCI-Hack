import { CircleCheck, CircleDashed, CircleMinus, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { VerificationReport } from '../../../shared/echomap.ts'
import { useDates, useWords } from '../../hooks/language.ts'
import { Button } from '../ui/Button.tsx'

const looks: Record<VerificationReport['checks'][number]['result'], [LucideIcon, string]> = {
  passed: [CircleCheck, 'text-good'], attention: [TriangleAlert, 'text-warn'], 'not needed': [CircleMinus, 'text-muted'], 'not checked': [CircleDashed, 'text-muted'],
}

/** What the last check found. It points out problems, and never says a lesson is right. */
export function ReportPanel({ report, closed, busy, onCheck }: { report: VerificationReport; closed: boolean; busy: boolean; onCheck: () => void }) {
  const t = useWords()
  const { time } = useDates()
  const attention = report.checks.filter((c) => c.result === 'attention').length
  const say = (c: VerificationReport['checks'][number]) =>
    c.result === 'attention' ? t('report.attention', { n: c.count }) : t(c.result === 'passed' ? 'report.passed' : c.result === 'not needed' ? 'report.notNeeded' : 'report.notChecked')
  return (
    <details className="panel px-5 py-2">
      <summary className="min-h-11 py-2 font-medium text-link">{t('report.title')}: {attention ? t('report.summary', { n: attention }) : t('report.clear')}</summary>
      <div className="space-y-3 pb-3">
        <p className="text-muted">{t('report.note')}</p>
        <ul className="divide-y divide-line">
          {report.checks.map((c) => {
            const [Icon, look] = looks[c.result]
            return (
              <li key={c.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <Icon aria-hidden className={`size-5 shrink-0 ${look}`} />
                <span className="min-w-0 flex-1">{t(`check.${c.key}`)}</span>
                <span className={`text-sm ${look}`}>{say(c)}</span>
              </li>
            )
          })}
        </ul>
        <p className="text-sm text-muted">{t('report.made', { time: time(report.at), name: report.by })} {report.aiStatus === 'checked' ? t('report.aiChecked', { model: report.checker ?? '' }) : t(report.aiStatus === 'failed' ? 'report.aiFailed' : 'report.aiNone')}</p>
        {!report.current && <p className="font-medium text-warn">{t('report.old')}</p>}
        {!closed && <Button disabled={busy} onClick={onCheck}>{t('report.again')}</Button>}
      </div>
    </details>
  )
}
