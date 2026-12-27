import { sessionMinutes } from './energy'
import { oddDuration } from './stale'
import { sessionRecords, sessionTotals } from './records'
import type { Session } from './types'
import { formatDateLong, formatNumber } from './util'

/** Qué se enseña en la tarjeta (M17). Por defecto, lo mínimo: ni nombre propio de la sesión, ni fecha, ni ejercicios. */
export interface ShareOpts { title: boolean; date: boolean; exercises: boolean; records: boolean }
export const SHARE_DEFAULT: ShareOpts = { title: false, date: false, exercises: false, records: false }

export interface ShareContent { title: string; date: string | null; stats: { value: string; label: string }[]; exercises: string[]; more: number; records: { name: string; value: string }[] }

/** Todo el texto de la imagen sale de aquí. Nunca notas, fotos, lugar, máquina, molestias, sensaciones ni identificadores. */
export function shareContent(s: Session, all: Session[], o: ShareOpts): ShareContent {
  const t = sessionTotals(s)
  // Una duración que no cuadra no se enseña a nadie: antes hay que revisarla.
  const minutes = oddDuration(s) ? 0 : Math.round(sessionMinutes(s))
  const names = [...new Set(s.exercises.filter((e) => e.sets.some((x) => x.kind === 'work' && x.completed)).map((e) => e.nameSnapshot))]
  const recs = o.records ? sessionRecords(s, all, formatNumber).map((r) => ({ name: r.name, value: r.rec.value })) : []
  return {
    title: o.title ? s.title : 'Entrenamiento',
    date: o.date ? formatDateLong(s.date) : null,
    stats: [
      ...(minutes > 0 ? [{ value: `${minutes}`, label: 'minutos' }] : []),
      { value: `${t.sets + t.oneSide}`, label: t.sets + t.oneSide === 1 ? 'serie' : 'series' },
      ...(t.blocks ? [{ value: `${t.blocks}`, label: t.blocks === 1 ? 'bloque' : 'bloques' }] : []),
      ...(t.blocks ? [] : [{ value: `${t.exercises}`, label: t.exercises === 1 ? 'ejercicio' : 'ejercicios' }]),
    ],
    exercises: o.exercises ? names.slice(0, names.length > 8 ? 7 : 8) : [],
    more: o.exercises ? names.length > 8 ? names.length - 7 : 0 : 0,
    records: recs.slice(0, 3),
  }
}
