import { useSyncExternalStore } from 'react'
import { getMeta, setMeta } from '../data/repo'

/**
 * Preferencias de aspecto y ayuda (Brasa Plus). Se guardan en la base (viajan en la copia) y, además, en localStorage para
 * pintar ya con ellas al abrir. El tema claro/oscuro sigue donde estaba: es de cada dispositivo.
 */
export type Accent = 'brasa' | 'acero' | 'violeta' | 'oro'
export interface Prefs {
  accent: Accent
  oled: boolean
  /** Marca breve cuando se guarda un récord. */
  celebrate: boolean
  /** Consejos que no son de seguridad. */
  tips: boolean
  /** Hora de salida y minutos que quedan, en el entrenamiento. */
  timeLeft: boolean
  /** 1.20: hitos personales en Objetivos y al terminar. */
  milestones: boolean
  /** 1.20: qué se enseña en Hoy, además del entrenamiento. */
  home: HomeModule[]
}
/** Módulos de Hoy. El entrenamiento, los avisos de seguridad y lo que esté abierto salen siempre. */
export type HomeModule = 'week' | 'exercises' | 'next' | 'goal' | 'progress' | 'record' | 'km' | 'links'
export const HOME_MODULES: { id: HomeModule; name: string; desc: string }[] = [
  { id: 'week', name: 'Semana', desc: 'Los siete días, con lo hecho y lo previsto' },
  { id: 'exercises', name: 'Ejercicios de hoy', desc: 'Los primeros, con sus series' },
  { id: 'next', name: 'Próxima sesión', desc: 'La que viene después de la de hoy' },
  { id: 'goal', name: 'Objetivo principal', desc: 'El último que tocaste, con lo que llevas' },
  { id: 'progress', name: 'Progreso reciente', desc: 'Un indicador de los que has fijado' },
  { id: 'record', name: 'Récord reciente', desc: 'Tu última marca' },
  { id: 'km', name: 'Kilómetros de la semana', desc: 'Con todo lo que tenga distancia' },
  { id: 'links', name: 'Accesos rápidos', desc: 'Organizar la semana, objetivos y rendimiento' },
]
export const DEFAULT_HOME: HomeModule[] = ['week', 'exercises']
export const DEFAULT_PREFS: Prefs = { accent: 'brasa', oled: false, celebrate: true, tips: true, timeLeft: true, milestones: true, home: DEFAULT_HOME }
export const ACCENTS: { id: Accent; name: string }[] = [
  { id: 'brasa', name: 'Brasa' }, { id: 'acero', name: 'Acero' }, { id: 'violeta', name: 'Violeta' }, { id: 'oro', name: 'Oro' },
]
const KEY = 'forja-prefs'
export const PREFS_META = 'prefs'

const clean = (x: unknown): Prefs => {
  const o = (x && typeof x === 'object' ? x : {}) as Partial<Prefs>
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
  return { accent: ACCENTS.some((a) => a.id === o.accent) ? (o.accent as Accent) : 'brasa', oled: bool(o.oled, false), celebrate: bool(o.celebrate, true), tips: bool(o.tips, true), timeLeft: bool(o.timeLeft, true), milestones: bool(o.milestones, true), home: Array.isArray(o.home) ? HOME_MODULES.map((m) => m.id).filter((id) => (o.home as unknown[]).includes(id)) : DEFAULT_HOME }
}

let current: Prefs = (() => { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')) } catch { return DEFAULT_PREFS } })()
const subs = new Set<() => void>()

export type Theme = 'auto' | 'light' | 'dark'
export function getTheme(): Theme {
  try { const t = localStorage.getItem('forja-theme'); return t === 'light' || t === 'dark' ? t : 'auto' } catch { return 'auto' }
}
export function setTheme(t: Theme): void {
  try { if (t === 'auto') localStorage.removeItem('forja-theme'); else localStorage.setItem('forja-theme', t) } catch { /* sin almacenamiento */ }
  applyLook()
}

/** Pone en la página el tema, el acento y el negro puro. La barra del sistema se iguala al fondo. */
export function applyLook(): void {
  const d = document.documentElement.dataset
  const t = getTheme()
  if (t === 'auto') delete d.theme
  else d.theme = t
  if (current.accent === 'brasa') delete d.accent
  else d.accent = current.accent
  if (current.oled) d.oled = ''
  else delete d.oled
  const dark = current.oled ? '#000000' : '#111214'
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const forDark = m.media.includes('dark')
    m.content = t === 'dark' || (t === 'auto' && forDark) ? dark : '#f8f6f2'
  })
}

function put(next: Prefs): void {
  current = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* sin almacenamiento */ }
  applyLook()
  subs.forEach((f) => f())
}
export const getPrefs = (): Prefs => current
export function setPrefs(patch: Partial<Prefs>): void {
  put({ ...current, ...patch })
  // Mientras la base no confirme, consta que lo último está solo aquí: si se cierra la app justo entonces, no se pierde.
  mark(true)
  const mine = current
  void setMeta(PREFS_META, mine).then(() => { if (current === mine) mark(false) }, () => undefined)
}
const PENDING = 'forja-prefs-pendiente'
const mark = (on: boolean) => { try { if (on) localStorage.setItem(PENDING, '1'); else localStorage.removeItem(PENDING) } catch { /* sin almacenamiento */ } }
const isPending = () => { try { return localStorage.getItem(PENDING) === '1' } catch { return false } }
/** Lo guardado en la base manda (al abrir y después de restaurar una copia). */
export async function syncPrefs(): Promise<void> {
  if (isPending()) return setPrefs({})
  const saved = await getMeta<unknown>(PREFS_META, null).catch(() => null)
  if (saved) put(clean(saved))
}
export const usePrefs = (): Prefs => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, getPrefs)
