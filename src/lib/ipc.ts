/**
 * Única puerta de la UI hacia los datos.
 *
 * Hoy todas las funciones responden con datos simulados. Cuando exista el comando
 * Rust correspondiente, se sustituye el cuerpo por `invoke('nombre_comando', args)`
 * sin tocar ninguna vista.
 */
import * as mock from '@/mocks'
import type {
  CloneJob, Device, FileExtent, FileSignature, FoundFile, HealthCheck, HexDump, LogEntry,
  RecoveryItem, RecoveryJob, Scan, ScanProgress, Settings,
} from '@/types'

/** true cuando la UI corre dentro de la ventana de Tauri (no en el navegador). */
export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/** Latencia artificial para que los estados de carga se vean durante el desarrollo. */
const delay = <T,>(value: T, ms = 180): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms))

export const api = {
  listDevices: (): Promise<Device[]> => delay(mock.devices),
  listScans: (): Promise<Scan[]> => delay(mock.scans),
  getScan: (id: string): Promise<Scan | undefined> => delay(mock.scans.find((s) => s.id === id)),
  getScanProgress: (_scanId: string): Promise<ScanProgress> => delay(mock.scanProgress, 60),

  /** Hijos directos de una carpeta (parentId = null → raíces). */
  listChildren: (scanId: string, parentId: number | null): Promise<FoundFile[]> =>
    delay(mock.foundFiles.filter((f) => f.scanId === scanId && f.parentId === parentId), 80),
  searchFiles: (scanId: string, query: string): Promise<FoundFile[]> => {
    const q = query.trim().toLowerCase()
    return delay(q ? mock.foundFiles.filter((f) => f.scanId === scanId && !f.isDir && f.name.toLowerCase().includes(q)) : [])
  },
  listMarked: (scanId: string): Promise<FoundFile[]> =>
    delay(mock.foundFiles.filter((f) => f.scanId === scanId && f.marked)),
  getExtents: (fileId: number): Promise<FileExtent[]> =>
    delay(mock.fileExtents.filter((e) => e.fileId === fileId), 60),
  getHexDump: (fileId: number): Promise<HexDump> => delay(mock.hexDumpFor(fileId), 60),

  listSignatures: (): Promise<FileSignature[]> => delay(mock.fileSignatures),
  listRecoveryJobs: (): Promise<RecoveryJob[]> => delay(mock.recoveryJobs),
  listRecoveryItems: (jobId: string): Promise<RecoveryItem[]> =>
    delay(mock.recoveryItems.filter((i) => i.jobId === jobId)),
  listCloneJobs: (): Promise<CloneJob[]> => delay(mock.cloneJobs),
  listLogs: (scanId?: string): Promise<LogEntry[]> =>
    delay(scanId ? mock.logs.filter((l) => l.scanId === scanId) : mock.logs),
  /** Último informe de salud de un disco, si se ha analizado alguna vez. */
  getHealthCheck: (deviceId: string): Promise<HealthCheck | undefined> =>
    delay(mock.healthChecks.find((h) => h.deviceId === deviceId)),
  getSettings: (): Promise<Settings> => delay(mock.settings),
}
