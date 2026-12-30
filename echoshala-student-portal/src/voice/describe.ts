// What EchoShala says about a control: its name, its state and, briefly, what it is for.
import { L, type Text } from '../content/types.ts'
import { tr } from '../i18n/index.ts'

export const CONTROLS = 'a[href], button, input, textarea, summary, label'
const W = {
  button: L('button', 'बटण', 'बटन'), link: L('link', 'लिंक', 'लिंक'), field: L('text box', 'लिहिण्याची जागा', 'लिखने की जगह'),
  on: L('selected', 'निवडलेले', 'चुना हुआ'), off: L('not selected', 'निवडलेले नाही', 'चुना नहीं है'), open: L('open', 'उघडे', 'खुला'), closed: L('closed', 'बंद', 'बंद'), unavailable: L('not available now', 'आत्ता उपलब्ध नाही', 'अभी उपलब्ध नहीं'),
  length: L('{n} characters typed.', '{n} अक्षरे लिहिली आहेत.', '{n} अक्षर लिखे हैं।'),
  empty: L('Empty.', 'रिकामे.', 'खाली।'), holds: L('It holds: {x}.', 'त्यात आहे: {x}.', 'इसमें है: {x}।'), typeHint: L('Select it to type.', 'लिहिण्यासाठी निवडा.', 'लिखने के लिए चुनो।'),
}
/** What each kind of address is for. Links anywhere get these, so new pages need nothing more. */
const PLACES: [RegExp, Text][] = [
  [/^\/$/, L('Your main page.', 'तुमचे मुख्य पान.', 'तुम्हारा मुख्य पृष्ठ।')], [/^\/learn$/, L('All lessons, by subject.', 'विषयानुसार सर्व धडे.', 'विषय के अनुसार सभी पाठ।')],
  [/^\/learn\/[^/]+$/, L('Opens its chapters.', 'त्यातील प्रकरणे उघडते.', 'उसके अध्याय खोलता है।')], [/^\/learn\/[^/]+\/[^/]+$/, L('Opens its lessons.', 'त्यातील धडे उघडते.', 'उसके पाठ खोलता है।')],
  [/^\/lesson\//, L('Opens the lesson.', 'धडा उघडते.', 'पाठ खोलता है।')], [/^\/rescue$/, L('Help with earlier ideas you missed.', 'राहून गेलेल्या आधीच्या कल्पनांसाठी मदत.', 'पहले की छूटी हुई बातों में मदद।')], [/^\/rescue\//, L('Explains this idea.', 'ही कल्पना समजावते.', 'यह बात समझाता है।')],
  [/^\/twin$/, L('Your strengths, next steps, and replies from your teacher.', 'तुमच्या जमेच्या बाजू, पुढची पावले आणि शिक्षकांची उत्तरे.', 'तुम्हारी मज़बूत बातें, अगले कदम और शिक्षक के उत्तर।')],
  [/^\/offline$/, L('Save lessons, to use without internet.', 'इंटरनेटशिवाय वापरण्यासाठी धडे जतन करा.', 'बिना इंटरनेट के लिए पाठ सहेजो।')], [/^\/settings$/, L('Change the voice, language and display.', 'आवाज, भाषा आणि दिसणे बदला.', 'आवाज़, भाषा और दिखावट बदलो।')],
]
export const isField = (el: Element): el is HTMLInputElement | HTMLTextAreaElement => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['radio', 'checkbox', 'button', 'submit'].includes(el.type))
export const isDisabled = (el: Element) => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true' || (el as HTMLElement).dataset.idle === 'true'
export const seen = (el: Element | null | undefined) => (el as HTMLElement | null)?.innerText?.replace(/\s+/g, ' ').trim() ?? ''

export function nameOf(el: Element): string {
  const by = el.getAttribute('aria-labelledby')?.split(' ').map((id) => seen(document.getElementById(id))).join(' ')
  return by || el.getAttribute('aria-label') || (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? seen(el.labels?.[0]) : seen(el))
}
export function stateOf(el: Element): string {
  const words: string[] = []
  const on = el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox') ? el.checked : el.getAttribute('aria-pressed') ?? el.getAttribute('aria-current')
  if (on !== null) words.push(tr(on === true || on === 'true' || on === 'page' || on === 'step' ? W.on : W.off))
  const open = el.tagName === 'SUMMARY' ? String((el.parentElement as HTMLDetailsElement).open) : el.getAttribute('aria-expanded')
  if (open !== null) words.push(tr(open === 'true' ? W.open : W.closed))
  if (isDisabled(el)) words.push(tr(W.unavailable))
  return words.join(', ')
}
const purposeOf = (el: Element): string => {
  const own = (el as HTMLElement).dataset.hint
  if (own || !(el instanceof HTMLAnchorElement)) return own ?? ''
  const place = PLACES.find(([path]) => path.test(el.pathname))
  return place ? tr(place[1]) : ''
}
export const sentence = (s: string) => (/[.।?!]$/.test(s) ? s : `${s}.`)
/** What a text box holds. A PIN is never read out, even while it is shown. */
export const contentsOf = (el: HTMLInputElement | HTMLTextAreaElement) => (el.autocomplete.includes('password') || el.type === 'password' ? tr(W.length, { n: el.value.length }) : el.value.trim() ? tr(W.holds, { x: el.value.trim() }) : tr(W.empty))
export function describe(el: Element): string {
  const purpose = purposeOf(el)
  const choice = el instanceof HTMLInputElement && !isField(el)
  const role = isField(el) ? W.field : el.tagName === 'A' ? W.link : W.button
  // "Speak, not selected" says nothing useful about a button with a purpose of its own.
  const state = purpose && el.getAttribute('aria-pressed') === 'false' ? '' : stateOf(el)
  const name = nameOf(el)
  const rest = [purpose || choice ? '' : tr(role), state].filter(Boolean).join(', ')
  const main = sentence(rest ? `${name}${/[.।?!]$/.test(name) ? '' : ','} ${rest}` : name)
  return [main, purpose, isField(el) ? `${contentsOf(el)} ${tr(W.typeHint)}` : ''].filter(Boolean).join(' ')
}
/** The question that a set of choices answers, such as "Which view?". */
export const groupOf = (el: Element) => (el instanceof HTMLInputElement && el.type === 'radio' ? el.closest('fieldset')?.querySelector('legend') ?? null : null)
