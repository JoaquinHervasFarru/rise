import clsx from 'clsx'
import { Activity, CircleAlert, CircleCheck, Copy, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ReadSpeedChart } from '@/components/health/ReadSpeedChart'
import { SurfaceMap } from '@/components/health/SurfaceMap'
import { Badge, type Tone } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate } from '@/lib/format'
import { api } from '@/lib/ipc'
import { connectionLabel, healthLabel, segmentLabel } from '@/lib/labels'
import { useApp } from '@/stores/app'
import type { Health, HealthCheck, SurfaceSegment } from '@/types'
import { t } from '@/i18n'

const tone: Record<Health, Tone> = { good: 'success', warning: 'warning', failing: 'danger' }
const verdictIcon = { good: CircleCheck, warning: TriangleAlert, failing: CircleAlert }
const verdictStyle: Record<Health, string> = {
  good: 'border-success/30 bg-success-soft text-success',
  warning: 'border-warning/30 bg-warning-soft text-warning',
  failing: 'border-danger/30 bg-danger-soft text-danger',
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="card px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold tracking-tight">{value}</div>
      {detail && <div className="text-xs text-subtle">{detail}</div>}
    </div>
  )
}

/** Agrupa tramos contiguos con problemas en zonas, para la tabla. */
function problemZones(segments: SurfaceSegment[]) {
  const zones: { start: number; end: number; worst: 'slow' | 'unreadable'; errors: number; min: number }[] = []
  for (const s of segments) {
    if (s.status === 'ok') continue
    const last = zones[zones.length - 1]
    if (last && last.end === s.startByte) {
      last.end = s.endByte
      last.errors += s.readErrors
      last.min = Math.min(last.min, s.bytesPerSecond)
      if (s.status === 'unreadable') last.worst = 'unreadable'
    } else {
      zones.push({ start: s.startByte, end: s.endByte, worst: s.status, errors: s.readErrors, min: s.bytesPerSecond })
    }
  }
  return zones
}

