import { allExercises, getExercise, hasEquipment } from './catalog'
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from './catalog/exercises'
import { checkScope } from './engine/scope'
import { plain } from './search'
import { cardioPrescription } from './cardio'
import type { CardioKind, IntervalPlan, EquipmentId, Exercise, LoadType, MuscleId, Pattern, Prescription, Profile, RoutineDay, RoutineExercise, RoutineVersion, SessionFocus } from './types'
import { newId } from './util'

/**
 * Compartir una rutina (M22). Un archivo aparte de la copia: solo lleva la estructura. Todo lo que sale y todo lo que entra
 * pasa por una lista de campos permitidos; lo demás no existe. Nunca lleva pesos, notas, fechas, sesiones, perfil ni ids.
 */
export const ROUTINE_FILE_VERSION = 1
export const MAX_ROUTINE_BYTES = 200_000
const LIMITS = { days: 7, exercises: 30, name: 80, sets: 20, reps: 100, rest: 900, sec: 21600, custom: 60 }

export interface SharedCustom { name: string; primary: MuscleId[]; equipment: EquipmentId[]; loadType: LoadType; unilateral: boolean; category: Exercise['category']; pattern: Pattern }
export interface SharedExercise {
  /** Id del catálogo de Forja, o la definición mínima de un ejercicio propio. */
  id?: string
  custom?: SharedCustom
  group?: number
  method?: { method: 'drop' | 'rest_pause'; mode: 'reorganize' | 'extend'; extra: 1 | 2 }
  sets: number; repMin: number; repMax: number; rirMin: number; rirMax: number; restSec: number; warmupSets: number
  timeMinSec?: number; timeMaxSec?: number; unit?: 'reps' | 'time' | 'distance'
  groups?: { count: number; repMin: number; repMax: number; rirMin: number; rirMax: number; restSec: number; label?: 'principal' | 'complementaria' }[]
  /** 1.17: tipo de cardio y sus intervalos. */
  cardio?: { kind: CardioKind; intervals?: IntervalPlan }
}
export interface SharedRoutine { app: 'forja'; type: 'routine'; formatVersion: number; name: string; days: { name: string; weekdays: number[]; exercises: SharedExercise[] }[] }

export class RoutineFileError extends Error {}

const LOADS: LoadType[] = ['barbell_total', 'dumbbell_each', 'machine', 'cable', 'bodyweight', 'assisted', 'band', 'time']
const PATTERNS: Pattern[] = ['squat', 'lunge', 'hinge', 'glute', 'push_h', 'push_v', 'pull_h', 'pull_v', 'lats_iso', 'chest_iso', 'shoulder_lat', 'shoulder_rear', 'traps', 'biceps', 'triceps', 'knee_ext', 'knee_flex', 'hip_abd', 'hip_add', 'calves', 'core_flex', 'core_stab', 'back_ext', 'forearms', 'cardio', 'power', 'mobility']
const MUSCLES = Object.keys(MUSCLE_LABEL) as MuscleId[]
const EQUIPMENT = Object.keys(EQUIPMENT_LABEL) as EquipmentId[]
const doseOf = (p: Prescription) => ({
  sets: p.sets, repMin: p.repMin, repMax: p.repMax, rirMin: p.rirMin, rirMax: p.rirMax, restSec: p.restSec, warmupSets: p.warmupSets,
  ...(p.timeMinSec !== undefined ? { timeMinSec: p.timeMinSec } : {}), ...(p.timeMaxSec !== undefined ? { timeMaxSec: p.timeMaxSec } : {}), ...(p.unit ? { unit: p.unit } : {}),
  ...(p.cardio ? { cardio: { kind: p.cardio.kind, ...(p.cardio.intervals ? { intervals: p.cardio.intervals } : {}) } } : {}),
  ...(p.setGroups?.length ? { groups: p.setGroups.map((g) => ({ count: g.count, repMin: g.repMin, repMax: g.repMax, rirMin: g.rirMin, rirMax: g.rirMax, restSec: g.restSec, ...(g.label ? { label: g.label } : {}) })) } : {}),
})

/** Ejercicios propios de una rutina: antes de compartir, la persona elige cambiarlos o mandar solo su definición mínima. */
export function customsIn(days: RoutineDay[]): Exercise[] {
  const seen = new Map<string, Exercise>()
  for (const d of days) for (const e of d.exercises) { const ex = getExercise(e.exerciseId); if (ex?.custom) seen.set(ex.id, ex) }
  return [...seen.values()]
}

