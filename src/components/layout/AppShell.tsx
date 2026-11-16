import clsx from 'clsx'
import { Activity, Copy, HardDrive, History, Home, LifeBuoy, Moon, ScrollText, Settings, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '@/stores/app'

const nav = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/source', label: 'Recuperar archivos', icon: HardDrive },
  { to: '/scans', label: 'Escaneos guardados', icon: History },
  { to: '/health', label: 'Salud del disco', icon: Activity },
  { to: '/clone', label: 'Clonar disco', icon: Copy },
]

const secondary = [
  { to: '/logs', label: 'Registro', icon: ScrollText },
  { to: '/settings', label: 'Ajustes', icon: Settings },
]

function Item({ to, label, icon: Icon, end }: (typeof nav)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors',
          isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-hover hover:text-text',
        )
      }
    >
      <Icon size={16} strokeWidth={2} />
      {label}
    </NavLink>
  )
}

export function AppShell() {
  const { theme, toggleTheme, load } = useApp()
  useEffect(() => void load(), [load])

  return (
    <div className="flex h-full">
      <aside className="flex w-(--sidebar-width) shrink-0 flex-col border-r border-border bg-surface">
        <div className="drag-region flex h-16 items-center gap-2.5 px-4">
          <div className="grid size-7 place-items-center rounded-md bg-accent text-on-accent">
            <LifeBuoy size={16} strokeWidth={2.4} />
          </div>
          <div className="leading-none">
            <div className="text-lg font-semibold tracking-tight">Rise</div>
            <div className="mt-0.5 text-2xs font-medium text-subtle">from the Graveyard</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-2.5 pt-2" aria-label="Principal">
          {nav.map((n) => <Item key={n.to} {...n} />)}
          <div className="mt-auto flex flex-col gap-0.5 pb-2.5">
            {secondary.map((n) => <Item key={n.to} {...n} />)}
            <button type="button" onClick={toggleTheme} className="btn btn-ghost justify-start px-2.5 font-medium">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            </button>
          </div>
        </nav>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
