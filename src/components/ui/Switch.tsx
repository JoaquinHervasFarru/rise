import clsx from 'clsx'

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-border-strong')}
    >
      <span className={clsx('absolute top-0.5 start-0.5 size-4 rounded-full bg-white shadow-sm transition-transform', checked && 'translate-x-4 rtl:-translate-x-4')} />
    </button>
  )
}
