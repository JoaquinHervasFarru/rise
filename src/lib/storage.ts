/**
 * Base de datos local de la interfaz, guardada en localStorage.
 *
 * Contiene lo que la persona crea o cambia: escaneos, clonados, tipos de archivo,
 * ajustes y archivos marcados. La primera vez se siembra con los datos de ejemplo.
 * Lo que describe el hardware (discos, archivos encontrados, salud, registro) no
 * vive aquí: lo aportará el motor.
 *
 * Cuando el motor esté conectado, este módulo se sustituye por comandos sobre SQLite
 * sin tocar las vistas, que solo conocen `api` (lib/ipc.ts).
 */
import * as mock from '@/mocks'
import type { CloneJob, Device, FileSignature, Scan, Settings } from '@/types'
import { t } from '@/i18n'

const KEY = 'rise.db.v1'

export interface Db {
  scans: Scan[]
  cloneJobs: CloneJob[]
  signatures: FileSignature[]
  settings: Settings
  /** Ids de archivos marcados para recuperar, por escaneo. */
  marked: Record<string, number[]>
  /** Imágenes de disco que la persona ha añadido como origen. */
  images: Device[]
}

export class StorageError extends Error {}

function seed(): Db {
  return structuredClone({
    scans: mock.scans,
    cloneJobs: mock.cloneJobs,
    signatures: mock.fileSignatures,
    settings: mock.settings,
    marked: { [mock.RESULTS_SCAN_ID]: mock.foundFiles.filter((f) => f.marked).map((f) => f.id) },
    images: [],
  })
}

function read(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...seed(), ...(JSON.parse(raw) as Partial<Db>) }
  } catch {
    // Sin almacenamiento o con datos corruptos: se arranca con los de ejemplo.
  }
  return seed()
}

let db = read()

/** Instantánea de solo lectura. No la modifiques: usa `commit`. */
export const snapshot = (): Readonly<Db> => db

/**
 * Aplica un cambio y lo guarda. Si no se puede guardar, lanza StorageError y el
 * estado en memoria queda como estaba: nunca se muestra un cambio que no persistió.
 */
export function commit(mutate: (draft: Db) => void): void {
  const draft = structuredClone(db)
  mutate(draft)
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    throw new StorageError(t('No se pudo guardar el cambio: el almacenamiento local está lleno o bloqueado.'))
  }
  db = draft
}

/** Vuelve a los datos de ejemplo. */
export function reset(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    throw new StorageError(t('No se pudo restablecer: el almacenamiento local está bloqueado.'))
  }
  db = seed()
}
