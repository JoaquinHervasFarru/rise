import type { Scan } from '@/types'

/** Un escaneo en marcha lleva a su progreso; uno terminado, a sus resultados. */
export const scanHref = (s: Scan) =>
  `/scans/${s.id}/${s.status === 'running' || s.status === 'paused' ? 'progress' : 'results'}`
