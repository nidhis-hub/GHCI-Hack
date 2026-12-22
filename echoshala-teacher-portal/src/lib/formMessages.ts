import { currentLanguage } from '../hooks/language.ts'
import { translate, type Vars } from '../i18n/translate.ts'
import type { Key } from '../i18n/en.ts'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isControl = (e: unknown): e is Control => e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement || e instanceof HTMLSelectElement

function problem(control: Control): [Key, Vars?] {
  const { validity } = control
  const { min = '', max = '', minLength = 0 } = control as Partial<HTMLInputElement>
  if (validity.valueMissing) return ['form.required']
  if (validity.badInput) return ['form.number']
  if (validity.typeMismatch) return ['form.email']
  if (validity.tooShort) return ['form.short', { min: minLength }]
  if (validity.rangeUnderflow || validity.rangeOverflow || validity.stepMismatch) return ['form.range', { min, max }]
  return ['form.other']
}

/** Browsers write "Please fill in this field" in their own language. This uses the portal's. */
export function translateFormMessages() {
  document.addEventListener('invalid', ({ target }) => {
    if (!isControl(target)) return
    target.setCustomValidity('')
    if (!target.validity.valid) target.setCustomValidity(translate(currentLanguage(), ...problem(target)))
  }, true)
  // Submitting checks everything afresh, so clear the earlier messages first.
  document.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLButtonElement>('button[type="submit"]') : null
    for (const control of button?.form?.elements ?? []) if (isControl(control)) control.setCustomValidity('')
  }, true)
}
