import { useEffect, useState, type ComponentType, type ReactNode } from 'react'

/**
 * Una pieza que se carga aparte (el mapa del cuerpo, las animaciones). Si no llega —sin conexión y sin guardar, o un corte—, se dice
 * en su sitio y se puede reintentar. Nunca tira la pantalla que la rodea: con `lazy`, un fallo de estos la dejaba en blanco.
 */
export function piece<P extends object>(load: () => Promise<ComponentType<P>>, what: string) {
  let ready: ComponentType<P> | null = null
  const get = () => load().catch(() => new Promise((r) => window.setTimeout(r, 600)).then(load)).then((c) => { ready = c; return c })
  function Piece({ wait, ...props }: P & { wait: ReactNode }) {
    const [C, setC] = useState<{ c: ComponentType<P> } | null>(() => (ready ? { c: ready } : null))
    const [failed, setFailed] = useState(false)
    const [n, setN] = useState(0)
    const [tried, setTried] = useState(false)
    useEffect(() => {
      if (C) return
      let on = true
      setFailed(false)
      get().then((c) => { if (on) setC({ c }) }, () => { if (on) setFailed(true) })
      const again = () => setN((x) => x + 1)
      window.addEventListener('online', again)
      return () => { on = false; window.removeEventListener('online', again) }
    }, [C, n])
    if (C) return <C.c {...(props as unknown as P)} />
    if (failed) return <div className="note info" role="status"><span className="small grow">{what} no se ha podido cargar. Lo demás funciona igual.</span>{/* Safari se queda con el fallo hasta que se recarga la página: si reintentar no basta, se ofrece eso. Lo apuntado ya está guardado. */}<button className="btn ghost small" onClick={() => (tried ? location.reload() : (setTried(true), setFailed(false), setN(n + 1)))}>{tried ? 'Recargar la app' : 'Reintentar'}</button></div>
    return <>{wait}</>
  }
  /** Traerla en un rato libre: después ya no depende de la red. */
  Piece.warm = () => void get().catch(() => undefined)
  return Piece
}
