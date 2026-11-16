import { Download } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function RecoveryPage() {
  return (
    <PagePlaceholder
      icon={Download}
      title="Recuperación"
      description="Elige el destino y sigue la copia de los archivos marcados."
      planned={['DestinationPicker', 'RecoveryProgress', 'RecoverySummary']}
    />
  )
}
