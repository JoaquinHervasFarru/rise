import { ScanSearch } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function ScanTypePage() {
  return (
    <PagePlaceholder
      icon={ScanSearch}
      title="Tipo de escaneo"
      description="Rápido, profundo o de archivos borrados, con opciones avanzadas."
      planned={['ScanTypePicker', 'SectorRangeOptions']}
    />
  )
}
