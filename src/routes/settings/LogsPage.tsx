import { ScrollText } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function LogsPage() {
  return (
    <PagePlaceholder
      icon={ScrollText}
      title="Registro"
      description="Eventos del motor: fases, lecturas lentas y errores de lectura."
      planned={['LogViewer']}
    />
  )
}