export function HealthPage() {
  const { deviceId } = useParams()
  const navigate = useNavigate()
  const { devices, loaded } = useApp()
  const disks = devices.filter((d) => d.kind === 'physical')
  const selected = disks.find((d) => d.id === deviceId) ?? disks[0]

  const [state, setState] = useState<{ deviceId: string; check: HealthCheck | undefined } | null>(null)
  useEffect(() => {
    if (!selected) return
    let stale = false
    void api.getHealthCheck(selected.id).then((check) => {
      if (!stale) setState({ deviceId: selected.id, check })
    })
    return () => {
      stale = true
    }
  }, [selected])

  const loading = !loaded || !selected || state?.deviceId !== selected.id
  const check = loading ? undefined : state?.check
  const VerdictIcon = check ? verdictIcon[check.verdict] : Activity
  const zones = check ? problemZones(check.segments) : []

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="text-xl sm:text-2xl">{t('Salud del disco')}</h1>
      <p className="mt-1 text-muted">
        {t('Lee el disco de principio a fin para localizar zonas lentas o ilegibles y consulta sus indicadores internos.')}
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={t('Disco a analizar')}>
        {disks.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={d.id === selected?.id}
            onClick={() => navigate(`/health/${d.id}`)}
            className={clsx(
              'pressable rounded-md border px-3 py-2 text-left',
              d.id === selected?.id ? 'border-accent bg-accent-soft' : 'border-border bg-surface hover:border-border-strong',
            )}
          >
            <div className="text-sm font-medium">{d.name}</div>
            <div className="text-xs text-subtle">
              {connectionLabel[d.connection]} · <span className="num">{formatBytes(d.sizeBytes)}</span>
            </div>
          </button>
        ))}
      </div>

      {loading && (
        <div className="mt-6 space-y-4" role="status" aria-label={t('Cargando informe')}>
          <Skeleton className="h-20 rounded-lg" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[5.5rem] rounded-lg" />)}
          </div>
          <Skeleton className="h-52 rounded-lg" />
        </div>
      )}

      {!loading && !check && (
        <div className="card mt-6">
          <EmptyState
            icon={Activity}
            title={t('Este disco aún no se ha analizado')}
          >
            {t('El análisis recorre el disco en solo lectura. Estará disponible cuando el motor de lectura esté conectado; por ahora solo se muestran informes de ejemplo.')}
          </EmptyState>
        </div>
      )}

      {check && selected && (
        <>
          <div className={clsx('mt-6 flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3.5', verdictStyle[check.verdict])}>
            <VerdictIcon size={20} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1 basis-56">
              <div className="font-semibold">{healthLabel[check.verdict]}</div>
              <p className="text-sm text-text">{check.summary}</p>
              <p className="mt-1 text-xs text-muted">{t('Analizado el')} {formatDate(check.finishedAt)}</p>
            </div>
            {check.verdict === 'failing' && (
              <Link to="/clone" className="btn btn-secondary shrink-0">
                <Copy size={15} /> {t('Clonar disco')}
              </Link>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('Velocidad media')} value={`${formatBytes(check.avgBytesPerSecond, 0)}/s`} detail={t('mínima {0}/s', { 0: formatBytes(check.minBytesPerSecond, 0) })} />
            <Stat label={t('Tramos lentos')} value={formatCount(check.slowSegments)} detail={t('de {0}', { 0: check.segments.length })} />
            <Stat label={t('Tramos ilegibles')} value={formatCount(check.unreadableSegments)} detail={t('de {0}', { 0: check.segments.length })} />
            <Stat label={t('Errores de lectura')} value={formatCount(check.readErrors)} />
          </div>

          <section className="card mt-4 p-4">
            <h2 className="text-base">{t('Mapa de superficie')}</h2>
            <p className="mb-3 text-xs text-muted">
              {t('Cada celda es un tramo de')} {formatBytes(selected.sizeBytes / check.segments.length, 0)}{t(', del principio del disco (arriba a la izquierda) al final.')}
            </p>
            <SurfaceMap segments={check.segments} />
          </section>

          <section className="card mt-4 p-4">
            <h2 className="text-base">{t('Velocidad de lectura a lo largo del disco')}</h2>
            <p className="mb-2 text-xs text-muted">{t('MB/s por posición. Las caídas bruscas señalan zonas dañadas.')}</p>
            <ReadSpeedChart segments={check.segments} totalBytes={selected.sizeBytes} />
          </section>

          {zones.length > 0 && (
            <section className="mt-6">
              <h2 className="eyebrow mb-2.5">{t('Zonas con problemas')}</h2>
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-subtle">
                      <th className="px-4 py-2 font-medium">{t('Posición')}</th>
                      <th className="px-4 py-2 font-medium">{t('Estado')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('Tamaño')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('Velocidad mínima')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('Errores de lectura')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {zones.map((z) => (
                      <tr key={z.start}>
                        <td className="num px-4 py-2.5">{formatBytes(z.start, 2)} – {formatBytes(z.end, 2)}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={z.worst === 'unreadable' ? 'danger' : 'warning'}>{segmentLabel[z.worst]}</Badge>
                        </td>
                        <td className="num px-4 py-2.5 text-right text-muted">{formatBytes(z.end - z.start, 0)}</td>
                        <td className="num px-4 py-2.5 text-right text-muted">{z.min === 0 ? '—' : `${formatBytes(z.min, 0)}/s`}</td>
                        <td className="num px-4 py-2.5 text-right">{formatCount(z.errors)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="mt-6">
            <h2 className="eyebrow mb-2.5">{t('Indicadores internos (S.M.A.R.T.)')}</h2>
            {check.smart ? (
              <div className="card overflow-hidden">
                <div className="flex flex-wrap gap-x-8 gap-y-1 border-b border-border px-4 py-3 text-sm">
                  <div><span className="text-muted">{t('Horas encendido')} </span><span className="num">{formatCount(check.smart.powerOnHours ?? 0)}</span></div>
                  <div><span className="text-muted">{t('Ciclos de encendido')} </span><span className="num">{formatCount(check.smart.powerCycles ?? 0)}</span></div>
                  <div><span className="text-muted">{t('Autodiagnóstico del disco')} </span>{check.smart.passed ? t('superado') : t('no superado')}</div>
                </div>
                <ul className="divide-y divide-border">
                  {check.smart.attributes.map((a) => (
                    <li key={a.id} className="flex items-center gap-4 px-4 py-2.5 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">{a.name}</div>
                        <div className="text-xs text-subtle">{a.hint}</div>
                      </div>
                      <span className="num">{a.value}</span>
                      <span className="w-28 shrink-0 text-right"><Badge tone={tone[a.status]}>{healthLabel[a.status]}</Badge></span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="card px-4 py-4 text-sm text-muted">
                {t('Este dispositivo no expone indicadores S.M.A.R.T., algo habitual en tarjetas SD y memorias USB. El veredicto se basa solo en la prueba de superficie.')}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
