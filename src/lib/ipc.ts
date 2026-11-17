/**
 * Única puerta de la UI hacia los datos.
 *
 * - Lo que la persona crea o cambia (escaneos, clonados, tipos de archivo, ajustes,
 *   marcados) se guarda en la base local (lib/storage.ts) y sobrevive a reinicios.
 * - Lo que describe el hardware (discos, archivos encontrados, salud, registro) sale
 *   todavía de los datos de ejemplo.
 *
 * Toda función que escribe valida antes y rechaza la promesa con un mensaje legible
 * si algo falla. Cuando exista el comando Rust correspondiente, se sustituye el
 * cuerpo por `invoke('nombre_comando', args)` sin tocar ninguna vista.
 */
import * as mock from '@/mocks'
import { commit, reset, snapshot } from '@/lib/storage'
import {
  assertValid, normalizePattern, validateScanName, validateSignature, validateTempPath,
  ValidationError, type SignatureInput,
} from '@/lib/validation'
import type {
  CloneJob, CloneTargetKind, Device, FileExtent, FileSignature, FoundFile, HealthCheck, HexDump,
  LogEntry, Scan, ScanKind, Settings,
} from '@/types'
import { t } from '@/i18n'

/** Latencia artificial para que los estados de carga se vean durante el desarrollo. */
const delay = <T,>(value: T, ms = 180): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms))

/** Ejecuta una escritura: cualquier error (validación o guardado) rechaza la promesa. */
const write = <T,>(fn: () => T, ms = 120): Promise<T> =>
  new Promise((resolve, reject) =>
    setTimeout(() => {
      try {
        resolve(fn())
      } catch (e) {
        reject(e)
      }
    }, ms),
  )

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
const now = () => new Date().toISOString()

// ─────────────────────── Archivos encontrados ───────────────────────

/**
 * Archivos de un escaneo. Solo existe un conjunto real (el de ejemplo); los escaneos
 * creados desde la interfaz, que no tienen motor detrás, lo reutilizan.
 */
function filesOf(scanId: string): FoundFile[] {
  const scan = snapshot().scans.find((s) => s.id === scanId)
  if (!scan || scan.status === 'failed') return []
  if (scanId === mock.RESULTS_SCAN_ID) return mock.foundFiles
  // Un escaneo de ejemplo solo «encuentra» archivos cuando ha avanzado algo.
  return scan.sample && scan.progress > 0.05 ? mock.foundFiles : []
}

const markedSet = (scanId: string) => new Set(snapshot().marked[scanId] ?? [])

/** Índice padre → hijos del conjunto de ejemplo. Se construye una vez: los archivos no cambian. */
const childrenOf = (() => {
  const index = new Map<number | null, FoundFile[]>()
  for (const f of mock.foundFiles) {
    const siblings = index.get(f.parentId)
    if (siblings) siblings.push(f)
    else index.set(f.parentId, [f])
  }
  return (parentId: number | null) => index.get(parentId) ?? []
})()
const fileById = new Map(mock.foundFiles.map((f) => [f.id, f]))

/** Archivos (no carpetas) que cuelgan de una carpeta, a cualquier profundidad. */
function descendants(dirId: number): FoundFile[] {
  const out: FoundFile[] = []
  const stack = [dirId]
  while (stack.length) {
    for (const f of childrenOf(stack.pop()!)) {
      if (f.isDir) stack.push(f.id)
      else out.push(f)
    }
  }
  return out
}

function present(marked: Set<number>, scanId: string) {
  return (f: FoundFile): FoundFile =>
    f.isDir
      ? { ...f, scanId, marked: false, markedCount: descendants(f.id).filter((d) => marked.has(d.id)).length }
      : { ...f, scanId, marked: marked.has(f.id) }
}

/** Totales del conjunto de ejemplo, para cerrar un escaneo simulado con cifras coherentes. */
export const sampleTotals = (() => {
  const leaves = mock.foundFiles.filter((f) => !f.isDir)
  return { files: leaves.length, bytes: leaves.reduce((sum, f) => sum + f.sizeBytes, 0) }
})()

// ───────────────────────────── Entradas ─────────────────────────────

export interface NewScan {
  deviceId: string
  kind: ScanKind
}

export interface NewClone {
  sourceId: string
  targetKind: CloneTargetKind
  /** Volumen que alojará la imagen, o disco de destino. */
  targetId: string
  confirmErase: boolean
}

const allDevices = (): Device[] => [...mock.devices, ...snapshot().images]
const device = (id: string) => allDevices().find((d) => d.id === id)

