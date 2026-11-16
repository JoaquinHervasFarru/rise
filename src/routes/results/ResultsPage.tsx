import { FolderTree } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function ResultsPage() {
  return (
    <PagePlaceholder
      icon={FolderTree}
      title="Resultados"
      description="Árbol de archivos encontrados, búsqueda, vista previa y visor hexadecimal."
      planned={['FileTree', 'FileTable', 'SearchBar', 'PreviewPane', 'HexViewer', 'RecoverBar']}
    />
  )
}
