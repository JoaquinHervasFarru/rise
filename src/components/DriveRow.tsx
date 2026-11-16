import { AlertTriangle, FileImage, HardDrive, MemoryStick, Usb } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatBytes } from '@/lib/format'
import { connectionLabel } from '@/lib/labels'
import type { Connection, Device } from '@/types'

const icons: Record<Connection, typeof HardDrive> = {
  internal: HardDrive,
  usb: Usb,
  thunderbolt: HardDrive,
  sd: MemoryStick,
  file: FileImage,
}

/** Un disco físico (o imagen) con sus volúmenes anidados. */
export function DriveRow({ device, volumes }: { device: Device; volumes: Device[] }) {
  const Icon = icons[device.connection]
  return (
    <li className="px-4 py-3.5">
      <div className="flex items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-hover text-muted">
          <Icon size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate font-medium">{device.name}</span>
            {device.health !== 'good' && (
              <Badge tone="warning"><AlertTriangle size={11} /> Lecturas lentas</Badge>
            )}
          </div>
          <div className="text-xs text-subtle">
            {connectionLabel[device.connection]} · <span className="num">{device.path}</span>
          </div>
        </div>
        <span className="num shrink-0 text-muted">{formatBytes(device.sizeBytes)}</span>
      </div>

      {volumes.map((v) => (
        <div key={v.id} className="mt-2.5 ml-12 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="truncate text-muted sm:w-36">{v.name}</span>
          <Badge>{v.fileSystem}</Badge>
          {v.isBootVolume && <Badge tone="info">Arranque</Badge>}
          <div className="ml-auto hidden w-32 md:block">
            {v.usedBytes != null && (
              <ProgressBar value={v.usedBytes / v.sizeBytes} tone="muted" label={`Espacio usado en ${v.name}`} />
            )}
          </div>
          <span className="num ml-auto text-right text-xs text-subtle md:ml-0 md:w-40">
            {v.usedBytes != null && `${formatBytes(v.usedBytes)} de ${formatBytes(v.sizeBytes)}`}
          </span>
        </div>
      ))}
    </li>
  )
}
