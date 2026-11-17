import { X } from 'lucide-react'
import { FileIcon } from '@/components/results/FileIcon'
import { HexViewer } from '@/components/results/HexViewer'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatBytes, formatDate, formatHexOffset } from '@/lib/format'
import { api } from '@/lib/ipc'
import { categoryLabel, originLabel, qualityLabel } from '@/lib/labels'
import { useAsync } from '@/lib/useAsync'
import type { FileQuality, FoundFile } from '@/types'
import { t } from '@/i18n'

const qualityTone: Record<FileQuality, Tone> = { good: 'success', partial: 'warning', poor: 'danger' }
const qualityHint: Record<FileQuality, string> = {
  good: t('Todos sus datos están en el disco y son legibles.'),
  partial: t('Está fragmentado o le falta una parte. Puede abrirse con defectos.'),
  poor: t('Parte de sus datos se sobrescribió. Es probable que no se abra.'),
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right">{children}</dd>
    </div>
  )
}

export function PreviewPane({ file, onClose, onToggle }: { file: FoundFile; onClose: () => void; onToggle: (marked: boolean) => void }) {
  const { data, loading } = useAsync(`file:${file.id}`, () => Promise.all([api.getExtents(file.id), api.getHexDump(file.id)]))
  const quality = file.quality ?? 'good'

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <FileIcon file={file} />
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold" data-selectable>{file.name}</h2>
        <button type="button" className="btn btn-ghost btn-icon -mr-2" aria-label={t('Cerrar detalle')} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="grid aspect-[16/10] place-items-center rounded-lg border border-border bg-surface-sunken">
          <div className="text-center">
            <div className="mx-auto mb-2 w-fit"><FileIcon file={file} size={36} /></div>
            <p className="text-xs text-subtle">{t('La vista previa estará disponible')}<br />{t('cuando el motor esté conectado')}</p>
          </div>
        </div>

        <div className={`mt-3 rounded-md px-3 py-2 text-sm ${quality === 'good' ? 'bg-success-soft' : quality === 'partial' ? 'bg-warning-soft' : 'bg-danger-soft'}`}>
          <Badge tone={qualityTone[quality]}>{qualityLabel[quality]}</Badge>
          <p className="mt-1 text-muted">{qualityHint[quality]}</p>
        </div>

        <dl className="mt-3 divide-y divide-border">
          <Row label={t('Tamaño')}><span className="num">{formatBytes(file.sizeBytes)}</span></Row>
          <Row label={t('Tipo')}>{categoryLabel[file.category ?? 'other']} · <span className="num">.{file.extension}</span></Row>
          <Row label={t('Origen')}>{originLabel[file.origin]}</Row>
          <Row label={t('Modificado')}>{formatDate(file.modifiedAt)}</Row>
        </dl>

        <h3 className="eyebrow mt-5 mb-2">{t('Ubicación en el disco')}</h3>
        {loading || !data ? (
          <Skeleton className="h-8" />
        ) : (
          <ul className="space-y-1">
            {data[0].map((e) => (
              <li key={e.seq} className="num flex justify-between rounded-md bg-surface-sunken px-2.5 py-1.5 text-xs">
                <span className="text-muted">0x{formatHexOffset(e.offset)}</span>
                <span>{formatBytes(e.length)}</span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="eyebrow mt-5 mb-2">{t('Primeros 256 bytes')}</h3>
        {loading || !data ? <Skeleton className="h-48" /> : <HexViewer dump={data[1]} />}
      </div>

      <div className="flex items-center gap-2.5 border-t border-border px-4 py-3">
        <Checkbox state={file.marked ? 'on' : 'off'} onChange={onToggle} label={t('Marcar {0} para recuperar', { 0: file.name })} />
        <span className="text-sm">{file.marked ? t('Marcado para recuperar') : t('Marcar para recuperar')}</span>
      </div>
    </div>
  )
}
