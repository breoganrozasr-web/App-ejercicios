import { demoUrls } from '../domain/catalog/media'

/** Caché de vídeos e imágenes guardados (contenido con licencia que permite uso offline). Nunca incluye vídeos de YouTube. */
export const DEMO_CACHE = 'forja-demos-v1'

/** Aviso de que lo guardado ha cambiado (se borró o se completó), para quien lo esté contando. */
export const DEMOS_CHANGED = 'forja-dibujos'
const changed = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEMOS_CHANGED)) }

function cachesAvailable(): boolean {
  return typeof caches !== 'undefined'
}

export async function downloadDemos(exerciseIds: string[], onProgress?: (done: number, total: number) => void): Promise<{ ok: number; failed: number }> {
  if (!cachesAvailable()) throw new Error('Este navegador no permite guardar archivos para usar sin conexión.')
  const cache = await caches.open(DEMO_CACHE)
  const urls = demoUrls(exerciseIds)
  let ok = 0
  let failed = 0
  let i = 0
  for (const url of urls) {
    try {
      const hit = await cache.match(url)
      if (!hit) {
        const res = await fetch(url, { cache: 'no-cache' })
        if (!res.ok) throw new Error(String(res.status))
        await cache.put(url, res)
      }
      ok++
    } catch {
      failed++
    }
    onProgress?.(++i, urls.length)
  }
  changed()
  return { ok, failed }
}

export async function demoCacheInfo(): Promise<{ files: number; bytes: number }> {
  if (!cachesAvailable()) return { files: 0, bytes: 0 }
  const cache = await caches.open(DEMO_CACHE)
  const keys = await cache.keys()
  let bytes = 0
  for (const k of keys) {
    const r = await cache.match(k)
    if (!r) continue
    // El tamaño que dice el servidor basta: leer cada archivo entero serían decenas de megas solo para contarlos.
    const said = r.headers.get('content-encoding') ? 0 : Number(r.headers.get('content-length'))
    bytes += said > 0 ? said : (await r.clone().blob()).size
  }
  return { files: keys.length, bytes }
}

export async function cachedUrls(): Promise<Set<string>> {
  if (!cachesAvailable()) return new Set()
  const cache = await caches.open(DEMO_CACHE)
  return new Set((await cache.keys()).map((k) => new URL(k.url).pathname))
}

export async function clearDemos(): Promise<void> {
  if (!cachesAvailable()) return
  await caches.delete(DEMO_CACHE)
  changed()
}

/**
 * Guarda las imágenes y los vídeos de la rutina actual en cuanto hay conexión (unos 5 MB una sola vez, primero las
 * imágenes), para que se vean en un gimnasio sin cobertura sin tener que pulsar nada. No hace nada con el ahorro de datos
 * activo ni si la persona borró lo guardado.
 */
export async function keepRoutineMedia(exerciseIds: string[], allowed: boolean): Promise<void> {
  const conn = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!allowed || !exerciseIds.length || !cachesAvailable() || !navigator.onLine || conn?.saveData) return
  try {
    await downloadDemos([...new Set(exerciseIds)])
  } catch {
    /* sin espacio o sin conexión: se reintenta al volver a abrir la app */
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
  return `${(n / 1024 ** 3).toFixed(1).replace('.', ',')} GB`
}

/** Estado sin conexión de una lista de ejercicios: comprueba la caché real y el service worker (no navigator.onLine). */
export async function routineOfflineStatus(exerciseIds: string[]): Promise<{ total: number; local: number; prepared: number; appCached: boolean }> {
  const ids = [...new Set(exerciseIds)]
  const cached = await cachedUrls()
  let local = 0
  let prepared = 0
  for (const id of ids) {
    const urls = demoUrls([id])
    if (!urls.length) continue
    local++
    if (urls.every((u) => cached.has(new URL(u, location.href).pathname))) prepared++
  }
  let appCached = false
  try {
    // Activo = ya guardó la app entera. La primera vez aún no controla la página, pero la próxima apertura sale de ahí.
    const sw = typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? navigator.serviceWorker.controller ?? (await navigator.serviceWorker.getRegistration())?.active : null
    const names = cachesAvailable() ? await caches.keys() : []
    appCached = !!sw && names.some((n) => n.includes('precache'))
  } catch {
    appCached = false
  }
  return { total: ids.length, local, prepared, appCached }
}
