import { getExercise, hasEquipment } from './catalog'
import { ACTIVITIES, cardioDone, cardioPrescription, isRun, planSec, type CardioDone } from './cardio'
import { cardioName, hasCardio, hasStrength, legLoad, resolve, shownConflicts, weekConflicts, type WeekConflict } from './hybrid'
import { checkScope } from './engine/scope'
import type { CardioKind, IntervalPlan, Prescription, Profile, RoutineDay, RoutineVersion, Session } from './types'
import { addDays } from './util'

/**
 * Programas de cardio por etapas (1.19). Son etapas y no semanas: se pasa a la siguiente cuando la de ahora sale bien, y se puede
 * repetir o volver atrás. No prometen una fecha ni una marca. Entre una etapa y la siguiente cambia una cosa. Los saltos de la
 * carrera más larga se quedan alrededor del 10 %: es una regla prudente de Forja, no una ley (docs/EVIDENCIA-HIBRIDO.md, H11 y H25).
 */
export const PROGRAMS_VERSION = 'p1.0'

export type ProgramId = 'walk' | 'run_walk' | 'run20' | 'run30' | 'first5k' | 'better5k' | 'tenk' | 'base' | 'keep'
export interface Slot { kind: CardioKind; min?: [number, number]; plan?: IntervalPlan; meters?: number }
export interface Stage { name: string; /** Por orden de importancia: con un día se hace la primera; con dos, las dos primeras. */ slots: Slot[] }
export interface CardioProgram {
  id: ProgramId
  name: string
  forWhom: string
  desc: string
  /** Solo corriendo (o en cinta) o con cualquier actividad de resistencia. */
  mode: 'run' | 'any' | 'walk'
  /** Pide base: no se ofrece a quien empieza, vuelve o tiene un aviso de salud. */
  settled?: boolean
  /** No sube: sirve para mantener. */
  flat?: boolean
  stages: Stage[]
}

const rw = (reps: number, work: number, rest: number): Slot => ({ kind: 'run_walk', plan: { warmupSec: 300, workSec: work * 60, recoverSec: rest * 60, reps, blocks: 1, blockRestSec: 0, cooldownSec: 300 } })
const iv = (reps: number, work: number, rest: number): Slot => ({ kind: 'intervals', plan: { warmupSec: 600, workSec: work * 60, recoverSec: rest * 60, reps, blocks: 1, blockRestSec: 0, cooldownSec: 300 } })
const easy = (lo: number, hi = lo + 5): Slot => ({ kind: 'easy', min: [lo, hi] })
const long = (lo: number, hi = lo + 5): Slot => ({ kind: 'long', min: [lo, hi] })
const km = (k: number): Slot => ({ kind: 'long', meters: Math.round(k * 1000) })
const same = (name: string, s: Slot, n = 3): Stage => ({ name, slots: Array.from({ length: n }, () => s) })
const mins = (n: number) => `${n} min seguidos`
const steady = (name: string, m: number, rest = 20): Stage => ({ name, slots: [{ kind: 'long', min: [m, m] }, easy(rest - 5, rest), easy(rest - 5, rest)] })
const dist = (k: number, e: [number, number]): Stage => ({ name: `${String(k).replace('.', ',')} km`, slots: [km(k), easy(...e), easy(...e)] })

