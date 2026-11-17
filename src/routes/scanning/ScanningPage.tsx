import clsx from 'clsx'
import { Check, FolderSearch, Pause, Play, SearchX, Square, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatDuration, formatPercent } from '@/lib/format'
import { api, sampleTotals } from '@/lib/ipc'
import { scanKindLabel } from '@/lib/labels'
import { scanTitle } from '@/lib/scanName'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import { t } from '@/i18n'

const phases = [
  { name: t('Analizando particiones'), until: 0.02 },
  { name: t('Leyendo el sistema de archivos'), until: 0.1 },
  { name: t('Buscando firmas de archivo'), until: 0.9 },
  { name: t('Reconstruyendo archivos'), until: 1 },
]
/** Sin motor, el avance es una simulación acelerada: un escaneo completo dura algo más de un minuto. */
const STEP_PER_SECOND = 0.015
const speedByConnection = { internal: 1500e6, thunderbolt: 900e6, usb: 84e6, sd: 80e6, file: 400e6 }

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
  const { scans, devices, loaded, updateScan } = useApp()
  const scan = scans.find((s) => s.id === scanId)
  const device = devices.find((d) => d.id === scan?.deviceId)
  const logs = useAsync(`logs:${scanId}`, () => api.listLogs(scanId))

  // Avance local entre guardados; null = usar el valor guardado.
  const [local, setLocal] = useState<{ scanId: string; progress: number } | null>(null)
  const progress = local?.scanId === scanId ? local.progress : (scan?.progress ?? 0)
  const running = scan?.status === 'running'
  const counts = (p: number) => ({ progress: p, filesFound: Math.round(sampleTotals.files * p), bytesFound: Math.round(sampleTotals.bytes * p) })

  // Lo último que se ve en pantalla, para guardarlo al salir de la vista.
  const latest = useRef({ progress, running })
  useEffect(() => {
    latest.current = { progress, running }
  })

  useEffect(() => {
    if (!running) return
    const start = useApp.getState().scans.find((s) => s.id === scanId)?.progress ?? 0
    let p = start
    const timer = setInterval(() => {
      p = Math.min(1, p + STEP_PER_SECOND)
      setLocal({ scanId, progress: p })
      if (p >= 1) {
        clearInterval(timer)
        void notify(updateScan(scanId, { ...counts(1), status: 'completed', finishedAt: new Date().toISOString() }), t('Escaneo completado')).then(
          (ok) => ok && navigate(`/scans/${scanId}/results`),
        )
      }
    }, 1000)
    return () => {
      clearInterval(timer)
      // Al salir a medias se guarda el punto alcanzado, para retomarlo desde ahí.
      const now = latest.current
      if (now.running && now.progress < 1 && now.progress > start) void updateScan(scanId, counts(now.progress)).catch(() => {})
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [running, scanId])

  if (!loaded) {
    return (
      <Page title={t('Escaneando…')} width="max-w-3xl">
        <div className="space-y-4" role="status" aria-label={t('Cargando')}>
          <Skeleton className="h-36 rounded-lg" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[4.5rem] rounded-lg" />)}
          </div>
        </div>
      </Page>
    )
  }
  if (!scan) {
    return (
      <EmptyState icon={SearchX} title={t('Este escaneo ya no existe')} action={<Link to="/source" className="btn btn-primary">{t('Nuevo escaneo')}</Link>}>
        {t('Puede que se haya eliminado.')}
      </EmptyState>
    )
  }
  if (scan.status !== 'running' && scan.status !== 'paused') {
    return (
      <EmptyState
        icon={Check}
        title={scan.status === 'completed' ? t('Este escaneo ya terminó') : t('Este escaneo se detuvo')}
        action={<Link to={`/scans/${scan.id}/results`} className="btn btn-primary">{t('Ver resultados')}</Link>}
      />
    )
  }

  const paused = scan.status === 'paused'
  const phaseIndex = phases.findIndex((p) => progress < p.until)
  const current = phaseIndex === -1 ? phases.length - 1 : phaseIndex
  const speed = device ? speedByConnection[device.connection] : 0
  const live = counts(progress)

  const setStatus = (status: 'running' | 'paused') =>
    notify(updateScan(scanId, { ...counts(progress), status }), status === 'paused' ? t('Escaneo en pausa. Puedes cerrar la app y continuar después.') : t('Escaneo reanudado'))

  const stop = async () => {
    const ok = await notify(
      updateScan(scanId, { ...counts(progress), status: 'cancelled', finishedAt: new Date().toISOString() }),
      t('Escaneo detenido. Se conservan los archivos ya encontrados.'),
    )
    if (ok) navigate('/scans')
  }

  return (
    <Page
      eyebrow={t('Paso 3 de 3')}
      title={paused ? t('Escaneo en pausa') : t('Escaneando…')}
      description={t('{0} de {1}{2}', { 0: scanKindLabel[scan.kind], 1: scanTitle(scan, devices), 2: device ? ` · ${formatBytes(device.sizeBytes)}` : '' })}
      actions={<span title={t('Sin motor conectado, el avance es una simulación acelerada')}><Badge tone="info">{t('Simulación')}</Badge></span>}
      width="max-w-3xl"
    >
      <div className="card p-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="num text-2xl font-semibold tracking-tight">{formatPercent(progress)}</span>
          <span className="text-sm text-muted">
            {paused ? t('En pausa') : t('Quedan unos {0}', { 0: formatDuration(Math.ceil((1 - progress) / STEP_PER_SECOND)) })}
          </span>
        </div>
        <div className="mt-3">
          <ProgressBar value={progress} tone={paused ? 'warning' : 'accent'} label={t('Progreso del escaneo')} />
        </div>

        <ol className="mt-5 grid gap-2 sm:grid-cols-4">
          {phases.map(({ name }, i) => {
            const state = i < current ? 'done' : i === current ? 'current' : 'todo'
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
        <Stat label={t('Archivos encontrados')} value={formatCount(live.filesFound)} />
        <Stat label={t('Velocidad')} value={paused ? '—' : `${formatBytes(speed, 0)}/s`} />
        <Stat label={t('Datos leídos')} value={device ? formatBytes(device.sizeBytes * progress) : '—'} />
        <Stat label={t('Errores de lectura')} value={formatCount(scan.readErrors)} tone={scan.readErrors > 0 ? 'warning' : undefined} />
      </div>

      {scan.readErrors > 0 && (
        <div className="mt-3 flex flex-wrap items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warning" />
          <div className="min-w-0 flex-1 basis-56 text-sm">
            <p className="font-semibold text-warning">{t('Este disco está dando errores de lectura')}</p>
            <p className="text-text">{t('Cada pasada lo desgasta más. Lo más seguro es pausar, clonarlo a una imagen y escanear la copia.')}</p>
          </div>
          <Link to="/clone" className="btn btn-secondary shrink-0">{t('Clonar disco')}</Link>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => void setStatus(paused ? 'running' : 'paused')}>
          {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? t('Reanudar') : t('Pausar')}
        </button>
        <button type="button" className="btn btn-danger" onClick={() => void stop()}>
          <Square size={14} /> {t('Detener')}
        </button>
        <div className="flex-1" />
        <Link to={`/scans/${scanId}/results`} className="btn btn-ghost"><FolderSearch size={15} /> {t('Ver lo encontrado hasta ahora')}</Link>
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">{t('Actividad reciente')}</h2>
      <ul className="card divide-y divide-border font-mono text-xs">
        {(logs.data ?? []).slice(-4).reverse().map((l) => (
          <li key={l.id} className="flex gap-3 px-4 py-2">
            <span className="shrink-0 text-subtle">{formatDate(l.at)}</span>
            <span className={clsx('min-w-0', l.level === 'error' ? 'text-danger' : l.level === 'warn' ? 'text-warning' : 'text-muted')}>{l.message}</span>
          </li>
        ))}
        {logs.loading && <li className="px-4 py-3"><Skeleton className="h-3 w-2/3" /></li>}
        <li className="flex gap-3 px-4 py-2">
          <span className="shrink-0 text-subtle">{formatDate(scan.startedAt)}</span>
          <span className="text-muted">{scanKindLabel[scan.kind]} {t('iniciado. Origen abierto en solo lectura.')}</span>
        </li>
      </ul>
    </Page>
  )
}
