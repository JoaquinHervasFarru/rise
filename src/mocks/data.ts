/**
 * Datos simulados para desarrollar la interfaz sin motor ni base de datos.
 *
 * Son deterministas (generador con semilla fija): cada recarga produce exactamente
 * los mismos discos, escaneos y archivos, así que las capturas y los tests no bailan.
 * Escenario: una tarjeta SD de cámara formateada por error, un disco externo que
 * empieza a fallar y un escaneo profundo en curso.
 */
import type {
  CloneJob,
  Device,
  FileCategory,
  FileExtent,
  FileOrigin,
  FileQuality,
  FileSignature,
  FoundFile,
  HexDump,
  LogEntry,
  RecoveryItem,
  RecoveryJob,
  Scan,
  Settings,
} from '@/types'

const GB = 1000 ** 3
const MB = 1000 ** 2
const KB = 1000

/** PRNG mulberry32: pequeño, rápido y reproducible. */
function prng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ───────────────────────────── Dispositivos ─────────────────────────────

export const devices: Device[] = [
  {
    id: 'dev-ssd',
    name: 'APPLE SSD AP1024Q',
    model: 'APPLE SSD AP1024Q',
    serial: '0ba01e6c42a17f1d',
    kind: 'physical',
    connection: 'internal',
    path: '/dev/disk0',
    sizeBytes: 1000.56 * GB,
    sectorSize: 4096,
    parentId: null,
    fileSystem: null,
    usedBytes: null,
    health: 'good',
    isBootVolume: false,
  },
  {
    id: 'vol-macintosh',
    name: 'Macintosh HD',
    model: null,
    serial: null,
    kind: 'volume',
    connection: 'internal',
    path: '/dev/disk3s1',
    sizeBytes: 994.66 * GB,
    sectorSize: 4096,
    parentId: 'dev-ssd',
    fileSystem: 'APFS',
    usedBytes: 612.4 * GB,
    health: 'good',
    isBootVolume: true,
  },
  {
    id: 'dev-hdd',
    name: 'WD Elements 25A2',
    model: 'WDC WD20SPZX-00UA7T0',
    serial: 'WD-WXK2A61FJ3LD',
    kind: 'physical',
    connection: 'usb',
    path: '/dev/disk4',
    sizeBytes: 2000.4 * GB,
    sectorSize: 512,
    parentId: null,
    fileSystem: null,
    usedBytes: null,
    health: 'warning',
    isBootVolume: false,
  },
  {
    id: 'vol-backup',
    name: 'BACKUP_2019',
    model: null,
    serial: null,
    kind: 'volume',
    connection: 'usb',
    path: '/dev/disk4s1',
    sizeBytes: 2000.19 * GB,
    sectorSize: 512,
    parentId: 'dev-hdd',
    fileSystem: 'exFAT',
    usedBytes: 1438.7 * GB,
    health: 'warning',
    isBootVolume: false,
  },
  {
    id: 'dev-sd',
    name: 'SanDisk Extreme PRO',
    model: 'SDXC Reader',
    serial: '4C530001130812117413',
    kind: 'physical',
    connection: 'sd',
    path: '/dev/disk5',
    sizeBytes: 63.86 * GB,
    sectorSize: 512,
    parentId: null,
    fileSystem: null,
    usedBytes: null,
    health: 'good',
    isBootVolume: false,
  },
  {
    id: 'vol-sd',
    name: 'EOS_DIGITAL',
    model: null,
    serial: null,
    kind: 'volume',
    connection: 'sd',
    path: '/dev/disk5s1',
    sizeBytes: 63.84 * GB,
    sectorSize: 512,
    parentId: 'dev-sd',
    fileSystem: 'exFAT',
    usedBytes: 0.02 * GB, // recién formateada: parece vacía
    health: 'good',
    isBootVolume: false,
  },
  {
    id: 'dev-usb',
    name: 'Kingston DataTraveler 3.0',
    model: 'DataTraveler 3.0',
    serial: '408D5C15CB92E711E90A0B3F',
    kind: 'physical',
    connection: 'usb',
    path: '/dev/disk6',
    sizeBytes: 31.01 * GB,
    sectorSize: 512,
    parentId: null,
    fileSystem: null,
    usedBytes: null,
    health: 'good',
    isBootVolume: false,
  },
  {
    id: 'vol-usb',
    name: 'TRABAJO',
    model: null,
    serial: null,
    kind: 'volume',
    connection: 'usb',
    path: '/dev/disk6s1',
    sizeBytes: 31.0 * GB,
    sectorSize: 512,
    parentId: 'dev-usb',
    fileSystem: 'FAT32',
    usedBytes: 18.3 * GB,
    health: 'good',
    isBootVolume: false,
  },
  {
    id: 'img-laptop',
    name: 'portatil-marta.img',
    model: null,
    serial: null,
    kind: 'image',
    connection: 'file',
    path: '/Volumes/Rescate/imagenes/portatil-marta.img',
    sizeBytes: 256.06 * GB,
    sectorSize: 512,
    parentId: null,
    fileSystem: null,
    usedBytes: null,
    health: 'good',
    isBootVolume: false,
  },
]

