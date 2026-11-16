import { useEffect, useState } from 'react'

/**
 * Carga datos asociados a una clave. Al cambiar la clave, `loading` vuelve a true
 * hasta que llega la respuesta nueva; las respuestas de claves anteriores se descartan.
 */
export function useAsync<T>(key: string, load: () => Promise<T>): { data: T | undefined; loading: boolean } {
  const [state, setState] = useState<{ key: string; data: T } | null>(null)

  useEffect(() => {
    let stale = false
    void load().then((data) => {
      if (!stale) setState({ key, data })
    })
    return () => {
      stale = true
    }
    // `load` se recrea en cada render; la clave es la que decide cuándo recargar.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const fresh = state?.key === key
  return { data: fresh ? state.data : undefined, loading: !fresh }
}