/** `swap`: por cada ejercicio propio, el del catálogo que lo sustituye en el archivo. Sin entrada, va su definición mínima. */
export function exportRoutine(name: string, v: Pick<RoutineVersion, 'days' | 'schedule'>, swap: Record<string, string> = {}): SharedRoutine {
  return {
    app: 'forja', type: 'routine', formatVersion: ROUTINE_FILE_VERSION, name: name.trim().slice(0, LIMITS.name) || 'Rutina',
    days: v.days.map((d) => {
      const groups = [...new Set(d.exercises.map((e) => e.superset).filter((g): g is string => !!g))]
      return {
        name: d.name.slice(0, LIMITS.name),
        weekdays: v.schedule.filter((s) => s.dayId === d.id).map((s) => s.weekday).sort(),
        exercises: d.exercises.map((e) => {
          const ex = getExercise(swap[e.exerciseId] ?? e.exerciseId)
          return {
            ...(ex?.custom ? { custom: { name: ex.name.slice(0, LIMITS.custom), primary: ex.primary, equipment: ex.equipment, loadType: ex.loadType, unilateral: ex.unilateral, category: ex.category, pattern: ex.pattern } } : { id: swap[e.exerciseId] ?? e.exerciseId }),
            ...(e.superset ? { group: groups.indexOf(e.superset) + 1 } : {}),
            ...(e.technique ? { method: { method: e.technique.method, mode: e.technique.mode, extra: e.technique.extra } } : {}),
            ...doseOf(e.prescription),
          }
        }),
      }
    }),
  }
}

// ───────────────────────── Entrada ─────────────────────────

const bad = (m: string): never => { throw new RoutineFileError(m) }
const obj = (x: unknown, m: string): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : bad(m))
const int = (x: unknown, lo: number, hi: number, m: string): number => (typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi ? x : bad(m))
/** Texto corto y sin caracteres de control. React lo escribe como texto: nunca se ejecuta. */
const text = (x: unknown, max: number, m: string): string => {
  if (typeof x !== 'string') return bad(m)
  // eslint-disable-next-line no-control-regex
  const t = x.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()
  return t && t.length <= max ? t : bad(m)
}
const DOSE = 'Hay un ejercicio con series o repeticiones que no se entienden.'
const oneOf = <T extends string>(x: unknown, list: readonly T[], m: string): T => (typeof x === 'string' && (list as readonly string[]).includes(x) ? (x as T) : bad(m))

/** Lee y valida entero antes de devolver nada. Lanza `RoutineFileError` con un texto para la persona. */
export function parseRoutineFile(raw: string): SharedRoutine {
  if (raw.length > MAX_ROUTINE_BYTES) bad('El archivo es demasiado grande para ser una rutina.')
  let j: unknown
  try { j = JSON.parse(raw) } catch { bad('El archivo no se puede leer. Puede que esté incompleto.') }
  const o = obj(j, 'Este archivo no es una rutina de Forja.')
  if ('tables' in o || 'schemaVersion' in o || 'data' in o) bad('Esto es una copia de seguridad, no una rutina. Se recupera en Ajustes → Copia de seguridad.')
  if (o.app !== 'forja' || o.type !== 'routine') bad('Este archivo no es una rutina de Forja.')
  if (o.formatVersion !== ROUTINE_FILE_VERSION) bad(typeof o.formatVersion === 'number' && o.formatVersion > ROUTINE_FILE_VERSION ? 'Esta rutina es de una versión más nueva de Forja. Actualiza la app para abrirla.' : 'No se reconoce la versión de este archivo.')
  if (!Array.isArray(o.days) || !o.days.length || o.days.length > LIMITS.days) bad(`Una rutina lleva de 1 a ${LIMITS.days} días.`)
  const used = new Set<number>()
  return {
    app: 'forja', type: 'routine', formatVersion: ROUTINE_FILE_VERSION, name: text(o.name, LIMITS.name, 'La rutina no tiene un nombre válido.'),
    days: (o.days as unknown[]).map((d0) => {
      const d = obj(d0, 'Hay un día que no se entiende.')
      if (!Array.isArray(d.exercises) || d.exercises.length > LIMITS.exercises) bad(`Un día lleva como mucho ${LIMITS.exercises} ejercicios.`)
      if (!Array.isArray(d.weekdays)) bad('Los días de la semana no se entienden.')
      const weekdays = (d.weekdays as unknown[]).map((w) => int(w, 0, 6, 'Los días de la semana no se entienden.')).filter((w) => !used.has(w) && !!used.add(w))
      return { name: text(d.name, LIMITS.name, 'Hay un día sin nombre.'), weekdays, exercises: (d.exercises as unknown[]).map(readExercise) }
    }),
  }
}