// ─────────────────────────────── Escaneos ───────────────────────────────

export const ACTIVE_SCAN_ID = 'scan-hdd-deep'
export const RESULTS_SCAN_ID = 'scan-sd-deep'

export const scans: Scan[] = [
  {
    id: ACTIVE_SCAN_ID,
    name: null,
    deviceId: 'dev-hdd',
    kind: 'deep',
    status: 'running',
    startSector: 0,
    endSector: 3_907_029_167,
    progress: 0.37,
    filesFound: 0, // se rellena más abajo en proporción al avance
    bytesFound: 0,
    readErrors: 14,
    startedAt: '2026-11-16T09:12:40Z',
    finishedAt: null,
    sample: true,
  },
  {
    id: RESULTS_SCAN_ID,
    name: null,
    deviceId: 'dev-sd',
    kind: 'deep',
    status: 'completed',
    startSector: 0,
    endSector: 124_735_487,
    progress: 1,
    filesFound: 0, // se rellena más abajo a partir de los archivos generados
    bytesFound: 0,
    readErrors: 0,
    startedAt: '2026-11-15T18:02:11Z',
    finishedAt: '2026-11-15T18:49:37Z',
  },
  {
    id: 'scan-usb-deleted',
    name: null,
    deviceId: 'vol-usb',
    kind: 'deleted',
    status: 'completed',
    startSector: null,
    endSector: null,
    progress: 1,
    filesFound: 312,
    bytesFound: 1.94 * GB,
    readErrors: 0,
    startedAt: '2026-11-12T11:30:05Z',
    finishedAt: '2026-11-12T11:33:48Z',
  },
  {
    id: 'scan-img-quick',
    name: 'Portátil de Marta',
    deviceId: 'img-laptop',
    kind: 'quick',
    status: 'completed',
    startSector: null,
    endSector: null,
    progress: 1,
    filesFound: 184_502,
    bytesFound: 171.8 * GB,
    readErrors: 0,
    startedAt: '2026-11-08T16:44:20Z',
    finishedAt: '2026-11-08T16:51:02Z',
  },
  {
    id: 'scan-img-deep',
    name: null,
    deviceId: 'img-laptop',
    kind: 'deep',
    status: 'paused',
    startSector: 0,
    endSector: 500_118_191,
    progress: 0.62,
    filesFound: 0,
    bytesFound: 0,
    readErrors: 0,
    startedAt: '2026-11-09T08:15:00Z',
    finishedAt: null,
    sample: true,
  },
  {
    id: 'scan-hdd-quick',
    name: null,
    deviceId: 'vol-backup',
    kind: 'quick',
    status: 'failed',
    startSector: null,
    endSector: null,
    progress: 0.08,
    filesFound: 0,
    bytesFound: 0,
    readErrors: 231,
    startedAt: '2026-11-16T08:55:13Z',
    finishedAt: '2026-11-16T09:04:51Z',
  },
]

// ─────────────────────── Archivos encontrados (árbol) ───────────────────────

