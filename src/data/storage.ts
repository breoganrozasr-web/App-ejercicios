import { db } from './db'

/** Espacio que el navegador dice que queda para la app. No todos lo dicen, y es una estimación. */
export interface Space { used: number; quota: number; free: number; low: boolean }
/** Por debajo de esto conviene avisar antes de que falle un guardado. */
const LOW_BYTES = 40 * 1048576
export async function spaceLeft(): Promise<Space | null> {
  try {
    const e = await navigator.storage?.estimate?.()
    if (!e?.quota) return null
    const used = e.usage ?? 0
    const free = Math.max(0, e.quota - used)
    return { used, quota: e.quota, free, low: free < LOW_BYTES }
  } catch { return null }
}

/** Lo que llevará una copia hecha ahora. El tamaño es aproximado: se calcula con una muestra, sin montar el archivo entero. */
export interface BackupGuess { sessions: number; routines: number; photos: number; machinePhotos: number; measures: number; bytes: number; photoBytes: number }
export async function guessBackup(): Promise<BackupGuess> {
  const d = db()
  const text = (x: unknown) => JSON.stringify(x).length
  const sample = await d.sessions.orderBy('startedAt').reverse().limit(25).toArray().catch(() => d.sessions.limit(25).toArray())
  const n = await d.sessions.filter((s) => !s.isDemo).count()
  const [versions, photoRows, mPhotos, routines, weights, measures] = await Promise.all([d.routineVersions.toArray(), d.photos.toArray(), d.machinePhotos.toArray(), d.routines.count(), d.bodyweight.count(), d.measurements.count()])
  const photoBytes = photoRows.reduce((a, p) => a + p.dataUrl.length, 0)
  const each = sample.length ? sample.reduce((a, s) => a + text(s), 0) / sample.length : 0
  return {
    sessions: n, routines, photos: photoRows.length, machinePhotos: mPhotos.length, measures: weights + measures, photoBytes,
    bytes: Math.round(each * n + text(versions) + mPhotos.reduce((a, p) => a + text(p), 0) + (weights + measures) * 90 + 4000),
  }
}

/** Qué llevaba la última copia que se exportó desde este móvil. */
export interface LastBackup { at: number; sessions: number; photos: number; photosLeftOut: number; bytes: number }
export const LAST_BACKUP_INFO = 'lastBackupInfo'