function readExercise(e0: unknown): SharedExercise {
  const e = obj(e0, 'Hay un ejercicio que no se entiende.')
  // Lo que se hace por tiempo o distancia no lleva repeticiones: ahí el cero es normal.
  const least = e.unit === 'time' || e.unit === 'distance' || e.timeMinSec !== undefined ? 0 : 1
  const range = (x: Record<string, unknown>) => {
    const repMin = int(x.repMin, least, LIMITS.reps, DOSE)
    const rirMin = int(x.rirMin, 0, 10, DOSE)
    return { repMin, repMax: int(x.repMax, repMin, LIMITS.reps, DOSE), rirMin, rirMax: int(x.rirMax, rirMin, 10, DOSE), restSec: int(x.restSec, 0, LIMITS.rest, DOSE) }
  }
  const out: SharedExercise = { sets: int(e.sets, 1, LIMITS.sets, DOSE), ...range(e), warmupSets: int(e.warmupSets, 0, 6, DOSE) }
  if (e.custom !== undefined) {
    const c = obj(e.custom, 'Hay un ejercicio propio que no se entiende.')
    const m = 'Hay un ejercicio propio que no se entiende.'
    if (!Array.isArray(c.primary) || !c.primary.length || c.primary.length > 6 || !Array.isArray(c.equipment) || c.equipment.length > 6) bad(m)
    out.custom = { name: text(c.name, LIMITS.custom, m), primary: (c.primary as unknown[]).map((x) => oneOf(x, MUSCLES, m)), equipment: (c.equipment as unknown[]).map((x) => oneOf(x, EQUIPMENT, m)), loadType: oneOf(c.loadType, LOADS, m), unilateral: c.unilateral === true, category: oneOf(c.category, ['compound', 'isolation', 'core'] as const, m), pattern: oneOf(c.pattern, PATTERNS, m) }
  } else out.id = text(e.id, 80, 'Hay un ejercicio sin identificar.')
  if (e.group !== undefined) out.group = int(e.group, 1, LIMITS.exercises, 'Las superseries no se entienden.')
  if (e.method !== undefined) { const t = obj(e.method, DOSE); out.method = { method: oneOf(t.method, ['drop', 'rest_pause'] as const, DOSE), mode: oneOf(t.mode, ['reorganize', 'extend'] as const, DOSE), extra: int(t.extra, 1, 2, DOSE) as 1 | 2 } }
  if (e.unit !== undefined) out.unit = oneOf(e.unit, ['reps', 'time', 'distance'] as const, DOSE)
  if (e.timeMinSec !== undefined || e.timeMaxSec !== undefined) { out.timeMinSec = int(e.timeMinSec, 1, LIMITS.sec, DOSE); out.timeMaxSec = int(e.timeMaxSec, out.timeMinSec, LIMITS.sec, DOSE) }
  if (e.cardio !== undefined) {
    const c = obj(e.cardio, DOSE)
    const kind = oneOf(c.kind, ['recovery', 'easy', 'long', 'steady', 'intervals', 'run_walk'] as const, DOSE)
    if (c.intervals === undefined) out.cardio = { kind }
    else { const p = obj(c.intervals, DOSE); out.cardio = { kind, intervals: { warmupSec: int(p.warmupSec, 0, 3600, DOSE), workSec: int(p.workSec, 5, 3600, DOSE), recoverSec: int(p.recoverSec, 0, 3600, DOSE), reps: int(p.reps, 1, 40, DOSE), blocks: int(p.blocks, 1, 5, DOSE), blockRestSec: int(p.blockRestSec, 0, 1800, DOSE), cooldownSec: int(p.cooldownSec, 0, 3600, DOSE) } } }
  }
  if (e.groups !== undefined) {
    if (!Array.isArray(e.groups) || !e.groups.length || e.groups.length > 6) bad(DOSE)
    out.groups = (e.groups as unknown[]).map((g0) => { const g = obj(g0, DOSE); return { count: int(g.count, 1, LIMITS.sets, DOSE), ...range(g), ...(g.label !== undefined ? { label: oneOf(g.label, ['principal', 'complementaria'] as const, DOSE) } : {}) } })
    if (out.groups.reduce((n, g) => n + g.count, 0) !== out.sets) bad(DOSE)
  }
  return out
}

// ───────────────────────── Vista previa ─────────────────────────

export type ImportIssue = 'unknown' | 'excluded' | 'equipment' | 'custom_new' | 'custom_same'
export interface ImportLine { key: string; day: number; index: number; name: string; exerciseId: string | null; custom: SharedCustom | null; issue: ImportIssue | null; dose: SharedExercise }

const sameCustom = (a: Exercise, c: SharedCustom) => plain(a.name) === plain(c.name) && a.loadType === c.loadType && a.unilateral === c.unilateral

