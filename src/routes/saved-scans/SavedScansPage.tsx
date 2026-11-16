import { ArrowRight, History, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { scanHref } from '@/lib/routes'
import { scanKindLabel, scanStatusLabel, scanStatusTone } from '@/lib/labels'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'

export function SavedScansPage() {
  const { scans, devices, loaded, removeScan } = useApp()
  const deviceName = (id: string) => devices.find((d) => d.id === id)?.name ?? 'Disco desconectado'

  return (
    <Page
      title="Escaneos guardados"
      description="Reabre los resultados sin volver a escanear, o continúa uno que quedó en pausa."
      actions={<Link to="/source" className="btn btn-primary"><Plus size={15} /> Nuevo escaneo</Link>}
      width="max-w-4xl"
    >
      <div className="card overflow-hidden">
        {!loaded ? (
          <SkeletonRows rows={5} />
        ) : scans.length === 0 ? (
          <EmptyState icon={History} title="Aún no hay escaneos guardados" action={<Link to="/source" className="btn btn-primary">Empezar un escaneo</Link>}>
            Cada escaneo que hagas se guarda aquí para que puedas volver a sus resultados cuando quieras.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {scans.map((s) => {
              const active = s.status === 'running' || s.status === 'paused'
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">{deviceName(s.deviceId)}</span>
                      <Badge tone={scanStatusTone[s.status]}>{scanStatusLabel[s.status]}</Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-subtle">
                      {scanKindLabel[s.kind]} · {formatDate(s.startedAt)}
                    </div>
                    {active && (
                      <div className="mt-2 flex max-w-xs items-center gap-2.5">
                        <ProgressBar value={s.progress} tone={s.status === 'paused' ? 'warning' : 'accent'} label={`Progreso del escaneo de ${deviceName(s.deviceId)}`} />
                        <span className="num shrink-0 text-xs text-subtle">{formatPercent(s.progress)}</span>
                      </div>
                    )}
                  </div>
                  <div className="num text-right text-sm">
                    <div>{formatCount(s.filesFound)} archivos</div>
                    <div className="text-xs text-muted">{formatBytes(s.bytesFound)}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link to={scanHref(s)} className="btn btn-secondary">
                      {active ? 'Ver progreso' : 'Abrir'} <ArrowRight size={14} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon hover:text-danger"
                      aria-label={`Eliminar el escaneo de ${deviceName(s.deviceId)}`}
                      onClick={() => void removeScan(s.id).then(() => toast('Escaneo eliminado. El disco original no se ha tocado.'))}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Page>
  )
}