function signatureFrom(input: SignatureInput): Omit<FileSignature, 'id' | 'enabled' | 'builtin'> {
  return {
    name: input.name.trim(),
    extension: input.extension.trim().replace(/^\./, '').toLowerCase(),
    category: input.category,
    header: normalizePattern(input.header)!,
    footer: input.footer.trim() ? normalizePattern(input.footer) : null,
    maxSize: Math.round(Number(input.maxSizeMb.replace(',', '.')) * 1000 ** 2),
  }
}

export const api = {
  // ── Hardware (solo lectura, datos de ejemplo) ──
  listDevices: (): Promise<Device[]> => delay(allDevices(), 450),

  /** Añade un archivo de imagen de disco como origen para escanear. */
  addImage: (file: { name: string; sizeBytes: number }): Promise<Device> =>
    write(() => {
      const name = file.name.trim()
      if (!name) throw new ValidationError(t('El archivo no tiene nombre.'))
      if (file.sizeBytes < 512) throw new ValidationError(t('Ese archivo es demasiado pequeño para ser una imagen de disco.'))
      if (allDevices().some((d) => d.kind === 'image' && d.name === name)) throw new ValidationError(t('Ya hay una imagen llamada «{0}» en la lista.', { 0: name }))
      const image: Device = {
        id: newId('img-user'), name, model: null, serial: null, kind: 'image', connection: 'file', path: name,
        sizeBytes: file.sizeBytes, sectorSize: 512, parentId: null, fileSystem: null, usedBytes: null,
        health: 'good', isBootVolume: false,
      }
      commit((db) => void db.images.push(image))
      return image
    }),

  /** Quita de la lista una imagen añadida por la persona. No borra el archivo. */
  removeImage: (id: string): Promise<void> =>
    write(() =>
      commit((db) => {
        if (!db.images.some((d) => d.id === id)) throw new ValidationError(t('Solo se pueden quitar las imágenes que añadiste tú.'))
        if (db.scans.some((s) => s.deviceId === id && s.status === 'running')) throw new ValidationError(t('Hay un escaneo en curso sobre esa imagen. Páusalo o detenlo antes.'))
        db.images = db.images.filter((d) => d.id !== id)
      }),
    ),
  listLogs: (scanId?: string): Promise<LogEntry[]> =>
    delay(scanId ? mock.logs.filter((l) => l.scanId === scanId) : mock.logs),
  /** Último informe de salud de un disco, si se ha analizado alguna vez. */
  getHealthCheck: (deviceId: string): Promise<HealthCheck | undefined> =>
    delay(mock.healthChecks.find((h) => h.deviceId === deviceId)),

  // ── Escaneos ──
  listScans: (): Promise<Scan[]> => delay([...snapshot().scans], 450),

  createScan: (input: NewScan): Promise<Scan> =>
    write(() => {
      const source = device(input.deviceId)
      if (!source) throw new ValidationError(t('Ese disco ya no está conectado.'))
      const diskId = source.parentId ?? source.id
      const busy = snapshot().scans.some((s) => {
        const d = device(s.deviceId)
        return s.status === 'running' && (d?.parentId ?? d?.id) === diskId
      })
      if (busy) throw new ValidationError(t('Ya hay un escaneo en curso en ese disco. Páusalo o espera a que termine.'))

      const scan: Scan = {
        id: newId('scan'), name: null, deviceId: input.deviceId, kind: input.kind, status: 'running',
        startSector: source.kind === 'volume' ? null : 0,
        endSector: source.kind === 'volume' ? null : Math.floor(source.sizeBytes / source.sectorSize) - 1,
        progress: 0, filesFound: 0, bytesFound: 0, readErrors: 0,
        startedAt: now(), finishedAt: null, sample: true,
      }
      commit((db) => void db.scans.unshift(scan))
      return scan
    }),

  updateScan: (id: string, patch: Partial<Omit<Scan, 'id' | 'deviceId' | 'kind'>>): Promise<Scan> =>
    write(() => {
      if (typeof patch.name === 'string') assertValid({ name: validateScanName(patch.name) })
      let updated: Scan | undefined
      commit((db) => {
        const scan = db.scans.find((s) => s.id === id)
        if (!scan) throw new ValidationError(t('Ese escaneo ya no existe.'))
        Object.assign(scan, patch, typeof patch.name === 'string' ? { name: patch.name.trim() } : {})
        updated = scan
      })
      return updated!
    }, 0),

  deleteScan: (id: string): Promise<void> =>
    write(() =>
      commit((db) => {
        if (!db.scans.some((s) => s.id === id)) throw new ValidationError(t('Ese escaneo ya no existe.'))
        db.scans = db.scans.filter((s) => s.id !== id)
        delete db.marked[id]
      }),
    ),

  // ── Archivos encontrados y marcados ──
  /** Hijos directos de una carpeta (parentId = null → raíces). Las carpetas llevan markedCount. */
  listChildren: (scanId: string, parentId: number | null): Promise<FoundFile[]> => {
    const files = filesOf(scanId)
    return delay(files.length ? childrenOf(parentId).map(present(markedSet(scanId), scanId)) : [], 220)
  },
  searchFiles: (scanId: string, query: string): Promise<FoundFile[]> => {
    const q = query.trim().toLowerCase()
    const files = filesOf(scanId)
    return delay(q ? files.filter((f) => !f.isDir && f.name.toLowerCase().includes(q)).map(present(markedSet(scanId), scanId)) : [], 220)
  },
  /** Carpetas desde la raíz hasta `fileId`, para las migas de pan. */
  getAncestors: (fileId: number | null): Promise<FoundFile[]> => {
    const path: FoundFile[] = []
    let current = fileId == null ? undefined : fileById.get(fileId)
    while (current) {
      path.unshift(current)
      const parentId: number | null = current.parentId
      current = parentId == null ? undefined : fileById.get(parentId)
    }
    return delay(path, 40)
  },
  /**
   * Marca o desmarca archivos; una carpeta arrastra a todo lo que cuelga de ella.
   * Acepta varios a la vez para que «marcar todo» sea un único guardado.
   */
  setMarked: (scanId: string, fileIds: number[], marked: boolean): Promise<void> =>
    write(() => {
      if (filesOf(scanId).length === 0) throw new ValidationError(t('Este escaneo ya no tiene resultados.'))
      const ids: number[] = []
      for (const fileId of fileIds) {
        const target = fileById.get(fileId)
        if (!target) throw new ValidationError(t('Ese archivo ya no está en los resultados.'))
        if (target.isDir) for (const f of descendants(target.id)) ids.push(f.id)
        else ids.push(target.id)
      }
      commit((db) => {
        const set = new Set(db.marked[scanId] ?? [])
        for (const id of ids) if (marked) set.add(id); else set.delete(id)
        db.marked[scanId] = [...set]
      })
    }, 0),
  clearMarked: (scanId: string): Promise<void> => write(() => commit((db) => void delete db.marked[scanId]), 0),
  getMarkedSummary: (scanId: string): Promise<{ count: number; bytes: number }> => {
    const marked = markedSet(scanId)
    const files = filesOf(scanId).filter((f) => marked.has(f.id))
    return delay({ count: files.length, bytes: files.reduce((sum, f) => sum + f.sizeBytes, 0) }, 0)
  },
  listMarked: (scanId: string): Promise<FoundFile[]> => {
    const marked = markedSet(scanId)
    return delay(filesOf(scanId).filter((f) => marked.has(f.id)).map((f) => ({ ...f, scanId, marked: true })))
  },
  getExtents: (fileId: number): Promise<FileExtent[]> =>
    delay(mock.fileExtents.filter((e) => e.fileId === fileId), 60),
  getHexDump: (fileId: number): Promise<HexDump> => delay(mock.hexDumpFor(fileId), 60),

  // ── Clonados ──
  listCloneJobs: (): Promise<CloneJob[]> => delay([...snapshot().cloneJobs]),

  createCloneJob: (input: NewClone): Promise<CloneJob> =>
    write(() => {
      const source = device(input.sourceId)
      const target = device(input.targetId)
      if (!source || source.kind !== 'physical') throw new ValidationError(t('Elige el disco de origen.'))
      if (!target) throw new ValidationError(input.targetKind === 'image' ? t('Elige dónde guardar la imagen.') : t('Elige el disco de destino.'))

      let destination: string
      if (input.targetKind === 'image') {
        if (target.kind !== 'volume') throw new ValidationError(t('La imagen debe guardarse en un volumen.'))
        if (target.parentId === source.id) throw new ValidationError(t('No se puede guardar la imagen en el propio disco de origen.'))
        if (target.sizeBytes - (target.usedBytes ?? 0) < source.sizeBytes) throw new ValidationError(t('No hay espacio suficiente en {0}.', { 0: target.name }))
        destination = `/Volumes/${target.name}/Rescate/${source.name.toLowerCase().replace(/\W+/g, '-')}.img`
      } else {
        if (target.kind !== 'physical' || target.id === source.id) throw new ValidationError(t('El destino debe ser otro disco.'))
        if (allDevices().some((v) => v.parentId === target.id && v.isBootVolume)) throw new ValidationError(t('El disco de arranque no puede ser el destino.'))
        if (target.sizeBytes < source.sizeBytes) throw new ValidationError(t('{0} es más pequeño que el disco de origen.', { 0: target.name }))
        if (!input.confirmErase) throw new ValidationError(t('Confirma que se puede borrar {0}.', { 0: target.name }))
        destination = target.path
      }
      const clash = snapshot().cloneJobs.find((j) => j.destination === destination && j.status !== 'cancelled')
      if (clash) {
        throw new ValidationError(
          input.targetKind === 'image' ? t('Ya existe un clonado con ese archivo de imagen. Elimínalo o elige otro volumen.') : t('Ya hay un clonado hacia ese disco. Elimínalo antes de empezar otro.'),
        )
      }

      const job: CloneJob = {
        id: newId('clone'), sourceId: source.id, targetKind: input.targetKind, destination,
        targetDeviceId: input.targetKind === 'disk' ? target.id : null,
        status: 'running', bytesTotal: source.sizeBytes, bytesCopied: 0, readErrors: 0,
        startedAt: now(), finishedAt: null,
      }
      commit((db) => void db.cloneJobs.unshift(job))
      return job
    }),

  updateCloneJob: (id: string, patch: Partial<Pick<CloneJob, 'status' | 'bytesCopied' | 'finishedAt'>>): Promise<void> =>
    write(() =>
      commit((db) => {
        const job = db.cloneJobs.find((j) => j.id === id)
        if (!job) throw new ValidationError(t('Ese clonado ya no existe.'))
        Object.assign(job, patch)
      }), 0),

  deleteCloneJob: (id: string): Promise<void> =>
    write(() => commit((db) => void (db.cloneJobs = db.cloneJobs.filter((j) => j.id !== id)))),

  // ── Tipos de archivo ──
  listSignatures: (): Promise<FileSignature[]> => delay([...snapshot().signatures]),

  createSignature: (input: SignatureInput): Promise<FileSignature> =>
    write(() => {
      assertValid(validateSignature(input, snapshot().signatures))
      const signature: FileSignature = { id: newId('sig'), ...signatureFrom(input), enabled: true, builtin: false }
      commit((db) => void db.signatures.push(signature))
      return signature
    }),

  updateSignature: (id: string, input: SignatureInput): Promise<void> =>
    write(() => {
      assertValid(validateSignature(input, snapshot().signatures, id))
      commit((db) => {
        const s = db.signatures.find((x) => x.id === id)
        if (!s) throw new ValidationError(t('Ese tipo de archivo ya no existe.'))
        if (s.builtin) throw new ValidationError(t('Los tipos integrados no se pueden editar.'))
        Object.assign(s, signatureFrom(input))
      })
    }),

  setSignatureEnabled: (id: string, enabled: boolean): Promise<void> =>
    write(() =>
      commit((db) => {
        const s = db.signatures.find((x) => x.id === id)
        if (!s) throw new ValidationError(t('Ese tipo de archivo ya no existe.'))
        s.enabled = enabled
      }), 0),

  deleteSignature: (id: string): Promise<void> =>
    write(() =>
      commit((db) => {
        const s = db.signatures.find((x) => x.id === id)
        if (!s) throw new ValidationError(t('Ese tipo de archivo ya no existe.'))
        if (s.builtin) throw new ValidationError(t('Los tipos integrados no se pueden eliminar, solo desactivar.'))
        db.signatures = db.signatures.filter((x) => x.id !== id)
      }),
    ),

  // ── Ajustes ──
  getSettings: (): Promise<Settings> => delay({ ...snapshot().settings }),
  updateSettings: (patch: Partial<Settings>): Promise<Settings> =>
    write(() => {
      if (patch.tempStoragePath !== undefined) assertValid({ path: validateTempPath(patch.tempStoragePath) })
      commit((db) => void Object.assign(db.settings, patch, patch.tempStoragePath !== undefined ? { tempStoragePath: patch.tempStoragePath.trim() } : {}))
      return { ...snapshot().settings }
    }, 0),

  /** Borra todo lo guardado y vuelve a los datos de ejemplo. */
  resetData: (): Promise<void> => write(() => reset()),
}
