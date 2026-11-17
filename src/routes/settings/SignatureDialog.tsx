import { useState } from 'react'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { categoryLabel } from '@/lib/labels'
import { hasErrors, validateSignature, type SignatureInput } from '@/lib/validation'
import { useApp } from '@/stores/app'
import { notify } from '@/stores/toast'
import type { FileCategory, FileSignature } from '@/types'
import { t } from '@/i18n'

const empty: SignatureInput = { name: '', extension: '', category: 'other', header: '', footer: '', maxSizeMb: '256' }

/** Alta y edición de un tipo de archivo personalizado para el escaneo profundo. */
export function SignatureDialog({ editing, onClose }: { editing: FileSignature | null; onClose: () => void }) {
  const { signatures, createSignature, updateSignature } = useApp()
  const [form, setForm] = useState<SignatureInput>(
    editing
      ? { name: editing.name, extension: editing.extension, category: editing.category, header: editing.header, footer: editing.footer ?? '', maxSizeMb: String(editing.maxSize / 1000 ** 2) }
      : empty,
  )
  const [touched, setTouched] = useState<Partial<Record<keyof SignatureInput, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const errors = validateSignature(form, signatures, editing?.id)
  const show = (k: keyof SignatureInput) => (submitted || touched[k] ? errors[k] : undefined)
  const bind = (k: keyof SignatureInput) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value })),
    onBlur: () => setTouched((prev) => ({ ...prev, [k]: true })),
    error: show(k),
  })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (hasErrors(errors)) return
    setSaving(true)
    const action = editing ? updateSignature(editing.id, form) : createSignature(form)
    if (await notify(action, editing ? t('Tipo de archivo actualizado') : t('Tipo «{0}» añadido', { 0: form.name.trim() }))) onClose()
    else setSaving(false)
  }

  return (
    <Modal title={editing ? t('Editar tipo de archivo') : t('Nuevo tipo de archivo')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3.5">
        <Field label={t('Nombre')} placeholder={t('Proyecto de Blender')} {...bind('name')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Extensión')} placeholder="blend" mono {...bind('extension')} />
          <div>
            <label htmlFor="sig-category" className="mb-1.5 block text-xs font-medium text-muted">{t('Categoría')}</label>
            <select id="sig-category" className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as FileCategory }))}>
              {(Object.keys(categoryLabel) as FileCategory[]).map((c) => <option key={c} value={c}>{categoryLabel[c]}</option>)}
            </select>
          </div>
        </div>
        <Field label={t('Inicio del archivo (hexadecimal)')} placeholder="42 4C 45 4E 44 45 52" mono hint={t('Los primeros bytes que tienen en común todos los archivos de este tipo. Usa ?? para un byte variable.')} {...bind('header')} />
        <Field label={t('Final del archivo (opcional)')} placeholder="45 4E 44 42" mono hint={t('Si se conoce, permite cortar el archivo en su sitio exacto.')} {...bind('footer')} />
        <Field label={t('Tamaño máximo (MB)')} inputMode="decimal" mono hint={t('Sin final conocido, el archivo se corta al llegar a este tamaño.')} {...bind('maxSizeMb')} />
        <div className="flex justify-end gap-2 pt-1.5">
          <button type="button" className="btn btn-secondary" onClick={onClose}>{t('Cancelar')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{editing ? t('Guardar cambios') : t('Añadir tipo')}</button>
        </div>
      </form>
    </Modal>
  )
}
