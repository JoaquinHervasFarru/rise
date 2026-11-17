import clsx from 'clsx'
import { Activity, Copy, HardDrive, History, Home, LifeBuoy, Menu, Moon, ScrollText, Settings, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Toaster } from '@/components/ui/Toaster'
import { useApp } from '@/stores/app'
import { isRtl, t } from '@/i18n'

const nav = [
  { to: '/', label: t('Inicio'), icon: Home, end: true },
  { to: '/source', label: t('Recuperar archivos'), icon: HardDrive },
  { to: '/scans', label: t('Escaneos guardados'), icon: History },
  { to: '/health', label: t('Salud del disco'), icon: Activity },
  { to: '/clone', label: t('Clonar disco'), icon: Copy },
]

const secondary = [
  { to: '/logs', label: t('Registro'), icon: ScrollText },
  { to: '/settings', label: t('Ajustes'), icon: Settings },
]

function Item({ to, label, icon: Icon, end }: { to: string; label: string; icon: typeof Home; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'pressable flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium',
          isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-hover hover:text-text',
        )
      }
    >
      <Icon size={16} strokeWidth={2} />
      {label}
    </NavLink>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-7 place-items-center rounded-md bg-accent text-on-accent">
        <LifeBuoy size={16} strokeWidth={2.4} />
      </div>
      <div className="leading-none">
        <div className="text-lg font-semibold tracking-tight">Rise</div>
        <div className="mt-0.5 text-2xs font-medium text-subtle">from the Graveyard</div>
      </div>
    </div>
  )
}

function Navigation() {
  // Selectores: el menú solo se repinta al cambiar el tema, no con cada escaneo o clonado.
  const theme = useApp((s) => s.theme)
  const toggleTheme = useApp((s) => s.toggleTheme)
  return (
    <nav className="flex flex-1 flex-col gap-0.5 px-2.5 pt-2" aria-label={t('Principal')}>
      {nav.map((n) => <Item key={n.to} {...n} />)}
      <div className="mt-auto flex flex-col gap-0.5 pb-2.5">
        {secondary.map((n) => <Item key={n.to} {...n} />)}
        <button type="button" onClick={toggleTheme} className="btn btn-ghost justify-start px-2.5 font-medium">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {theme === 'dark' ? t('Tema claro') : t('Tema oscuro')}
        </button>
      </div>
    </nav>
  )
}

export function AppShell() {
  const load = useApp((s) => s.load)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => void load(), [load])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className="flex h-full flex-col md:flex-row">
      {/* Escritorio: barra lateral fija */}
      <aside className="hidden w-(--sidebar-width) shrink-0 flex-col border-e border-border bg-surface md:flex">
        <div className="drag-region flex h-16 items-center px-4"><Brand /></div>
        <Navigation />
      </aside>

      {/* Ventana estrecha: cabecera con menú desplegable */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
        <Brand />
        <button type="button" className="btn btn-ghost btn-icon" aria-label={t('Abrir menú')} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <Menu size={18} />
        </button>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label={t('Menú')}>
          <div className="absolute inset-0 bg-black/50" style={{ animation: 'fade-in 150ms' }} onClick={() => setMenuOpen(false)} />
          <div
            className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col border-e border-border bg-surface shadow-lg"
            style={{ animation: `${isRtl ? 'slide-in-start-rtl' : 'slide-in-start'} 220ms var(--ease-out)` }}
            // Al elegir un destino, el menú se cierra solo.
            onClick={(e) => (e.target as HTMLElement).closest('a') && setMenuOpen(false)}
          >
            <div className="flex h-14 items-center justify-between px-4">
              <Brand />
              <button type="button" className="btn btn-ghost btn-icon" aria-label={t('Cerrar menú')} onClick={() => setMenuOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <Navigation />
          </div>
        </div>
      )}

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <Toaster />
    </div>
  )
}
