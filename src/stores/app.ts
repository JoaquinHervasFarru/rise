import { create } from 'zustand'
import { api } from '@/lib/ipc'
import type { Device, Scan } from '@/types'

type Theme = 'dark' | 'light'

interface AppState {
  theme: Theme
  devices: Device[]
  scans: Scan[]
  loading: boolean
  loaded: boolean
  load: () => Promise<void>
  toggleTheme: () => void
  removeScan: (id: string) => Promise<void>
}

function readTheme(): Theme {
  try {
    return localStorage.getItem('rise.theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('rise.theme', theme)
  } catch {
    /* almacenamiento no disponible: el tema simplemente no se recuerda */
  }
}

export const useApp = create<AppState>((set, get) => ({
  theme: readTheme(),
  devices: [],
  scans: [],
  loading: false,
  loaded: false,
  load: async () => {
    if (get().loading || get().loaded) return
    set({ loading: true })
    const [devices, scans] = await Promise.all([api.listDevices(), api.listScans()])
    set({ devices, scans, loading: false, loaded: true })
  },
  removeScan: async (id) => {
    await api.deleteScan(id)
    set({ scans: get().scans.filter((s) => s.id !== id) })
  },
  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(theme)
    set({ theme })
  },
}))

applyTheme(useApp.getState().theme)