/** Qué se va a encontrar la persona: lo que no existe aquí, lo que tiene excluido y lo que su material no permite. */
export function reviewRoutine(r: SharedRoutine, profile: Profile | null | undefined): ImportLine[] {
  const mine = allExercises().filter((e) => e.custom)
  const excluded = new Set(profile?.excludedExercises ?? [])
  return r.days.flatMap((d, day) => d.exercises.map((e, index): ImportLine => {
    const known = e.custom ? mine.find((x) => sameCustom(x, e.custom as SharedCustom)) : getExercise(e.id as string)
    const issue: ImportIssue | null = e.custom ? (known ? 'custom_same' : 'custom_new') : !known || known.custom ? 'unknown' : excluded.has(known.id) ? 'excluded' : profile && !hasEquipment(profile.equipment, known) ? 'equipment' : null
    return { key: `${day}-${index}`, day, index, name: known?.name ?? e.custom?.name ?? 'Ejercicio que no está en tu app', exerciseId: issue === 'unknown' ? null : known?.id ?? null, custom: e.custom && !known ? e.custom : null, issue, dose: e }
  }))
}

/** Un bloque especial solo entra si la persona puede usarlos: los menores y quien tiene un aviso de salud hacen series normales. */
export const methodsAllowed = (profile: Profile | null | undefined): boolean => !!profile && checkScope(profile).kind === 'adult'

/**
 * Días listos para guardar y los ejercicios propios que hay que crear. `choice`: por línea, el ejercicio elegido, o null para
 * dejarla fuera. No escribe nada: guardar es una sola operación de la base.
 */
export function buildImport(r: SharedRoutine, lines: ImportLine[], choice: Record<string, string | null>, profile: Profile | null | undefined, now = Date.now()): { days: RoutineDay[]; schedule: { weekday: number; dayId: string }[]; customs: Exercise[] } {
  const customs = new Map<string, Exercise>()
  const methods = methodsAllowed(profile)
  const schedule: { weekday: number; dayId: string }[] = []
  const days = r.days.map((d, day): RoutineDay => {
    const id = newId('d')
    for (const weekday of d.weekdays) schedule.push({ weekday, dayId: id })
    const exercises = lines.filter((l) => l.day === day).flatMap((l): RoutineExercise[] => {
      let exerciseId = l.key in choice ? choice[l.key] : l.exerciseId
      if (l.key in choice && choice[l.key] === null) return []
      if (!exerciseId && l.custom) {
        const k = `${plain(l.custom.name)}|${l.custom.loadType}|${l.custom.unilateral}`
        const made = customs.get(k) ?? { id: newId('cx'), name: l.custom.name, synonyms: [], primary: l.custom.primary, secondary: [], equipment: l.custom.equipment, pattern: l.custom.pattern, category: l.custom.category, minLevel: 'beginner', loadType: l.custom.loadType, unilateral: l.custom.unilateral, repProfile: 'moderate', instructions: [], errors: [], media: [], demoStatus: 'pendiente', custom: true, createdAt: now }
        customs.set(k, made)
        exerciseId = made.id
      }
      if (!exerciseId) return []
      const x = l.dose
      return [{
        uid: newId('re'), exerciseId,
        prescription: x.cardio ? { ...cardioPrescription(x.cardio.kind, [(x.timeMinSec ?? 1200) / 60, (x.timeMaxSec ?? 1200) / 60], x.cardio.intervals), sets: x.sets } : {
          sets: x.sets, repMin: x.repMin, repMax: x.repMax, rirMin: x.rirMin, rirMax: x.rirMax, restSec: x.restSec, warmupSets: x.warmupSets,
          ...(x.timeMinSec !== undefined ? { timeMinSec: x.timeMinSec, timeMaxSec: x.timeMaxSec } : {}), ...(x.unit ? { unit: x.unit } : {}),
          ...(x.groups ? { setGroups: x.groups.map((g) => ({ id: newId('g'), ...g })) } : {}),
        },
        ...(x.group ? { superset: `${id}-${x.group}` } : {}),
        ...(x.method && methods ? { technique: x.method } : {}),
      }]
    })
    // Una superserie de uno, porque el otro se quedó fuera, ya no lo es.
    const alone = new Set(exercises.map((e) => e.superset).filter((g) => g && exercises.filter((e) => e.superset === g).length < 2))
    return { id, name: d.name, focus: 'custom' as SessionFocus, exercises: exercises.map((e) => { if (!e.superset || !alone.has(e.superset)) return e; const { superset: _, ...rest } = e; return rest }) }
  })
  return { days, schedule, customs: [...customs.values()] }
}

/** Misma estructura, aunque tenga otro nombre: para avisar de que ya está. */
export const routineSignature = (r: Pick<SharedRoutine, 'days'>): string => JSON.stringify(r.days.map((d) => [d.weekdays, d.exercises.map((e) => { const { id, custom, ...dose } = e; return [id ?? plain(custom?.name ?? ''), Object.entries(dose).sort(([a], [b]) => (a < b ? -1 : 1))] })]))
