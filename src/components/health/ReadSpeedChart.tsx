import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatBytes } from '@/lib/format'
import { segmentLabel } from '@/lib/labels'
import type { SurfaceSegment } from '@/types'
import { locale, t } from '@/i18n'

const MB = 1000 ** 2
const HEIGHT = 190
const PAD = { top: 12, right: 12, bottom: 26, left: 44 }

/** Redondea hacia arriba a un valor «limpio» para el tope del eje. */
function niceMax(v: number) {
  const pow = 10 ** Math.floor(Math.log10(v))
  const n = v / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow
}

/** Velocidad de lectura a lo largo del disco. Una sola serie: el título la nombra. */
export function ReadSpeedChart({ segments, totalBytes }: { segments: SurfaceSegment[]; totalBytes: number }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(320, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const innerW = width - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const max = useMemo(() => niceMax(Math.max(...segments.map((s) => s.bytesPerSecond)) / MB), [segments])
  const x = (i: number) => PAD.left + (i / (segments.length - 1)) * innerW
  const y = (mbps: number) => PAD.top + innerH - (mbps / max) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max)
  // La línea solo se recalcula si cambian los datos o el ancho, no en cada movimiento del cursor.
  const path = useMemo(
    () => segments.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s.bytesPerSecond / MB).toFixed(1)}`).join(''),
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [segments, width, max],
  )
  const active = hover == null ? null : segments[hover]

  return (
    <div ref={wrap} className="relative" dir="ltr">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={t('Velocidad de lectura a lo largo del disco, en megabytes por segundo')}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const ratio = (e.clientX - rect.left - PAD.left) / innerW
          setHover(Math.max(0, Math.min(segments.length - 1, Math.round(ratio * (segments.length - 1)))))
        }}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="num fill-subtle text-2xs">
              {tick.toLocaleString(locale, { maximumFractionDigits: 0 })}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text
            key={f}
            x={PAD.left + f * innerW}
            y={HEIGHT - 6}
            textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}
            className="num fill-subtle text-2xs"
          >
            {f === 0 ? '0' : formatBytes(totalBytes * f, 1)}
          </text>
        ))}

        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {active && hover != null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--border-strong)" strokeWidth={1} />
            <circle cx={x(hover)} cy={y(active.bytesPerSecond / MB)} r={4.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
          </g>
        )}
      </svg>

      {active && hover != null && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-md border border-border-strong bg-surface-raised px-2.5 py-1.5 text-xs shadow-md"
          style={hover > segments.length / 2 ? { right: width - x(hover) + 10 } : { left: x(hover) + 10 }}
        >
          <div className="num font-semibold">
            {active.status === 'unreadable' ? t('Sin lectura') : `${formatBytes(active.bytesPerSecond, 0)}/s`}
          </div>
          <div className="text-muted">
            <span className="num">{formatBytes(active.startByte, 2)}</span> · {segmentLabel[active.status]}
          </div>
        </div>
      )}
    </div>
  )
}
