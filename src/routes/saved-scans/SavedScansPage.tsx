import { ArrowRight, History, Pencil, Plus, Search, SearchX, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { Page } from '@/components/ui/Page'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount, formatDate, formatPercent } from '@/lib/format'
import { scanKindLabel, scanStatusLabel, scanStatusTone } from '@/lib/labels'
import { scanHref } from '@/lib/routes'
import { scanTitle } from '@/lib/scanName'
import { validateScanName } from '@/lib/validation'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { Scan, ScanKind, ScanStatus } from '@/types'
import { locale, t } from '@/i18n'

type SortKey = 'recent' | 'oldest' | 'name' | 'files' | 'size'
const sorters: Record<SortKey, { label: string; compare: (a: Scan, b: Scan, title: (s: Scan) => string) => number }> = {
  recent: { label: t('Más recientes'), compare: (a, b) => b.startedAt.localeCompare(a.startedAt) },
  oldest: { label: t('Más antiguos'), compare: (a, b) => a.startedAt.localeCompare(b.startedAt) },
  name: { label: t('Nombre (A–Z)'), compare: (a, b, title) => title(a).localeCompare(title(b), locale) },
  files: { label: t('Más archivos'), compare: (a, b) => b.filesFound - a.filesFound },
  size: { label: t('Mayor tamaño'), compare: (a, b) => b.bytesFound - a.bytesFound },
}

