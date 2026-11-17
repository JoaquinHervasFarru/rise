/**
 * Informes simulados de salud del disco: prueba de superficie (velocidad de lectura
 * por tramos) y atributos S.M.A.R.T. Deterministas, igual que el resto de mocks.
 */
import type { Device, HealthCheck, SegmentStatus, SmartReport, SurfaceSegment } from '@/types'
import { devices } from './data'
import { t } from '@/i18n'

const MB = 1000 ** 2
const SEGMENTS = 240

function prng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Profile {
  seed: number
  /** Velocidad al principio y al final del disco, en MB/s. */
  outer: number
  inner: number
  jitter: number
  /** Zonas dañadas: posición central (0..1), anchura en tramos y gravedad. */
  defects: { at: number; width: number; unreadable: number }[]
}

function surface(device: Device, p: Profile): SurfaceSegment[] {
  const rand = prng(p.seed)
  const size = device.sizeBytes / SEGMENTS
  return Array.from({ length: SEGMENTS }, (_, index) => {
    const pos = index / (SEGMENTS - 1)
    let speed = p.outer + (p.inner - p.outer) * pos + (rand() - 0.5) * p.jitter
    let status: SegmentStatus = 'ok'
    let readErrors = 0
    for (const d of p.defects) {
      const dist = Math.abs(index - Math.round(d.at * SEGMENTS))
      if (dist > d.width) continue
      if (dist < d.unreadable) {
        status = 'unreadable'
        speed = 0
        readErrors = 6 + Math.floor(rand() * 40)
      } else {
        status = 'slow'
        speed = 3 + rand() * 14 + dist * 2
        readErrors = rand() > 0.6 ? 1 + Math.floor(rand() * 3) : 0
      }
    }
    return {
      index,
      startByte: Math.round(index * size),
      endByte: Math.round((index + 1) * size),
      bytesPerSecond: Math.round(speed * MB),
      status,
      readErrors,
    }
  })
}

function report(
  id: string, deviceId: string, profile: Profile, smart: SmartReport | null,
  verdict: HealthCheck['verdict'], summary: string, startedAt: string, finishedAt: string,
): HealthCheck {
  const device = devices.find((d) => d.id === deviceId)!
  const segments = surface(device, profile)
  const readable = segments.filter((s) => s.status !== 'unreadable')
  return {
    id, deviceId, status: 'completed', verdict, summary, startedAt, finishedAt, smart, segments,
    avgBytesPerSecond: Math.round(readable.reduce((sum, s) => sum + s.bytesPerSecond, 0) / readable.length),
    minBytesPerSecond: Math.min(...readable.map((s) => s.bytesPerSecond)),
    slowSegments: segments.filter((s) => s.status === 'slow').length,
    unreadableSegments: segments.filter((s) => s.status === 'unreadable').length,
    readErrors: segments.reduce((sum, s) => sum + s.readErrors, 0),
  }
}

export const healthChecks: HealthCheck[] = [
  report(
    'health-hdd',
    'dev-hdd',
    {
      seed: 4104, outer: 138, inner: 66, jitter: 9,
      defects: [
        { at: 0.157, width: 3, unreadable: 1 },
        { at: 0.231, width: 4, unreadable: 2 },
        { at: 0.64, width: 1, unreadable: 0 },
      ],
    },
    {
      passed: true,
      temperatureC: 41,
      powerOnHours: 21_946,
      powerCycles: 3_812,
      attributes: [
        { id: 5, name: t('Sectores reasignados'), value: '184', status: 'failing', hint: t('El disco ya ha sustituido sectores dañados por los de reserva.') },
        { id: 197, name: t('Sectores pendientes'), value: '62', status: 'failing', hint: t('Sectores inestables que el disco aún no ha logrado leer.') },
        { id: 198, name: t('Sectores irrecuperables'), value: '17', status: 'warning', hint: t('Sectores que fallaron también en la comprobación en reposo.') },
        { id: 199, name: t('Errores de transferencia (CRC)'), value: '0', status: 'good', hint: t('Descarta un problema de cable o conexión.') },
        { id: 10, name: t('Reintentos de arranque del motor'), value: '0', status: 'good', hint: t('El motor arranca a la primera.') },
        { id: 194, name: t('Temperatura'), value: '41 °C', status: 'good', hint: t('Dentro del rango normal de trabajo.') },
      ],
    },
    'failing',
    t('El disco tiene zonas ilegibles y sigue perdiendo sectores. Clónalo antes de hacer cualquier otra cosa.'),
    '2026-11-16T07:02:10Z',
    '2026-11-16T08:49:31Z',
  ),
  report(
    'health-ssd',
    'dev-ssd',
    { seed: 771, outer: 2650, inner: 2580, jitter: 160, defects: [] },
    {
      passed: true,
      temperatureC: 36,
      powerOnHours: 6_204,
      powerCycles: 1_190,
      attributes: [
        { id: 1, name: t('Desgaste acumulado'), value: '4 %', status: 'good', hint: t('Porcentaje de la vida útil estimada ya consumido.') },
        { id: 2, name: t('Bloques de reserva disponibles'), value: '100 %', status: 'good', hint: t('Reserva intacta para sustituir bloques dañados.') },
        { id: 3, name: t('Errores de integridad de datos'), value: '0', status: 'good', hint: t('Sin datos corruptos detectados por el controlador.') },
        { id: 4, name: t('Apagados inesperados'), value: '23', status: 'good', hint: t('Cortes de alimentación sin apagado limpio.') },
        { id: 5, name: t('Temperatura'), value: '36 °C', status: 'good', hint: t('Dentro del rango normal de trabajo.') },
      ],
    },
    'good',
    t('Sin errores de lectura y velocidad uniforme en toda la superficie.'),
    '2026-11-10T19:20:00Z',
    '2026-11-10T19:27:44Z',
  ),
  report(
    'health-sd',
    'dev-sd',
    { seed: 90, outer: 88, inner: 84, jitter: 10, defects: [{ at: 0.82, width: 1, unreadable: 0 }] },
    null,
    'warning',
    t('Tres tramos leen mucho más lento de lo normal. La tarjeta funciona, pero conviene sustituirla.'),
    '2026-11-15T17:40:02Z',
    '2026-11-15T17:53:18Z',
  ),
]