export const PROGRAMS: CardioProgram[] = [
  { id: 'walk', name: 'Empezar a caminar', forWhom: 'Quien lleva tiempo parado', desc: 'De 10 a 40 minutos a paso vivo. Primero el hábito; después, el tiempo.', mode: 'walk', stages: [same('10–15 min', easy(10)), same('15–20 min', easy(15)), same('20–25 min', easy(20)), same('25–30 min', easy(25)), { name: 'Una larga', slots: [long(35, 40), easy(25), easy(25)] }] },
  { id: 'run_walk', name: 'Alternar caminar y correr', forWhom: 'Quien empieza a correr o vuelve', desc: 'Ratos cortos de trote con caminata en medio. En cada etapa cambia una cosa: los ratos o el descanso.', mode: 'run', stages: [same('6 × 1 min', rw(6, 1, 2)), same('8 × 1 min', rw(8, 1, 2)), same('8 × 1 min, menos descanso', rw(8, 1, 1.5)), same('6 × 2 min', rw(6, 2, 2)), same('7 × 2 min', rw(7, 2, 2)), same('5 × 3 min', rw(5, 3, 2)), same('6 × 3 min', rw(6, 3, 2))] },
  { id: 'run20', name: 'Correr 20 minutos seguidos', forWhom: 'Quien ya alterna caminar y correr', desc: 'Va alargando los ratos de trote hasta quitar la caminata, sin saltos grandes de una etapa a otra.', mode: 'run', stages: [same('5 × 3 min', rw(5, 3, 2)), same('4 × 4 min', rw(4, 4, 2)), same('3 × 6 min', rw(3, 6, 2)), same('2 × 8 min', rw(2, 8, 2)), same('2 × 9 min', rw(2, 9, 2)), same('2 × 10 min', rw(2, 10, 2)), steady('15 min seguidos', 15, 15), steady(mins(18), 18, 15), steady(mins(20), 20, 15)] },
  { id: 'run30', name: 'Correr 30 minutos seguidos', forWhom: 'Quien ya corre unos 20 minutos', desc: 'Alarga una carrera de la semana y deja las otras cortas y suaves.', mode: 'run', stages: [20, 22, 24, 27, 30].map((m) => steady(mins(m), m)) },
  { id: 'first5k', name: 'Completar mis primeros 5 km', forWhom: 'Quien ya corre unos 20 minutos o 3 km', desc: 'Una carrera por distancia que va creciendo hasta 5 km, sin mirar el ritmo.', mode: 'run', stages: [3, 3.3, 3.6, 4, 4.4, 4.8, 5].map((k) => dist(k, [20, 25])) },
  { id: 'better5k', name: 'Mejorar mi marca de 5 km', forWhom: 'Quien ya completa 5 km con comodidad', desc: 'Una sesión con cambios de ritmo, una larga y una suave. Sin pruebas máximas: la marca la compruebas cuando quieras.', mode: 'run', settled: true, stages: [
    { name: '6 × 1 min', slots: [iv(6, 1, 2), long(40), easy(25)] }, { name: '8 × 1 min', slots: [iv(8, 1, 2), long(40), easy(25)] }, { name: '6 × 2 min', slots: [iv(6, 2, 2), long(40), easy(25)] }, { name: 'Larga de 45', slots: [iv(6, 2, 2), long(45), easy(25)] },
    { name: '5 × 3 min', slots: [iv(5, 3, 2), long(45), easy(25)] }, { name: '4 × 4 min', slots: [iv(4, 4, 2), long(45), easy(25)] }, { name: 'Larga de 50', slots: [iv(4, 4, 2), long(50), easy(25)] }] },
  { id: 'tenk', name: 'Completar 10 km', forWhom: 'Quien ya completa 5 km', desc: 'La carrera larga crece alrededor de un 10 % por etapa; las demás se quedan cortas y suaves.', mode: 'run', settled: true, stages: [5, 5.5, 6, 6.6, 7.2, 7.9, 8.7, 9.5, 10].map((k) => dist(k, [25, 30])) },
  { id: 'base', name: 'Mejorar la resistencia general', forWhom: 'Cualquiera, con la actividad que prefiera', desc: 'Tres sesiones suaves en las que va creciendo una. Vale bici, remo, elíptica, nadar o lo que más te guste.', mode: 'any', stages: [{ name: '20–25 min', slots: [easy(20), easy(20), easy(20)] }, { name: 'Una de 30', slots: [long(30), easy(20), easy(20)] }, { name: 'Una de 35', slots: [long(35), easy(20), easy(20)] }, { name: 'Las otras, 25', slots: [long(35), easy(25), easy(25)] }, { name: 'Una de 40', slots: [long(40), easy(25), easy(25)] }, { name: 'Una de 45', slots: [long(45), easy(25), easy(25)] }] },
  { id: 'keep', name: 'Mantener cardio mientras priorizo las pesas', forWhom: 'Quien quiere músculo o fuerza sin perder el fondo', desc: 'Una o dos sesiones suaves de 20 a 30 minutos. No sube sola.', mode: 'any', flat: true, stages: [{ name: '20–30 min', slots: [easy(20, 30), easy(20, 30)] }] },
]
export const programOf = (id: string | undefined): CardioProgram | undefined => PROGRAMS.find((p) => p.id === id)

