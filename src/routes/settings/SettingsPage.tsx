import { useState } from 'react'
import { FileIcon } from '@/components/results/FileIcon'
import { Badge } from '@/components/ui/Badge'
import { Page } from '@/components/ui/Page'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { formatBytes } from '@/lib/format'
import { api } from '@/lib/ipc'
import { useAsync } from '@/lib/useAsync'
import { useApp } from '@/stores/app'
import { toast } from '@/stores/toast'
import type { Settings } from '@/types'

function Field({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 flex-1 basis-64">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted">{hint}</div>
      </div>
      {children}
    </div>
  )
}

export function SettingsPage() {
  const { theme, toggleTheme } = useApp()
  const loadedSettings = useAsync('settings', () => api.getSettings())
  const signatures = useAsync('signatures', () => api.listSignatures())
  const [patch, setPatch] = useState<Partial<Settings>>({})
  const [disabled, setDisabled] = useState<Record<string, boolean>>({})
  const settings = loadedSettings.data && { ...loadedSettings.data, ...patch }

  const set = (p: Partial<Settings>) => {
    setPatch((old) => ({ ...old, ...p }))
    toast('Ajuste guardado')
  }

  return (
    <Page title="Ajustes" width="max-w-3xl">
      <h2 className="eyebrow mb-2.5">General</h2>
      <div className="card divide-y divide-border">
        <Field title="Tema oscuro" hint="Cambia entre la interfaz oscura y la clara.">
          <Switch checked={theme === 'dark'} onChange={toggleTheme} label="Tema oscuro" />
        </Field>
        {!settings ? (
          <SkeletonRows rows={3} />
        ) : (
          <>
            <Field title="Detectar fallos del disco" hint="Avisa cuando un disco empieza a leer lento o a dar errores.">
              <Switch checked={settings.detectDriveFailure} onChange={(v) => set({ detectDriveFailure: v })} label="Detectar fallos del disco" />
            </Field>
            <Field title="Pausar si el disco falla" hint="Detiene el escaneo o el clonado para no forzar un disco dañado.">
              <Switch checked={settings.pauseOnDriveFailure} onChange={(v) => set({ pauseOnDriveFailure: v })} label="Pausar si el disco falla" />
            </Field>
            <Field title="Si el archivo ya existe en el destino" hint="Qué hacer cuando hay otro archivo con el mismo nombre.">
              <select className="input w-auto" value={settings.existingFileBehavior} onChange={(e) => set({ existingFileBehavior: e.target.value as Settings['existingFileBehavior'] })}>
                <option value="rename">Guardar con otro nombre</option>
                <option value="skip">Omitir</option>
                <option value="overwrite">Reemplazar</option>
              </select>
            </Field>
            <Field title="Almacenamiento temporal" hint="Espacio de trabajo durante el escaneo. Nunca en el disco de origen.">
              <code className="num max-w-full truncate rounded-md bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">{settings.tempStoragePath}</code>
            </Field>
          </>
        )}
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">Tipos de archivo del escaneo profundo</h2>
      <div className="card overflow-hidden">
        {signatures.loading || !signatures.data ? (
          <SkeletonRows rows={6} />
        ) : (
          <ul className="divide-y divide-border">
            {signatures.data.map((s) => {
              const on = !(disabled[s.id] ?? !s.enabled)
              return (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <FileIcon file={{ isDir: false, category: s.category }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {s.name} {!s.builtin && <Badge tone="info">Personalizado</Badge>}
                    </div>
                    <div className="num truncate text-xs text-subtle">.{s.extension} · hasta {formatBytes(s.maxSize, 0)} · {s.header}</div>
                  </div>
                  <Switch checked={on} onChange={(v) => setDisabled((d) => ({ ...d, [s.id]: !v }))} label={`Buscar archivos ${s.name}`} />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Page>
  )
}
