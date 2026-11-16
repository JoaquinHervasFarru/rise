import clsx from 'clsx'
import { Check, FolderSearch, Pause, Play, SearchX, Square, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDuration, formatPercent } from '@/lib/format'
import { api } from '@/lib/ipc'
import { scanKindLabel } from '@/lib/labels'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'
import type { ScanProgress } from '@/types'

const phases = ['Analizando particiones', 'Leyendo el sistema de archivos', 'Buscando firmas de archivo', 'Reconstruyendo archivos']

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warning' }) {
  return (
    <div className="card px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className={clsx('num mt-1 text-lg font-semibold', tone === 'warning' && 'text-warning')}>{value}</div>
    </div>
  )
}

export function ScanningPage() {
  const { scanId = '' } = useParams()
  const navigate = useNavigate()
  const { scans, devices, loaded } = useApp()
  const scan = scans.find((s) => s.id === scanId)
  const device = devices.find((d) => d.id === scan?.deviceId)

  const initial = useAsync(`progress:${scanId}`, () => api.getScanProgress(scanId))
  const logs = useAsync(`logs:${scanId}`, () => api.listLogs(scanId))
  const [live, setLive] = useState<ScanProgress | null>(null)
  const [paused, setPaused] = useState(false)
  const progress = live ?? initial.data

  // Simula el avance del motor: un tic por segundo mientras no esté en pausa.
  useEffect(() => {
    if (!initial.data || paused) return
    const t = setInterval(() => {
      setLive((prev) => {
        const p = prev ?? initial.data!
        const sectors = Math.round(p.bytesPerSecond / 512)
        return {
          ...p,
          currentSector: Math.min(p.totalSectors, p.currentSector + sectors),
          progress: Math.min(1, p.progress + sectors / p.totalSectors),
          elapsedSeconds: p.elapsedSeconds + 1,
          remainingSeconds: Math.max(0, p.remainingSeconds - 1),
          filesFound: p.filesFound + (p.elapsedSeconds % 3 === 0 ? 4 : 1),
        }
      })
    }, 1000)
    return () => clearInterval(t)
  }, [initial.data, paused])

  if (loaded && !scan) {
    return (
      <EmptyState icon={SearchX} title="Este escaneo ya no existe" action={<Link to="/source" className="btn btn-primary">Nuevo escaneo</Link>}>
        Puede que se haya cancelado o eliminado.
      </EmptyState>
    )
  }
  if (scan && scan.status !== 'running' && scan.status !== 'paused') {
    return (
      <EmptyState icon={Check} title="Este escaneo ya terminó" action={<Link to={`/scans/${scan.id}/results`} className="btn btn-primary">Ver resultados</Link>} />
    )
  }

  return (
    <Page
      eyebrow="Paso 3 de 3"
      title={paused ? 'Escaneo en pausa' : 'Escaneando…'}
      description={scan && device ? `${scanKindLabel[scan.kind]} de ${device.name} · ${formatBytes(device.sizeBytes)}` : 'Cargando…'}
      width="max-w-3xl"
    >
      {!progress ? (
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-lg" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[4.5rem] rounded-lg" />)}
          </div>
        </div>
      ) : (
        <>
          <div className="card p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="num text-2xl font-semibold tracking-tight">{formatPercent(progress.progress)}</span>
              <span className="text-sm text-muted">
                {paused ? 'En pausa' : `Quedan unos ${formatDuration(progress.remainingSeconds)}`}
              </span>
            </div>
            <div className="mt-3">
              <ProgressBar value={progress.progress} tone={paused ? 'warning' : 'accent'} label="Progreso del escaneo" />
            </div>

            <ol className="mt-5 grid gap-2 sm:grid-cols-4">
              {phases.map((name, i) => {
                const state = i < progress.phaseIndex ? 'done' : i === progress.phaseIndex ? 'current' : 'todo'
                return (
                  <li key={name} className={clsx('flex items-center gap-2 text-xs sm:flex-col sm:items-start', state === 'todo' ? 'text-subtle' : state === 'current' ? 'font-medium text-text' : 'text-muted')}>
                    <span className={clsx('grid size-5 shrink-0 place-items-center rounded-full text-2xs font-semibold', state === 'done' ? 'bg-accent text-on-accent' : state === 'current' ? 'border-2 border-accent text-accent' : 'border border-border-strong')}>
                      {state === 'done' ? <Check size={12} strokeWidth={3} /> : i + 1}
                    </span>
                    {name}
                  </li>
                )
              })}
            </ol>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Archivos encontrados" value={formatCount(progress.filesFound)} />
            <Stat label="Velocidad" value={paused ? '—' : `${formatBytes(progress.bytesPerSecond, 0)}/s`} />
            <Stat label="Tiempo transcurrido" value={formatDuration(progress.elapsedSeconds)} />
            <Stat label="Errores de lectura" value={formatCount(progress.readErrors)} tone={progress.readErrors > 0 ? 'warning' : undefined} />
          </div>

          {progress.readErrors > 0 && (
            <div className="mt-3 flex flex-wrap items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
              <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warning" />
              <div className="min-w-0 flex-1 basis-56 text-sm">
                <p className="font-semibold text-warning">Este disco está dando errores de lectura</p>
                <p className="text-text">
                  Cada pasada lo desgasta más. Lo más seguro es pausar, clonarlo a una imagen y escanear la copia.
                </p>
              </div>
              <Link to="/clone" className="btn btn-secondary shrink-0">Clonar disco</Link>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPaused((p) => !p)
                toast(paused ? 'Escaneo reanudado' : 'Escaneo en pausa. Puedes cerrar la app y continuar después.', 'info')
              }}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => { toast('Escaneo detenido. Se conservan los archivos ya encontrados.', 'info'); navigate('/scans') }}>
              <Square size={14} /> Detener
            </button>
            <div className="flex-1" />
            <Link to={`/scans/${scanId}/results`} className="btn btn-ghost"><FolderSearch size={15} /> Ver lo encontrado hasta ahora</Link>
          </div>

          <h2 className="eyebrow mt-8 mb-2.5">Actividad reciente</h2>
          <ul className="card divide-y divide-border font-mono text-xs">
            {(logs.data ?? []).slice(-5).reverse().map((l) => (
              <li key={l.id} className="flex gap-3 px-4 py-2">
                <span className="shrink-0 text-subtle">{new Date(l.at).toLocaleTimeString('es', { timeZone: 'UTC' })}</span>
                <span className={clsx('min-w-0', l.level === 'error' ? 'text-danger' : l.level === 'warn' ? 'text-warning' : 'text-muted')}>{l.message}</span>
              </li>
            ))}
            {logs.loading && <li className="px-4 py-3"><Skeleton className="h-3 w-2/3" /></li>}
          </ul>
        </>
      )}
    </Page>
  )
}
