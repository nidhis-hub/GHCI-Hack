import { Download } from 'lucide-react'
import { HEART, HEART_QUESTIONS, partById, type HeartOption, type Words } from '../../../shared/heart.ts'
import { tactileHeart, tactileKey } from '../../../shared/heartTactile.ts'
import { useWords } from '../../hooks/language.ts'
import { buttonStyles } from '../ui/buttonStyles.ts'

const LANGUAGES = ['en', 'mr', 'hi'] as const
const Each = ({ of }: { of: Words[] }) => <>{LANGUAGES.map((l) => <p key={l} lang={l}>{of.map((w) => w[l].replace(/([^.।?!])$/, l === 'hi' ? '$1।' : '$1.')).join(' ')}</p>)}</>
const file = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
const optionOf = (o: HeartOption): Words[] => ('part' in o ? [partById(o.part)!.name] : [o.text, o.why])

/** What approving the heart covers beyond its parts list: the longer words, the questions and the tactile pages. */
export function HeartReview() {
  const t = useWords()
  const link = `${buttonStyles.secondary} no-underline`
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{t('visual.translations')}</p>
      <details>
        <summary className="font-medium text-heading">{t('visual.heartText')}</summary>
        <dl className="mt-3 space-y-4">
          {HEART.map((p) => <div key={p.id}><dt className="font-medium">{p.letter}. <span lang="en">{p.name.en}</span> · <span lang="mr">{p.name.mr}</span> · <span lang="hi">{p.name.hi}</span></dt><dd className="mt-1 space-y-1 text-muted"><Each of={[p.position, p.short, p.long, p.touch]} /></dd></div>)}
        </dl>
      </details>
      <details>
        <summary className="font-medium text-heading">{t('visual.heartQuiz')}</summary>
        <ol className="mt-3 list-decimal space-y-5 pl-5">
          {HEART_QUESTIONS.map((q) => (
            <li key={q.id}>
              <div className="font-medium"><Each of={[q.ask]} /></div>
              <ul className="mt-2 list-disc space-y-2 pl-5">{q.options.map((o, i) => <li key={i}>{i === q.answer && <strong>{t('visual.rightAnswer')}</strong>}<Each of={optionOf(o)} /></li>)}</ul>
              <div className="mt-2 text-muted"><Each of={[q.explain]} /></div>
            </li>
          ))}
        </ol>
      </details>
      <div>
        <p className="mb-2">{t('visual.heartTouch')}</p>
        <div className="flex flex-wrap gap-3">
          <a className={link} download="heart-tactile.svg" href={file(tactileHeart())}><Download aria-hidden className="size-5" />{t('visual.heartPage')}</a>
          <a className={link} download="heart-tactile-key.svg" href={file(tactileKey())}><Download aria-hidden className="size-5" />{t('visual.heartKey')}</a>
        </div>
      </div>
    </div>
  )
}