/** Ritmo de partida cuando no consta el tuyo, en segundos por kilómetro. Son cifras tranquilas para calcular minutos, no una meta. */
const START_PACE: Record<string, number> = { carrera_exterior: 450, cinta: 450, caminata: 660, caminata_inclinada: 720, bici: 180, bici_exterior: 180, eliptica: 420, remo_ergometro: 330, natacion: 1500 }
/** Entre qué ritmos se cree un dato de esa actividad. En cinta, más de 10:00 por km es andar: no vale para calcular una carrera. */
const BELIEVE: Record<string, [number, number]> = { carrera_exterior: [170, 600], cinta: [170, 600], caminata: [420, 1500], caminata_inclinada: [420, 1800], bici: [70, 400], bici_exterior: [70, 400], eliptica: [150, 900], remo_ergometro: [180, 600], natacion: [600, 3600] }
export const PACE_RULES = { /** Las mismas semanas que mira la revisión del cardio. */ days: 42, /** Sesiones suaves necesarias para usar tu ritmo. */ min: 2, /** Por encima de este esfuerzo no es suave. */ effort: 5, /** Más corto que esto no enseña un ritmo. */ meters: 1000 } as const

/**
 * Ritmo con el que se calcula cuánto va a durar una distancia: la mediana de tus sesiones SUAVES de esa misma actividad en las últimas
 * seis semanas. Se quedan fuera los intervalos, correr y andar, el ritmo moderado, lo que se apuntó por encima de 5 sobre 10 (una
 * carrera o una prueba), lo que no consta como suave ni por el plan ni por el esfuerzo, lo que no lleva tiempo y distancia, y los
 * ritmos imposibles para esa actividad. Con menos de dos, una cifra de partida tranquila.
 */
export function planPace(done: CardioDone[], exerciseId: string, today: string): { secPerKm: number; own: boolean; used: number } {
  const [lo, hi] = BELIEVE[exerciseId] ?? [70, 3600]
  const min = exerciseId === 'natacion' ? 200 : PACE_RULES.meters
  const mine = done.filter((d) => d.exerciseId === exerciseId && d.date >= addDays(today, -PACE_RULES.days) && d.date <= today && isEasyDone(d) && !!d.meters && d.sec > 0 && d.meters >= min)
    .map((d) => (d.sec * 1000) / d.meters!).filter((x) => x >= lo && x <= hi).sort((a, b) => a - b)
  if (mine.length < PACE_RULES.min) return { secPerKm: START_PACE[exerciseId] ?? 450, own: false, used: mine.length }
  const m = mine.length >> 1
  return { secPerKm: Math.round(mine.length % 2 ? mine[m] : (mine[m - 1] + mine[m]) / 2), own: true, used: mine.length }
}
/** ¿Fue suave de verdad? Manda el esfuerzo apuntado; si no lo hay, lo que pedía el plan. Sin ninguno de los dos no se sabe, y no cuenta. */
function isEasyDone(d: CardioDone): boolean {
  if (d.set.cardio?.intervals || d.dose?.intervals || (d.dose && !['easy', 'long', 'recovery'].includes(d.dose.kind))) return false
  return d.set.effort ? d.set.effort <= PACE_RULES.effort : !!d.dose
}

export function slotPrescription(p: CardioProgram, stage: number, slot: number, secPerKm = 450): Prescription {
  const s = p.stages[stage].slots[slot]
  const min: [number, number] = s.min ?? (s.meters ? [Math.max(5, Math.round((s.meters / 1000) * secPerKm * 0.95 / 60)), Math.max(10, Math.round((s.meters / 1000) * secPerKm * 1.1 / 60))] : [0, 0])
  const rx = cardioPrescription(s.kind, min, s.plan)
  return { ...rx, cardio: { ...rx.cardio!, ...(s.meters ? { distanceM: s.meters } : {}), program: { id: p.id, stage, slot } } }
}
/** Minutos de una sesión del programa, por arriba. */
export const slotMinutes = (p: CardioProgram, stage: number, slot: number, secPerKm = 450): number => { const s = p.stages[stage].slots[slot]; return s.plan ? Math.round(planSec(s.plan) / 60) : s.min ? s.min[1] : Math.round(slotPrescription(p, stage, slot, secPerKm).timeMaxSec! / 60) }

export interface ProgramFit { ok: boolean; why: string; /** Etapa en la que se propone empezar, según lo registrado. */ start: number; startWhy: string; /** Última etapa que cabe en los minutos que hay. */ lastFits: number }

