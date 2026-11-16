import { Activity, ArrowRight, Copy, HardDrive, History } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DriveRow } from '@/components/DriveRow'
import { Badge, type Tone } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { scanKindLabel, scanStatusLabel } from '@/lib/labels'
import { useApp } from '@/stores/app'
import type { ScanStatus } from '@/types'

const actions = [
  { to: '/source', icon: HardDrive, title: 'Recuperar archivos', text: 'Escanea un disco, una tarjeta o una imagen y recupera lo que encuentres.' },
  { to: '/scans', icon: History, title: 'Ver escaneos guardados', text: 'Reabre resultados anteriores sin volver a escanear.' },
  { to: '/health', icon: Activity, title: 'Salud del disco', text: 'Comprueba si un disco está fallando antes de confiarle tus datos.' },
  { to: '/clone', icon: Copy, title: 'Clonar disco', text: 'Copia un disco que está fallando a una imagen antes de trabajar con él.' },
]

const statusTone: Record<ScanStatus, Tone> = {
  queued: 'neutral', running: 'accent', paused: 'warning',
  completed: 'success', cancelled: 'neutral', failed: 'danger',
}

export function HomePage() {
  const { devices, scans, loaded } = useApp()
  const roots = devices.filter((d) => d.parentId === null)
  const deviceName = (id: string) => devices.find((d) => d.id === id)?.name ?? id

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <h1 className="text-2xl">¿Qué necesitas recuperar?</h1>
      <p className="mt-1 text-muted">La app nunca escribe en el disco de origen: todo se lee en modo de solo lectura.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {actions.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="card group p-4 transition-colors hover:border-border-strong hover:bg-surface-raised">
            <div className="mb-3 grid size-9 place-items-center rounded-md bg-accent-soft text-accent">
              <Icon size={17} />
            </div>
            <div className="flex items-center gap-1.5 font-semibold">
              {title}
              <ArrowRight size={14} className="text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
            </div>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </Link>
        ))}
      </div>

      <section className="mt-9">
        <h2 className="eyebrow mb-2.5">Discos detectados</h2>
        {loaded ? (
          <ul className="card divide-y divide-border">
            {roots.map((d) => (
              <DriveRow key={d.id} device={d} volumes={devices.filter((v) => v.parentId === d.id)} />
            ))}
          </ul>
        ) : (
          <div className="card px-4 py-6 text-muted">Buscando discos…</div>
        )}
      </section>

      <section className="mt-9">
        <h2 className="eyebrow mb-2.5">Escaneos recientes</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-subtle">
                <th className="px-4 py-2 font-medium">Origen</th>
                <th className="px-4 py-2 font-medium">Tipo</th>
                <th className="px-4 py-2 font-medium">Estado</th>
                <th className="px-4 py-2 text-right font-medium">Archivos</th>
                <th className="px-4 py-2 text-right font-medium">Tamaño</th>
                <th className="px-4 py-2 text-right font-medium">Iniciado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {scans.map((s) => (
                <tr key={s.id} className="hover:bg-surface-hover">
                  <td className="px-4 py-2.5 font-medium">{deviceName(s.deviceId)}</td>
                  <td className="px-4 py-2.5 text-muted">{scanKindLabel[s.kind]}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Badge tone={statusTone[s.status]}>{scanStatusLabel[s.status]}</Badge>
                      {(s.status === 'running' || s.status === 'paused') && (
                        <>
                          <div className="w-16">
                            <ProgressBar value={s.progress} tone={s.status === 'paused' ? 'warning' : 'accent'} label={`Progreso del escaneo de ${deviceName(s.deviceId)}`} />
                          </div>
                          <span className="num text-xs text-subtle">{formatPercent(s.progress)}</span>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="num px-4 py-2.5 text-right">{formatCount(s.filesFound)}</td>
                  <td className="num px-4 py-2.5 text-right text-muted">{formatBytes(s.bytesFound)}</td>
                  <td className="px-4 py-2.5 text-right text-muted">{formatDate(s.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
