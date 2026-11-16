import { Settings } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function SettingsPage() {
  return (
    <PagePlaceholder
      icon={Settings}
      title="Ajustes"
      description="Tipos de archivo activos, almacenamiento temporal y comportamiento ante fallos."
      planned={['SignatureList', 'TempStoragePicker']}
    />
  )
}
