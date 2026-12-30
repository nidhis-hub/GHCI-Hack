// Moving through any page without sight.
// Keyboard: Left and Right go through the page's controls, Escape selects, and Space turns the five bottom buttons on and off.
// Touch, in "Speak everything": a finger explores, a double tap selects the last control heard, and two fingers scroll.
// It reads the page as it is, so new pages need nothing. With a screen reader it does nothing, so the two never compete.
import { audio, speech } from '../audio/index.ts'
import { L, type Language } from '../content/types.ts'
import { tr } from '../i18n/index.ts'
import { vibrate } from '../services/haptics.ts'
import { settingsStore } from '../state/settings.ts'
import { CONTROLS, contentsOf, describe, groupOf, isDisabled, isField, nameOf, seen, sentence, stateOf } from './describe.ts'
import { createGestures, stepIn } from './gestures.ts'

const READABLE = 'h1, h2, h3, h4, p, li, th, td, dt, dd, legend, figcaption'
const W = {
  again: L('Click again to use it.', 'वापरण्यासाठी पुन्हा क्लिक करा.', 'इस्तेमाल के लिए फिर क्लिक करो।'),
  option: L('First option: {x}', 'पहिला पर्याय: {x}', 'पहला विकल्प: {x}'), firstEnd: L('This is the first option.', 'हा पहिला पर्याय आहे.', 'यह पहला विकल्प है।'), lastEnd: L('This is the last option.', 'हा शेवटचा पर्याय आहे.', 'यह आखिरी विकल्प है।'),
  done: L('{x}. Selected.', '{x}. निवडले.', '{x}। चुना गया।'), noOption: L('Nothing is chosen yet. Press the right arrow.', 'अजून काही निवडलेले नाही. उजवा बाण दाबा.', 'अभी कुछ चुना नहीं है। दायाँ तीर दबाओ।'), noTouch: L('Nothing is chosen yet. Move a finger over the screen.', 'अजून काही निवडलेले नाही. स्क्रीनवर बोट फिरवा.', 'अभी कुछ चुना नहीं है। स्क्रीन पर उँगली घुमाओ।'),
  unavailable: L('{x} is not available now.', '{x} आत्ता उपलब्ध नाही.', '{x} अभी उपलब्ध नहीं है।'),
  barOn: L('Accessibility shortcuts activated. Use the left and right arrow keys to navigate.', 'सुलभता शॉर्टकट सुरू झाले. पुढे-मागे जाण्यासाठी डावा आणि उजवा बाण वापरा.', 'सुगमता शॉर्टकट चालू हुए। आगे-पीछे जाने के लिए बाएँ और दाएँ तीर दबाओ।'),
  barOff: L('Accessibility shortcuts deactivated. Returning to normal navigation.', 'सुलभता शॉर्टकट बंद झाले. नेहमीच्या पद्धतीकडे परत.', 'सुगमता शॉर्टकट बंद हुए। सामान्य तरीके पर वापस।'),
  paused: L('Paused. Select again to go on.', 'विराम घेतला. पुढे सुरू करण्यासाठी पुन्हा निवडा.', 'रोक दिया। आगे सुनने के लिए फिर चुनो।'),
  closeFirst: L('Close this window first.', 'आधी ही विंडो बंद करा.', 'पहले यह विंडो बंद करो।'),
  typing: L('Typing in: {x}. Press Escape when you finish.', 'इथे लिहा: {x}. झाल्यावर एस्केप दाबा.', 'यहाँ लिखो: {x}। पूरा होने पर एस्केप दबाओ।'), typingTouch: L('Typing in: {x}.', 'इथे लिहा: {x}.', 'यहाँ लिखो: {x}।'), typed: L('Finished typing.', 'लिहिणे पूर्ण झाले.', 'लिखना पूरा हुआ।'),
  top: L('Top of the page.', 'पानाची सुरुवात.', 'पृष्ठ की शुरुआत।'), bottom: L('End of the page.', 'पानाचा शेवट.', 'पृष्ठ का अंत।'),
}
/** The control the student heard last. Selecting always means this one. */
let current: HTMLElement | null = null
/** Where it was in the list, in case the page replaced it. */
let index = -1
/** Set by a page as it opens, and not yet by the student. */
let offered = false
let group: Element | null = null
let bar = false
/** The place on the page to return to after the bottom buttons. */
let pagePlace: HTMLElement | null = null
let moving = false
/** The student reached Pause while a lesson was playing, which already set the lesson aside. */
let pausing = false
let byKey = false
/** The click that wakes the sound only starts the welcome. It never also presses something. */
let woke = false
let restarting = false
/** The last touch landed on a picture and was meant for it. Its answer may move the page before the finger lifts. */
let forPicture = false
let locked = 0

