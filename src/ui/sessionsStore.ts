import { liveQuery, type Subscription } from 'dexie'
import { useSyncExternalStore } from 'react'
import { db } from '../data/db'
import type { Session } from '../domain/types'

/**
 * Todas las sesiones, leídas una sola vez aunque varias piezas de la misma pantalla las necesiten. Sigue siendo una consulta
 * viva (se entera de cualquier cambio) y se apaga cuando nadie la mira: durante el entrenamiento no relee el historial.
 */
let value: Session[] | undefined
let sub: Subscription | null = null
const listeners = new Set<() => void>()
function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  if (!sub) sub = liveQuery(() => db().sessions.toArray()).subscribe({ next: (v) => { value = v; listeners.forEach((f) => f()) }, error: () => { value ??= []; listeners.forEach((f) => f()) } })
  return () => {
    listeners.delete(fn)
    // Al cambiar de pantalla, la siguiente se apunta en el mismo momento: se espera un instante antes de apagarla,
    // también por si la pantalla nueva aún se está trayendo.
    window.setTimeout(() => { if (!listeners.size && sub) { sub.unsubscribe(); sub = null; value = undefined } }, 300)
  }
}
export const useAllSessions = (): Session[] | undefined => useSyncExternalStore(subscribe, () => value)
