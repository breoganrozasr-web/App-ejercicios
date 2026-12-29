import type { MediaItem } from '../types'
import manifest from './media-manifest.json'
import commons from './media-manifest-commons.json'
import repdb from './media-manifest-repdb.json'
import own from './media-manifest-own.json'
import videos from './media-manifest-video.json'

export const MEDIA_MANIFEST = manifest as unknown as {
  generatedAt: string
  source: { repo: string; commit: string; license: string; licenseUrl: string; author: string }
  excluded: Record<string, string>
  items: MediaItem[]
}

/** Demostraciones de Wikimedia Commons (licencia por archivo; ver docs/CONTENIDOS_Y_LICENCIAS.md). */
export const COMMONS_MANIFEST = commons as unknown as { generatedAt: string; items: MediaItem[] }

/** Dibujos de RepDB (nivel gratuito, con enlace visible; solo los que se usan). */
export const REPDB_MANIFEST = repdb as unknown as { generatedAt: string; items: MediaItem[] }

/** Láminas propias, sacadas de la animación de Forja. */
export const OWN_MANIFEST = own as unknown as { generatedAt: string; items: MediaItem[] }

/** Vídeo corto incluido en la app: en bucle, sin sonido y, una vez guardado, también sin conexión. */
export interface ExerciseClip {
  id: string
  exerciseId: string
  file: string
  poster: string
  bytes: number
  posterBytes: number
  durationMs: number
  author: string
  license: string
  licenseUrl: string
  /** Página del autor o del archivo, para el crédito. */
  sourceUrl: string
  /** Archivo original del que se sacó el recorte. */
  sourceFile: string
  originalUrl?: string
  cut: { start: number; end: number; crop: [number, number, number, number] }
  modifications: string
  /** Diferencia con la ficha (material, apoyo). Se enseña bajo el vídeo. */
  note?: string
}

/** Vídeos de licencia libre (y las fotos de inicio y final de los ejercicios que no tienen dibujo). */
export const VIDEO_MANIFEST = videos as unknown as { generatedAt: string; clips: ExerciseClip[]; stills: MediaItem[] }

const CLIP_BY_EXERCISE = new Map(VIDEO_MANIFEST.clips.map((c) => [c.exerciseId, c]))
export function clipForExercise(exerciseId: string): ExerciseClip | undefined {
  return CLIP_BY_EXERCISE.get(exerciseId)
}

/** Todas las imágenes incluidas en la app. */
export const ALL_MEDIA: MediaItem[] = [...MEDIA_MANIFEST.items, ...COMMONS_MANIFEST.items, ...REPDB_MANIFEST.items, ...VIDEO_MANIFEST.stills, ...OWN_MANIFEST.items]

export const MEDIA_BY_ID: Record<string, MediaItem> = Object.fromEntries(ALL_MEDIA.map((m) => [m.id, m]))
const MEDIA_BY_EXERCISE: Record<string, MediaItem> = Object.fromEntries(ALL_MEDIA.map((m) => [m.exerciseId, m]))

export function mediaForExercise(exerciseId: string): MediaItem | undefined {
  return MEDIA_BY_EXERCISE[exerciseId]
}

/**
 * Qué imagen es el principio de la repetición y cuál el final, según los pasos escritos en cada ficha. La mayoría ya
 * vienen en ese orden; aquí van las que no, las secuencias largas y las posturas fijas (una sola imagen). El número es la
 * posición en `frames`. Revisadas una a una el 16/12/2026.
 */
const ORDER: Record<string, number[]> = {
  // Se empieza con los brazos estirados y se baja al pecho.
  press_banca_barra: [1, 0],
  press_inclinado_barra: [1, 0],
  press_banca_cerrado: [1, 0],
  press_inclinado_multipower: [1, 0],
  // Se empieza con las mancuernas al pecho y se empuja.
  press_banca_mancuernas: [1, 0],
  jalon_pecho: [1, 0],
  jalon_estrecho: [1, 0],
  remo_polea_baja: [1, 0],
  remo_invertido: [1, 0],
  elevaciones_laterales: [1, 0],
  aperturas_posteriores_banda: [1, 0],
  extension_triceps_sobre_cabeza: [1, 0],
  peso_muerto_rumano_mancuernas: [1, 0],
  peso_muerto_rumano_unilateral: [1, 0],
  // Secuencias: de pie (o brazos estirados) y el punto más bajo.
  zancadas_caminando: [0, 1],
  subidas_banco: [0, 2],
  sentadilla_peso_corporal: [10, 0],
  sentadilla_silla: [0, 4],
  zancada_apoyo: [0, 4],
  subida_escalon: [0, 2],
  flexiones_pared: [0, 2],
  // Postura fija.
  plancha_lateral: [0],
}

/** Imágenes de inicio y final (o una sola si la postura se mantiene o solo hay una). */
export function positionsFor(exerciseId: string): string[] {
  const frames = mediaForExercise(exerciseId)?.frames ?? []
  const order = ORDER[exerciseId] ?? (frames.length > 1 ? [0, frames.length - 1] : [0])
  return order.map((i) => frames[i]).filter(Boolean)
}

/** URL absoluta de un recurso de /public respetando la base de despliegue. */
export function assetUrl(path: string): string {
  const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/'
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

/** Todo lo que hace falta para ver esos ejercicios sin conexión: primero las imágenes (pesan poco) y luego los vídeos. */
export function demoUrls(exerciseIds: string[]): string[] {
  const ids = [...new Set(exerciseIds)]
  const clips = ids.map(clipForExercise).filter((c): c is ExerciseClip => !!c)
  return [...new Set([...ids.flatMap(positionsFor), ...clips.map((c) => c.poster), ...clips.map((c) => c.file)])].map(assetUrl)
}

export function demoBytes(exerciseIds: string[]): number {
  return [...new Set(exerciseIds)].reduce((s, id) => {
    const m = mediaForExercise(id)
    const c = clipForExercise(id)
    const images = m?.frames?.length ? ((m.bytes ?? 0) * positionsFor(id).length) / m.frames.length : 0
    return s + images + (c ? c.bytes + c.posterBytes : 0)
  }, 0)
}

/** Extrae el ID de un enlace de YouTube (11 caracteres) o null. No inventa IDs. */
export function youTubeId(url: string): string | null {
  try {
    const u = new URL(url.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    const host = u.hostname.replace(/^www\.|^m\./, '')
    let id: string | null = null
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0]
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v')
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/)
        id = m ? m[2] : null
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
  } catch {
    return null
  }
}

export function youTubeEmbedUrl(id: string): string {
  // Modo de privacidad mejorada y reproducción dentro de la página en iPhone.
  return `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`
}
