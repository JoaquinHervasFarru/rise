/**
 * Estado global de la aplicación.
 *
 * Las vistas leen de aquí y llaman a estas acciones; ninguna habla con `api` para
 * escribir. Cada acción espera a que el cambio quede guardado y solo entonces
 * actualiza el estado, así la pantalla nunca muestra algo que no se guardó.
 * Si falla, la acción rechaza y la vista decide cómo avisar (ver `notify`).
 */
import { create } from 'zustand'
import { api, type NewClone, type NewScan } from '@/lib/ipc'
import type { SignatureInput } from '@/lib/validation'
import type { CloneJob, Device, FileSignature, Scan, Settings } from '@/types'

type Theme = 'dark' | 'light'

interface AppState {
  theme: Theme
  loading: boolean
  loaded: boolean
  devices: Device[]
  scans: Scan[]
  cloneJobs: CloneJob[]
  signatures: FileSignature[]
  settings: Settings | null

  load: (force?: boolean) => Promise<void>
  toggleTheme: () => void

  addImage: (file: { name: string; sizeBytes: number }) => Promise<Device>
  removeImage: (id: string) => Promise<void>

  createScan: (input: NewScan) => Promise<Scan>
  updateScan: (id: string, patch: Parameters<typeof api.updateScan>[1]) => Promise<void>
  removeScan: (id: string) => Promise<void>

  createCloneJob: (input: NewClone) => Promise<CloneJob>
  updateCloneJob: (id: string, patch: Parameters<typeof api.updateCloneJob>[1]) => Promise<void>
  removeCloneJob: (id: string) => Promise<void>

  createSignature: (input: SignatureInput) => Promise<void>
  updateSignature: (id: string, input: SignatureInput) => Promise<void>
  setSignatureEnabled: (id: string, enabled: boolean) => Promise<void>
  removeSignature: (id: string) => Promise<void>

  updateSettings: (patch: Partial<Settings>) => Promise<void>
  resetData: () => Promise<void>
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
  loading: false,
  loaded: false,
  devices: [],
  scans: [],
  cloneJobs: [],
  signatures: [],
  settings: null,

  load: async (force = false) => {
    if (get().loading || (get().loaded && !force)) return
    set({ loading: true, loaded: false })
    const [devices, scans, cloneJobs, signatures, settings] = await Promise.all([
      api.listDevices(), api.listScans(), api.listCloneJobs(), api.listSignatures(), api.getSettings(),
    ])
    set({ devices, scans, cloneJobs, signatures, settings, loading: false, loaded: true })
  },

  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(theme)
    set({ theme })
  },

  addImage: async (file) => {
    const image = await api.addImage(file)
    set({ devices: [...get().devices, image] })
    return image
  },
  removeImage: async (id) => {
    await api.removeImage(id)
    set({ devices: get().devices.filter((d) => d.id !== id) })
  },

  createScan: async (input) => {
    const scan = await api.createScan(input)
    set({ scans: [scan, ...get().scans] })
    return scan
  },
  updateScan: async (id, patch) => {
    const updated = await api.updateScan(id, patch)
    set({ scans: get().scans.map((s) => (s.id === id ? updated : s)) })
  },
  removeScan: async (id) => {
    await api.deleteScan(id)
    set({ scans: get().scans.filter((s) => s.id !== id) })
  },

  createCloneJob: async (input) => {
    const job = await api.createCloneJob(input)
    set({ cloneJobs: [job, ...get().cloneJobs] })
    return job
  },
  updateCloneJob: async (id, patch) => {
    await api.updateCloneJob(id, patch)
    set({ cloneJobs: get().cloneJobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) })
  },
  removeCloneJob: async (id) => {
    await api.deleteCloneJob(id)
    set({ cloneJobs: get().cloneJobs.filter((j) => j.id !== id) })
  },

  createSignature: async (input) => {
    const signature = await api.createSignature(input)
    set({ signatures: [...get().signatures, signature] })
  },
  updateSignature: async (id, input) => {
    await api.updateSignature(id, input)
    set({ signatures: await api.listSignatures() })
  },
  setSignatureEnabled: async (id, enabled) => {
    await api.setSignatureEnabled(id, enabled)
    set({ signatures: get().signatures.map((s) => (s.id === id ? { ...s, enabled } : s)) })
  },
  removeSignature: async (id) => {
    await api.deleteSignature(id)
    set({ signatures: get().signatures.filter((s) => s.id !== id) })
  },

  updateSettings: async (patch) => {
    set({ settings: await api.updateSettings(patch) })
  },
  resetData: async () => {
    await api.resetData()
    await get().load(true)
  },
}))

applyTheme(useApp.getState().theme)