function buildFoundFiles(scanId: string): { files: FoundFile[]; extents: FileExtent[] } {
  const rand = prng(20261115)
  const files: FoundFile[] = []
  const extents: FileExtent[] = []
  let nextId = 1
  let cursor = 64 * MB // primer cluster de datos tras las estructuras de exFAT

  const between = (min: number, max: number) => Math.round(min + rand() * (max - min))

  const dir = (name: string, parentId: number | null, origin: FileOrigin, date: string | null = null): number => {
    const id = nextId++
    files.push({
      id, scanId, parentId, name, isDir: true, sizeBytes: 0,
      createdAt: date, modifiedAt: date, origin,
      category: null, extension: null, quality: null, marked: false, childCount: 0,
    })
    return id
  }

  const file = (
    name: string, parentId: number, origin: FileOrigin, category: FileCategory,
    sizeBytes: number, date: string | null, quality: FileQuality = 'good',
  ): number => {
    const id = nextId++
    const extension = name.includes('.') ? name.split('.').pop()!.toLowerCase() : null
    files.push({
      id, scanId, parentId, name, isDir: false, sizeBytes,
      createdAt: date, modifiedAt: date, origin, category, extension, quality, marked: false,
    })
    // Los archivos parciales están fragmentados en dos tramos.
    if (quality === 'partial') {
      const first = Math.floor(sizeBytes * 0.6)
      extents.push({ fileId: id, seq: 0, offset: cursor, length: first })
      cursor += first + between(2, 40) * MB
      extents.push({ fileId: id, seq: 1, offset: cursor, length: sizeBytes - first })
      cursor += sizeBytes - first
    } else {
      extents.push({ fileId: id, seq: 0, offset: cursor, length: sizeBytes })
      cursor += sizeBytes
    }
    cursor = Math.ceil(cursor / (128 * KB)) * 128 * KB // alineado a cluster
    return id
  }

  const iso = (day: number, minuteOfDay: number) => {
    const d = new Date(Date.UTC(2026, 9, day, 7, 0, 0)) // octubre de 2026
    d.setUTCMinutes(minuteOfDay)
    return d.toISOString()
  }

  // ── 1. Estructura original recuperada del sistema de archivos ──
  const fsRoot = dir('EOS_DIGITAL', null, 'filesystem', iso(3, 0))
  const dcim = dir('DCIM', fsRoot, 'filesystem', iso(3, 0))

  // Tres sesiones de fotos: RAW + JPEG por disparo, con algún vídeo intercalado.
  const sessions = [
    { folder: '100CANON', day: 3, shots: 118, first: 4201 },
    { folder: '101CANON', day: 11, shots: 164, first: 4319 },
    { folder: '102CANON', day: 24, shots: 96, first: 4483 },
  ]
  for (const s of sessions) {
    const folder = dir(s.folder, dcim, 'filesystem', iso(s.day, 0))
    let minute = between(20, 90)
    for (let i = 0; i < s.shots; i++) {
      const n = String(s.first + i).padStart(4, '0')
      minute += between(0, 6)
      const date = iso(s.day, minute)
      const r = rand()
      const quality: FileQuality = r > 0.985 ? 'poor' : r > 0.95 ? 'partial' : 'good'
      file(`IMG_${n}.CR3`, folder, 'filesystem', 'image', between(24_000, 33_500) * KB, date, quality)
      file(`IMG_${n}.JPG`, folder, 'filesystem', 'image', between(6_200, 11_800) * KB, date)
      if (rand() > 0.93) {
        file(`MVI_${n}.MP4`, folder, 'filesystem', 'video', between(180, 2_400) * MB, date, rand() > 0.8 ? 'partial' : 'good')
      }
    }
  }
  const misc = dir('MISC', fsRoot, 'filesystem', iso(3, 0))
  file('M0100.CTG', misc, 'filesystem', 'other', 48 * KB, iso(24, 600))

  // ── 2. Archivos borrados antes del formateo (entradas de directorio aún legibles) ──
  const delRoot = dir('Archivos borrados', null, 'deleted')
  const delFolder = dir('099CANON', delRoot, 'deleted', '2026-09-19T08:00:00Z')
  for (let i = 0; i < 42; i++) {
    const n = String(4159 + i).padStart(4, '0')
    const date = new Date(Date.UTC(2026, 8, 19, 8, i * 3)).toISOString()
    const r = rand()
    const quality: FileQuality = r > 0.7 ? 'poor' : r > 0.4 ? 'partial' : 'good'
    file(`IMG_${n}.JPG`, delFolder, 'deleted', 'image', between(5_900, 11_200) * KB, date, quality)
  }

  // ── 3. Reconstruidos por firma: sin nombre ni fecha originales ──
  const recRoot = dir('Archivos reconstruidos', null, 'reconstructed')
  const carved: { folder: string; ext: string; category: FileCategory; count: number; min: number; max: number }[] = [
    { folder: 'Imágenes/JPEG', ext: 'jpg', category: 'image', count: 137, min: 900 * KB, max: 11 * MB },
    { folder: 'Imágenes/Canon CR3', ext: 'cr3', category: 'image', count: 58, min: 22 * MB, max: 34 * MB },
    { folder: 'Imágenes/PNG', ext: 'png', category: 'image', count: 9, min: 40 * KB, max: 3 * MB },
    { folder: 'Vídeo/MPEG-4', ext: 'mp4', category: 'video', count: 12, min: 60 * MB, max: 1_900 * MB },
    { folder: 'Audio/WAV', ext: 'wav', category: 'audio', count: 6, min: 4 * MB, max: 90 * MB },
    { folder: 'Documentos/PDF', ext: 'pdf', category: 'document', count: 4, min: 120 * KB, max: 9 * MB },
    { folder: 'Comprimidos/ZIP', ext: 'zip', category: 'archive', count: 3, min: 2 * MB, max: 240 * MB },
  ]
  const groupDirs = new Map<string, number>()
  for (const c of carved) {
    const [group, type] = c.folder.split('/')
    if (!groupDirs.has(group)) groupDirs.set(group, dir(group, recRoot, 'reconstructed'))
    const typeDir = dir(type, groupDirs.get(group)!, 'reconstructed')
    for (let i = 1; i <= c.count; i++) {
      const r = rand()
      const quality: FileQuality = r > 0.9 ? 'poor' : r > 0.72 ? 'partial' : 'good'
      file(`${c.ext.toUpperCase()}-${String(i).padStart(5, '0')}.${c.ext}`, typeDir, 'reconstructed', c.category, between(c.min, c.max), null, quality)
    }
  }

  // Tamaños y recuentos de carpetas, de las hojas hacia la raíz.
  const byId = new Map(files.map((f) => [f.id, f]))
  for (const f of files) {
    if (f.isDir) continue
    let parent = f.parentId == null ? undefined : byId.get(f.parentId)
    while (parent) {
      parent.sizeBytes += f.sizeBytes
      parent.childCount = (parent.childCount ?? 0) + 1
      parent = parent.parentId == null ? undefined : byId.get(parent.parentId)
    }
  }

  // Una selección previa para que la barra «Recuperar N archivos» tenga contenido.
  for (const f of files) {
    if (!f.isDir && f.origin === 'filesystem' && f.extension === 'jpg' && f.id % 7 === 0) f.marked = true
  }

  return { files, extents }
}

