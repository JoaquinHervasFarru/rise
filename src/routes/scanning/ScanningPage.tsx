import { Activity } from 'lucide-react'
import { PagePlaceholder } from '@/components/ui/PagePlaceholder'

export function ScanningPage() {
  return (
    <PagePlaceholder
      icon={Activity}
      title="Escaneo en curso"
      description="Progreso por fases, con pausa, reanudación y avisos de salud del disco."
      planned={['ScanProgress', 'DriveHealthWarning']}
    />
  )
}
