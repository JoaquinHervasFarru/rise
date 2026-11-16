/** Tipos de dominio. Reflejan el esquema SQLite (src-tauri/src/db/migrations). */

export type DeviceKind = 'physical' | 'volume' | 'image'
export type Connection = 'internal' | 'usb' | 'thunderbolt' | 'sd' | 'file'
export type Health = 'good' | 'warning' | 'failing'

export interface Device {
  id: string
  name: string
  model: string | null
  serial: string | null
  kind: DeviceKind
  connection: Connection
  path: string
  sizeBytes: number
  sectorSize: number
  parentId: string | null
  fileSystem: string | null
  usedBytes: number | null
  health: Health
  isBootVolume: boolean
}

export type ScanKind = 'quick' | 'deep' | 'deleted'
export type ScanStatus = 'queued' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed'

export interface Scan {
  id: string
  deviceId: string
  kind: ScanKind
  status: ScanStatus
  startSector: number | null
  endSector: number | null
  progress: number // 0..1
  filesFound: number
  bytesFound: number
  readErrors: number
  startedAt: string
  finishedAt: string | null
}

export interface ScanProgress {
  scanId: string
  phase: string
  phaseIndex: number
  phaseCount: number
  progress: number
  currentSector: number
  totalSectors: number
  bytesPerSecond: number
  elapsedSeconds: number
  remainingSeconds: number
  filesFound: number
  readErrors: number
  slowReads: number
}

export type FileOrigin = 'filesystem' | 'reconstructed' | 'deleted'
export type FileCategory = 'image' | 'video' | 'audio' | 'document' | 'archive' | 'other'
export type FileQuality = 'good' | 'partial' | 'poor'

export interface FoundFile {
  id: number
  scanId: string
  parentId: number | null
  name: string
  isDir: boolean
  sizeBytes: number
  createdAt: string | null
  modifiedAt: string | null
  origin: FileOrigin
  category: FileCategory | null
  extension: string | null
  quality: FileQuality | null
  marked: boolean
  /** Solo carpetas: número de archivos descendientes. */
  childCount?: number
}

export interface FileExtent {
  fileId: number
  seq: number
  offset: number
  length: number
}

export interface FileSignature {
  id: string
  name: string
  extension: string
  category: FileCategory
  /** Patrones en hexadecimal, p. ej. "FF D8 FF". */
  header: string
  footer: string | null
  maxSize: number
  enabled: boolean
  builtin: boolean
}

export type JobStatus = 'queued' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed'

export interface RecoveryJob {
  id: string
  scanId: string
  destination: string
  status: JobStatus
  filesTotal: number
  filesOk: number
  filesFailed: number
  bytesTotal: number
  bytesCopied: number
  startedAt: string
  finishedAt: string | null
}

export interface RecoveryItem {
  jobId: string
  fileId: number
  status: 'pending' | 'ok' | 'partial' | 'failed'
  error: string | null
}

export interface CloneJob {
  id: string
  sourceId: string
  destination: string
  status: JobStatus
  bytesTotal: number
  bytesCopied: number
  readErrors: number
  startedAt: string
  finishedAt: string | null
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  id: number
  scanId: string | null
  level: LogLevel
  message: string
  at: string
}

export interface Settings {
  theme: 'dark' | 'light'
  tempStoragePath: string
  minFileSize: number
  detectDriveFailure: boolean
  pauseOnDriveFailure: boolean
  existingFileBehavior: 'rename' | 'skip' | 'overwrite'
}

export interface HexDump {
  fileId: number
  offset: number
  bytes: number[]
}