const built = buildFoundFiles(RESULTS_SCAN_ID)
export const foundFiles: FoundFile[] = built.files
export const fileExtents: FileExtent[] = built.extents

{
  const leaves = foundFiles.filter((f) => !f.isDir)
  const scan = scans.find((s) => s.id === RESULTS_SCAN_ID)!
  const bytes = leaves.reduce((sum, f) => sum + f.sizeBytes, 0)
  scan.filesFound = leaves.length
  scan.bytesFound = bytes
  // Los escaneos a medias llevan la parte proporcional del mismo conjunto de ejemplo.
  for (const s of scans) {
    if (!s.sample) continue
    s.filesFound = Math.round(leaves.length * s.progress)
    s.bytesFound = Math.round(bytes * s.progress)
  }
}

// ───────────────────────── Firmas de tipos de archivo ─────────────────────────

export const fileSignatures: FileSignature[] = [
  { id: 'sig-jpeg', name: 'JPEG', extension: 'jpg', category: 'image', header: 'FF D8 FF', footer: 'FF D9', maxSize: 64 * MB, enabled: true, builtin: true },
  { id: 'sig-png', name: 'PNG', extension: 'png', category: 'image', header: '89 50 4E 47 0D 0A 1A 0A', footer: '49 45 4E 44 AE 42 60 82', maxSize: 64 * MB, enabled: true, builtin: true },
  { id: 'sig-cr3', name: 'Canon RAW 3', extension: 'cr3', category: 'image', header: '?? ?? ?? ?? 66 74 79 70 63 72 78 20', footer: null, maxSize: 128 * MB, enabled: true, builtin: true },
  { id: 'sig-heic', name: 'HEIC', extension: 'heic', category: 'image', header: '?? ?? ?? ?? 66 74 79 70 68 65 69 63', footer: null, maxSize: 64 * MB, enabled: true, builtin: true },
  { id: 'sig-mp4', name: 'MPEG-4', extension: 'mp4', category: 'video', header: '?? ?? ?? ?? 66 74 79 70 69 73 6F 6D', footer: null, maxSize: 8 * GB, enabled: true, builtin: true },
  { id: 'sig-mov', name: 'QuickTime', extension: 'mov', category: 'video', header: '?? ?? ?? ?? 66 74 79 70 71 74 20 20', footer: null, maxSize: 8 * GB, enabled: true, builtin: true },
  { id: 'sig-mp3', name: 'MP3 (ID3)', extension: 'mp3', category: 'audio', header: '49 44 33', footer: null, maxSize: 256 * MB, enabled: true, builtin: true },
  { id: 'sig-wav', name: 'WAV', extension: 'wav', category: 'audio', header: '52 49 46 46 ?? ?? ?? ?? 57 41 56 45', footer: null, maxSize: 2 * GB, enabled: true, builtin: true },
  { id: 'sig-pdf', name: 'PDF', extension: 'pdf', category: 'document', header: '25 50 44 46 2D', footer: '25 25 45 4F 46', maxSize: 512 * MB, enabled: true, builtin: true },
  { id: 'sig-zip', name: 'ZIP / Office (docx, xlsx, pptx)', extension: 'zip', category: 'archive', header: '50 4B 03 04', footer: '50 4B 05 06', maxSize: 2 * GB, enabled: true, builtin: true },
  { id: 'sig-sqlite', name: 'SQLite', extension: 'sqlite', category: 'other', header: '53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00', footer: null, maxSize: 4 * GB, enabled: false, builtin: true },
  { id: 'sig-custom-insv', name: 'Insta360 (personalizado)', extension: 'insv', category: 'video', header: '?? ?? ?? ?? 66 74 79 70 61 76 63 31', footer: null, maxSize: 16 * GB, enabled: true, builtin: false },
]

