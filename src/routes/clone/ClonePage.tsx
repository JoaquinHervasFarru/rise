import { ArrowRight, Copy, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'

export function ClonePage() {
  const { devices, loaded } = useApp()
  const jobs = useAsync('clone-jobs', () => api.listCloneJobs())
  const disks = devices.filter((d) => d.kind === 'physical')
  const [sourceId, setSourceId] = useState('')
  const [running, setRunning] = useState<Record<string, boolean>>({})
  const [extra, setExtra] = useState<Record<string, number>>({})

  // Simula el avance de los clonados en curso.
  useEffect(() => {
    const active = Object.keys(running).filter((id) => running[id])
    if (active.length === 0) return
    const t = setInterval(() => setExtra((e) => Object.fromEntries(active.map((id) => [id, (e[id] ?? 0) + 92e6]).concat(Object.entries(e).filter(([id]) => !active.includes(id))))), 1000)
    return () => clearInterval(t)
  }, [running])

  const source = disks.find((d) => d.id === sourceId)

  return (
    <Page
      title="Clonar disco"
      description="Copia un disco sector a sector en un archivo de imagen. Si el disco está fallando, trabaja siempre sobre la copia."
      width="max-w-3xl"
    >
      <h2 className="eyebrow mb-2.5">Nuevo clonado</h2>
      <div className="card p-4">
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">Disco de origen</span>
            <select className="input" value={sourceId} onChange={(e) => setSourceId(e.target.value)} disabled={!loaded}>
              <option value="">{loaded ? 'Elige un disco…' : 'Buscando discos…'}</option>
              {disks.map((d) => <option key={d.id} value={d.id}>{d.name} · {formatBytes(d.sizeBytes)}</option>)}
            </select>
          </label>
          <ArrowRight size={16} className="mb-2.5 hidden text-subtle sm:block" />
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">Guardar la imagen en</span>
            <input className="input font-mono" readOnly value={source ? `/Volumes/Rescate/imagenes/${source.name.toLowerCase().replace(/\W+/g, '-')}.img` : ''} placeholder="Elige primero el origen" />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">
            {source ? <>Necesitas <span className="num">{formatBytes(source.sizeBytes)}</span> libres en el destino.</> : 'El destino debe tener al menos el mismo tamaño que el disco de origen.'}
          </p>
          <button type="button" className="btn btn-primary" disabled={!source} onClick={() => toast('El clonado real estará disponible cuando el motor esté conectado', 'info')}>
            <Copy size={15} /> Empezar a clonar
          </button>
        </div>
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">Clonados</h2>
      <div className="card overflow-hidden">
        {jobs.loading ? (
          <SkeletonRows rows={2} />
        ) : !jobs.data?.length ? (
          <EmptyState icon={Copy} title="Aún no has clonado ningún disco">
            Las copias que hagas aparecerán aquí, y podrás escanearlas igual que un disco real.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {jobs.data.map((j) => {
              const isRunning = running[j.id] ?? false
              const copied = Math.min(j.bytesTotal, j.bytesCopied + (extra[j.id] ?? 0))
              return (
                <li key={j.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{devices.find((d) => d.id === j.sourceId)?.name ?? 'Disco desconectado'}</span>
                    <Badge tone={isRunning ? 'accent' : 'warning'}>{isRunning ? 'Clonando' : 'En pausa'}</Badge>
                    <span className="ml-auto text-xs text-subtle">Iniciado el {formatDate(j.startedAt)}</span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-subtle">{j.destination}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={copied / j.bytesTotal} tone={isRunning ? 'accent' : 'warning'} label="Progreso del clonado" />
                    <span className="num shrink-0 text-xs text-muted">{formatPercent(copied / j.bytesTotal)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span><span className="num">{formatBytes(copied, 2)}</span> <span className="text-muted">de {formatBytes(j.bytesTotal)}</span></span>
                    <span className="text-warning"><span className="num">{formatCount(j.readErrors)}</span> errores de lectura</span>
                    <button
                      type="button"
                      className="btn btn-secondary ml-auto"
                      onClick={() => {
                        setRunning((r) => ({ ...r, [j.id]: !isRunning }))
                        toast(isRunning ? 'Clonado en pausa' : 'Clonado reanudado', 'info')
                      }}
                    >
                      {isRunning ? <Pause size={15} /> : <Play size={15} />} {isRunning ? 'Pausar' : 'Reanudar'}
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
