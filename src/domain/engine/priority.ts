import { getExercise } from '../catalog'
import type { Goal, Region, RoutineDay } from '../types'
import { REGION_LABEL, directRegions } from './contribution'
import { dayDuration } from './analysis'

/** Qué ha cambiado al marcar una prioridad (1.22). Todo sale de comparar la propuesta con la misma sin prioridades. */
export interface PriorityChange {
  region: Region
  label: string
  before: { sets: number; days: number }
  after: { sets: number; days: number }
  kind: 'more' | 'order' | 'exercises' | 'same'
  text: string
  /** Otros grupos que se quedan con menos series por hacerle sitio. */
  less: { region: Region; label: string; before: number; after: number }[]
}

interface Side { draft: { days: RoutineDay[] }; frequency: { region: Region; direct: number; directDays: number }[]; caps?: Partial<Record<Region, number>> }
const BIG: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'calves']
const plural = (n: number) => `${n} ${n === 1 ? 'serie' : 'series'}`

export function priorityEffect({ wanted, base, now, minutes, goal, dear, possible }: { wanted: Region[]; base: Side; now: Side; minutes: number; goal: Goal; /** Lo que costaba subirla, si no compensaba. */ dear: { gain: number; loss: number } | null; possible: (r: Region) => boolean }): PriorityChange[] {
  const row = (s: Side, r: Region) => { const f = s.frequency.find((x) => x.region === r); return { sets: f?.direct ?? 0, days: f?.directDays ?? 0 } }
  const works = (r: Region) => (e: RoutineDay['exercises'][number]) => directRegions(e.exerciseId).includes(r)
  /** Sitio medio de su primer ejercicio en los días que lo llevan. */
  const place = (s: Side, r: Region) => { const l = s.draft.days.map((d) => d.exercises.findIndex(works(r))).filter((i) => i >= 0); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 99 }
  const names = (s: Side, r: Region) => [...new Set(s.draft.days.flatMap((d) => d.exercises.filter(works(r)).map((e) => e.exerciseId)))]
  const less = BIG.filter((r) => !wanted.includes(r)).map((r) => ({ region: r, label: REGION_LABEL[r], before: row(base, r).sets, after: row(now, r).sets })).filter((x) => x.after < x.before)
  const full = now.draft.days.every((d) => dayDuration(d).minutes >= minutes * 0.9)
  return wanted.map((region) => {
    const label = REGION_LABEL[region], before = row(base, region), after = row(now, region)
    const earlier = place(now, region) < place(base, region) - 1e-9
    const added = names(now, region).filter((id) => !names(base, region).includes(id)).map((id) => getExercise(id)?.name ?? id)
    const first = earlier ? ' Además, se trabaja antes en la sesión.' : ''
    if (after.sets > before.sets) return { region, label, before, after, less, kind: 'more' as const, text: `Antes, ${plural(before.sets)} por semana; ahora, ${after.sets}${after.days > before.days ? `, en ${after.days} ${after.days === 1 ? 'día' : 'días'} en vez de ${before.days}` : ''}.${first}` }
    const cap = now.caps?.[region]
    const why = !after.sets ? (possible(region) ? `En ${minutes} minutos no cabe trabajo directo sin quitar otra cosa.` : 'Con lo que tienes marcado no hay un ejercicio directo para este grupo.')
      : cap !== undefined && after.sets >= cap ? `Ya está en el límite previsto para tu nivel y tu objetivo: ${plural(after.sets)} por semana.`
        : dear ? `Se queda en ${plural(after.sets)} por semana: sumar ${dear.gain === 1 ? 'una serie' : `${dear.gain} series`} les quitaba ${dear.loss} a otros músculos, y no compensa.`
        : goal === 'strength' && ['chest', 'back', 'quads', 'hamstrings', 'glutes'].includes(region) ? `Se queda en ${plural(after.sets)} por semana: en fuerza mandan los básicos.`
          : full || minutes <= 30 ? `Se queda en ${plural(after.sets)} por semana: en ${minutes} minutos no cabe más sin quitar otra cosa.`
            : `Se queda en ${plural(after.sets)} por semana: sumar más pediría otro ejercicio o acercarse demasiado al tope.`
    const act = earlier ? ' Hemos adelantado su sitio en la sesión.' : added.length ? ` Cambia el trabajo: entra ${added[0].charAt(0).toLowerCase() + added[0].slice(1)}.` : after.sets ? (place(now, region) <= 1 ? ' Su sitio tampoco cambia: ya iba de los primeros.' : ' Su sitio en la sesión tampoco cambia.') : ''
    return { region, label, before, after, less, kind: earlier ? 'order' as const : added.length ? 'exercises' as const : 'same' as const, text: why + act }
  })
}
