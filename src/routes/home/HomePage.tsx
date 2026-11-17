import { Activity, ArrowRight, Copy, HardDrive, History, Unplug } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { DriveRow } from '@/components/DriveRow'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { scanKindLabel, scanStatusLabel, scanStatusTone } from '@/lib/labels'
import { scanHref } from '@/lib/routes'
import { scanTitle } from '@/lib/scanName'
import { useApp } from '@/stores/app'
import { t } from '@/i18n'

const actions = [
  { to: '/source', icon: HardDrive, title: t('Recuperar archivos'), text: t('Escanea un disco, una tarjeta o una imagen y recupera lo que encuentres.') },
  { to: '/scans', icon: History, title: t('Ver escaneos guardados'), text: t('Reabre resultados anteriores sin volver a escanear.') },
  { to: '/health', icon: Activity, title: t('Salud del disco'), text: t('Comprueba si un disco está fallando antes de confiarle tus datos.') },
  { to: '/clone', icon: Copy, title: t('Clonar disco'), text: t('Copia un disco que está fallando a una imagen o a otro disco antes de trabajar con él.') },
]

export function HomePage() {
  const navigate = useNavigate()
  const { devices, scans, loaded } = useApp()
  const roots = devices.filter((d) => d.parentId === null)

  return (
    <Page title={t('¿Qué necesitas recuperar?')} description={t('La app nunca escribe en el disco de origen: todo se lee en modo de solo lectura.')}>
      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="card pressable group flex gap-3.5 p-4 hover:border-border-strong hover:bg-surface-raised">
            <div className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
              <Icon size={17} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-semibold">
                {title}
                <ArrowRight size={14} className="text-subtle transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 group-hover:text-accent" />
              </div>
              <p className="mt-0.5 text-sm text-muted">{text}</p>
            </div>
          </Link>
        ))}
      </div>

      <section className="mt-9">
        <h2 className="eyebrow mb-2.5">{t('Discos detectados')}</h2>
        <div className="card overflow-hidden">
          {!loaded ? (
            <SkeletonRows rows={4} />
          ) : roots.length === 0 ? (
            <EmptyState icon={Unplug} title={t('No se detecta ningún disco')}>
              {t('Conecta el disco o la tarjeta y espera unos segundos. Si no aparece, prueba con otro cable o puerto.')}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-border">
              {roots.map((d) => (
                <DriveRow key={d.id} device={d} volumes={devices.filter((v) => v.parentId === d.id)} />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-9">
        <h2 className="eyebrow mb-2.5">{t('Escaneos recientes')}</h2>
        <div className="card overflow-hidden">
          {!loaded ? (
            <SkeletonRows rows={4} />
          ) : scans.length === 0 ? (
            <EmptyState icon={History} title={t('Aún no has hecho ningún escaneo')} action={<Link to="/source" className="btn btn-primary">{t('Empezar un escaneo')}</Link>}>
              {t('Cuando escanees un disco, sus resultados quedarán guardados aquí.')}
            </EmptyState>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-start text-xs text-subtle">
                  <th className="px-4 py-2 font-medium">{t('Origen')}</th>
                  <th className="hidden px-4 py-2 font-medium md:table-cell">{t('Tipo')}</th>
                  <th className="px-4 py-2 font-medium">{t('Estado')}</th>
                  <th className="px-4 py-2 text-end font-medium">{t('Archivos')}</th>
                  <th className="hidden px-4 py-2 text-end font-medium lg:table-cell">{t('Tamaño')}</th>
                  <th className="hidden px-4 py-2 text-end font-medium lg:table-cell">{t('Iniciado')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {scans.map((s) => (
                  <tr
                    key={s.id}
                    tabIndex={0}
                    className="cursor-pointer transition-colors hover:bg-surface-hover active:bg-surface-raised"
                    onClick={() => navigate(scanHref(s))}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(scanHref(s))}
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{scanTitle(s, devices)}</div>
                      <div className="text-xs text-subtle md:hidden">{scanKindLabel[s.kind]}</div>
                    </td>
                    <td className="hidden px-4 py-2.5 text-muted md:table-cell">{scanKindLabel[s.kind]}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Badge tone={scanStatusTone[s.status]}>{scanStatusLabel[s.status]}</Badge>
                        {(s.status === 'running' || s.status === 'paused') && (
                          <>
                            <div className="hidden w-16 sm:block">
                              <ProgressBar value={s.progress} tone={s.status === 'paused' ? 'warning' : 'accent'} label={t('Progreso del escaneo de {0}', { 0: scanTitle(s, devices) })} />
                            </div>
                            <span className="num text-xs text-subtle">{formatPercent(s.progress)}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="num px-4 py-2.5 text-end">{formatCount(s.filesFound)}</td>
                    <td className="num hidden px-4 py-2.5 text-end text-muted lg:table-cell">{formatBytes(s.bytesFound)}</td>
                    <td className="hidden px-4 py-2.5 text-end text-muted lg:table-cell">{formatDate(s.startedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </Page>
  )
}
