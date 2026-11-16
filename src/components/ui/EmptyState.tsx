import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Qué pasa cuando no hay nada que mostrar, y qué puede hacer la persona al respecto. */
export function EmptyState({ icon: Icon, title, children, action }: {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-full bg-surface-hover text-subtle">
        <Icon size={20} />
      </div>
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
