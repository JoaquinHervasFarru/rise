import clsx from 'clsx'
import { ArrowLeft, CircleCheck, Download, HardDrive, ListChecks, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatPercent } from '@/lib/format'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'
import { t } from '@/i18n'

type Step = 'choose' | 'running' | 'done'

export function RecoveryPage() {
  const { scanId = '' } = useParams()
  const { scans, devices, loaded } = useApp()
  const scan = scans.find((s) => s.id === scanId)
  const source = devices.find((d) => d.id === scan?.deviceId)
  const sourceDiskId = source?.parentId ?? source?.id

  const marked = useAsync(`marked:${scanId}`, () => api.listMarked(scanId))
  const files = marked.data ?? []
  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0)
  const risky = files.filter((f) => f.quality !== 'good').length

  const [destId, setDestId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('choose')
  const [done, setDone] = useState(0)

  // Destinos posibles: cualquier volumen. Los del disco de origen se muestran bloqueados.
  const volumes = devices.filter((d) => d.kind === 'volume')
  const dest = volumes.find((v) => v.id === destId)

  // Simula la copia: avanza un archivo cada 120 ms.
  useEffect(() => {
    if (step !== 'running') return
    let copied = 0
    const timer = setInterval(() => {
      copied += 1
      setDone(copied)
      if (copied >= files.length) {
        clearInterval(timer)
        setStep('done')
        toast(t('Recuperación terminada'))
      }
    }, 120)
    return () => clearInterval(timer)
  }, [step, files.length])

  const back = <Link to={`/scans/${scanId}/results`} className="btn btn-ghost"><ArrowLeft size={15} className="rtl:rotate-180" /> {t('Volver a los resultados')}</Link>

  if (!loaded || marked.loading) {
    return <Page title={t('Recuperar archivos')} width="max-w-3xl"><div className="card"><SkeletonRows rows={4} /></div></Page>
  }
  if (files.length === 0) {
    return (
      <EmptyState icon={ListChecks} title={t('No hay archivos marcados')} action={back}>
        {t('Vuelve a los resultados y marca los archivos o carpetas que quieres recuperar.')}
      </EmptyState>
    )
  }

  const failed = step === 'done' ? Math.min(risky, Math.max(1, Math.round(risky * 0.3))) * (risky > 0 ? 1 : 0) : 0

  return (
    <Page
      title={step === 'done' ? t('Recuperación terminada') : step === 'running' ? t('Recuperando…') : t('Recuperar archivos')}
      description={<><span className="num">{formatCount(files.length)}</span> {t('archivos ·')} <span className="num">{formatBytes(totalBytes)}</span> {t('desde')} {source?.name}</>}
      width="max-w-3xl"
    >
      {step === 'choose' && (
        <>
          {risky > 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm">
              <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warning" />
              <p><span className="num font-semibold">{formatCount(risky)}</span> {t('de los archivos marcados están incompletos o dañados y puede que no se abran correctamente.')}</p>
            </div>
          )}

          <h2 className="eyebrow mb-2.5">{t('¿Dónde los guardamos?')}</h2>
          <div className="card divide-y divide-border" role="radiogroup" aria-label={t('Destino')}>
            {volumes.map((v) => {
              const sameDisk = v.parentId === sourceDiskId
              const free = v.sizeBytes - (v.usedBytes ?? 0)
              const tooSmall = free < totalBytes
              const blocked = sameDisk || tooSmall
              return (
                <label key={v.id} className={clsx('flex items-center gap-3 px-4 py-3', blocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-surface-hover', destId === v.id && 'bg-accent-soft')}>
                  <input type="radio" name="dest" className="size-4 accent-(--accent)" disabled={blocked} checked={destId === v.id} onChange={() => setDestId(v.id)} />
                  <HardDrive size={17} className="shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{v.name}</span>
                      {sameDisk && <Badge tone="danger">{t('Es el disco de origen')}</Badge>}
                      {!sameDisk && tooSmall && <Badge tone="warning">{t('Sin espacio suficiente')}</Badge>}
                    </div>
                    <div className="text-xs text-subtle">
                      {sameDisk ? t('Guardar aquí sobrescribiría los archivos que intentas recuperar.') : <><span className="num">{formatBytes(free)}</span> {t('libres')}</>}
                    </div>
                  </div>
                </label>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {back}
            <div className="flex-1" />
            <button type="button" className="btn btn-primary" disabled={!dest} onClick={() => setStep('running')}>
              <Download size={15} /> {t('Recuperar en')} {dest?.name ?? '…'}
            </button>
          </div>
        </>
      )}

      {step === 'running' && (
        <div className="card p-5">
          <div className="flex items-baseline justify-between">
            <span className="num text-2xl font-semibold">{formatPercent(done / files.length)}</span>
            <span className="num text-sm text-muted">{formatCount(done)} {t('de')} {formatCount(files.length)}</span>
          </div>
          <div className="mt-3"><ProgressBar value={done / files.length} label={t('Progreso de la recuperación')} /></div>
          <p className="mt-3 truncate font-mono text-xs text-muted">{files[Math.min(done, files.length - 1)].name}</p>
        </div>
      )}

      {step === 'done' && (
        <>
          <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3.5">
            <CircleCheck size={20} className="mt-0.5 shrink-0 text-success" />
            <div className="text-sm">
              <p className="font-semibold text-success">
                <span className="num">{formatCount(files.length - failed)}</span> {t('archivos guardados en')} {dest?.name}
              </p>
              {failed > 0 && <p className="text-text"><span className="num">{failed}</span> {t('no se pudieron copiar completos por errores de lectura en el disco de origen.')}</p>}
              <p className="mt-1 text-xs text-muted">{t('Ábrelos y compruébalos antes de reutilizar o formatear el disco original.')}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {back}
            <div className="flex-1" />
            <Link to="/scans" className="btn btn-secondary">{t('Ir a escaneos guardados')}</Link>
          </div>
        </>
      )}
    </Page>
  )
}
