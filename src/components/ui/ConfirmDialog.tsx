import { useState, type ReactNode } from 'react'
import { Modal } from '@/components/ui/Modal'
import { t } from '@/i18n'

/** Confirmación para acciones que no se pueden deshacer. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-muted">{children}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onClose}>{t('Cancelar')}</button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void onConfirm().finally(onClose)
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
