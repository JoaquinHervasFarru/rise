import clsx from 'clsx'
import { Activity, ArrowRight, FilePlus2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes } from '@/lib/format'
import { connectionLabel } from '@/lib/labels'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { Device } from '@/types'
import { t } from '@/i18n'

function Option({ device, indent, selected, onSelect, onRemove }: { device: Device; indent?: boolean; selected: boolean; onSelect: () => void; onRemove?: () => void }) {
  return (
    <label
      className={clsx(
        'flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors',
        indent && 'ps-11',
        selected ? 'bg-accent-soft' : 'hover:bg-surface-hover',
      )}
    >
      <input type="radio" name="source" checked={selected} onChange={onSelect} className="size-4 accent-(--accent)" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={clsx('truncate', !indent && 'font-medium')}>{device.name}</span>
          {device.fileSystem && <Badge>{device.fileSystem}</Badge>}
          {device.isBootVolume && <Badge tone="info">{t('Arranque')}</Badge>}
          {!indent && device.health !== 'good' && <Badge tone="warning">{t('Lecturas lentas')}</Badge>}
        </div>
        <div className="text-xs text-subtle">
          {indent ? t('Volumen') : device.kind === 'image' ? t('Imagen de disco') : t('Disco completo · {0}', { 0: connectionLabel[device.connection] })} ·{' '}
          <span className="num">{device.path}</span>
        </div>
      </div>
      <span className="num text-muted">{formatBytes(device.sizeBytes)}</span>
      {onRemove && (
        <button
          type="button"
          className="btn btn-ghost btn-icon -me-2 hover:text-danger"
          aria-label={t('Quitar {0} de la lista', { 0: device.name })}
          onClick={(e) => {
            e.preventDefault()
            onRemove()
          }}
        >
          <X size={15} />
        </button>
      )}
    </label>
  )
}

export function SourcePage() {
  const navigate = useNavigate()
  const { devices, loaded, addImage, removeImage } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite volver a elegir el mismo archivo
    if (!file) return
    const adding = addImage({ name: file.name, sizeBytes: file.size })
    if (await notify(adding, t('Imagen «{0}» añadida', { 0: file.name }))) setSelectedId((await adding).id)
  }

  function remove(d: Device) {
    void notify(removeImage(d.id), t('«{0}» se quitó de la lista. El archivo no se ha borrado.', { 0: d.name })).then((ok) => {
      if (ok && selectedId === d.id) setSelectedId(null)
    })
  }
  const selected = devices.find((d) => d.id === selectedId)
  const roots = devices.filter((d) => d.parentId === null)

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col px-4 py-6 sm:px-8 sm:py-8">
      <p className="eyebrow">{t('Paso 1 de 3')}</p>
      <h1 className="mt-1 text-xl sm:text-2xl">{t('¿De dónde quieres recuperar?')}</h1>
      <p className="mt-1 text-muted">
        {t('Elige el disco completo si se formateó o no aparece ningún volumen; elige un volumen si solo faltan archivos.')}
      </p>

      <div className="card mt-6 min-h-0 flex-1 divide-y divide-border overflow-y-auto" role="radiogroup" aria-label={t('Origen')}>
        {!loaded && <SkeletonRows rows={6} />}
        {roots.map((d) => (
          <div key={d.id} className="divide-y divide-border">
            <Option
              device={d}
              selected={selectedId === d.id}
              onSelect={() => setSelectedId(d.id)}
              onRemove={d.id.startsWith('img-user') ? () => remove(d) : undefined}
            />
            {devices.filter((v) => v.parentId === d.id).map((v) => (
              <Option key={v.id} device={v} indent selected={selectedId === v.id} onSelect={() => setSelectedId(v.id)} />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input ref={picker} type="file" className="hidden" accept=".img,.dd,.dmg,.iso,.raw,.bin,.vhd,.vmdk,.e01" onChange={(e) => void onPick(e)} aria-label={t('Archivo de imagen de disco')} />
        <button type="button" className="btn btn-ghost" onClick={() => picker.current?.click()}>
          <FilePlus2 size={15} /> {t('Añadir imagen de disco…')}
        </button>
        <div className="flex-1" />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={selected?.kind !== 'physical'}
          title={selected?.kind === 'physical' ? undefined : t('Elige un disco completo para revisar su salud')}
          onClick={() => navigate(`/health/${selectedId}`)}
        >
          <Activity size={15} /> {t('Revisar salud')}
        </button>
        <button type="button" className="btn btn-primary" disabled={!selected} onClick={() => navigate(`/source/${selectedId}/scan`)}>
          {t('Continuar')} <ArrowRight size={15} className="rtl:rotate-180" />
        </button>
      </div>
    </div>
  )
}
