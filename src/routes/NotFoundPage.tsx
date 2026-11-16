import { Compass, RotateCcw, TriangleAlert } from 'lucide-react'
import { Link, useRouteError } from 'react-router-dom'
import { EmptyState } from '@/components/ui/EmptyState'

/** Ruta que no existe (dentro del layout, con el menú a la vista). */
export function NotFoundPage() {
  return (
    <EmptyState icon={Compass} title="Esta pantalla no existe" action={<Link to="/" className="btn btn-primary">Ir al inicio</Link>}>
      Puede que el enlace sea antiguo o que el escaneo al que apuntaba se haya eliminado.
    </EmptyState>
  )
}

/** Última red: un fallo inesperado al pintar cualquier vista. Tus datos guardados no se pierden. */
export function RouteError() {
  const error = useRouteError()
  return (
    <div className="grid h-full place-items-center">
      <EmptyState
        icon={TriangleAlert}
        title="Algo ha fallado al mostrar esta pantalla"
        action={
          <button type="button" className="btn btn-primary" onClick={() => { window.location.hash = '#/'; window.location.reload() }}>
            <RotateCcw size={15} /> Recargar la aplicación
          </button>
        }
      >
        Lo que tenías guardado sigue intacto. Detalle: {error instanceof Error ? error.message : 'error desconocido'}
      </EmptyState>
    </div>
  )
}
