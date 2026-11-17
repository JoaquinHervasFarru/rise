/**
 * Idioma de la interfaz: se toma del sistema operativo al arrancar.
 *
 * El texto de origen es el español y hace de clave: `t('Escaneos guardados')`.
 * Cada idioma adicional es un diccionario español → traducción (ver ./en.ts).
 * Como las claves están tipadas a partir del diccionario inglés, usar un texto
 * sin traducir es un error de compilación.
 *
 * El idioma no cambia mientras la app está abierta, así que `t` es una función
 * normal y puede usarse en cualquier sitio, también fuera de componentes.
 */
import { en } from './en'

export type Key = keyof typeof en
export type Lang = 'es' | 'en'

const dictionaries: Record<Exclude<Lang, 'es'>, Record<Key, string>> = { en }
const supported: Lang[] = ['es', 'en']
/** Idioma para quien no usa ninguno de los disponibles. */
const FALLBACK: Lang = 'en'

function detect(): { lang: Lang; locale: string } {
  // En la app de escritorio, el navegador integrado refleja el idioma del sistema.
  const preferred = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0] as Lang
    if (supported.includes(base)) return { lang: base, locale: tag }
  }
  return { lang: FALLBACK, locale: FALLBACK }
}

const detected = detect()

/** Idioma de los textos. */
export const lang = detected.lang
/** Etiqueta regional completa (p. ej. «es-CL», «en-GB»), para fechas y números. */
export const locale = detected.locale

if (typeof document !== 'undefined') document.documentElement.lang = lang

type Params = Record<string, string | number>

/** Traduce un texto. Los huecos se escriben `{nombre}` y se rellenan con `params`. */
export function t(key: Key, params?: Params): string {
  const text: string = lang === 'es' ? key : dictionaries[lang][key]
  return params ? text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in params ? String(params[name]) : hole)) : text
}

const plural = new Intl.PluralRules(lang)

/** Elige singular o plural según `n` y traduce. Ambos textos pueden usar `{n}`. */
export function tn(n: number, one: Key, other: Key, params?: Params): string {
  return t(plural.select(n) === 'one' ? one : other, { n: n.toLocaleString(locale, { useGrouping: 'always' } as Intl.NumberFormatOptions), ...params })
}
