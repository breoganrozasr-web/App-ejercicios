import { useMemo, useSyncExternalStore } from 'react'

/** Enrutado por hash: funciona en cualquier subruta (GitHub Pages) y sin servidor. */
export interface Route {
  path: string[]
  query: URLSearchParams
}

const decode = (s: string): string => { try { return decodeURIComponent(s) } catch { return s } }

function parse(hash: string): Route {
  const [p, q] = hash.replace(/^#\/?/, '').split('?')
  return { path: p ? p.split('/').map(decode) : [], query: new URLSearchParams(q ?? '') }
}

function subscribe(fn: () => void): () => void {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}

/** La dirección se vuelve a leer al suscribirse: si cambia mientras la app arranca, no se queda en la pantalla anterior. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return useMemo(() => parse(hash), [hash])
}

export function go(path: string, replace = false): void {
  const target = `#/${path.replace(/^\//, '')}`
  if (replace) {
    // Safari conserva el estado de la página que se sustituye, y con él su desplazamiento: se limpia para empezar arriba.
    try { history.replaceState(null, '') } catch { /* sin history */ }
    window.location.replace(target)
  } else window.location.hash = target
}

export function back(fallback = 'hoy'): void {
  if (window.history.length > 1) window.history.back()
  else go(fallback, true)
}

export function href(path: string): string {
  return `#/${path.replace(/^\//, '')}`
}
