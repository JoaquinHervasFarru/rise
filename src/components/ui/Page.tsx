import clsx from 'clsx'
import type { ReactNode } from 'react'

/** Contenedor estándar de una vista: ancho máximo, márgenes responsivos y cabecera. */
export function Page({ title, description, eyebrow, actions, children, width = 'max-w-5xl' }: {
  title: string
  description?: ReactNode
  eyebrow?: string
  actions?: ReactNode
  children: ReactNode
  width?: string
}) {
  return (
    <div className={clsx('mx-auto px-4 py-6 sm:px-8 sm:py-8', width)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
          <h1 className="text-xl sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  )
}
