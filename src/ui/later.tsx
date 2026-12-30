import { Component, Suspense, lazy, useState, type ComponentType, type ReactNode } from 'react'
import { href } from './router'

/**
 * Pantallas que se cargan aparte (1.21). Al abrir solo hace falta Hoy; el resto llega en cuanto la app está quieta, en orden, y ya no
 * se vuelve a pedir. Sin conexión salen de lo guardado por la app, como todo lo demás.
 */
const queue: (() => Promise<unknown>)[] = []
export function later<M, P extends object>(load: () => Promise<M>, pick: (m: M) => (props: P) => ReactNode): ComponentType<P> {
  let ready: ComponentType<P> | null = null
  const get = () => load().then((m) => { ready = pick(m) as ComponentType<P>; return { default: ready } })
  const Lazy = lazy(get) as unknown as ComponentType<P>
  queue.push(get)
  return function Later(props: P) {
    // Se elige una vez por pantalla abierta: cambiar a mitad la montaría de nuevo y perdería lo escrito.
    const [C] = useState<{ c: ComponentType<P> }>(() => ({ c: ready ?? Lazy }))
    // La espera va aquí dentro y no alrededor de todas: con una sola, React dejaba la pantalla anterior oculta pero viva (con sus
    // relojes y su guardado) hasta que llegaba la nueva. Así, al salir del entrenamiento se cierra y se guarda en el acto.
    return <Suspense fallback={<div className="page" aria-busy="true" />}><C.c {...props} /></Suspense>
  }
}

const idle = (f: () => void) => { const w = window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else window.setTimeout(f, 60) }
let started = false
/** Trae las demás pantallas una a una, en ratos libres. Si una falla (sin red y sin guardar) no pasa nada: se pedirá al abrirla. */
export function preloadScreens(): void {
  if (started) return
  started = true
  // Al final, el dibujo del cuerpo y el de las animaciones: después no dependen de la red.
  queue.push(() => import('./components/BodyMap').then((m) => m.BodyFigure.warm()), () => import('./components/DemoStage').then((m) => m.MotionCanvas.warm()))
  const next = () => { const f = queue.shift(); if (f) idle(() => void f().catch(() => undefined).then(next)) }
  window.setTimeout(next, 700)
}

/** Si una pantalla no se puede abrir, se dice y hay salida. Lo apuntado está en la base, no en la pantalla. */
export class ScreenGuard extends Component<{ children: ReactNode; at: string }, { failed: string | null }> {
  state = { failed: null as string | null }
  static getDerivedStateFromError() { return { failed: 'x' } }
  componentDidUpdate(prev: { at: string }) { if (this.state.failed && prev.at !== this.props.at) this.setState({ failed: null }) }
  componentDidCatch(e: unknown) { console.error('Pantalla', e) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page">
        <div className="empty" role="alert">
          <p><strong>Esta pantalla no se ha podido abrir.</strong><br />Lo que has apuntado está guardado.</p>
          <button className="btn primary" onClick={() => location.reload()}>Volver a cargar</button>
          <a className="btn soft" href={href('hoy')}>Ir a Hoy</a>
        </div>
      </main>
    )
  }
}
