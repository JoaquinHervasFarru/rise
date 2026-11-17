import clsx from 'clsx'
import { ScrollText, Search } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import type { LogLevel } from '@/types'
import { t } from '@/i18n'

const levels: { id: LogLevel | null; label: string }[] = [
  { id: null, label: t('Todo') },
  { id: 'error', label: t('Errores') },
  { id: 'warn', label: t('Avisos') },
  { id: 'info', label: t('Información') },
  { id: 'debug', label: t('Depuración') },
]
const color: Record<LogLevel, string> = { error: 'text-danger', warn: 'text-warning', info: 'text-text', debug: 'text-subtle' }
const tag: Record<LogLevel, string> = { error: 'ERROR', warn: 'AVISO', info: 'INFO', debug: 'DEBUG' }

export function LogsPage() {
  const { data, loading } = useAsync('logs', () => api.listLogs())
  const [level, setLevel] = useState<LogLevel | null>(null)
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const rows = (data ?? []).filter((l) => (!level || l.level === level) && (!q || l.message.toLowerCase().includes(q)))

  return (
    <Page title={t('Registro')} description={t('Lo que ha hecho el motor, paso a paso. Útil para entender un fallo o pedir ayuda.')} width="max-w-4xl">
      <div className="relative mb-2">
        <Search size={15} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-subtle" />
        <input className="input ps-9" placeholder={t('Buscar en el registro, por ejemplo «sector» o «lenta»')} aria-label={t('Buscar en el registro')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="mb-3 flex gap-1.5 overflow-x-auto" role="group" aria-label={t('Filtrar por nivel')}>
        {levels.map((l) => (
          <button
            key={l.label}
            type="button"
            aria-pressed={level === l.id}
            onClick={() => setLevel(l.id)}
            className={clsx('pressable h-7 shrink-0 rounded-full border px-3 text-xs font-medium', level === l.id ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted hover:border-border-strong hover:text-text')}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        {loading ? (
          <SkeletonRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={ScrollText} title={q || level ? t('Ninguna entrada coincide') : t('El registro está vacío')}>
            {q || level ? t('Prueba con otra palabra o cambia el filtro de nivel.') : t('Aquí aparecerá la actividad en cuanto empieces un escaneo.')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border font-mono text-xs" data-selectable>
            {rows.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-3 px-4 py-2">
                <span className="shrink-0 text-subtle">{l.at.replace('T', ' ').replace('Z', '')}</span>
                <span className={clsx('w-12 shrink-0 font-semibold', color[l.level])}>{tag[l.level]}</span>
                <span className={clsx('min-w-0 basis-full sm:basis-0 sm:flex-1', color[l.level])}>{l.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  )
}
