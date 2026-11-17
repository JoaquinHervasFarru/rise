import { Pencil, Plus, RotateCcw, Search, SearchX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { FileIcon } from '@/components/results/FileIcon'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field } from '@/components/ui/Field'
import { Page } from '@/components/ui/Page'
import { SkeletonRows } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { formatBytes } from '@/lib/format'
import { validateTempPath } from '@/lib/validation'
import { SignatureDialog } from '@/routes/settings/SignatureDialog'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { FileSignature, Settings } from '@/types'
import { t } from '@/i18n'

function Row({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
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

function TempPathForm({ saved }: { saved: string }) {
  const updateSettings = useApp((s) => s.updateSettings)
  const [path, setPath] = useState(saved)
  const [touched, setTouched] = useState(false)
  const error = validateTempPath(path)
  const dirty = path.trim() !== saved

  return (
    <form
      noValidate
      className="flex flex-wrap items-start gap-2 px-4 py-3.5"
      onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        if (!error) void notify(updateSettings({ tempStoragePath: path }), t('Carpeta temporal guardada'))
      }}
    >
      <Field
        className="min-w-0 flex-1 basis-64"
        label={t('Almacenamiento temporal')}
        mono
        value={path}
        onChange={(e) => setPath(e.target.value)}
        onBlur={() => setTouched(true)}
        error={touched ? error : undefined}
        hint={t('Espacio de trabajo durante el escaneo. Nunca en el disco de origen.')}
      />
      <button type="submit" className="btn btn-secondary mt-[1.625rem]" disabled={!dirty}>{t('Guardar')}</button>
    </form>
  )
}

