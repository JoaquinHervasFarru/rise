import clsx from 'clsx'
import { useState } from 'react'
import { formatBytes } from '@/lib/format'
import { segmentLabel } from '@/lib/labels'
import type { SegmentStatus, SurfaceSegment } from '@/types'

/* Los tramos sanos son discretos a propósito: lo que debe saltar a la vista es el daño. */
const fill: Record<SegmentStatus, string> = {
  ok: 'bg-map-ok',
  slow: 'bg-map-slow',
  unreadable: 'bg-map-unreadable',
}

function describe(s: SurfaceSegment) {
  const range = `${formatBytes(s.startByte, 2)} – ${formatBytes(s.endByte, 2)}`
  const speed = s.status === 'unreadable' ? 'sin lectura' : `${formatBytes(s.bytesPerSecond, 0)}/s`
  const errors = s.readErrors > 0 ? ` · ${s.readErrors} errores de lectura` : ''
  return `${range} · ${speed} · ${segmentLabel[s.status]}${errors}`
}

/** Mapa de la superficie: cada celda es un tramo contiguo del disco, de principio a fin. */
export function SurfaceMap({ segments }: { segments: SurfaceSegment[] }) {
  const [hovered, setHovered] = useState<SurfaceSegment | null>(null)

  return (
    <div>
      <div
        className="grid gap-0.5"
        style={{ gridTemplateColumns: 'repeat(40, minmax(0, 1fr))' }}
        onMouseLeave={() => setHovered(null)}
        role="img"
        aria-label={`Mapa de superficie con ${segments.length} tramos. El detalle de las zonas con problemas está en la tabla inferior.`}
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

      <div className="mt-3 flex items-center justify-between gap-4 text-xs">
        <ul className="flex shrink-0 items-center gap-4 text-muted">
          {(Object.keys(fill) as SegmentStatus[]).map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span className={clsx('size-2.5 rounded-[3px]', fill[status])} />
              {segmentLabel[status]}
            </li>
          ))}
        </ul>
        <p className="num truncate text-muted" aria-live="polite">
          {hovered ? describe(hovered) : <span className="font-sans text-subtle">Pasa el cursor por un tramo para ver el detalle</span>}
        </p>
      </div>
    </div>
  )
}