/** Si el programa encaja con lo que consta, y por dónde empezar. Nunca lo elige solo. */
export function programFit(p: CardioProgram, profile: Profile, sessions: Session[], today: string): ProgramFit {
  const r = resolve(profile), scope = checkScope(profile)
  const done = cardioDone(sessions).filter((d) => d.date >= addDays(today, -30))
  const pace = planPace(cardioDone(sessions), 'carrera_exterior', today).secPerKm
  let lastFits = -1
  p.stages.forEach((st, i) => { if (lastFits === i - 1 && st.slots.every((_, k) => slotMinutes(p, i, k, pace) + 5 <= Math.max(profile.minutesPerSession, 20))) lastFits = i })
  const base = { start: 0, startWhy: 'Desde el principio: no hay registros recientes que digan otra cosa.', lastFits }
  if (scope.kind !== 'adult') return { ...base, ok: false, why: 'Los programas de cardio son para adultos sin un bloqueo de salud en el perfil.' }
  if ((p.settled || p.mode === 'run') && r.careful) return { ...base, ok: false, why: 'Has indicado algo de salud en tu perfil. Correr lleva impacto y algunos programas, esfuerzo alto: consúltalo antes con un profesional. Caminar y la resistencia general en suave siguen disponibles.' }
  if (p.settled && r.adapting) return { ...base, ok: false, why: 'Estás volviendo de una pausa. Empieza por uno más suave y pásate a este después.' }
  const runs = done.filter((d) => (p.mode === 'run' ? isRun(d.exerciseId) : p.mode === 'walk' ? ['caminata', 'caminata_inclinada', 'cinta'].includes(d.exerciseId) : true) && !d.set.cardio?.intervals)
  const longest = Math.max(0, ...runs.map((d) => d.sec / 60)), far = Math.max(0, ...runs.map((d) => d.meters ?? 0))
  // La etapa más alta cuya sesión larga no pasa de lo ya hecho este mes en más de un 10 %.
  let start = 0
  p.stages.forEach((st, i) => { const s = st.slots[0]; if (s.meters ? far > 0 && s.meters <= far * 1.1 : s.min && s.kind !== 'run_walk' ? longest > 0 && s.min[1] <= longest * 1.1 : false) start = i })
  if (p.flat) start = 0
  const needs = p.id === 'first5k' ? longest >= 18 || far >= 2700 : p.id === 'run30' ? longest >= 18 : p.id === 'tenk' ? far >= 4500 : p.id === 'better5k' ? far >= 4500 || longest >= 28 : true
  return {
    ok: true, lastFits, start, startWhy: start ? `Has hecho hasta ${far ? `${String(Math.round(far / 100) / 10).replace('.', ',')} km` : `${Math.round(longest)} min`} seguidos en el último mes.` : base.startWhy,
    why: needs ? '' : 'No constan carreras así de largas en el último mes. Puedes empezar igual si ya las haces fuera de Forja, o elegir uno anterior.',
  }
}

/** Actividades que valen para un programa con el material que hay, las preferidas delante. */
export function programActivities(p: CardioProgram, profile: Profile): string[] {
  const ok = (id: string) => { const e = getExercise(id); return !!e && hasEquipment(profile.equipment, e) && !profile.excludedExercises.includes(id) }
  const all = ACTIVITIES.map((a) => a.id).filter((id) => (p.mode === 'run' ? isRun(id) : p.mode === 'walk' ? ['caminata', 'cinta', 'caminata_inclinada'].includes(id) : id !== 'otro_cardio')).filter(ok)
  const mine = (profile.sport?.activities ?? []).filter((id) => all.includes(id))
  return [...mine, ...all.filter((id) => !mine.includes(id))]
}

type Week = Pick<RoutineVersion, 'days' | 'schedule'>
export interface Placed<T> { version: T; conflicts: WeekConflict[]; notes: string[] }

/**
 * Pone las sesiones de cardio en la semana. No toca ni una serie de pesas. Primero los días libres que menos pisen a la pierna,
 * dejando uno entero de descanso; lo que no quepa va detrás de las pesas de los días con menos pierna (o delante, si lo que manda
 * es la resistencia). `replace` quita el cardio que hubiera.
 */
