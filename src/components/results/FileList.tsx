import { useVirtualizer } from '@tanstack/react-virtual'
import clsx from 'clsx'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useRef } from 'react'
import { FileIcon } from '@/components/results/FileIcon'
import { Badge, type Tone } from '@/components/ui/Badge'
import { checkState } from '@/components/results/checkState'
import { Checkbox, type CheckState } from '@/components/ui/Checkbox'
import { formatBytes, formatCount, formatDate } from '@/lib/format'
import { qualityLabel } from '@/lib/labels'
import type { FileQuality, FoundFile } from '@/types'
import { t } from '@/i18n'

const qualityTone: Record<FileQuality, Tone> = { good: 'success', partial: 'warning', poor: 'danger' }
const ROW = 40
/* Columnas: casilla · nombre · estado · tamaño · fecha. Estado y fecha aparecen según el ancho
   del propio panel (no de la ventana), porque el detalle lateral le quita sitio. */
const GRID = 'grid grid-cols-[18px_minmax(0,1fr)_auto] @md:grid-cols-[18px_minmax(0,1fr)_92px_84px] @2xl:grid-cols-[18px_minmax(0,1fr)_92px_84px_150px] items-center gap-3 px-4'

export type SortKey = 'name' | 'size' | 'date'
export interface Sort {
  key: SortKey
  dir: 'asc' | 'desc'
}

interface Props {
  rows: FoundFile[]
  sort: Sort
  onSort: (key: SortKey) => void
  activeId: number | null
  onOpen: (file: FoundFile) => void
  onToggle: (file: FoundFile, marked: boolean) => void
  onToggleAll: (marked: boolean) => void
}

/** Lista virtualizada: solo se pintan las filas visibles, así aguanta carpetas con miles de archivos. */
function SortHeader({ label, column, sort, onSort, className }: { label: string; column: SortKey; sort: Sort; onSort: (key: SortKey) => void; className?: string }) {
  const active = sort.key === column
  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      aria-label={t('Ordenar por {0}', { 0: label.toLowerCase() })}
      className={clsx('pressable flex items-center gap-1 rounded hover:text-text', active && 'text-text', className)}
    >
      {label}
      {active && <Arrow size={12} />}
    </button>
  )
}

export function FileList({ rows, sort, onSort, activeId, onOpen, onToggle, onToggleAll }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  // oxlint-disable-next-line react/incompatible-library
  const virtual = useVirtualizer({ count: rows.length, getScrollElement: () => scroller.current, estimateSize: () => ROW, overscan: 12 })

  const states = rows.map(checkState)
  const all: CheckState = states.every((s) => s === 'on') ? 'on' : states.every((s) => s === 'off') ? 'off' : 'mixed'

  return (
    <div className="@container flex min-h-0 flex-1 flex-col" role="table" aria-rowcount={rows.length}>
      <div className={clsx(GRID, 'h-9 shrink-0 border-b border-border text-xs font-medium text-subtle')} role="row">
        <Checkbox state={all} onChange={onToggleAll} label={t('Marcar todo lo que se muestra')} />
        <SortHeader label={t('Nombre')} column="name" sort={sort} onSort={onSort} />
        <span className="hidden @md:block">{t('Estado')}</span>
        <SortHeader label={t('Tamaño')} column="size" sort={sort} onSort={onSort} className="justify-end" />
        <SortHeader label={t('Modificado')} column="date" sort={sort} onSort={onSort} className="hidden justify-end @2xl:flex" />
      </div>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative" style={{ height: virtual.getTotalSize() }}>
          {virtual.getVirtualItems().map((v) => {
            const f = rows[v.index]
            return (
              <div
                key={f.id}
                role="row"
                tabIndex={0}
                onClick={() => onOpen(f)}
                onKeyDown={(e) => e.key === 'Enter' && onOpen(f)}
                className={clsx(
                  GRID,
                  'absolute inset-x-0 cursor-pointer border-b border-border text-sm transition-colors active:bg-surface-hover',
                  activeId === f.id ? 'bg-accent-soft' : 'hover:bg-surface-hover',
                )}
                style={{ height: ROW, transform: `translateY(${v.start}px)` }}
              >
                <Checkbox state={states[v.index]} onChange={(m) => onToggle(f, m)} label={t('Marcar {0}', { 0: f.name })} />
                <span className="flex min-w-0 items-center gap-2">
                  <FileIcon file={f} />
                  <span className={clsx('truncate', f.isDir && 'font-medium')}>{f.name}</span>
                </span>
                <span className="hidden @md:block">
                  {f.isDir ? (
                    <span className="num text-xs text-subtle">{formatCount(f.childCount ?? 0)} {t('arch.')}</span>
                  ) : (
                    f.quality && <Badge tone={qualityTone[f.quality]}>{qualityLabel[f.quality]}</Badge>
                  )}
                </span>
                <span className="num text-right text-muted">{formatBytes(f.sizeBytes)}</span>
                <span className="hidden truncate text-right text-xs text-muted @2xl:block">{formatDate(f.modifiedAt)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
