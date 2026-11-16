import { createHashRouter, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ClonePage } from '@/routes/clone/ClonePage'
import { HealthPage } from '@/routes/health/HealthPage'
import { HomePage } from '@/routes/home/HomePage'
import { NotFoundPage, RouteError } from '@/routes/NotFoundPage'
import { RecoveryPage } from '@/routes/recovery/RecoveryPage'
import { ResultsPage } from '@/routes/results/ResultsPage'
import { SavedScansPage } from '@/routes/saved-scans/SavedScansPage'
import { ScanTypePage } from '@/routes/scan-type/ScanTypePage'
import { ScanningPage } from '@/routes/scanning/ScanningPage'
import { LogsPage } from '@/routes/settings/LogsPage'
import { SettingsPage } from '@/routes/settings/SettingsPage'
import { SourcePage } from '@/routes/source/SourcePage'

// Hash router: en la app empaquetada no hay servidor que resuelva rutas.
const router = createHashRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'source', element: <SourcePage /> },
      { path: 'source/:deviceId/scan', element: <ScanTypePage /> },
      { path: 'scans', element: <SavedScansPage /> },
      { path: 'scans/:scanId/progress', element: <ScanningPage /> },
      { path: 'scans/:scanId/results', element: <ResultsPage /> },
      { path: 'scans/:scanId/recover', element: <RecoveryPage /> },
      { path: 'clone', element: <ClonePage /> },
      { path: 'health', element: <HealthPage /> },
      { path: 'health/:deviceId', element: <HealthPage /> },
      { path: 'logs', element: <LogsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
