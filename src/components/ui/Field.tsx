import clsx from 'clsx'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: ReactNode
  mono?: boolean
}

/** Campo de texto con etiqueta, ayuda y mensaje de error junto al campo. */
export function Field({ label, error, hint, mono, className, ...input }: Props) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      <input
        id={id}
        className={clsx('input', mono && 'font-mono', error && 'border-danger focus:border-danger')}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        {...input}
      />
      {(error || hint) && (
        <p id={`${id}-msg`} className={clsx('mt-1 text-xs', error ? 'text-danger' : 'text-subtle')} role={error ? 'alert' : undefined}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
