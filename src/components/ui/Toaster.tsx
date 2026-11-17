import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { useToasts, type ToastTone } from '@/stores/toast'

const icons: Record<ToastTone, typeof Info> = { success: CircleCheck, info: Info, danger: CircleAlert }
const colors: Record<ToastTone, string> = { success: 'text-success', info: 'text-info', danger: 'text-danger' }

export function Toaster() {
  const toasts = useToasts((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      {toasts.map((item) => {
        const Icon = icons[item.tone]
        return (
          <div
            key={item.id}
            className="flex max-w-md items-center gap-2.5 rounded-lg border border-border-strong bg-surface-raised px-3.5 py-2.5 text-sm shadow-lg"
            style={{ animation: 'toast-in 200ms var(--ease-out)' }}
          >
            <Icon size={16} className={colors[item.tone]} />
            {item.message}
          </div>
        )
      })}
    </div>
  )
}
