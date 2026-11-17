import clsx from 'clsx'
import { CircleCheck, Copy, FileImage, HardDrive, Pause, Play, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { CloneJob, CloneTargetKind, Device } from '@/types'
import { t } from '@/i18n'

const targets: { kind: CloneTargetKind; icon: typeof FileImage; title: string; text: string }[] = [
  {
    kind: 'image',
    icon: FileImage,
    title: t('Archivo de imagen'),
    text: t('Guarda la copia como un archivo en otro disco. No borra nada y puedes escanearla cuando quieras.'),
  },
  {
    kind: 'disk',
    icon: HardDrive,
    title: t('Otro disco'),
    text: t('Copia directa a un disco físico, que queda como duplicado del original. Borra todo lo que tenga.'),
  },
]

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-4">
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
        <span className="grid size-5 place-items-center rounded-full bg-surface-hover text-2xs text-muted">{n}</span>
        {title}
      </h3>
      {children}
    </div>
  )
}

/** Opción de destino con el motivo por el que no puede elegirse, si lo hay. */
function TargetOption({ name, detail, blocked, selected, onSelect }: {
  name: string
  detail: React.ReactNode
  blocked?: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <label className={clsx('flex items-center gap-3 px-3 py-2.5', blocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-surface-hover', selected && 'bg-accent-soft')}>
      <input type="radio" name="clone-target" className="size-4 accent-(--accent)" disabled={!!blocked} checked={selected} onChange={onSelect} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{name}</span>
          {blocked && <Badge tone="warning">{blocked}</Badge>}
        </div>
        <div className="text-xs text-subtle">{detail}</div>
      </div>
    </label>
  )
}

export function ClonePage() {
  const { devices, loaded, cloneJobs, createCloneJob, updateCloneJob, removeCloneJob } = useApp()
  const disks = devices.filter((d) => d.kind === 'physical')
  const volumes = devices.filter((d) => d.kind === 'volume')

  const [sourceId, setSourceId] = useState('')
  const [kind, setKind] = useState<CloneTargetKind>('image')
  const [targetId, setTargetId] = useState<string | null>(null)
  const [confirmErase, setConfirmErase] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<CloneJob | null>(null)
  /** Avance local de los clonados en curso, entre guardados. */
  const [live, setLive] = useState<Record<string, number>>({})

  // Sin motor, el avance es una simulación acelerada (2 % por segundo). Se guarda al pausar,
  // al terminar y al salir de la vista.
  const runningIds = cloneJobs.filter((j) => j.status === 'running').map((j) => j.id).join(',')
  const latest = useRef(live)
  useEffect(() => {
    latest.current = live
  })
  useEffect(() => {
    if (!runningIds) return
    const ids = runningIds.split(',')
    const timer = setInterval(() => {
      const jobs = useApp.getState().cloneJobs
      setLive((prev) => {
        const next = { ...prev }
        for (const id of ids) {
          const job = jobs.find((j) => j.id === id)
          if (!job) continue
          const copied = Math.min(job.bytesTotal, (prev[id] ?? job.bytesCopied) + job.bytesTotal * 0.02)
          next[id] = copied
          if (copied >= job.bytesTotal && (prev[id] ?? 0) < job.bytesTotal) {
            void notify(updateCloneJob(id, { status: 'completed', bytesCopied: job.bytesTotal, finishedAt: new Date().toISOString() }), t('Clonado terminado'))
          }
        }
        return next
      })
    }, 1000)
    return () => {
      clearInterval(timer)
      for (const id of ids) {
        const job = useApp.getState().cloneJobs.find((j) => j.id === id)
        const copied = latest.current[id]
        if (job?.status === 'running' && copied !== undefined && copied < job.bytesTotal) void updateCloneJob(id, { bytesCopied: copied }).catch(() => {})
      }
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [runningIds])

  const source = disks.find((d) => d.id === sourceId)
  const name = (id: string | null) => devices.find((d) => d.id === id)?.name ?? t('Disco desconectado')
  const isBootDisk = (d: Device) => volumes.some((v) => v.parentId === d.id && v.isBootVolume)

  const target = devices.find((d) => d.id === targetId)
  const imagePath = source && target ? `/Volumes/${target.name}/Rescate/${source.name.toLowerCase().replace(/\W+/g, '-')}.img` : null
  // Qué falta para poder empezar; se muestra tras el primer intento.
  const problem = !source
    ? t('Elige el disco de origen.')
    : !target
      ? kind === 'image' ? t('Elige dónde guardar la imagen.') : t('Elige el disco de destino.')
      : kind === 'disk' && !confirmErase
        ? t('Confirma que se puede borrar {0}.', { 0: target.name })
        : undefined

  async function submit() {
    setSubmitted(true)
    if (problem || !source || !target) return
    setSaving(true)
    const ok = await notify(
      createCloneJob({ sourceId: source.id, targetKind: kind, targetId: target.id, confirmErase }),
      kind === 'image' ? t('Creando la imagen del disco') : t('Clonado iniciado'),
    )
    setSaving(false)
    if (ok) {
      setSourceId('')
      setTargetId(null)
      setConfirmErase(false)
      setSubmitted(false)
    }
  }

  function pick(next: Partial<{ sourceId: string; kind: CloneTargetKind }>) {
    if (next.sourceId !== undefined) setSourceId(next.sourceId)
    if (next.kind !== undefined) setKind(next.kind)
    setTargetId(null) // el destino válido depende del origen y del tipo
    setConfirmErase(false)
    setSubmitted(false)
  }

  return (
    <Page
      title={t('Clonar disco')}
      description={t('Copia un disco sector a sector, saltando lo ilegible sin detenerse. Si el disco está fallando, trabaja siempre sobre la copia.')}
      width="max-w-3xl"
    >
      <h2 className="eyebrow mb-2.5">{t('Nuevo clonado')}</h2>
      <div className="card divide-y divide-border">
        <Step n={1} title={t('Disco de origen')}>
          <select className="input" aria-label={t('Disco de origen')} value={sourceId} onChange={(e) => pick({ sourceId: e.target.value })} disabled={!loaded}>
            <option value="">{loaded ? t('Elige un disco…') : t('Buscando discos…')}</option>
            {disks.map((d) => <option key={d.id} value={d.id}>{d.name} · {formatBytes(d.sizeBytes)}</option>)}
          </select>
        </Step>

        <Step n={2} title={t('¿A dónde va la copia?')}>
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={t('Tipo de destino')}>
            {targets.map(({ kind: k, icon: Icon, title, text }) => (
              <label key={k} className={clsx('pressable flex cursor-pointer gap-3 rounded-lg border p-3', kind === k ? 'border-accent bg-accent-soft' : 'border-border hover:border-border-strong')}>
                <input type="radio" name="clone-kind" className="sr-only" checked={kind === k} onChange={() => pick({ kind: k })} />
                <Icon size={18} className={clsx('mt-0.5 shrink-0', kind === k ? 'text-accent' : 'text-muted')} />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {title} {k === 'image' && <Badge tone="accent">{t('Recomendado')}</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{text}</p>
                </div>
              </label>
            ))}
          </div>
        </Step>

        <Step n={3} title={kind === 'image' ? t('¿Dónde guardamos la imagen?') : t('¿En qué disco?')}>
          {!source ? (
            <p className="text-sm text-muted">{t('Elige primero el disco de origen.')}</p>
          ) : kind === 'image' ? (
            <>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border" role="radiogroup" aria-label={t('Volumen donde guardar la imagen')}>
                {volumes.map((v) => {
                  const free = v.sizeBytes - (v.usedBytes ?? 0)
                  const blocked = v.parentId === source.id ? t('Está en el disco de origen') : free < source.sizeBytes ? t('Sin espacio suficiente') : undefined
                  return (
                    <TargetOption
                      key={v.id}
                      name={v.name}
                      detail={<><span className="num">{formatBytes(free)}</span> {t('libres')} · {v.fileSystem}</>}
                      blocked={blocked}
                      selected={targetId === v.id}
                      onSelect={() => setTargetId(v.id)}
                    />
                  )
                })}
              </div>
              <p className="mt-2.5 text-xs text-muted">
                {imagePath ? (
                  <>{t('Se creará')} <code className="num text-text" data-selectable>{imagePath}</code></>
                ) : (
                  <>{t('La imagen ocupará')} <span className="num">{formatBytes(source.sizeBytes)}</span>{t(', lo mismo que el disco de origen.')}</>
                )}
              </p>
            </>
          ) : (
            <>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border" role="radiogroup" aria-label={t('Disco de destino')}>
                {disks.filter((d) => d.id !== source.id).map((d) => (
                  <TargetOption
                    key={d.id}
                    name={d.name}
                    detail={<><span className="num">{formatBytes(d.sizeBytes)}</span> · <span className="num">{d.path}</span></>}
                    blocked={isBootDisk(d) ? t('Disco de arranque') : d.sizeBytes < source.sizeBytes ? t('Más pequeño que el origen') : undefined}
                    selected={targetId === d.id}
                    onSelect={() => { setTargetId(d.id); setConfirmErase(false) }}
                  />
                ))}
              </div>
              {target && (
                <div className="mt-2.5 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5">
                  <TriangleAlert size={17} className="mt-0.5 shrink-0 text-danger" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p>{t('Se borrará todo el contenido de')} <span className="font-semibold">{target.name}</span>{t('. No se puede deshacer.')}</p>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <Checkbox state={confirmErase ? 'on' : 'off'} onChange={setConfirmErase} label={t('Confirmo que se puede borrar {0}', { 0: target.name })} />
                      <span>{t('Entiendo que se borrará ese disco')}</span>
                    </label>
                  </div>
                </div>
              )}
            </>
          )}
        </Step>

        <div className="flex flex-wrap items-center justify-end gap-3 px-4 py-3">
          {submitted && problem && <p className="text-sm text-danger" role="alert">{problem}</p>}
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void submit()}>
            <Copy size={15} /> {kind === 'image' ? t('Crear imagen') : t('Clonar al disco')}
          </button>
        </div>
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">{t('Clonados')}</h2>
      <div className="card overflow-hidden">
        {!loaded ? (
          <SkeletonRows rows={2} />
        ) : cloneJobs.length === 0 ? (
          <EmptyState icon={Copy} title={t('Aún no has clonado ningún disco')}>
            {t('Las copias que hagas aparecerán aquí. Las imágenes se pueden escanear igual que un disco real.')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {cloneJobs.map((j) => {
              const completed = j.status === 'completed'
              const isRunning = j.status === 'running'
              const copied = completed ? j.bytesTotal : Math.max(j.bytesCopied, live[j.id] ?? 0)
              const TargetIcon = j.targetKind === 'image' ? FileImage : HardDrive
              return (
                <li key={j.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{name(j.sourceId)}</span>
                    <Badge tone={completed ? 'success' : isRunning ? 'accent' : 'warning'}>{completed ? t('Completado') : isRunning ? t('Clonando') : t('En pausa')}</Badge>
                    <span className="ml-auto text-xs text-subtle">{t('Iniciado el')} {formatDate(j.startedAt)}</span>
                  </div>
                  <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted">
                    <TargetIcon size={13} className="shrink-0" />
                    <span className="shrink-0">{j.targetKind === 'image' ? t('Imagen:') : t('Disco:')}</span>
                    <span className={clsx('truncate', j.targetKind === 'image' && 'font-mono')}>
                      {j.targetKind === 'image' ? j.destination : name(j.targetDeviceId)}
                    </span>
                  </p>
                  {!completed && (
                    <div className="mt-3 flex items-center gap-3">
                      <ProgressBar value={copied / j.bytesTotal} tone={isRunning ? 'accent' : 'warning'} label={t('Progreso del clonado')} />
                      <span className="num shrink-0 text-xs text-muted">{formatPercent(copied / j.bytesTotal)}</span>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span><span className="num">{formatBytes(copied, 2)}</span> <span className="text-muted">{t('de')} {formatBytes(j.bytesTotal)}</span></span>
                    {j.readErrors > 0 ? (
                      <span className="text-warning"><span className="num">{formatCount(j.readErrors)}</span> {t('errores de lectura')}</span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-muted"><CircleCheck size={14} className="text-success" /> {t('Sin errores de lectura')}</span>
                    )}
                    <div className="ml-auto flex items-center gap-1">
                      {!completed && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => void notify(updateCloneJob(j.id, { status: isRunning ? 'paused' : 'running', bytesCopied: copied }), isRunning ? t('Clonado en pausa') : t('Clonado reanudado'))}
                        >
                          {isRunning ? <Pause size={15} /> : <Play size={15} />} {isRunning ? t('Pausar') : t('Reanudar')}
                        </button>
                      )}
                      <button type="button" className="btn btn-ghost btn-icon hover:text-danger" aria-label={t('Eliminar el clonado de {0}', { 0: name(j.sourceId) })} onClick={() => setDeleting(j)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {deleting && (
        <ConfirmDialog
          title={t('¿Eliminar este clonado?')}
          confirmLabel={t('Eliminar')}
          onClose={() => setDeleting(null)}
          onConfirm={() => notify(removeCloneJob(deleting.id), t('Clonado eliminado de la lista'))}
        >
          {deleting.status === 'completed'
            ? t('Se quita de esta lista. La copia que ya se hizo no se borra.')
            : t('Se cancela la copia y se quita de la lista. Lo copiado hasta ahora queda incompleto y no sirve como respaldo.')}
        </ConfirmDialog>
      )}
    </Page>
  )
}