const mode = () => settingsStore.get().mode
/** A finger explores in "Speak everything", and on the first screens, before a choice is made. */
export const touchExplores = () => mode() === 'voice' || mode() === null
/** What a control says in its own language, such as the choice of Hindi, is read by a voice for that language. */
const speechOf = (text: string, el?: Element | null) => speech(text, undefined, el?.closest<HTMLElement>('body [lang]')?.lang as Language | undefined)
const hear = (text: string, el?: Element) => {
  const s = settingsStore.get()
  if (s.mode === 'visual' && !(s.guidance && s.speakFocus)) return
  audio.interject(speechOf(text, el))
}
const openDialog = () => [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)
const barButtons = () => [...document.querySelectorAll<HTMLElement>('[data-bar] button')]
function options(): HTMLElement[] {
  const dialog = openDialog()
  if (bar && !dialog) return barButtons()
  return [...(dialog ?? document.body).querySelectorAll<HTMLElement>(CONTROLS)].filter((el) =>
    el.tagName !== 'LABEL' && !(el as HTMLButtonElement).disabled && !el.closest('[data-bar], [data-skip], [aria-hidden=true]') && el.checkVisibility({ visibilityProperty: true }))
}
const frameOf = (el: HTMLElement): HTMLElement => (el.matches('input[type=radio], input[type=checkbox]') ? el.closest('label') ?? el : el)
function mark(el: HTMLElement | null) {
  document.querySelectorAll('[data-current]').forEach((x) => x.removeAttribute('data-current'))
  if (el) frameOf(el).setAttribute('data-current', '')
}
function moveTo(el: HTMLElement, by: 'key' | 'touch', before = '') {
  current = el
  offered = false
  index = options().indexOf(el)
  mark(el)
  if (by === 'key') {
    moving = true
    // A text box is entered only when it is selected, or the arrow keys would be caught in it.
    if (isField(el)) (document.activeElement as HTMLElement | null)?.blur()
    else el.focus({ preventScroll: true })
    moving = false
    if (!bar) frameOf(el).scrollIntoView({ block: 'center' })
  }
  pausing = 'pause' in el.dataset && audio.lesson() && !audio.held() && audio.getState().status === 'speaking'
  const about = groupOf(el)
  const question = about && about !== group ? `${sentence(seen(about))} ` : ''
  group = about
  hear(`${before} ${question}${describe(el)}`.trim(), el)
}

function select(by: 'key' | 'touch') {
  const el = current
  if (!el?.isConnected || (openDialog() && !openDialog()!.contains(el))) { hear(tr(by === 'key' ? W.noOption : W.noTouch)); return }
  // One press, one action, even if a key is held or a tap bounces.
  if (performance.now() < locked) return
  locked = performance.now() + 400
  const name = nameOf(el)
  if (pausing) { pausing = false; hear(tr(W.paused)); return }
  if (isDisabled(el)) { hear(tr(W.unavailable, { x: name })); return }
  if (isField(el)) { el.focus(); hear(tr(by === 'key' ? W.typing : W.typingTouch, { x: name })); return }
  const box = el.getBoundingClientRect()
  audio.cue('select', { x: (box.x + box.width / 2) / innerWidth, y: 0.4 })
  const before = audio.asked()
  const done = el.dataset.done
  el.click()
  // Most controls answer in their own words, or open a page that does. Any other is confirmed here.
  setTimeout(() => {
    if (audio.asked() !== before) return
    const state = el.isConnected ? stateOf(el) : ''
    hear(done ?? (state ? `${name}, ${state}.` : tr(W.done, { x: name })))
  }, 300)
}

