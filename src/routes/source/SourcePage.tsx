import { HardDrive } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function SourcePage() {
  return (
    <PagePlaceholder
      icon={HardDrive}
      title="Selecciona el origen"
      description="Elige el disco, volumen o imagen que quieres escanear."
      planned={['DriveList', 'AddImageButton', 'MissingDriveHelp']}
    />
  )
}