// ───────────────────────── Recuperaciones y clonados ─────────────────────────

export const recoveryJobs: RecoveryJob[] = [
  {
    id: 'rec-002',
    scanId: 'scan-usb-deleted',
    destination: '/Volumes/Rescate/TRABAJO recuperado',
    status: 'completed',
    filesTotal: 118,
    filesOk: 111,
    filesFailed: 7,
    bytesTotal: 742.6 * MB,
    bytesCopied: 706.2 * MB,
    startedAt: '2026-11-12T11:41:10Z',
    finishedAt: '2026-11-12T11:42:26Z',
  },
  {
    id: 'rec-003',
    scanId: RESULTS_SCAN_ID,
    destination: '/Volumes/Rescate/Fotos SD',
    status: 'running',
    filesTotal: 54,
    filesOk: 31,
    filesFailed: 1,
    bytesTotal: 486.3 * MB,
    bytesCopied: 291.7 * MB,
    startedAt: '2026-11-16T10:58:02Z',
    finishedAt: null,
  },
]

export const recoveryItems: RecoveryItem[] = foundFiles
  .filter((f) => f.marked)
  .map((f, i) => ({
    jobId: 'rec-003',
    fileId: f.id,
    status: i === 17 ? 'failed' : i < 32 ? 'ok' : 'pending',
    error: i === 17 ? 'Error de lectura en el sector 48 211 904: datos incompletos' : null,
  }))

export const cloneJobs: CloneJob[] = [
  {
    id: 'clone-001',
    sourceId: 'dev-hdd',
    targetKind: 'image',
    destination: '/Volumes/Macintosh HD/Rescate/wd-elements-25a2.img',
    targetDeviceId: null,
    status: 'paused',
    bytesTotal: 2000.4 * GB,
    bytesCopied: 318.9 * GB,
    readErrors: 46,
    startedAt: '2026-11-14T20:10:00Z',
    finishedAt: null,
  },
  {
    id: 'clone-000',
    sourceId: 'dev-usb',
    targetKind: 'disk',
    destination: '/dev/disk5',
    targetDeviceId: 'dev-sd',
    status: 'completed',
    bytesTotal: 31.01 * GB,
    bytesCopied: 31.01 * GB,
    readErrors: 0,
    startedAt: '2026-10-28T16:05:00Z',
    finishedAt: '2026-10-28T16:13:42Z',
  },
]

