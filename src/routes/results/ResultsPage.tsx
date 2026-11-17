import clsx from 'clsx'
import { ChevronRight, Download, FolderSearch, Home, Search, SearchX, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { checkState } from '@/components/results/checkState'
import { FileList, type Sort, type SortKey } from '@/components/results/FileList'
import { FolderTree } from '@/components/results/FolderTree'
import { PreviewPane } from '@/components/results/PreviewPane'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { formatBytes, formatCount } from '@/lib/format'
import { api } from '@/lib/ipc'
import { categoryLabel, scanKindLabel } from '@/lib/labels'
import { scanTitle } from '@/lib/scanName'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { notify, toast } from '@/stores/toast'
import type { FileCategory, FoundFile } from '@/types'
import { isRtl, locale, t, tn } from '@/i18n'

const categories: FileCategory[] = ['image', 'video', 'audio', 'document', 'archive', 'other']

export function ResultsPage() {
  const { scanId = '' } = useParams()
  const navigate = useNavigate()
  const { scans, devices, loaded } = useApp()
  const scan = scans.find((s) => s.id === scanId)

  const [folderId, setFolderId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('') // `query` con retardo, para no buscar en cada tecla
  const [category, setCategory] = useState<FileCategory | null>(null)
  const [active, setActive] = useState<FoundFile | null>(null)
  const [version, setVersion] = useState(0) // sube con cada marcado, para refrescar el resumen
  const [edits, setEdits] = useState<Record<number, Partial<FoundFile>>>({})
  const [reload, setReload] = useState(0)
  const [sort, setSort] = useState<Sort>({ key: 'name', dir: 'asc' })

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])

  const listKey = `${scanId}|${reload}|${search ? `q:${search}` : `dir:${folderId}`}`
  const list = useAsync(listKey, () => (search ? api.searchFiles(scanId, search) : api.listChildren(scanId, folderId)))
  const crumbs = useAsync(`crumbs:${folderId}`, () => api.getAncestors(folderId))
  const summary = useAsync(`summary:${scanId}:${version}`, () => api.getMarkedSummary(scanId))
  const [lastSummary, setLastSummary] = useState({ count: 0, bytes: 0 })
  if (summary.data && summary.data !== lastSummary) setLastSummary(summary.data)

  // Las ediciones locales (marcados) se aplican encima de lo que devolvió la carga.
  const rows = useMemo(() => {
    const base = (list.data ?? []).map((f) => ({ ...f, ...edits[f.id] }))
    const filtered = category ? base.filter((f) => f.isDir || f.category === category) : base
    const sign = sort.dir === 'asc' ? 1 : -1
    const by: Record<SortKey, (a: FoundFile, b: FoundFile) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, locale, { numeric: true }),
      size: (a, b) => a.sizeBytes - b.sizeBytes,
      date: (a, b) => (a.modifiedAt ?? '').localeCompare(b.modifiedAt ?? ''),
    }
    // Las carpetas van siempre primero; dentro de cada grupo manda la columna elegida.
    return [...filtered].sort((a, b) => Number(b.isDir) - Number(a.isDir) || sign * by[sort.key](a, b))
  }, [list.data, edits, category, sort])

  const openIds = useMemo(() => new Set((crumbs.data ?? []).map((c) => c.id)), [crumbs.data])
  const activeFile = active ? { ...active, ...edits[active.id] } : null

  // Estable entre renders: así el árbol (memoizado) no se repinta al teclear o marcar.
  const goTo = useCallback((id: number | null) => {
    setFolderId(id)
    setQuery('')
    setSearch('')
    setActive(null)
    setEdits({})
  }, [setFolderId, setQuery, setSearch, setActive, setEdits])

  const editFor = (file: FoundFile, marked: boolean): Partial<FoundFile> =>
    file.isDir ? { markedCount: marked ? file.childCount : 0 } : { marked }

  /** Marca uno o varios elementos con un único guardado. */
  function mark(files: FoundFile[], marked: boolean) {
    if (files.length === 0) return
    const before = edits
    // Se pinta al instante; si no se puede guardar, se deshace y se avisa.
    setEdits((e) => ({ ...e, ...Object.fromEntries(files.map((f) => [f.id, editFor(f, marked)])) }))
    void notify(api.setMarked(scanId, files.map((f) => f.id), marked)).then((ok) => {
      if (ok) setVersion((v) => v + 1)
      else setEdits(before)
    })
  }
  const toggle = (file: FoundFile, marked: boolean) => mark([file], marked)

  function sortBy(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }))
  }

  function clearAll() {
    void notify(api.clearMarked(scanId)).then((ok) => {
      if (!ok) return
      setEdits({})
      setActive(null)
      setReload((r) => r + 1)
      setVersion((v) => v + 1)
      toast(t('Se desmarcaron todos los archivos'), 'info')
    })
  }

  const toggleAll = (marked: boolean) => mark(rows.filter((f) => (checkState(f) === 'on') !== marked), marked)

  if (loaded && !scan) {
    return (
      <EmptyState icon={SearchX} title={t('Este escaneo ya no existe')} action={<Link to="/scans" className="btn btn-secondary">{t('Ver escaneos guardados')}</Link>}>
        {t('Puede que se haya eliminado. Los archivos del disco original no se han tocado.')}
      </EmptyState>
    )
  }

  const isEmptyScan = !list.loading && !search && folderId === null && rows.length === 0 && !category

  return (
    <div className="flex h-full flex-col">
      {/* Cabecera: origen, búsqueda y filtros */}
      <div className="shrink-0 border-b border-border px-4 pt-4 pb-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg">{scan ? scanTitle(scan, devices) : t('Resultados')}</h1>
            <p className="text-xs text-muted">
              {scan ? `${scanKindLabel[scan.kind]} · ${tn(scan.filesFound, '{n} archivo', '{n} archivos')} · ${formatBytes(scan.bytesFound)}` : t('Cargando…')}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={15} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-subtle" />
            <input
              className="input px-9"
              placeholder={t('Buscar por nombre en todo el escaneo')}
              aria-label={t('Buscar archivos')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" aria-label={t('Borrar búsqueda')} className="absolute top-1/2 end-2 grid size-6 -translate-y-1/2 place-items-center rounded text-subtle hover:text-text" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label={t('Filtrar por tipo')}>
          {[null, ...categories].map((c) => (
            <button
              key={c ?? 'all'}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={clsx(
                'pressable h-7 shrink-0 rounded-full border px-3 text-xs font-medium',
                category === c ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted hover:border-border-strong hover:text-text',
              )}
            >
              {c ? categoryLabel[c] : t('Todos')}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Árbol de carpetas (solo en ventanas anchas; en estrechas se navega con las migas) */}
        <aside className="hidden w-64 shrink-0 overflow-y-auto border-e border-border p-2 lg:block">
          <FolderTree scanId={scanId} selectedId={folderId} openIds={openIds} onSelect={goTo} />
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <nav className="flex h-9 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-border px-3 text-sm" aria-label={t('Ruta')}>
            {search ? (
              <span className="px-1 text-muted">
                {list.loading ? t('Buscando…') : t('{0} resultados para «{1}»', { 0: formatCount(rows.length), 1: search })}
              </span>
            ) : (
              <>
                <button type="button" className="pressable grid size-7 shrink-0 place-items-center rounded text-muted hover:bg-surface-hover hover:text-text" aria-label={t('Raíz del escaneo')} onClick={() => goTo(null)}>
                  <Home size={14} />
                </button>
                {(crumbs.data ?? []).map((c, i, arr) => (
                  <span key={c.id} className="flex shrink-0 items-center gap-0.5">
                    <ChevronRight size={13} className="text-subtle rtl:rotate-180" />
                    <button
                      type="button"
                      className={clsx('pressable rounded px-1.5 py-0.5 hover:bg-surface-hover', i === arr.length - 1 ? 'font-medium' : 'text-muted')}
                      onClick={() => goTo(c.id)}
                    >
                      {c.name}
                    </button>
                  </span>
                ))}
              </>
            )}
          </nav>

          {list.loading ? (
            <SkeletonRows rows={9} />
          ) : isEmptyScan ? (
            <EmptyState icon={FolderSearch} title={t('Este escaneo no guardó resultados')} action={<Link to="/source" className="btn btn-primary">{t('Escanear de nuevo')}</Link>}>
              {t('Ocurre cuando el escaneo se interrumpió antes de encontrar archivos o sus resultados se eliminaron para liberar espacio.')}
            </EmptyState>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={search ? t('Nada coincide con «{0}»', { 0: search }) : category ? t('No hay {0} en esta carpeta', { 0: categoryLabel[category].toLowerCase() }) : t('Esta carpeta está vacía')}
              action={(search || category) && (
                <button type="button" className="btn btn-secondary" onClick={() => { setQuery(''); setCategory(null) }}>{t('Quitar filtros')}</button>
              )}
            >
              {search ? t('Prueba con parte del nombre o con la extensión, por ejemplo «.jpg». Los archivos reconstruidos no conservan su nombre original.') : undefined}
            </EmptyState>
          ) : (
            <FileList
              rows={rows}
              sort={sort}
              onSort={sortBy}
              activeId={activeFile?.id ?? null}
              onOpen={(f) => (f.isDir ? goTo(f.id) : setActive(f))}
              onToggle={toggle}
              onToggleAll={toggleAll}
            />
          )}
        </section>

        {/* Detalle: panel lateral en ventanas anchas, hoja superpuesta en estrechas */}
        {activeFile && (
          <>
            <div className="fixed inset-0 z-30 bg-black/50 xl:hidden" style={{ animation: 'fade-in 150ms' }} onClick={() => setActive(null)} />
            <aside
              className="fixed inset-y-0 end-0 z-30 w-[22rem] max-w-full border-s border-border bg-surface shadow-lg xl:static xl:z-auto xl:shadow-none"
              style={{ animation: `${isRtl ? 'slide-in-end-rtl' : 'slide-in-end'} 220ms var(--ease-out)` }}
            >
              <PreviewPane file={activeFile} onClose={() => setActive(null)} onToggle={(m) => toggle(activeFile, m)} />
            </aside>
          </>
        )}
      </div>

      {/* Barra de recuperación */}
      <div className="flex shrink-0 items-center gap-3 border-t border-border bg-surface px-4 py-2.5 sm:px-6">
        <p className="min-w-0 flex-1 truncate text-sm">
          {lastSummary.count === 0 ? (
            <span className="text-muted">{t('Marca los archivos que quieres recuperar')}</span>
          ) : (
            <>
              <span className="num font-semibold">{formatCount(lastSummary.count)}</span> {t('marcados ·')}{' '}
              <span className="num text-muted">{formatBytes(lastSummary.bytes)}</span>
            </>
          )}
        </p>
        {lastSummary.count > 0 && (
          <button
            type="button"
            className="btn btn-ghost hidden sm:inline-flex"
            onClick={clearAll}
          >
            {t('Desmarcar todo')}
          </button>
        )}
        <button type="button" className="btn btn-primary" disabled={lastSummary.count === 0} onClick={() => navigate(`/scans/${scanId}/recover`)}>
          <Download size={15} /> {t('Recuperar')}
        </button>
      </div>
    </div>
  )
}
