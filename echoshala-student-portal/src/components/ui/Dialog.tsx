import { X } from 'lucide-react'
import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from 'react'
import { C, useT } from '../../i18n/index.ts'
import { enterDialog } from '../../voice/navigate.ts'

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const enter = useEffectEvent(() => enterDialog(title))
  useEffect(() => {
    const dialog = ref.current
    const before = document.activeElement as HTMLElement | null
    if (dialog && !dialog.open) dialog.showModal()
    enter()
    return () => { dialog?.close(); if (document.contains(before)) before?.focus() }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose() }} className="max-h-[90vh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-surface p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} tabIndex={-1} autoFocus className="text-xl outline-none">{title}</h2>
        <button type="button" data-direct onClick={onClose} aria-label={t(C.close)} className="-mt-2 -mr-2 grid size-12 shrink-0 place-items-center rounded-xl hover:bg-sky"><X aria-hidden className="size-6" /></button>
      </div>
      {children}
    </dialog>
  )
}
