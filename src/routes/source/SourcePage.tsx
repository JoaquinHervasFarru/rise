import clsx from 'clsx'
import { Activity, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes } from '@/lib/format'
import { connectionLabel } from '@/lib/labels'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'
import type { Device } from '@/types'

function Option({ device, indent, selected, onSelect }: { device: Device; indent?: boolean; selected: boolean; onSelect: () => void }) {
  return (
    <label
      className={clsx(
        'flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors',
        indent && 'pl-11',
        selected ? 'bg-accent-soft' : 'hover:bg-surface-hover',
      )}
    >
      <input type="radio" name="source" checked={selected} onChange={onSelect} className="size-4 accent-(--accent)" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={clsx('truncate', !indent && 'font-medium')}>{device.name}</span>
          {device.fileSystem && <Badge>{device.fileSystem}</Badge>}
          {device.isBootVolume && <Badge tone="info">Arranque</Badge>}
          {!indent && device.health !== 'good' && <Badge tone="warning">Lecturas lentas</Badge>}
        </div>
        <div className="text-xs text-subtle">
          {indent ? 'Volumen' : device.kind === 'image' ? 'Imagen de disco' : `Disco completo · ${connectionLabel[device.connection]}`} ·{' '}
          <span className="num">{device.path}</span>
        </div>
      </div>
      <span className="num text-muted">{formatBytes(device.sizeBytes)}</span>
    </label>
  )
}

export function SourcePage() {
  const navigate = useNavigate()
  const { devices, loaded } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = devices.find((d) => d.id === selectedId)
  const roots = devices.filter((d) => d.parentId === null)

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col px-4 py-6 sm:px-8 sm:py-8">
      <p className="eyebrow">Paso 1 de 3</p>
      <h1 className="mt-1 text-xl sm:text-2xl">¿De dónde quieres recuperar?</h1>
      <p className="mt-1 text-muted">
        Elige el disco completo si se formateó o no aparece ningún volumen; elige un volumen si solo faltan archivos.
      </p>

      <div className="card mt-6 min-h-0 flex-1 divide-y divide-border overflow-y-auto" role="radiogroup" aria-label="Origen">
        {!loaded && <SkeletonRows rows={6} />}
        {roots.map((d) => (
          <div key={d.id} className="divide-y divide-border">
            <Option device={d} selected={selectedId === d.id} onSelect={() => setSelectedId(d.id)} />
            {devices.filter((v) => v.parentId === d.id).map((v) => (
              <Option key={v.id} device={v} indent selected={selectedId === v.id} onSelect={() => setSelectedId(v.id)} />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => toast('Abrir imágenes de disco estará disponible cuando el motor esté conectado', 'info')}>
          Añadir imagen de disco…
        </button>
        <div className="flex-1" />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={selected?.kind !== 'physical'}
          title={selected?.kind === 'physical' ? undefined : 'Elige un disco completo para revisar su salud'}
          onClick={() => navigate(`/health/${selectedId}`)}
        >
          <Activity size={15} /> Revisar salud
        </button>
        <button type="button" className="btn btn-primary" disabled={!selected} onClick={() => navigate(`/source/${selectedId}/scan`)}>
          Continuar <ArrowRight size={15} />
        </button>
      </div>
    </div>
  )
}
