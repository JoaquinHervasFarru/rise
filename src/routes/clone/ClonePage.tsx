import { Copy } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function ClonePage() {
  return (
    <PagePlaceholder
      icon={Copy}
      title="Clonar disco"
      description="Duplica un disco que falla en una imagen, tolerando errores de lectura."
      planned={['CloneSourcePicker', 'CloneProgress']}
    />
  )
}