export function SettingsPage() {
  const { theme, toggleTheme, loaded, settings, signatures, updateSettings, setSignatureEnabled, removeSignature, resetData } = useApp()
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<{ editing: FileSignature | null } | null>(null)
  const [deleting, setDeleting] = useState<FileSignature | null>(null)
  const [resetting, setResetting] = useState(false)

  const set = (patch: Partial<Settings>) => void notify(updateSettings(patch), t('Ajuste guardado'))
  const q = query.trim().toLowerCase()
  const rows = signatures.filter((s) => !q || `${s.name} ${s.extension}`.toLowerCase().includes(q))

  return (
    <Page title={t('Ajustes')} width="max-w-3xl">
      <h2 className="eyebrow mb-2.5">{t('General')}</h2>
      <div className="card divide-y divide-border">
        <Row title={t('Tema oscuro')} hint={t('Cambia entre la interfaz oscura y la clara.')}>
          <Switch checked={theme === 'dark'} onChange={toggleTheme} label={t('Tema oscuro')} />
        </Row>
        {!loaded || !settings ? (
          <SkeletonRows rows={3} />
        ) : (
          <>
            <Row title={t('Detectar fallos del disco')} hint={t('Avisa cuando un disco empieza a leer lento o a dar errores.')}>
              <Switch checked={settings.detectDriveFailure} onChange={(v) => set({ detectDriveFailure: v })} label={t('Detectar fallos del disco')} />
            </Row>
            <Row title={t('Pausar si el disco falla')} hint={t('Detiene el escaneo o el clonado para no forzar un disco dañado.')}>
              <Switch checked={settings.pauseOnDriveFailure} onChange={(v) => set({ pauseOnDriveFailure: v })} label={t('Pausar si el disco falla')} />
            </Row>
            <Row title={t('Si el archivo ya existe en el destino')} hint={t('Qué hacer cuando hay otro archivo con el mismo nombre.')}>
              <select className="input w-auto" aria-label={t('Si el archivo ya existe en el destino')} value={settings.existingFileBehavior} onChange={(e) => set({ existingFileBehavior: e.target.value as Settings['existingFileBehavior'] })}>
                <option value="rename">{t('Guardar con otro nombre')}</option>
                <option value="skip">{t('Omitir')}</option>
                <option value="overwrite">{t('Reemplazar')}</option>
              </select>
            </Row>
            <TempPathForm key={settings.tempStoragePath} saved={settings.tempStoragePath} />
          </>
        )}
      </div>

      <div className="mt-8 mb-2.5 flex flex-wrap items-end justify-between gap-2">
        <h2 className="eyebrow">{t('Tipos de archivo del escaneo profundo')}</h2>
        <button type="button" className="btn btn-secondary" onClick={() => setDialog({ editing: null })}>
          <Plus size={15} /> {t('Añadir tipo')}
        </button>
      </div>
      <div className="relative mb-2">
        <Search size={15} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-subtle" />
        <input className="input ps-9" placeholder={t('Buscar por nombre o extensión')} aria-label={t('Buscar tipos de archivo')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="card overflow-hidden">
        {!loaded ? (
          <SkeletonRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t('Ningún tipo coincide con «{0}»', { 0: query.trim() })} action={<button type="button" className="btn btn-secondary" onClick={() => setDialog({ editing: null })}>{t('Añadir un tipo nuevo')}</button>}>
            {t('Si el formato que buscas no está, puedes añadirlo indicando cómo empiezan sus archivos.')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <FileIcon file={{ isDir: false, category: s.category }} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {s.name} {!s.builtin && <Badge tone="info">{t('Personalizado')}</Badge>}
                  </div>
                  <div className="num truncate text-xs text-subtle">.{s.extension} {t('· hasta')} {formatBytes(s.maxSize, 0)} · {s.header}</div>
                </div>
                {!s.builtin && (
                  <>
                    <button type="button" className="btn btn-ghost btn-icon" aria-label={t('Editar {0}', { 0: s.name })} onClick={() => setDialog({ editing: s })}><Pencil size={15} /></button>
                    <button type="button" className="btn btn-ghost btn-icon hover:text-danger" aria-label={t('Eliminar {0}', { 0: s.name })} onClick={() => setDeleting(s)}><Trash2 size={15} /></button>
                  </>
                )}
                <Switch checked={s.enabled} onChange={(v) => void notify(setSignatureEnabled(s.id, v), v ? t('Se buscarán archivos {0}', { 0: s.name }) : t('Ya no se buscarán archivos {0}', { 0: s.name }))} label={t('Buscar archivos {0}', { 0: s.name })} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="eyebrow mt-8 mb-2.5">{t('Datos')}</h2>
      <div className="card">
        <Row title={t('Restablecer datos de ejemplo')} hint={t('Borra los escaneos, clonados, tipos y ajustes guardados en este equipo y vuelve al estado inicial.')}>
          <button type="button" className="btn btn-danger" onClick={() => setResetting(true)}><RotateCcw size={15} /> {t('Restablecer')}</button>
        </Row>
      </div>

      {dialog && <SignatureDialog editing={dialog.editing} onClose={() => setDialog(null)} />}
      {deleting && (
        <ConfirmDialog title={t('¿Eliminar este tipo de archivo?')} confirmLabel={t('Eliminar')} onClose={() => setDeleting(null)} onConfirm={() => notify(removeSignature(deleting.id), t('Tipo «{0}» eliminado', { 0: deleting.name }))}>
          {t('Los próximos escaneos profundos dejarán de buscar archivos «')}{deleting.name}{t('». Los escaneos ya hechos no cambian.')}
        </ConfirmDialog>
      )}
      {resetting && (
        <ConfirmDialog title={t('¿Restablecer todos los datos?')} confirmLabel={t('Restablecer')} onClose={() => setResetting(false)} onConfirm={() => notify(resetData(), t('Datos restablecidos'))}>
          {t('Se perderán los escaneos, clonados y tipos de archivo que hayas creado, y los ajustes volverán a su valor inicial. No afecta a ningún disco.')}
        </ConfirmDialog>
      )}
    </Page>
  )
}
