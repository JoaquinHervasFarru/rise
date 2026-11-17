import { create } from 'zustand'
import { t } from '@/i18n'

export type ToastTone = 'success' | 'info' | 'danger'

interface Toast {
  id: number
  tone: ToastTone
  message: string
}

interface ToastState {
  toasts: Toast[]
  dismiss: (id: number) => void
}

let nextId = 1

export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((item) => item.id !== id) })),
}))

/** Confirmación breve de una acción. Se cierra sola. */
export function toast(message: string, tone: ToastTone = 'success') {
  const id = nextId++
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, tone, message }] }))
  setTimeout(() => useToasts.getState().dismiss(id), 3200)
}

/**
 * Espera una acción y avisa del resultado: `ok` si sale bien, el motivo si falla.
 * Devuelve true o false para que quien llama sepa si puede seguir (cerrar un diálogo, navegar).
 */
export async function notify(action: Promise<unknown>, ok?: string): Promise<boolean> {
  try {
    await action
    if (ok) toast(ok)
    return true
  } catch (e) {
    toast(e instanceof Error ? e.message : t('Algo salió mal. Inténtalo de nuevo.'), 'danger')
    return false
  }
}
