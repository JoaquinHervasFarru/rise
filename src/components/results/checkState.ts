import type { CheckState } from '@/components/ui/Checkbox'
import type { FoundFile } from '@/types'

/** Una carpeta está marcada del todo, en parte o nada según sus descendientes. */
export function checkState(f: FoundFile): CheckState {
  if (!f.isDir) return f.marked ? 'on' : 'off'
  if (!f.markedCount) return 'off'
  return f.markedCount >= (f.childCount ?? 0) ? 'on' : 'mixed'
}