export function placeCardio<T extends Week>(v: T, items: { exerciseId: string; prescription: Prescription }[], profile: Profile, opts: { replace?: boolean; cardioFirst?: boolean } = {}): Placed<T> {
  const notes: string[] = []
  const isCardio = (id: string) => getExercise(id)?.pattern === 'cardio'
  let days = v.days.map((d) => ({ ...d, exercises: opts.replace ? d.exercises.filter((e) => !isCardio(e.exerciseId)) : [...d.exercises] }))
  const emptied = opts.replace ? days.filter((d) => !d.exercises.length && hasCardio(v.days.find((x) => x.id === d.id)!)).map((d) => d.id) : []
  days = days.filter((d) => !emptied.includes(d.id))
  let schedule = v.schedule.filter((s) => !emptied.includes(s.dayId))
  const ids = new Set(days.map((d) => d.id))
  const allowed = (w: number) => !profile.sport?.cardioDays || profile.sport.cardioDays.includes(w)
  let k = 1
  const put = (d: RoutineDay[], s: Week['schedule'], id: string, w: number, it: (typeof items)[number]): Week => ({ days: [...d, { id, name: cardioName({ kind: it.prescription.cardio!.kind, exerciseId: it.exerciseId }), focus: 'custom', exercises: [{ uid: `${id}-${it.exerciseId}-0`, exerciseId: it.exerciseId, prescription: it.prescription }] }], schedule: [...s, { weekday: w, dayId: id }].sort((a, b) => a.weekday - b.weekday) })
  const gap = (ws: number[]) => { const u = [...new Set(ws)].sort((a, b) => a - b); return u.length < 2 ? 0 : u.reduce((a, x, i) => a + (((u[(i + 1) % u.length] - x + 7) % 7) || 7) ** 2, 0) }
  const left: (typeof items) = []
  for (const it of items) {
    while (ids.has(`p${k}`)) k++
    const id = `p${k}`
    const used = new Set(schedule.map((s) => s.weekday))
    const free = [0, 1, 2, 3, 4, 5, 6].filter((w) => !used.has(w))
    const mine = schedule.filter((s) => hasCardio(days.find((d) => d.id === s.dayId)!)).map((s) => s.weekday)
    const options = free.length > 1 ? free.map((w) => { const x = put(days, schedule, id, w, it); return { x, w, cost: weekConflicts(x).reduce((a, c) => a + c.weight, 0) * 100 + (allowed(w) ? 0 : 400) + gap([...mine, w]) + gap([...used, w]) * 0.5 } }).sort((a, b) => a.cost - b.cost || a.w - b.w) : []
    if (!options.length) { left.push(it); continue }
    ids.add(id); days = options[0].x.days; schedule = options[0].x.schedule
  }
  for (const it of left) {
    const hard = it.prescription.cardio?.intensity === 'hard'
    const days0 = schedule.map((s) => ({ s, d: days.find((d) => d.id === s.dayId)! })).filter((x) => hasStrength(x.d) && !hasCardio(x.d)).sort((a, b) => legLoad(a.d) - legLoad(b.d) || a.s.weekday - b.s.weekday)
    const to = days0.find((x) => !hard || legLoad(x.d) === 0)
    if (!to) { notes.push(`No cabe «${cardioName({ kind: it.prescription.cardio!.kind, exerciseId: it.exerciseId })}» sin quitar un descanso o cargar un día de pierna: se queda fuera.`); continue }
    let n = 90
    while (to.d.exercises.some((e) => e.uid === `${to.d.id}-${it.exerciseId}-${n}`)) n++
    const e = { uid: `${to.d.id}-${it.exerciseId}-${n}`, exerciseId: it.exerciseId, prescription: it.prescription }
    days = days.map((d) => (d.id === to.d.id ? { ...d, exercises: opts.cardioFirst ? [e, ...d.exercises] : [...d.exercises, e] } : d))
    notes.push(`«${to.d.name}» lleva también cardio, ${opts.cardioFirst ? 'antes' : 'después'} de las pesas. Las series no cambian.`)
  }
  const order = new Map(schedule.map((s, i) => [s.dayId, i]))
  const version = { ...v, days: [...days].sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99)), schedule }
  return { version, conflicts: shownConflicts(version), notes }
}

/** Las sesiones de una etapa para los días que haya, con su actividad. Las suaves pueden ir en otra que canse menos las piernas. */
export function stageItems(p: CardioProgram, stage: number, count: number, main: string, secPerKm = 450, soft?: string): { exerciseId: string; prescription: Prescription }[] {
  const st = p.stages[Math.min(p.stages.length - 1, Math.max(0, stage))], at = p.stages.indexOf(st)
  return Array.from({ length: Math.max(1, Math.min(5, count)) }, (_, i) => {
    const slot = Math.min(i, st.slots.length - 1)
    return { exerciseId: soft && i > 0 && st.slots[slot].kind === 'easy' ? soft : main, prescription: slotPrescription(p, at, slot, secPerKm) }
  })
}
