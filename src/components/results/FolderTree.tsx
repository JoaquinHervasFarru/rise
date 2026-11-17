import clsx from 'clsx'
import { ChevronRight, Folder, FolderOpen } from 'lucide-react'
import { memo, useState } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCount } from '@/lib/format'
import { t } from '@/i18n'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import type { FoundFile } from '@/types'

interface Props {
  scanId: string
  selectedId: number | null
  /** Carpetas que deben mostrarse abiertas (los ancestros de la seleccionada). */
  openIds: Set<number>
  onSelect: (id: number) => void
}

function Node({ dir, depth, ...props }: Props & { dir: FoundFile; depth: number }) {
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? props.openIds.has(dir.id)
  const selected = props.selectedId === dir.id
  const Icon = open ? FolderOpen : Folder

  return (
    <li role="treeitem" aria-expanded={open} aria-selected={selected}>
      <div
        className={clsx(
          'pressable flex h-8 cursor-pointer items-center gap-1 rounded-md pe-2 text-sm',
          selected ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-hover hover:text-text',
        )}
        style={{ paddingInlineStart: 4 + depth * 14 }}
        onClick={() => props.onSelect(dir.id)}
      >
        <button
          type="button"
          aria-label={open ? t('Contraer {0}', { 0: dir.name }) : t('Expandir {0}', { 0: dir.name })}
          className="grid size-5 shrink-0 place-items-center rounded hover:bg-surface-hover"
          onClick={(e) => {
            e.stopPropagation()
            setToggled(!open)
          }}
        >
          <ChevronRight size={13} className={clsx('transition-transform', open ? 'rotate-90' : 'rtl:rotate-180')} />
        </button>
        <Icon size={15} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">{dir.name}</span>
        <span className="num text-2xs text-subtle">{formatCount(dir.childCount ?? 0)}</span>
      </div>
      {open && <Level {...props} parentId={dir.id} depth={depth + 1} />}
    </li>
  )
}

function Level({ parentId, depth, ...props }: Props & { parentId: number | null; depth: number }) {
  const { data, loading } = useAsync(`${props.scanId}:${parentId}`, () => api.listChildren(props.scanId, parentId))
  const dirs = data?.filter((f) => f.isDir) ?? []

  if (loading) {
    return (
      <div className="space-y-2 py-1.5" style={{ paddingInlineStart: 28 + depth * 14 }}>
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    )
  }
  if (dirs.length === 0) return null
  return (
    <ul role={depth === 0 ? 'tree' : 'group'}>
      {dirs.map((d) => <Node key={d.id} dir={d} depth={depth} {...props} />)}
    </ul>
  )
}

/** Árbol de carpetas. Cada nivel se carga al abrirlo. Solo se repinta si cambia la carpeta activa. */
export const FolderTree = memo(function FolderTree(props: Props) {
  return <Level {...props} parentId={null} depth={0} />
})
