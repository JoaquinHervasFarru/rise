import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadDictionary } from './i18n'
import './styles/globals.css'

// Primero el idioma: el resto de la app traduce textos nada más cargarse.
await loadDictionary()
const { default: App } = await import('./App')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
