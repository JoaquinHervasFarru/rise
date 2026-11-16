import { History } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function SavedScansPage() {
  return (
    <PagePlaceholder
      icon={History}
      title="Escaneos guardados"
      description="Reabre o elimina resultados de escaneos anteriores."
      planned={['SavedScanList']}
    />
  )
}
