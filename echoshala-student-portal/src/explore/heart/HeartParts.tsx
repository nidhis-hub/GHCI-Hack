// Exploring one layer part by part: the picture, one card for the chosen part, and the list. Everything works without the picture.
import { ChevronLeft, ChevronRight, Hand, LogOut, RotateCcw, Volume2 } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Choices, Toggle, Words } from '../../components/ui/bits.tsx'
import { useT } from '../../i18n/index.ts'
import { BODY, LUNGS, RELATION_LABELS, partById } from '../../shared.ts'
import { changeSettings, useSettings } from '../../state/settings.ts'
import { useGuideLayer } from '../../voice/guide.ts'
import { onPhone } from '../../voice/navigate.ts'
import { HeartPad, type Reach } from './HeartPad.tsx'
import { SoundsList } from './HeartTour.tsx'
import { VIEWS, isActive, layerOf, nearby, step, taught, viewsOf, type Arrow, type Stage, type ViewName } from './logic.ts'
import { againOr, around, instruct, pass, stops, tell, useEscape, type LessonWords } from './tell.ts'
import { W } from './words.ts'

export type Met = (id: string, how: 'passed' | 'met' | 'again') => void
const ARROWS = ['ArrowDown', 'ArrowUp']

export function HeartParts({ stage, words, onMet }: { stage: Stage; words: LessonWords; onMet: Met }) {
  const t = useT()
  const { mode, exploreSounds } = useSettings()
  const [guided, setGuided] = useState(true)
  const [id, setId] = useState<string | null>(null)
  const [connects, setConnects] = useState(false)
  const [finger, setFinger] = useState(false)
  const [view, setView] = useState<ViewName>('whole')
  // Here a finger always explores, so there is nothing to turn on.
  const always = onPhone && mode === 'voice'
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const part = id ? partById(id)! : null
  const order = taught(stage)
  const at = id ? order.indexOf(id) : -1

  const about = (x: string) => (guided ? `${words.name(x)}. ${words.position(x)}. ${words.short(x)}.${words.place(x, stage)}` : `${words.name(x)}.`)
  /** `card` takes the student to the part's card. A screen reader then reads it, so nothing else speaks. */
  function open(x: string, { card = false, before = '' } = {}) {
    setId(x)
    onMet(x, 'met')
    const moves = card && document.activeElement !== heading.current
    if (moves) requestAnimationFrame(() => heading.current?.focus())
    if (!moves || mode !== 'reader' || before) tell(`${before} ${moves && mode === 'reader' ? '' : about(x)}`.trim())
  }
  const next = () => (at + 1 < order.length ? open(order[at + 1]) : tell(t(stage === 'extra' ? W.endExtra : stage === 4 ? W.endAll : W.end)))
  const previous = () => open(order[Math.max(0, at - 1)])
  const longer = (x = id) => { if (x) onMet(x, 'again'); tell(x ? words.full(x, stage) : words.intro) }
  const shorter = () => { if (id) onMet(id, 'again'); tell(id ? words.brief(id) : words.intro) }
  const whole = () => tell(words.whole(stage))
  function leave() {
    const was = id
    setId(null)
    setConnects(false)
    tell(t(W.left_))
    requestAnimationFrame(() => (list.current?.querySelector<HTMLElement>(`[data-id="${was}"]`) ?? list.current?.querySelector('button'))?.focus())
  }
  function setFingerMode(on: boolean) {
    setFinger(on)
    if (on) instruct(`${t(W.fingerHow)}${mode === 'reader' ? ` ${t(W.reader)}` : ''}`)
    else { instruct(t(W.fingerLeft)) }
  }
  useEscape(finger, () => setFingerMode(false))

  function onReach({ id: x, from, behind, tap }: Reach) {
    if (!x) return pass(t(W.outside))
    setId(x)
    onMet(x, tap ? 'met' : 'passed')
    const crossed = behind.length ? t(W.behind, { x: words.names(behind) }) : ''
    if (x === from && !tap) return pass(crossed)
    pass(`${words.name(x)}. ${crossed || (guided ? `${stage === 'extra' || stage === 4 ? `${words.transition(from, x)}${words.place(x, stage)}` : `${words.short(x)}.`}` : '')}`)
  }
  function onKey(e: KeyboardEvent) {
    if (!id || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Enter' && e.target === heading.current) { e.preventDefault(); longer(); return }
    if (e.key === 'Escape' && !finger) { setTimeout(leave, 30); return }
    if (!ARROWS.includes(e.key)) return
    e.preventDefault()
    const to = step(id, e.key as Arrow, stage)
    open(to.id, { card: true, before: to.through ? t(W[to.through]) : '' })
  }
  useGuideLayer({ actions: W.a.map((a) => t(a)), commands: { start: () => open(order[0]), next, previous, explain: longer, longer, shorter, whole, exit: () => (finger ? setFingerMode(false) : leave()) } })

  const also = layerOf(stage)?.also ?? []
  const groups: [string, string[]][] = [...(stage === 4 ? ([1, 2, 3] as const).map((n): [string, string[]] => [t(layerOf(n)!.title), taught(n)]) : [['', order] as [string, string[]]]), ...(also.length ? [[t(W.joins), also] as [string, string[]]] : [])]
  const goTo = (x: string) => <li key={x}>{isActive(stage, x) ? <Button onClick={() => open(x, { card: true })}>{words.name(x)}</Button> : <span className="inline-flex min-h-12 items-center px-2">{x === 'body' ? t(BODY.name) : x === 'lungs' ? t(LUNGS.name) : words.name(x)}</span>}</li>
  const group = (label: string, ids: string[]) => ids.length > 0 && <div key={label}><h5 className="mb-1 text-sm font-medium text-muted">{label}</h5><ul className="flex flex-wrap gap-2">{ids.map(goTo)}</ul></div>

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0">
        <HeartPad on={finger} current={id} stage={stage} view={VIEWS[view]} onReach={onReach} onDouble={(x) => { setId(x); longer(x) }} onClick={(x) => open(x)} />
        {!always && <Button data-direct className="mt-3 w-full" aria-pressed={finger} onClick={() => setFingerMode(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? W.fingerOff : W.finger)}</Button>}
        {always && <p className="mt-2 text-sm text-muted">{t(W.fingerAlways)}</p>}
        {(finger || mode === 'reader') && <p className="mt-2 text-sm text-muted">{finger ? t(W.fingerHow) : ''} {mode === 'reader' ? t(W.reader) : ''}</p>}
        <div className="mt-4 space-y-3">
          <Choices legend={t(W.zoom)} value={view} options={viewsOf(stage).map((v) => [v, t(W.views[v])])} onChange={(v) => { setView(v); tell(t(W.zoomed, { x: t(W.views[v]) })) }} />
          <Toggle label={t(W.sounds)} checked={exploreSounds} onChange={(on) => changeSettings({ exploreSounds: on })} />
          <details><summary className="min-h-12 cursor-pointer content-center font-medium text-link">{t(W.learnSounds)}</summary><div className="mt-2"><SoundsList /></div></details>
        </div>
      </div>
      <div className="min-w-0 space-y-5">
        <Choices legend={t(W.how)} value={guided ? 'guided' : 'free'} options={[['guided', t(W.guided)], ['free', t(W.free)]]} onChange={(v) => setGuided(v === 'guided')} />
        <div className="flex flex-wrap gap-3">
          <Button onClick={whole}><Volume2 aria-hidden className="size-5" />{t(W.whole)}</Button>
          <Button onClick={() => againOr(t(W.a[0]))}><RotateCcw aria-hidden className="size-5" />{t(W.again)}</Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button disabled={at < 1} onClick={previous}><ChevronLeft aria-hidden className="size-5" />{t(W.prev)}</Button>
          <Button variant="primary" onClick={next}>{t(W.next)}<ChevronRight aria-hidden className="size-5" /></Button>
        </div>

        {part && id ? (
          <section data-card aria-label={words.name(id)} onKeyDown={onKey} className="space-y-3 rounded-xl bg-canvas p-4">
            <div>
              <h4 ref={heading} tabIndex={0} className="rounded text-lg font-semibold text-heading"><span className="sr-only">{part.letter}. </span><span aria-hidden>{part.letter} · </span><Words>{t(part.label).replace(t(part.name), words.name(id))}</Words></h4>
              <p className="text-sm text-muted">{at < 0 ? t(W.joins) : t(W.count, { n: at + 1, all: order.length })}</p>
              <p className="mt-2 text-muted"><Words>{stops(`${words.position(id)}.`)}</Words></p>
              <p className="mt-2"><Words>{stops(`${words.short(id)}.`)}</Words> {t(part.long)}{words.place(id, stage)} {part.oxygen && t(W[part.oxygen])}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={shorter}>{t(W.short)}</Button><Button onClick={() => longer()}>{t(W.long)}</Button>
              <Button aria-expanded={connects} onClick={() => { setConnects(!connects); if (!connects) tell(words.connections(id, stage)) }}>{t(W.connects)}</Button>
              <Button variant="quiet" onClick={leave}><LogOut aria-hidden className="size-5" />{t(W.leave)}</Button>
            </div>
            {connects && <div className="space-y-3 border-t border-line pt-3">{group(t(W.from), nearby(id, 'from', stage))}{group(t(W.to), nearby(id, 'to', stage))}{around(id, stage).map(([r, ids]) => group(t(RELATION_LABELS[r]), ids))}</div>}
          </section>
        ) : <p className="rounded-xl bg-canvas p-4">{t(W.a[0])}</p>}

        <section aria-label={t(W.parts)}>
          <h4 className="mb-1 text-lg font-medium">{t(W.parts)}</h4>
          {stage !== 'extra' && <p className="mb-3 text-sm text-muted">{t(W.keys)}</p>}
          <div ref={list} className="space-y-4">
            {groups.map(([title, ids]) => (
              <div key={title}>
                {title && <h5 className="mb-2 font-medium text-muted">{title}</h5>}
                <ul className="flex flex-wrap gap-2">
                  {ids.map((x) => <li key={x}><Button data-id={x} aria-pressed={id === x} className={id === x ? 'border-link bg-sky' : ''} onClick={() => open(x, { card: true })}><span aria-hidden className="text-muted">{partById(x)!.letter}</span>{words.name(x)}</Button></li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
