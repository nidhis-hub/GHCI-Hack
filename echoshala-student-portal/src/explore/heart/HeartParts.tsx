// Exploring part by part: the picture, one card for the chosen part, and the list. Everything works without the picture.
import { ChevronLeft, ChevronRight, Hand, LogOut, RotateCcw, Volume2 } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Choices, Toggle, Words } from '../../components/ui/bits.tsx'
import { useT } from '../../i18n/index.ts'
import { HEART, BODY, LUNGS, RELATION_LABELS, flowsInto, flowsOutOf, partById } from '../../shared.ts'
import { changeSettings, useSettings } from '../../state/settings.ts'
import { useGuideLayer } from '../../voice/guide.ts'
import { HeartPad, type Reach } from './HeartPad.tsx'
import { SoundsList } from './HeartTour.tsx'
import { SIDES, VIEWS, partsOn, step, type Arrow, type Side, type ViewName } from './logic.ts'
import { againOr, around, instruct, pass, stops, tell, useEscape, type LessonWords } from './tell.ts'
import { W } from './words.ts'

export type Met = (id: string, how: 'passed' | 'met' | 'again') => void
const ARROWS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']

export function HeartParts({ words, onMet }: { words: LessonWords; onMet: Met }) {
  const t = useT()
  const { mode, exploreSounds } = useSettings()
  const [guided, setGuided] = useState(true)
  const [id, setId] = useState<string | null>(null)
  const [side, setSide] = useState<Side>('right')
  const [connects, setConnects] = useState(false)
  const [finger, setFinger] = useState(false)
  const [view, setView] = useState<ViewName>('whole')
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const part = id ? partById(id)! : null
  const at = HEART.findIndex((p) => p.id === id)

  const about = (x: string) => (guided ? `${words.name(x)}. ${words.position(x)}. ${words.short(x)}. ${t(partById(x)!.touch)}` : `${words.name(x)}.`)
  /** `card` takes the student to the part's card. A screen reader then reads it, so nothing else speaks. */
  function open(x: string, { card = false, before = '' } = {}) {
    setId(x)
    setSide(partById(x)!.orientation.heartSide)
    onMet(x, 'met')
    const moves = card && document.activeElement !== heading.current
    if (moves) requestAnimationFrame(() => heading.current?.focus())
    if (!moves || mode !== 'reader' || before) tell(`${before} ${moves && mode === 'reader' ? '' : about(x)}`.trim())
  }
  const next = () => (at + 1 < HEART.length ? open(HEART[at + 1].id) : tell(t(W.end)))
  const previous = () => open(HEART[Math.max(0, at - 1)].id)
  const longer = (x = id) => { if (x) onMet(x, 'again'); tell(x ? words.full(x) : words.intro) }
  const shorter = () => { if (id) onMet(id, 'again'); tell(id ? words.brief(id) : words.intro) }
  const whole = () => tell(`${words.intro} ${words.whole()}`)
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
    setSide(partById(x)!.orientation.heartSide)
    onMet(x, tap ? 'met' : 'passed')
    const crossed = behind.length ? t(W.behind, { x: words.names(behind) }) : ''
    if (x === from && !tap) return pass(crossed)
    pass(`${words.name(x)}. ${crossed || (guided ? `${words.transition(from, x)} ${t(partById(x)!.touch)}` : '')}`)
  }
  function onKey(e: KeyboardEvent) {
    if (!id || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Enter' && e.target === heading.current) { e.preventDefault(); longer(); return }
    if (e.key === 'Escape' && !finger) { setTimeout(leave, 30); return }
    if (!ARROWS.includes(e.key)) return
    e.preventDefault()
    const to = step(id, e.key as Arrow)
    open(to.id, { card: true, before: to.through ? t(W[to.through]) : '' })
  }
  useGuideLayer({ actions: W.a.map((a) => t(a)), commands: { start: () => open(HEART[0].id), next, previous, explain: longer, longer, shorter, whole, exit: () => (finger ? setFingerMode(false) : leave()) } })

  const goTo = (x: string) => <li key={x}>{partById(x) ? <Button onClick={() => open(x, { card: true })}>{words.name(x)}</Button> : <span className="inline-flex min-h-12 items-center px-2">{t(x === 'body' ? BODY.name : LUNGS.name)}</span>}</li>
  const group = (label: string, ids: string[]) => ids.length > 0 && <div key={label}><h5 className="mb-1 text-sm font-medium text-muted">{label}</h5><ul className="flex flex-wrap gap-2">{ids.map(goTo)}</ul></div>

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0">
        <HeartPad on={finger} current={id} view={VIEWS[view]} onReach={onReach} onDouble={(x) => { setId(x); longer(x) }} onClick={(x) => open(x)} />
        <Button data-direct className="mt-3 w-full" aria-pressed={finger} onClick={() => setFingerMode(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? W.fingerOff : W.finger)}</Button>
        {(finger || mode === 'reader') && <p className="mt-2 text-sm text-muted">{finger ? t(W.fingerHow) : ''} {mode === 'reader' ? t(W.reader) : ''}</p>}
        <div className="mt-4 space-y-3">
          <Choices legend={t(W.zoom)} value={view} options={(Object.keys(VIEWS) as ViewName[]).map((v) => [v, t(W.views[v])])} onChange={(v) => { setView(v); tell(t(W.zoomed, { x: t(W.views[v]) })) }} />
          <Toggle label={t(W.sounds)} checked={exploreSounds} onChange={(on) => changeSettings({ exploreSounds: on })} />
          <details><summary className="min-h-12 cursor-pointer content-center font-medium text-link">{t(W.learnSounds)}</summary><div className="mt-2"><SoundsList /></div></details>
        </div>
      </div>
      <div className="min-w-0 space-y-5">
        <Choices legend={t(W.how)} value={guided ? 'guided' : 'free'} options={[['guided', t(W.guided)], ['free', t(W.free)]]} onChange={(v) => setGuided(v === 'guided')} />
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => tell(words.intro)}><Volume2 aria-hidden className="size-5" />{t(W.intro)}</Button>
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
              <p className="text-sm text-muted">{t(W.count, { n: at + 1, all: HEART.length })}</p>
              <p className="mt-2 text-muted"><Words>{stops(`${words.position(id)}.`)}</Words></p>
              <p className="mt-2"><Words>{stops(`${words.short(id)}.`)}</Words> {t(part.long)} {t(part.touch)} {part.oxygen && t(W[part.oxygen])}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={shorter}>{t(W.short)}</Button><Button onClick={() => longer()}>{t(W.long)}</Button>
              <Button aria-expanded={connects} onClick={() => { setConnects(!connects); if (!connects) tell(words.connections(id)) }}>{t(W.connects)}</Button>
              <Button variant="quiet" onClick={leave}><LogOut aria-hidden className="size-5" />{t(W.leave)}</Button>
            </div>
            {connects && <div className="space-y-3 border-t border-line pt-3">{group(t(W.from), flowsInto(id))}{group(t(W.to), flowsOutOf(id))}{around(id).map(([r, ids]) => group(t(RELATION_LABELS[r]), ids))}</div>}
          </section>
        ) : <p className="rounded-xl bg-canvas p-4"><Words>{words.intro}</Words></p>}

        <section aria-label={t(W.parts)}>
          <h4 className="mb-1 text-lg font-medium">{t(W.parts)}</h4>
          <p className="mb-3 text-sm text-muted">{t(W.keys)}</p>
          <Choices legend={t(W.side)} hint={t(W.sideHint)} value={side} options={SIDES.map((s) => [s, t(s === 'middle' ? W.middle : W[s])])} onChange={setSide} />
          <ul ref={list} className="mt-3 flex flex-wrap gap-2">
            {partsOn(side).map((p) => <li key={p.id}><Button data-id={p.id} aria-pressed={id === p.id} className={id === p.id ? 'border-link bg-sky' : ''} onClick={() => open(p.id, { card: true })}>{words.name(p.id)}</Button></li>)}
          </ul>
        </section>
      </div>
    </div>
  )
}
