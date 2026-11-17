/**
 * Idioma de la interfaz: se toma del sistema operativo al arrancar.
 *
 * El texto de origen es el español y hace de clave: `t('Escaneos guardados')`.
 * Cada idioma adicional es un diccionario español → traducción en ./locales.
 * Todos deben tener exactamente las claves del diccionario inglés, así que un
 * texto sin traducir en cualquier idioma es un error de compilación.
 *
 * Solo se carga el diccionario del idioma en uso (ver `loadDictionary`), y el
 * idioma no cambia mientras la app está abierta: `t` es una función normal que
 * puede usarse en cualquier sitio, también fuera de componentes.
 */
import { en } from './locales/en'

export type Key = keyof typeof en
export type Dictionary = Record<Key, string>

/** Idiomas disponibles. El español es el texto de origen y no necesita diccionario. */
const supported = ['es', 'en', 'de', 'fr', 'ar', 'pt', 'sv', 'hr', 'zh', 'ja', 'ru'] as const
export type Lang = (typeof supported)[number]

/** Idioma para quien no usa ninguno de los disponibles. */
const FALLBACK: Lang = 'en'
/** Idiomas que se escriben de derecha a izquierda. */
const RTL: readonly Lang[] = ['ar']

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
/**
 * Etiqueta regional completa (p. ej. «es-CL», «en-GB»), para fechas y números.
 * En árabe se fuerzan las cifras 0–9: mezcladas con unidades latinas («74 GB»),
 * las cifras árabes se reordenan en pantalla y el dato deja de entenderse.
 */
export const locale = detected.lang === 'ar' ? `${detected.locale}-u-nu-latn` : detected.locale
export const isRtl = RTL.includes(lang)

if (typeof document !== 'undefined') {
  document.documentElement.lang = lang
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
}

const loaders = import.meta.glob<{ default: Dictionary }>('./locales/*.ts')
let dictionary: Dictionary | null = lang === 'en' ? en : null

/**
 * Carga el diccionario del idioma detectado. Hay que esperarla antes de importar
 * el resto de la app, porque muchos módulos traducen sus textos al evaluarse.
 */
export async function loadDictionary(): Promise<void> {
  if (lang === 'es' || lang === 'en') return
  try {
    dictionary = (await loaders[`./locales/${lang}.ts`]()).default
  } catch {
    dictionary = en // sin el archivo del idioma, mejor inglés que una ventana en blanco
  }
}

type Params = Record<string, string | number>

/** Traduce un texto. Los huecos se escriben `{nombre}` y se rellenan con `params`. */
export function t(key: Key, params?: Params): string {
  const text: string = lang === 'es' || !dictionary ? key : dictionary[key]
  return params ? text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in params ? String(params[name]) : hole)) : text
}

const plural = new Intl.PluralRules(lang)

/** Elige singular o plural según `n` y traduce. Ambos textos pueden usar `{n}`. */
export function tn(n: number, one: Key, other: Key, params?: Params): string {
  return t(plural.select(n) === 'one' ? one : other, { n: n.toLocaleString(locale, { useGrouping: 'always' } as Intl.NumberFormatOptions), ...params })
}