// ─────────────────────────────── Registro ───────────────────────────────

export const logs: LogEntry[] = (
  [
    ['2026-11-16T09:12:40Z', 'info', 'Escaneo profundo iniciado en /dev/disk4 (WD Elements 25A2, 2,0 TB)'],
    ['2026-11-16T09:12:41Z', 'info', 'Origen abierto en solo lectura. Tamaño de sector: 512 bytes'],
    ['2026-11-16T09:12:41Z', 'debug', 'Tabla de particiones GPT válida: 1 partición (exFAT, 2,0 TB)'],
    ['2026-11-16T09:12:44Z', 'warn', 'Sector de arranque exFAT dañado; usando la copia de respaldo (sector 12)'],
    ['2026-11-16T09:13:02Z', 'info', 'Fase 1/4 completada: analizando sistema de archivos'],
    ['2026-11-16T09:41:17Z', 'warn', 'Lectura lenta detectada: 4,8 s para 1 MiB en el sector 612 044 800'],
    ['2026-11-16T09:41:29Z', 'error', 'Error de lectura en el sector 612 046 848 (reintento 3/3). Sector omitido'],
    ['2026-11-16T09:41:30Z', 'error', 'Error de lectura en el sector 612 046 849 (reintento 3/3). Sector omitido'],
    ['2026-11-16T09:58:03Z', 'info', '100 archivos encontrados'],
    ['2026-11-16T10:22:51Z', 'warn', 'Lectura lenta detectada: 6,1 s para 1 MiB en el sector 901 775 360'],
    ['2026-11-16T10:23:10Z', 'error', 'Error de lectura en el sector 901 777 412 (reintento 3/3). Sector omitido'],
    ['2026-11-16T10:23:11Z', 'warn', 'Aviso de fallo de disco: 12 errores de lectura en los últimos 10 minutos'],
    ['2026-11-16T10:47:36Z', 'info', '250 archivos encontrados'],
    ['2026-11-16T11:30:12Z', 'debug', 'Punto de control guardado: sector 1 398 101 000'],
    ['2026-11-16T11:38:49Z', 'info', 'Fase 3/4: buscando firmas de archivo (37 %)'],
  ] as const
).map(([at, level, message], i) => ({ id: i + 1, scanId: ACTIVE_SCAN_ID, level, message, at }))

// ─────────────────────────────── Ajustes ───────────────────────────────

export const settings: Settings = {
  theme: 'dark',
  tempStoragePath: '/Volumes/Rescate/.rise-tmp',
  minFileSize: 4 * KB,
  detectDriveFailure: true,
  pauseOnDriveFailure: true,
  existingFileBehavior: 'rename',
}

// ───────────────────────── Volcado hexadecimal ─────────────────────────

/** Primeros 256 bytes de un JPEG de cámara: SOI, cabecera Exif/TIFF y fabricante. */
export function hexDumpFor(fileId: number): HexDump {
  const head = [
    0xff, 0xd8, 0xff, 0xe1, 0x3f, 0xfe, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x49, 0x49, 0x2a, 0x00,
    0x08, 0x00, 0x00, 0x00, 0x0c, 0x00, 0x0f, 0x01, 0x02, 0x00, 0x06, 0x00, 0x00, 0x00, 0x9e, 0x00,
    0x00, 0x00, 0x10, 0x01, 0x02, 0x00, 0x0d, 0x00, 0x00, 0x00, 0xa4, 0x00, 0x00, 0x00, 0x12, 0x01,
    0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a, 0x01, 0x05, 0x00, 0x01, 0x00,
  ]
  const text = (s: string) => [...s].map((c) => c.charCodeAt(0))
  const bytes = [...head, ...text('Canon\0'), ...text('Canon EOS R6\0'), ...text('2026:10:11 09:42:17\0')]
  const rand = prng(fileId)
  while (bytes.length < 256) bytes.push(Math.floor(rand() * 256))
  return { fileId, offset: 0, bytes }
}
