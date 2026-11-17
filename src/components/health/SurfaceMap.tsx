import clsx from 'clsx'
import { useState } from 'react'
import { formatBytes } from '@/lib/format'
import { segmentLabel } from '@/lib/labels'
import type { SegmentStatus, SurfaceSegment } from '@/types'
import { t } from '@/i18n'

/* Los tramos sanos son discretos a propósito: lo que debe saltar a la vista es el daño. */
const fill: Record<SegmentStatus, string> = {
  ok: 'bg-map-ok',
  slow: 'bg-map-slow',
  unreadable: 'bg-map-unreadable',
}

function describe(s: SurfaceSegment) {
  const range = `${formatBytes(s.startByte, 2)} – ${formatBytes(s.endByte, 2)}`
  const speed = s.status === 'unreadable' ? t('sin lectura') : `${formatBytes(s.bytesPerSecond, 0)}/s`
  const errors = s.readErrors > 0 ? t(' · {0} errores de lectura', { 0: s.readErrors }) : ''
  return `${range} · ${speed} · ${segmentLabel[s.status]}${errors}`
}

/** Mapa de la superficie: cada celda es un tramo contiguo del disco, de principio a fin. */
export function SurfaceMap({ segments }: { segments: SurfaceSegment[] }) {
  const [hovered, setHovered] = useState<SurfaceSegment | null>(null)

  return (
    <div>
      <div
        className="grid grid-cols-20 gap-0.5 sm:grid-cols-40"
        dir="ltr"
        onMouseLeave={() => setHovered(null)}
        role="img"
        aria-label={t('Mapa de superficie con {0} tramos. El detalle de las zonas con problemas está en la tabla inferior.', { 0: segments.length })}
      >
        {segments.map((s) => (
          <div
            key={s.index}
            onMouseEnter={() => setHovered(s)}
            className={clsx(
              'aspect-square rounded-[3px] transition-opacity',
              fill[s.status],
              hovered && hovered.index !== s.index && 'opacity-50',
            )}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
        <ul className="flex shrink-0 items-center gap-4 text-muted">
          {(Object.keys(fill) as SegmentStatus[]).map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span className={clsx('size-2.5 rounded-[3px]', fill[status])} />
              {segmentLabel[status]}
            </li>
          ))}
        </ul>
        <p className="num truncate text-muted" aria-live="polite">
          {hovered ? describe(hovered) : <span className="font-sans text-subtle">{t('Pasa el cursor por un tramo para ver el detalle')}</span>}
        </p>
      </div>
    </div>
  )
}
