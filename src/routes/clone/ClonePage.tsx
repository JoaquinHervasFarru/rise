import clsx from 'clsx'
import { CircleCheck, Copy, FileImage, HardDrive, Pause, Play, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'
import type { CloneTargetKind, Device } from '@/types'

const targets: { kind: CloneTargetKind; icon: typeof FileImage; title: string; text: string }[] = [
  {
    kind: 'image',
    icon: FileImage,
    title: 'Archivo de imagen',
    text: 'Guarda la copia como un archivo en otro disco. No borra nada y puedes escanearla cuando quieras.',
  },
  {
    kind: 'disk',
    icon: HardDrive,
    title: 'Otro disco',
    text: 'Copia directa a un disco físico, que queda como duplicado del original. Borra todo lo que tenga.',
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
  const { devices, loaded } = useApp()
  const jobs = useAsync('clone-jobs', () => api.listCloneJobs())
  const disks = devices.filter((d) => d.kind === 'physical')
  const volumes = devices.filter((d) => d.kind === 'volume')

  const [sourceId, setSourceId] = useState('')
  const [kind, setKind] = useState<CloneTargetKind>('image')
  const [targetId, setTargetId] = useState<string | null>(null)
  const [confirmErase, setConfirmErase] = useState(false)
  const [running, setRunning] = useState<Record<string, boolean>>({})
  const [extra, setExtra] = useState<Record<string, number>>({})

  // Simula el avance de los clonados en curso.
  useEffect(() => {
    const active = Object.keys(running).filter((id) => running[id])
    if (active.length === 0) return
    const t = setInterval(() => setExtra((e) => ({ ...e, ...Object.fromEntries(active.map((id) => [id, (e[id] ?? 0) + 92e6])) })), 1000)
    return () => clearInterval(t)
  }, [running])

  const source = disks.find((d) => d.id === sourceId)
  const name = (id: string | null) => devices.find((d) => d.id === id)?.name ?? 'Disco desconectado'
  const isBootDisk = (d: Device) => volumes.some((v) => v.parentId === d.id && v.isBootVolume)

  const target = devices.find((d) => d.id === targetId)
  const imagePath = source && target ? `/Volumes/${target.name}/Rescate/${source.name.toLowerCase().replace(/\W+/g, '-')}.img` : null
  const ready = !!source && !!target && (kind === 'image' || confirmErase)

  function pick(next: Partial<{ sourceId: string; kind: CloneTargetKind }>) {
    if (next.sourceId !== undefined) setSourceId(next.sourceId)
    if (next.kind !== undefined) setKind(next.kind)
    setTargetId(null) // el destino válido depende del origen y del tipo
    setConfirmErase(false)
  }

  return (
    <Page
      title="Clonar disco"
      description="Copia un disco sector a sector, saltando lo ilegible sin detenerse. Si el disco está fallando, trabaja siempre sobre la copia."
      width="max-w-3xl"
    >
      <h2 className="eyebrow mb-2.5">Nuevo clonado</h2>
      <div className="card divide-y divide-border">
        <Step n={1} title="Disco de origen">
          <select className="input" aria-label="Disco de origen" value={sourceId} onChange={(e) => pick({ sourceId: e.target.value })} disabled={!loaded}>
            <option value="">{loaded ? 'Elige un disco…' : 'Buscando discos…'}</option>
            {disks.map((d) => <option key={d.id} value={d.id}>{d.name} · {formatBytes(d.sizeBytes)}</option>)}
          </select>
        </Step>

        <Step n={2} title="¿A dónde va la copia?">
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Tipo de destino">
            {targets.map(({ kind: k, icon: Icon, title, text }) => (
              <label key={k} className={clsx('pressable flex cursor-pointer gap-3 rounded-lg border p-3', kind === k ? 'border-accent bg-accent-soft' : 'border-border hover:border-border-strong')}>
                <input type="radio" name="clone-kind" className="sr-only" checked={kind === k} onChange={() => pick({ kind: k })} />
                <Icon size={18} className={clsx('mt-0.5 shrink-0', kind === k ? 'text-accent' : 'text-muted')} />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {title} {k === 'image' && <Badge tone="accent">Recomendado</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{text}</p>
                </div>
              </label>
            ))}
          </div>
        </Step>

        <Step n={3} title={kind === 'image' ? '¿Dónde guardamos la imagen?' : '¿En qué disco?'}>
          {!source ? (
            <p className="text-sm text-muted">Elige primero el disco de origen.</p>
          ) : kind === 'image' ? (
            <>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border" role="radiogroup" aria-label="Volumen donde guardar la imagen">
                {volumes.map((v) => {
                  const free = v.sizeBytes - (v.usedBytes ?? 0)
                  const blocked = v.parentId === source.id ? 'Está en el disco de origen' : free < source.sizeBytes ? 'Sin espacio suficiente' : undefined
                  return (
                    <TargetOption
                      key={v.id}
                      name={v.name}
                      detail={<><span className="num">{formatBytes(free)}</span> libres · {v.fileSystem}</>}
                      blocked={blocked}
                      selected={targetId === v.id}
                      onSelect={() => setTargetId(v.id)}
                    />
                  )
                })}
              </div>
              <p className="mt-2.5 text-xs text-muted">
                {imagePath ? (
                  <>Se creará <code className="num text-text" data-selectable>{imagePath}</code></>
                ) : (
                  <>La imagen ocupará <span className="num">{formatBytes(source.sizeBytes)}</span>, lo mismo que el disco de origen.</>
                )}
              </p>
            </>
          ) : (
            <>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border" role="radiogroup" aria-label="Disco de destino">
                {disks.filter((d) => d.id !== source.id).map((d) => (
                  <TargetOption
                    key={d.id}
                    name={d.name}
                    detail={<><span className="num">{formatBytes(d.sizeBytes)}</span> · <span className="num">{d.path}</span></>}
                    blocked={isBootDisk(d) ? 'Disco de arranque' : d.sizeBytes < source.sizeBytes ? 'Más pequeño que el origen' : undefined}
                    selected={targetId === d.id}
                    onSelect={() => { setTargetId(d.id); setConfirmErase(false) }}
                  />
                ))}
              </div>
              {target && (
                <div className="mt-2.5 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5">
                  <TriangleAlert size={17} className="mt-0.5 shrink-0 text-danger" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p>Se borrará todo el contenido de <span className="font-semibold">{target.name}</span>. No se puede deshacer.</p>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <Checkbox state={confirmErase ? 'on' : 'off'} onChange={setConfirmErase} label={`Confirmo que se puede borrar ${target.name}`} />
                      <span>Entiendo que se borrará ese disco</span>
                    </label>
                  </div>
                </div>
              )}
            </>
          )}
        </Step>

        <div className="flex justify-end px-4 py-3">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!ready}
            onClick={() => toast('El clonado real estará disponible cuando el motor esté conectado', 'info')}
          >
            <Copy size={15} /> {kind === 'image' ? 'Crear imagen' : 'Clonar al disco'}
          </button>
        </div>
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">Clonados</h2>
      <div className="card overflow-hidden">
        {jobs.loading ? (
          <SkeletonRows rows={2} />
        ) : !jobs.data?.length ? (
          <EmptyState icon={Copy} title="Aún no has clonado ningún disco">
            Las copias que hagas aparecerán aquí. Las imágenes se pueden escanear igual que un disco real.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {jobs.data.map((j) => {
              const completed = j.status === 'completed'
              const isRunning = running[j.id] ?? false
              const copied = Math.min(j.bytesTotal, j.bytesCopied + (extra[j.id] ?? 0))
              const TargetIcon = j.targetKind === 'image' ? FileImage : HardDrive
              return (
                <li key={j.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{name(j.sourceId)}</span>
                    <Badge tone={completed ? 'success' : isRunning ? 'accent' : 'warning'}>{completed ? 'Completado' : isRunning ? 'Clonando' : 'En pausa'}</Badge>
                    <span className="ml-auto text-xs text-subtle">Iniciado el {formatDate(j.startedAt)}</span>
                  </div>
                  <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted">
                    <TargetIcon size={13} className="shrink-0" />
                    <span className="shrink-0">{j.targetKind === 'image' ? 'Imagen:' : 'Disco:'}</span>
                    <span className={clsx('truncate', j.targetKind === 'image' && 'font-mono')}>
                      {j.targetKind === 'image' ? j.destination : name(j.targetDeviceId)}
                    </span>
                  </p>
                  {!completed && (
                    <div className="mt-3 flex items-center gap-3">
                      <ProgressBar value={copied / j.bytesTotal} tone={isRunning ? 'accent' : 'warning'} label="Progreso del clonado" />
                      <span className="num shrink-0 text-xs text-muted">{formatPercent(copied / j.bytesTotal)}</span>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span><span className="num">{formatBytes(copied, 2)}</span> <span className="text-muted">de {formatBytes(j.bytesTotal)}</span></span>
                    {j.readErrors > 0 ? (
                      <span className="text-warning"><span className="num">{formatCount(j.readErrors)}</span> errores de lectura</span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-muted"><CircleCheck size={14} className="text-success" /> Sin errores de lectura</span>
                    )}
                    {!completed && (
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
                    )}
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
