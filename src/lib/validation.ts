/**
 * Reglas de validación compartidas: las usan los formularios (para mostrar el error
 * junto al campo) y la capa de datos (para no guardar nunca algo inválido).
 */
import type { FileCategory, FileSignature } from '@/types'
import { locale, t } from '@/i18n'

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
  if (!n) return t('Escribe un nombre.')
  if (n.length > 60) return t('Usa 60 caracteres como máximo.')
}

export function validateTempPath(path: string): string | undefined {
  const p = path.trim()
  if (!p) return t('Indica una carpeta.')
  if (!/^(\/|[A-Za-z]:[\\/])/.test(p)) return t('Debe ser una ruta completa, por ejemplo /Volumes/Rescate/tmp.')
  if (/[<>"|?*\0]/.test(p)) return t('La ruta contiene caracteres no permitidos.')
}

const HEX_TOKEN = /^([0-9A-F]{2}|\?\?)$/

/** Normaliza "ffd8 ff" → "FF D8 FF". Devuelve null si no es un patrón hexadecimal. */
export function normalizePattern(input: string): string | null {
  const compact = input.replace(/\s+/g, '').toUpperCase()
  if (!compact || compact.length % 2 !== 0) return null
  const tokens = compact.match(/.{2}/g)!
  return tokens.every((token) => HEX_TOKEN.test(token)) ? tokens.join(' ') : null
}

function validatePattern(input: string, label: string): string | undefined {
  const pattern = normalizePattern(input)
  if (!pattern) return t('{0}: usa pares hexadecimales (00–FF) o ?? como comodín, por ejemplo «FF D8 FF».', { 0: label })
  const tokens = pattern.split(' ')
  if (tokens.length > 32) return t('{0}: 32 bytes como máximo.', { 0: label })
  if (tokens.filter((token) => token !== '??').length < 2) return t('{0}: hacen falta al menos 2 bytes fijos; con menos coincidiría con casi todo.', { 0: label })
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

  if (!name) errors.name = t('Escribe un nombre.')
  else if (name.length > 40) errors.name = t('Usa 40 caracteres como máximo.')
  else if (existing.some((s) => s.id !== editingId && s.name.toLowerCase() === name.toLowerCase())) errors.name = t('Ya existe un tipo con ese nombre.')

  if (!ext) errors.extension = t('Indica la extensión.')
  else if (!/^[a-z0-9]{1,8}$/.test(ext)) errors.extension = t('Solo letras y números, 8 como máximo.')

  const header = validatePattern(input.header, t('Patrón de inicio'))
  if (header) errors.header = header
  else if (existing.some((s) => s.id !== editingId && s.header === normalizePattern(input.header))) errors.header = t('Otro tipo ya usa exactamente este inicio.')

  if (input.footer.trim()) {
    const footer = validatePattern(input.footer, t('Patrón final'))
    if (footer) errors.footer = footer
  }

  const mb = Number(input.maxSizeMb.replace(',', '.'))
  if (!input.maxSizeMb.trim()) errors.maxSizeMb = t('Indica un tamaño máximo.')
  else if (!Number.isFinite(mb) || mb <= 0) errors.maxSizeMb = t('Debe ser un número mayor que 0.')
  else if (mb > MAX_SIGNATURE_MB) errors.maxSizeMb = t('Como máximo {0} MB.', { 0: MAX_SIGNATURE_MB.toLocaleString(locale) })

  return errors
}
