import type { Connection, FileCategory, FileOrigin, ScanKind, ScanStatus } from '@/types'
import { t } from '@/i18n'

export const scanKindLabel: Record<ScanKind, string> = {
  quick: t('Escaneo rápido'),
  deep: t('Escaneo profundo'),
  deleted: t('Archivos borrados'),
}

export const scanStatusLabel: Record<ScanStatus, string> = {
  queued: t('En cola'),
  running: t('En curso'),
  paused: t('En pausa'),
  completed: t('Completado'),
  cancelled: t('Cancelado'),
  failed: t('Fallido'),
}

export const connectionLabel: Record<Connection, string> = {
  internal: t('Interno'),
  usb: 'USB',
  thunderbolt: 'Thunderbolt',
  sd: t('Tarjeta SD'),
  file: t('Imagen de disco'),
}

export const originLabel: Record<FileOrigin, string> = {
  filesystem: t('Encontrados'),
  reconstructed: t('Reconstruidos'),
  deleted: t('Borrados'),
}

export const categoryLabel: Record<FileCategory, string> = {
  image: t('Imágenes'),
  video: t('Vídeo'),
  audio: t('Audio'),
  document: t('Documentos'),
  archive: t('Archivos comprimidos'),
  other: t('Otros'),
}

export const healthLabel = { good: t('En buen estado'), warning: t('Con avisos'), failing: t('Fallando') } as const
export const segmentLabel = { ok: t('Normal'), slow: t('Lento'), unreadable: t('Ilegible') } as const
export const qualityLabel = { good: t('Recuperable'), partial: t('Parcial'), poor: t('Dañado') } as const

export const scanStatusTone = {
  queued: 'neutral', running: 'accent', paused: 'warning',
  completed: 'success', cancelled: 'neutral', failed: 'danger',
} as const
