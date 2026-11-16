/**
 * Reglas de validación compartidas: las usan los formularios (para mostrar el error
 * junto al campo) y la capa de datos (para no guardar nunca algo inválido).
 */
import type { FileCategory, FileSignature } from '@/types'

export type Errors<T> = Partial<Record<keyof T, string>>
export const hasErrors = (e: object) => Object.keys(e).length > 0

export class ValidationError extends Error {}

/** Lanza si hay errores; el mensaje es el primero, para el aviso. */
export function assertValid(errors: Record<string, string | undefined>): void {
  const first = Object.values(errors).find(Boolean)
  if (first) throw new ValidationError(first)
}

export function validateScanName(name: string): string | undefined {
  const n = name.trim()
  if (!n) return 'Escribe un nombre.'
  if (n.length > 60) return 'Usa 60 caracteres como máximo.'
}

export function validateTempPath(path: string): string | undefined {
  const p = path.trim()
  if (!p) return 'Indica una carpeta.'
  if (!/^(\/|[A-Za-z]:[\\/])/.test(p)) return 'Debe ser una ruta completa, por ejemplo /Volumes/Rescate/tmp.'
  if (/[<>"|?*\0]/.test(p)) return 'La ruta contiene caracteres no permitidos.'
}

const HEX_TOKEN = /^([0-9A-F]{2}|\?\?)$/

/** Normaliza "ffd8 ff" → "FF D8 FF". Devuelve null si no es un patrón hexadecimal. */
export function normalizePattern(input: string): string | null {
  const compact = input.replace(/\s+/g, '').toUpperCase()
  if (!compact || compact.length % 2 !== 0) return null
  const tokens = compact.match(/.{2}/g)!
  return tokens.every((t) => HEX_TOKEN.test(t)) ? tokens.join(' ') : null
}

function validatePattern(input: string, label: string): string | undefined {
  const pattern = normalizePattern(input)
  if (!pattern) return `${label}: usa pares hexadecimales (00–FF) o ?? como comodín, por ejemplo «FF D8 FF».`
  const tokens = pattern.split(' ')
  if (tokens.length > 32) return `${label}: 32 bytes como máximo.`
  if (tokens.filter((t) => t !== '??').length < 2) return `${label}: hacen falta al menos 2 bytes fijos; con menos coincidiría con casi todo.`
}

export interface SignatureInput {
  name: string
  extension: string
  category: FileCategory
  header: string
  footer: string
  /** En megabytes, tal como se escribe en el formulario. */
  maxSizeMb: string
}

export const MAX_SIGNATURE_MB = 64_000

export function validateSignature(input: SignatureInput, existing: FileSignature[], editingId?: string): Errors<SignatureInput> {
  const errors: Errors<SignatureInput> = {}
  const name = input.name.trim()
  const ext = input.extension.trim().replace(/^\./, '').toLowerCase()

  if (!name) errors.name = 'Escribe un nombre.'
  else if (name.length > 40) errors.name = 'Usa 40 caracteres como máximo.'
  else if (existing.some((s) => s.id !== editingId && s.name.toLowerCase() === name.toLowerCase())) errors.name = 'Ya existe un tipo con ese nombre.'

  if (!ext) errors.extension = 'Indica la extensión.'
  else if (!/^[a-z0-9]{1,8}$/.test(ext)) errors.extension = 'Solo letras y números, 8 como máximo.'

  const header = validatePattern(input.header, 'Inicio')
  if (header) errors.header = header
  else if (existing.some((s) => s.id !== editingId && s.header === normalizePattern(input.header))) errors.header = 'Otro tipo ya usa exactamente este inicio.'

  if (input.footer.trim()) {
    const footer = validatePattern(input.footer, 'Final')
    if (footer) errors.footer = footer
  }

  const mb = Number(input.maxSizeMb.replace(',', '.'))
  if (!input.maxSizeMb.trim()) errors.maxSizeMb = 'Indica un tamaño máximo.'
  else if (!Number.isFinite(mb) || mb <= 0) errors.maxSizeMb = 'Debe ser un número mayor que 0.'
  else if (mb > MAX_SIGNATURE_MB) errors.maxSizeMb = `Como máximo ${MAX_SIGNATURE_MB.toLocaleString('es')} MB.`

  return errors
}
