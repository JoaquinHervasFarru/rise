import type { Connection, FileCategory, FileOrigin, ScanKind, ScanStatus } from '@/types'

export const scanKindLabel: Record<ScanKind, string> = {
  quick: 'Escaneo rápido',
  deep: 'Escaneo profundo',
  deleted: 'Archivos borrados',
}

export const scanStatusLabel: Record<ScanStatus, string> = {
  queued: 'En cola',
  running: 'En curso',
  paused: 'En pausa',
  completed: 'Completado',
  cancelled: 'Cancelado',
  failed: 'Fallido',
}

export const connectionLabel: Record<Connection, string> = {
  internal: 'Interno',
  usb: 'USB',
  thunderbolt: 'Thunderbolt',
  sd: 'Tarjeta SD',
  file: 'Imagen de disco',
}

export const originLabel: Record<FileOrigin, string> = {
  filesystem: 'Encontrados',
  reconstructed: 'Reconstruidos',
  deleted: 'Borrados',
}

export const categoryLabel: Record<FileCategory, string> = {
  image: 'Imágenes',
  video: 'Vídeo',
  audio: 'Audio',
  document: 'Documentos',
  archive: 'Archivos comprimidos',
  other: 'Otros',
}

export const healthLabel = { good: 'En buen estado', warning: 'Con avisos', failing: 'Fallando' } as const
export const segmentLabel = { ok: 'Normal', slow: 'Lento', unreadable: 'Ilegible' } as const
export const qualityLabel = { good: 'Recuperable', partial: 'Parcial', poor: 'Dañado' } as const

export const scanStatusTone = {
  queued: 'neutral', running: 'accent', paused: 'warning',
  completed: 'success', cancelled: 'neutral', failed: 'danger',
} as const
