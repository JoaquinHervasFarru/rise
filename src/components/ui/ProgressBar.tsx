import clsx from 'clsx'

interface Props {
  value: number // 0..1
  tone?: 'accent' | 'warning' | 'danger' | 'muted'
  label: string
}

const fills = { accent: 'bg-accent', warning: 'bg-warning', danger: 'bg-danger', muted: 'bg-subtle' }

export function ProgressBar({ value, tone = 'accent', label }: Props) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-sunken"
    >
      <div className={clsx('h-full rounded-full transition-[width] duration-300 ease-out', fills[tone])} style={{ width: `${pct}%` }} />
    </div>
  )
}
