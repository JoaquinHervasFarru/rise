import type { LucideIcon } from 'lucide-react'

/** Vista aún sin construir: deja la ruta navegable y documenta qué irá aquí. */
export function PagePlaceholder({ icon: Icon, title, description, planned }: {
  icon: LucideIcon
  title: string
  description: string
  planned: string[]
}) {
  return (
    <div className="mx-auto flex h-full max-w-xl flex-col justify-center px-8">
      <div className="mb-5 grid size-11 place-items-center rounded-lg bg-accent-soft text-accent">
        <Icon size={20} />
      </div>
      <h1 className="text-xl">{title}</h1>
      <p className="mt-1.5 text-muted">{description}</p>
      <p className="eyebrow mt-8 mb-2">Componentes previstos</p>
      <ul className="card divide-y divide-border">
        {planned.map((p) => (
          <li key={p} className="px-4 py-2.5 font-mono text-sm text-muted">{p}</li>
        ))}
      </ul>
    </div>
  )
}
