import clsx from 'clsx'
import { ArrowLeft, Layers, Play, Trash2, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatBytes, formatDuration } from '@/lib/format'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { Device, ScanKind } from '@/types'
import { t } from '@/i18n'

/** Estimación a partir de la velocidad típica del tipo de conexión. */
function deepScanSeconds(d: Device) {
  const mbps = { internal: 1500, thunderbolt: 900, usb: 95, sd: 80, file: 400 }[d.connection]
  return d.sizeBytes / (mbps * 1000 ** 2)
}

const options: { kind: ScanKind; icon: typeof Zap; title: string; when: string; how: string; time: (d: Device) => string }[] = [
  {
    kind: 'quick',
    icon: Zap,
    title: t('Escaneo rápido'),
    when: t('Empieza por aquí si el disco no monta o falta una carpeta.'),
    how: t('Lee el índice de archivos que ya existe en el disco. Conserva nombres, carpetas y fechas.'),
    time: () => t('Unos minutos'),
  },
  {
    kind: 'deep',
    icon: Layers,
    title: t('Escaneo profundo'),
    when: t('Úsalo si el disco se formateó o el escaneo rápido no encontró lo que buscas.'),
    how: t('Recorre el disco entero buscando archivos por su contenido. Los que no tengan índice se recuperan sin nombre original.'),
    time: (d) => t('Aprox. {0}', { 0: formatDuration(deepScanSeconds(d)) }),
  },
  {
    kind: 'deleted',
    icon: Trash2,
    title: t('Archivos borrados'),
    when: t('Para archivos eliminados hace poco de un disco que funciona bien.'),
    how: t('Busca solo en el espacio libre, donde quedan los archivos borrados hasta que algo los sobrescribe.'),
    time: () => t('Depende del espacio libre'),
  },
]

export function ScanTypePage() {
  const { deviceId } = useParams()
  const navigate = useNavigate()
  const { devices, loaded, createScan } = useApp()
  const device = devices.find((d) => d.id === deviceId)
  const [kind, setKind] = useState<ScanKind>('quick')
  const [starting, setStarting] = useState(false)

  async function start(deviceId: string) {
    setStarting(true)
    const created = createScan({ deviceId, kind })
    if (await notify(created, t('Escaneo iniciado'))) navigate(`/scans/${(await created).id}/progress`)
    else setStarting(false)
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 px-4 py-8 sm:px-8" role="status" aria-label={t('Cargando')}>
        <Skeleton className="h-8 w-64" />
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
      </div>
    )
  }
  if (!device) {
    return (
      <div className="px-8 py-8">
        <p className="text-muted">{t('Ese origen ya no está conectado.')}</p>
        <Link to="/source" className="btn btn-secondary mt-3">{t('Elegir otro origen')}</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col px-4 py-6 sm:px-8 sm:py-8">
      <p className="eyebrow">{t('Paso 2 de 3')}</p>
      <h1 className="mt-1 text-xl sm:text-2xl">{t('¿Cómo quieres buscar?')}</h1>
      <p className="mt-1 text-muted">
        {t('Origen:')} <span className="font-medium text-text">{device.name}</span> · <span className="num">{formatBytes(device.sizeBytes)}</span>
      </p>

      <div className="mt-6 flex flex-col gap-2.5" role="radiogroup" aria-label={t('Tipo de escaneo')}>
        {options.map(({ kind: k, icon: Icon, title, when, how, time }) => (
          <label
            key={k}
            className={clsx(
              'card pressable flex cursor-pointer gap-3.5 p-4',
              kind === k ? 'border-accent bg-accent-soft' : 'hover:border-border-strong',
            )}
          >
            <input type="radio" name="scan-kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
            <div className={clsx('grid size-9 shrink-0 place-items-center rounded-md', kind === k ? 'bg-accent text-on-accent' : 'bg-surface-hover text-muted')}>
              <Icon size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{title}</span>
                <span className="num shrink-0 text-xs text-muted">{time(device)}</span>
              </div>
              <p className="mt-0.5 text-sm">{when}</p>
              <p className="mt-0.5 text-sm text-muted">{how}</p>
            </div>
          </label>
        ))}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-6">
        <Link to="/source" className="btn btn-ghost"><ArrowLeft size={15} className="rtl:rotate-180" /> {t('Atrás')}</Link>
        <div className="flex-1" />
        <button type="button" className="btn btn-primary" disabled={starting} onClick={() => void start(device.id)}>
          <Play size={15} /> {starting ? t('Iniciando…') : t('Iniciar escaneo')}
        </button>
      </div>
    </div>
  )
}
