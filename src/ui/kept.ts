import { useCallback, useState } from 'react'

const store = new Map<string, unknown>()
/** Como `useState`, pero lo elegido (búsqueda, filtros, selección) sigue ahí al volver a la pantalla. Se olvida al cerrar la app. */
export function useKept<T>(key: string, initial: T): [T, (v: T | ((old: T) => T)) => void] {
  const [v, setV] = useState<T>(() => (store.has(key) ? (store.get(key) as T) : initial))
  const set = useCallback((next: T | ((old: T) => T)) => setV((old) => {
    const x = typeof next === 'function' ? (next as (o: T) => T)(old) : next
    store.set(key, x)
    return x
  }), [key])
  return [v, set]
}
