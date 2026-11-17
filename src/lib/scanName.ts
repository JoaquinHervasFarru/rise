import type { Device, Scan } from '@/types'
import { t } from '@/i18n'

/** Nombre visible de un escaneo: el que le dio la persona o, si no, el del disco. */
export function scanTitle(scan: Scan, devices: Device[]): string {
  return scan.name ?? devices.find((d) => d.id === scan.deviceId)?.name ?? t('Disco desconectado')
}
