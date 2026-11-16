import { create } from 'zustand'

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
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

/** Confirmación breve de una acción. Se cierra sola. */
export function toast(message: string, tone: ToastTone = 'success') {
  const id = nextId++
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, tone, message }] }))
  setTimeout(() => useToasts.getState().dismiss(id), 3200)
}
