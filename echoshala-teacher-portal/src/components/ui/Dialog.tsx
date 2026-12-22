import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

import { useWords } from '../../hooks/language.ts'

export function Dialog({ title, onClose, wide = false, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const t = useWords()
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose() }} className={`max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-surface p-6 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-lg hover:bg-sky"><X aria-hidden className="size-5" /></button>
      </div>
      {children}
    </dialog>
  )
}
