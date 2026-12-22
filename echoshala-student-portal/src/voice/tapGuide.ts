// "Speak to me" mode, for students who cannot see the screen and use no screen reader:
// the first tap says what a control is, and the next tap uses it. Normal taps are used in
// the other modes, and nothing here touches TalkBack or VoiceOver.
import { audio, say, speech } from '../audio/index.ts'
import { L } from '../content/types.ts'
import { tr } from '../i18n/index.ts'
import { settingsStore } from '../state/settings.ts'

const CONTROLS = 'a[href], button, input, textarea, summary, label'
const READABLE = 'h1, h2, h3, p, li, th, td, dt, dd, legend, figcaption'
const W = {
  button: L('button', 'बटण', 'बटन'), link: L('link', 'लिंक', 'लिंक'), field: L('text box', 'लिहिण्याची जागा', 'लिखने की जगह'),
  on: L('selected', 'निवडलेले', 'चुना हुआ'), off: L('not selected', 'निवडलेले नाही', 'चुना नहीं है'), unavailable: L('not available now', 'आत्ता उपलब्ध नाही', 'अभी उपलब्ध नहीं'),
  again: L('Tap again to use it.', 'वापरण्यासाठी पुन्हा टॅप करा.', 'इस्तेमाल के लिए फिर टैप करो।'),
}
const isField = (el: Element) => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['radio', 'checkbox', 'button', 'submit'].includes(el.type))
const seen = (el: Element | null | undefined) => (el as HTMLElement | null)?.innerText?.replace(/\s+/g, ' ').trim() ?? ''

export function describe(el: Element): string {
  const by = el.getAttribute('aria-labelledby')?.split(' ').map((id) => seen(document.getElementById(id))).join(' ')
  const name = by || el.getAttribute('aria-label') || (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? seen(el.labels?.[0]) : seen(el))
  const state = el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox') ? el.checked : el.getAttribute('aria-pressed') ?? el.getAttribute('aria-current')
  const role = isField(el) ? W.field : el.tagName === 'A' ? W.link : W.button
  const parts = [name, tr(role)]
  if (state !== null) parts.push(tr(state === true || state === 'true' || state === 'page' || state === 'step' ? W.on : W.off))
  if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') parts.push(tr(W.unavailable))
  return `${parts.join(', ')}.`
}

export function installTapGuide() {
  let armed: Element | null = null
  let byKey = false
  // The tap that wakes the sound only starts the welcome. It never also presses something.
  let woke = false
  const onPointer = (e: PointerEvent) => { byKey = false; woke = e.pointerType === 'mouse' && audio.unlock() }
  const onKey = (e: KeyboardEvent) => {
    byKey = true
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || !audio.unlock()) return
    if (settingsStore.get().mode === null) { e.preventDefault(); e.stopPropagation() }
  }
  const onClick = (e: MouseEvent) => {
    const { mode } = settingsStore.get()
    // Before a mode is chosen, choices are also spoken first, so no first tap decides by accident.
    const started = audio.unlock() || woke
    woke = false
    const guided = mode !== 'reader' && mode !== 'visual'
    if (started && (guided || (e.target instanceof Element && e.target.closest('[data-wakes]')))) { e.preventDefault(); e.stopPropagation(); return }
    if (!guided || e.detail === 0 || !(e.target instanceof Element)) return
    const hit = e.target.closest(CONTROLS)
    if (!hit) {
      const text = seen(e.target.closest(READABLE))
      if (text) audio.interject(speech(text))
      return
    }
    // Stop, Pause and the other bar buttons always act at once.
    if (hit.closest('[data-direct]')) return
    const control = hit instanceof HTMLLabelElement ? (hit.control ?? hit) : hit
    if (isField(control)) { audio.interject(speech(describe(control))); return }
    if (armed === control) return
    armed = control
    e.preventDefault()
    e.stopPropagation()
    audio.interject(speech(`${describe(control)} ${tr(W.again)}`))
  }
  const onFocus = (e: FocusEvent) => {
    const s = settingsStore.get()
    if (byKey && s.mode !== 'reader' && s.speakFocus && e.target instanceof Element && e.target.matches(CONTROLS)) say('guidance', describe(e.target))
  }
  document.addEventListener('pointerdown', onPointer, true)
  document.addEventListener('keydown', onKey, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('focusin', onFocus)
  return () => {
    document.removeEventListener('pointerdown', onPointer, true)
    document.removeEventListener('keydown', onKey, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('focusin', onFocus)
  }
}
