import { locale } from '@/i18n'

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

/** Tamaño en unidades decimales (como lo rotulan los fabricantes de discos). */
export function formatBytes(bytes: number, digits = 1): string {
  if (bytes < 1000) return `${bytes} B`
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000
    unit++
  }
  return `${value.toLocaleString(locale, { maximumFractionDigits: value >= 100 ? 0 : digits })} ${UNITS[unit]}`
}

export function formatCount(n: number): string {
  return n.toLocaleString(locale, { useGrouping: 'always' } as Intl.NumberFormatOptions)
}

const percentFmt = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })

/** «37 %» en español, «37%» en inglés: lo decide la configuración regional. */
export function formatPercent(ratio: number): string {
  return percentFmt.format(ratio)
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h} h ${m} min`
  if (m > 0) return `${m} min ${s} s`
  return `${s} s`
}

const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(iso: string | null): string {
  return iso ? dateFmt.format(new Date(iso)) : '—'
}

export function formatHexOffset(offset: number): string {
  return offset.toString(16).toUpperCase().padStart(8, '0')
}