function RenameDialog({ scan, current, onClose }: { scan: Scan; current: string; onClose: () => void }) {
  const updateScan = useApp((s) => s.updateScan)
  const [name, setName] = useState(current)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const error = validateScanName(name)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (error) return
    setSaving(true)
    if (await notify(updateScan(scan.id, { name }), t('Nombre guardado'))) onClose()
    else setSaving(false)
  }

  return (
    <Modal title={t('Renombrar escaneo')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <Field
          label={t('Nombre')}
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          error={touched ? error : undefined}
          hint={<span className="num">{name.trim().length}/60</span>}
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>{t('Cancelar')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{t('Guardar')}</button>
        </div>
      </form>
    </Modal>
  )
}

export function SavedScansPage() {
  const { scans, devices, loaded, removeScan } = useApp()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ScanStatus | ''>('')
  const [kind, setKind] = useState<ScanKind | ''>('')
  const [sort, setSort] = useState<SortKey>('recent')
  const [renaming, setRenaming] = useState<Scan | null>(null)
  const [deleting, setDeleting] = useState<Scan | null>(null)

  const rows = useMemo(() => {
    const title = (s: Scan) => scanTitle(s, devices)
    const q = query.trim().toLowerCase()
    return scans
      .filter((s) => (!status || s.status === status) && (!kind || s.kind === kind))
      .filter((s) => !q || `${title(s)} ${devices.find((d) => d.id === s.deviceId)?.name ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => sorters[sort].compare(a, b, title))
  }, [scans, devices, query, status, kind, sort])

  const filtering = !!query.trim() || !!status || !!kind
  const usedStatuses = [...new Set(scans.map((s) => s.status))]

  return (
    <Page
      title={t('Escaneos guardados')}
      description={t('Reabre los resultados sin volver a escanear, o continúa uno que quedó en pausa.')}
      actions={<Link to="/source" className="btn btn-primary"><Plus size={15} /> {t('Nuevo escaneo')}</Link>}
      width="max-w-4xl"
    >
      {loaded && scans.length > 0 && (
        <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-subtle" />
            <input className="input ps-9" placeholder={t('Buscar por nombre o disco')} aria-label={t('Buscar escaneos')} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className="input sm:w-auto" aria-label={t('Filtrar por estado')} value={status} onChange={(e) => setStatus(e.target.value as ScanStatus | '')}>
            <option value="">{t('Todos los estados')}</option>
            {usedStatuses.map((s) => <option key={s} value={s}>{scanStatusLabel[s]}</option>)}
          </select>
          <select className="input sm:w-auto" aria-label={t('Filtrar por tipo')} value={kind} onChange={(e) => setKind(e.target.value as ScanKind | '')}>
            <option value="">{t('Todos los tipos')}</option>
            {(Object.keys(scanKindLabel) as ScanKind[]).map((k) => <option key={k} value={k}>{scanKindLabel[k]}</option>)}
          </select>
          <select className="input sm:w-auto" aria-label={t('Ordenar')} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {(Object.keys(sorters) as SortKey[]).map((k) => <option key={k} value={k}>{sorters[k].label}</option>)}
          </select>
        </div>
      )}

      <div className="card overflow-hidden">
        {!loaded ? (
          <SkeletonRows rows={5} />
        ) : scans.length === 0 ? (
          <EmptyState icon={History} title={t('Aún no hay escaneos guardados')} action={<Link to="/source" className="btn btn-primary">{t('Empezar un escaneo')}</Link>}>
            {t('Cada escaneo que hagas se guarda aquí para que puedas volver a sus resultados cuando quieras.')}
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={t('Ningún escaneo coincide')}
            action={<button type="button" className="btn btn-secondary" onClick={() => { setQuery(''); setStatus(''); setKind('') }}>{t('Quitar filtros')}</button>}
          >
            {t('Prueba con otro nombre o cambia los filtros de estado y tipo.')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((s) => {
              const active = s.status === 'running' || s.status === 'paused'
              const title = scanTitle(s, devices)
              const disk = devices.find((d) => d.id === s.deviceId)?.name
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">{title}</span>
                      <Badge tone={scanStatusTone[s.status]}>{scanStatusLabel[s.status]}</Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-subtle">
                      {s.name && disk ? `${disk} · ` : ''}{scanKindLabel[s.kind]} · {formatDate(s.startedAt)}
                    </div>
                    {active && (
                      <div className="mt-2 flex max-w-xs items-center gap-2.5">
                        <ProgressBar value={s.progress} tone={s.status === 'paused' ? 'warning' : 'accent'} label={t('Progreso del escaneo {0}', { 0: title })} />
                        <span className="num shrink-0 text-xs text-subtle">{formatPercent(s.progress)}</span>
                      </div>
                    )}
                  </div>
                  <div className="num text-end text-sm">
                    <div>{formatCount(s.filesFound)} {t('archivos')}</div>
                    <div className="text-xs text-muted">{formatBytes(s.bytesFound)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link to={scanHref(s)} className="btn btn-secondary me-0.5">
                      {active ? t('Ver progreso') : t('Abrir')} <ArrowRight size={14} className="rtl:rotate-180" />
                    </Link>
                    <button type="button" className="btn btn-ghost btn-icon" aria-label={t('Renombrar {0}', { 0: title })} onClick={() => setRenaming(s)}>
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon hover:text-danger" aria-label={t('Eliminar {0}', { 0: title })} onClick={() => setDeleting(s)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {loaded && filtering && rows.length > 0 && (
        <p className="mt-2 text-xs text-subtle">{t('Mostrando')} {formatCount(rows.length)} {t('de')} {formatCount(scans.length)} {t('escaneos.')}</p>
      )}

      {renaming && <RenameDialog scan={renaming} current={scanTitle(renaming, devices)} onClose={() => setRenaming(null)} />}
      {deleting && (
        <ConfirmDialog
          title={t('¿Eliminar este escaneo?')}
          confirmLabel={t('Eliminar')}
          onClose={() => setDeleting(null)}
          onConfirm={() => notify(removeScan(deleting.id), t('Escaneo eliminado. El disco original no se ha tocado.'))}
        >
          {t('Se borrarán los resultados guardados de «')}{scanTitle(deleting, devices)}{t('» y los archivos que tuvieras marcados. Los datos del disco no cambian, pero tendrías que volver a escanearlo.')}
        </ConfirmDialog>
      )}
    </Page>
  )
}
