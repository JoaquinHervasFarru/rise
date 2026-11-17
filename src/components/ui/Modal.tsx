import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '@/i18n'

/** Diálogo modal. Se cierra con Escape o pulsando fuera. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // Foco al primer campo, o al propio diálogo si no hay ninguno.
    const first = panel.current?.querySelector<HTMLElement>('input, select, textarea')
    ;(first ?? panel.current)?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/55" style={{ animation: 'fade-in 150ms' }} onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        className="relative max-h-[90%] w-full overflow-y-auto rounded-t-xl border border-border-strong bg-surface shadow-lg outline-none sm:max-w-md sm:rounded-xl"
        style={{ animation: 'toast-in 200ms var(--ease-out)' }}
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <h2 className="text-lg">{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon -mr-2" aria-label={t('Cerrar')} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="px-5 pt-3 pb-5">{children}</div>
      </div>
    </div>
  )
}