/** A page has opened. Returns what to say about its first control, which can then be selected at once. */
export function arrive(): string {
  const left = bar ? `${tr(W.barOff)} ` : ''
  bar = false
  group = null
  const all = options()
  // The page's own first action. Back comes before the heading, and `data-late` marks what is rarely wanted first.
  const heading = document.querySelector('main h1')
  const first = all.find((el) => el.closest('main') && !el.closest('[data-late]') && (!heading || heading.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) ?? all[0] ?? null
  current = first
  offered = true
  index = first ? all.indexOf(first) : -1
  mark(mode() !== 'visual' || byKey ? first : null)
  group = first && groupOf(first)
  return `${left}${first ? tr(W.option, { x: `${group ? `${sentence(seen(group))} ` : ''}${describe(first)}` }) : ''}`
}

/** Nothing is offered yet, so the first step goes to the first option after the heading. */
export function fromStart() { current = null; index = -1; offered = false; mark(null) }

/** A window has opened over the page. Its first control comes after its Close button. */
export function enterDialog(title: string) {
  const all = options()
  current = all[1] ?? all[0] ?? null
  offered = true
  group = null
  index = current ? all.indexOf(current) : -1
  if (mode() === 'reader') return
  if (mode() !== 'visual' || byKey) { mark(current); hear(`${title}. ${current ? tr(W.option, { x: describe(current) }) : ''}`) }
}

function step(by: 1 | -1) {
  const all = options()
  if (!all.length) return
  let at = current ? all.indexOf(current) : -1
  if (at < 0) {
    const from = document.activeElement
    const inPage = from && from !== document.body && (openDialog() ?? document.body).contains(from) && !from.closest('[data-bar]')
    if (current && !current.isConnected && index >= 0 && !openDialog()) at = by === 1 ? Math.min(index, all.length) - 1 : Math.min(index, all.length)
    // From a heading, for example, the next control is the one after it.
    else if (inPage) { const after = all.findIndex((el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING); at = by === 1 ? (after < 0 ? all.length : after) - 1 : after < 0 ? all.length : after }
    else at = by === 1 ? -1 : all.length
  }
  const next = stepIn(all.length, at, by, bar)
  moveTo(all[next.at], 'key', next.end ? tr(next.end === 'first' ? W.firstEnd : W.lastEnd) : '')
}
function toggleBar() {
  if (openDialog()) { hear(tr(W.closeFirst)); return }
  bar = !bar
  if (bar) {
    pagePlace = current
    current = null
    index = -1
    mark(null)
    ;(document.activeElement as HTMLElement | null)?.blur()
    hear(tr(W.barOn))
    return
  }
  current = pagePlace?.isConnected ? pagePlace : null
  mark(current)
  if (current && !isField(current)) { moving = true; current.focus({ preventScroll: true }); moving = false }
  index = current ? options().indexOf(current) : -1
  hear(`${tr(W.barOff)}${current ? ` ${nameOf(current)}.` : ''}`)
}

// ---- Touch ----

let under: Element | null = null
let reading: ReturnType<typeof setTimeout> | undefined
let edge: { x: number; y: number; since: number; way: 1 | -1 } | null = null
let frame = 0
let told = false
const RING = [[0, 0], [0, -10], [0, 10], [-10, 0], [10, 0]]
const inPad = (x: number, y: number) => !!document.elementFromPoint(x, y)?.closest('[data-pad-on]')
function controlAt(x: number, y: number): HTMLElement | null {
  for (const [dx, dy] of RING) {
    const hit = document.elementFromPoint(x + dx, y + dy)?.closest<HTMLElement>(CONTROLS)
    const control = hit instanceof HTMLLabelElement ? hit.control : hit
    if (control) return control
  }
  return null
}
function explore(x: number, y: number) {
  // The first touch only starts the sound.
  if (audio.waiting()) return
  watchEdge(x, y)
  // A picture that is being explored speaks for itself.
  if (inPad(x, y)) { clearTimeout(reading); under = current = null; mark(null); return }
  const control = controlAt(x, y)
  if (control) {
    clearTimeout(reading)
    if (control === under) return
    under = control
    vibrate('short')
    moveTo(control, 'touch')
    return
  }
  const text = document.elementFromPoint(x, y)?.closest(READABLE) ?? null
  if (text === under) return
  under = text
  clearTimeout(reading)
  // Words are read if the finger rests on them, so passing over them stays quiet.
  if (text && seen(text)) reading = setTimeout(() => { current = null; mark(null); audio.interject(speech(seen(text))) }, 280)
}
const scroller = () => openDialog() ?? document.scrollingElement!
/** Holding a finger near the top or the bottom moves the page slowly. */
function watchEdge(x: number, y: number) {
  const dialog = openDialog()?.getBoundingClientRect()
  const top = dialog ? dialog.top : Math.max(0, document.querySelector('header.sticky')?.getBoundingClientRect().bottom ?? 0)
  const bottom = dialog ? dialog.bottom : document.querySelector('[data-bar]')?.getBoundingClientRect().top ?? innerHeight
  const way = inPad(x, y) ? null : y >= top && y < top + 56 ? -1 : y <= bottom && y > bottom - 56 ? 1 : null
  if (!way) { edge = null; told = false; return }
  if (edge?.way === way) { edge.x = x; edge.y = y; return }
  edge = { x, y, way, since: performance.now() }
  cancelAnimationFrame(frame)
  let checked = 0
  const tick = (now: number) => {
    if (!edge) return
    if (now - edge.since > 900) {
      const box = scroller()
      const was = box.scrollTop
      box.scrollBy({ top: 3 * edge.way, behavior: 'instant' })
      if (box.scrollTop === was) { if (!told) { told = true; hear(tr(edge.way === 1 ? W.bottom : W.top)) } } else if (now - checked > 300) { checked = now; explore(edge.x, edge.y) }
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
const lift = () => { under = null; edge = null; told = false; clearTimeout(reading) }

const gestures = createGestures({
  explore,
  lift,
  tap: (x, y) => {
    // On the first screens a second tap on the same choice is enough. VoiceOver may be on there, and it sends single taps.
    if (mode() === null && current && !offered && controlAt(x, y) === current) { select('touch'); return }
    explore(x, y)
    lift()
    // One tap on words reads them. The wait is only for a finger that passes by.
    const text = !inPad(x, y) && !controlAt(x, y) && document.elementFromPoint(x, y)?.closest(READABLE)
    if (text && seen(text)) { current = null; mark(null); audio.interject(speech(seen(text))) }
  },
  select: (x, y) => {
    if (forPicture) return
    // Until something is explored, a double tap means what is under it.
    if (!current?.isConnected || offered) { const control = controlAt(x, y); if (control) { current = control; offered = false; mark(control) } }
    select('touch')
  },
  scroll: (dy) => scroller().scrollBy({ top: dy, behavior: 'instant' }),
})

/** Two fingers are scrolling, so a picture must not name what they pass. */
export const scrolling = () => gestures.scrolling()
/** A control was heard and can still be selected, so a tap on a picture may be meant for it. */
export const claimed = () => touchExplores() && current !== null && current.isConnected && !offered
/** The student uses mainly fingers. */
export const onPhone = matchMedia('(pointer: coarse)').matches

// ---- Everything the page hears ----

export function installNavigation() {
  let armed: Element | null = null
  let spaceDown = false
  const onKey = (e: KeyboardEvent) => {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return
    byKey = true
    const m = mode()
    const take = () => { e.preventDefault(); e.stopPropagation() }
    const ours = m !== 'reader' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.isComposing
    const woken = audio.unlock()
    if (woken && (m === null || (ours && ['ArrowRight', 'ArrowLeft', 'Escape', ' '].includes(e.key)))) { spaceDown = e.key === ' '; take(); return }
    if (!ours) return
    const field = document.activeElement && isField(document.activeElement) ? document.activeElement : null
    if (field) {
      if (e.key !== 'Escape') return
      take()
      if (e.repeat) return
      current = field
      field.blur()
      mark(field)
      hear(`${tr(W.typed)} ${contentsOf(field)}`)
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { take(); step(e.key === 'ArrowRight' ? 1 : -1) }
    else if (e.key === 'Escape') { take(); if (!e.repeat) select('key') }
    else if (e.key === ' ') { take(); spaceDown = true; if (!e.repeat) toggleBar() }
    // Enter presses a focused button or link by itself. Choices and text boxes need help.
    else if (e.key === 'Enter' && current?.isConnected && (document.activeElement === document.body || document.activeElement === current) && (current instanceof HTMLInputElement || isField(current))) { take(); if (!e.repeat) select('key') }
  }
  // A button is pressed by Space when the key comes up, so that is stopped too.
  const onKeyUp = (e: KeyboardEvent) => { if (e.key === ' ' && spaceDown) { spaceDown = false; e.preventDefault(); e.stopPropagation() } }
  const onPointer = (e: PointerEvent) => {
    byKey = false
    woke = e.pointerType === 'mouse' && audio.unlock()
    if (e.pointerType !== 'mouse') forPicture = inPad(e.clientX, e.clientY) && !claimed()
    // A finger may slide from a button onto a picture. The picture must then hear it.
    if (e.pointerType !== 'mouse' && touchExplores() && e.target instanceof Element && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId)
  }
  const each = (e: TouchEvent, use: (t: Touch) => void) => { if (touchExplores()) [...e.changedTouches].forEach(use) }
  const onStart = (e: TouchEvent) => { if (!restarting) each(e, (t) => gestures.down(t.identifier, t.clientX, t.clientY)) }
  const onMove = (e: TouchEvent) => { each(e, (t) => gestures.move(t.identifier, t.clientX, t.clientY)); if (touchExplores() && e.cancelable) e.preventDefault() }
  const onEnd = (e: TouchEvent) => {
    if (!touchExplores()) return
    // Stops the browser from also making a click of this touch.
    if (e.cancelable) e.preventDefault()
    if (audio.unlock()) { gestures.cancel(); restarting = true; setTimeout(() => { restarting = false }, 400); return }
    each(e, (t) => gestures.up(t.identifier))
  }
  const onCancel = () => gestures.cancel()
  const onMenu = (e: Event) => { if (touchExplores() && !byKey && (e as PointerEvent).pointerType !== 'mouse') e.preventDefault() }

  const onClick = (e: MouseEvent) => {
    // Before a mode is chosen, choices are also spoken first, so no first click decides by accident.
    const started = audio.unlock() || woke
    woke = false
    const guided = touchExplores()
    if (!e.isTrusted) return
    if (started && (guided || (e.target instanceof Element && e.target.closest('[data-wakes]')))) { e.preventDefault(); e.stopPropagation(); return }
    if (!guided || e.detail === 0 || !(e.target instanceof Element)) return
    const hit = e.target.closest(CONTROLS)
    if (!hit) {
      const text = seen(e.target.closest(READABLE))
      if (text) audio.interject(speech(text))
      return
    }
    // Stop, Pause and the other bar buttons always act at once for a mouse.
    if (hit.closest('[data-direct]')) return
    const control = (hit instanceof HTMLLabelElement ? hit.control : hit) as HTMLElement | null
    if (!control || armed === control) return
    if (isField(control)) { audio.interject(speechOf(describe(control), control)); return }
    armed = control
    e.preventDefault()
    e.stopPropagation()
    audio.interject(speechOf(`${describe(control)} ${tr(W.again)}`, control))
  }
  const onFocus = (e: FocusEvent) => {
    if (moving || !(e.target instanceof HTMLElement)) return
    if (!e.target.matches(CONTROLS)) {
      // The page moved the student, for example to a result. The next step starts from there. A new page or window says for itself where to start.
      if (mode() !== 'reader' && !e.target.matches('h1, dialog, dialog h2')) { current = null; index = -1; mark(null) }
      return
    }
    current = e.target
    offered = false
    const s = settingsStore.get()
    if (s.mode !== 'reader') mark(e.target)
    if (byKey && s.mode !== 'reader' && s.speakFocus && performance.now() > locked) audio.play({ channel: 'guidance', chunks: speechOf(describe(e.target), e.target) })
  }
  const capture = { capture: true }
  const active = { capture: true, passive: false }
  document.addEventListener('pointerdown', onPointer, capture)
  document.addEventListener('keydown', onKey, capture)
  document.addEventListener('keyup', onKeyUp, capture)
  document.addEventListener('click', onClick, capture)
  document.addEventListener('focusin', onFocus)
  document.addEventListener('touchstart', onStart, { capture: true, passive: true })
  document.addEventListener('touchmove', onMove, active)
  document.addEventListener('touchend', onEnd, active)
  document.addEventListener('touchcancel', onCancel, capture)
  document.addEventListener('contextmenu', onMenu, capture)
  return () => {
    gestures.cancel()
    document.removeEventListener('pointerdown', onPointer, capture)
    document.removeEventListener('keydown', onKey, capture)
    document.removeEventListener('keyup', onKeyUp, capture)
    document.removeEventListener('click', onClick, capture)
    document.removeEventListener('focusin', onFocus)
    document.removeEventListener('touchstart', onStart, capture)
    document.removeEventListener('touchmove', onMove, capture)
    document.removeEventListener('touchend', onEnd, capture)
    document.removeEventListener('touchcancel', onCancel, capture)
    document.removeEventListener('contextmenu', onMenu, capture)
  }
}
