import clsx from 'clsx'
import { Check, Minus } from 'lucide-react'

export type CheckState = 'on' | 'off' | 'mixed'

/** Casilla de tres estados (las carpetas pueden estar marcadas solo en parte). */
export function Checkbox({ state, onChange, label }: { state: CheckState; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === 'mixed' ? 'mixed' : state === 'on'}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(state !== 'on')
      }}
      className={clsx(
        'pressable grid size-[18px] shrink-0 place-items-center rounded-[5px] border',
        state === 'off' ? 'border-border-strong bg-surface-sunken hover:border-accent' : 'border-accent bg-accent text-on-accent',
      )}
    >
      {state === 'on' && <Check size={13} strokeWidth={3} />}
      {state === 'mixed' && <Minus size={13} strokeWidth={3} />}
    </button>
  )
}
