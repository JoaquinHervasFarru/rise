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

/** Archivos (no carpetas) que cuelgan de una carpeta, a cualquier profundidad. */
function descendants(dirId: number): FoundFile[] {
  const out: FoundFile[] = []
  const stack = [dirId]
  while (stack.length) {
    const id = stack.pop()!
    for (const f of mock.foundFiles) {
      if (f.parentId !== id) continue
      if (f.isDir) stack.push(f.id)
      else out.push(f)
    }
  }
  return out
}

function withMarkedCount(f: FoundFile): FoundFile {
  return f.isDir ? { ...f, markedCount: descendants(f.id).filter((d) => d.marked).length } : { ...f }
}

export const api = {
  listDevices: (): Promise<Device[]> => delay(mock.devices, 450),
  listScans: (): Promise<Scan[]> => delay([...mock.scans], 450),
  getScan: (id: string): Promise<Scan | undefined> => delay(mock.scans.find((s) => s.id === id)),
  getScanProgress: (_scanId: string): Promise<ScanProgress> => delay(mock.scanProgress, 60),

  /** Hijos directos de una carpeta (parentId = null → raíces). Las carpetas llevan markedCount. */
  listChildren: (scanId: string, parentId: number | null): Promise<FoundFile[]> =>
    delay(mock.foundFiles.filter((f) => f.scanId === scanId && f.parentId === parentId).map(withMarkedCount), 220),
  searchFiles: (scanId: string, query: string): Promise<FoundFile[]> => {
    const q = query.trim().toLowerCase()
    return delay(q ? mock.foundFiles.filter((f) => f.scanId === scanId && !f.isDir && f.name.toLowerCase().includes(q)) : [], 220)
  },
  /** Carpetas desde la raíz hasta `fileId`, para las migas de pan. */
  getAncestors: (fileId: number | null): Promise<FoundFile[]> => {
    const path: FoundFile[] = []
    let current = fileId == null ? undefined : mock.foundFiles.find((f) => f.id === fileId)
    while (current) {
      path.unshift(current)
      const parentId: number | null = current.parentId
      current = parentId == null ? undefined : mock.foundFiles.find((f) => f.id === parentId)
    }
    return delay(path, 40)
  },
  /** Marca o desmarca un archivo, o todos los archivos que cuelgan de una carpeta. */
  setMarked: (fileId: number, marked: boolean): Promise<void> => {
    const target = mock.foundFiles.find((f) => f.id === fileId)
    if (target) for (const f of target.isDir ? descendants(target.id) : [target]) f.marked = marked
    return delay(undefined, 0)
  },
  clearMarked: (scanId: string): Promise<void> => {
    for (const f of mock.foundFiles) if (f.scanId === scanId) f.marked = false
    return delay(undefined, 0)
  },
  getMarkedSummary: (scanId: string): Promise<{ count: number; bytes: number }> => {
    const marked = mock.foundFiles.filter((f) => f.scanId === scanId && f.marked && !f.isDir)
    return delay({ count: marked.length, bytes: marked.reduce((sum, f) => sum + f.sizeBytes, 0) }, 0)
  },
  listMarked: (scanId: string): Promise<FoundFile[]> =>
    delay(mock.foundFiles.filter((f) => f.scanId === scanId && f.marked && !f.isDir)),
  deleteScan: (scanId: string): Promise<void> => {
    const i = mock.scans.findIndex((s) => s.id === scanId)
    if (i >= 0) mock.scans.splice(i, 1)
    return delay(undefined, 120)
  },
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
