import type { Exercise, Exposure, Goal, Level, Prescription } from '../types'
import { cardioPrescription, doseGuide, doseTag, isHard } from '../cardio'
import { timeRangeLabel } from '../util'
import { isLoadedDynamic, isPushUp, isWeightedBasic, isTimeEx, repRange, restSeconds, rirRange, timeRange, warmupSets, type SlotRole } from './params'

export interface PrescriptionContext {
  level: Level
  goal: Goal
  youth?: boolean
  /** Rango elegido para los multiarticulares con peso (ajuste de avanzado). */
  compoundReps?: [number, number]
}

/** Prescripción por defecto (motor 2, tabla 3.2). Todo es editable después. */
export function buildPrescription(ex: Exercise, role: SlotRole, ctx: PrescriptionContext, opts: { reference?: boolean; sets?: number; exposure?: Exposure } = {}): Prescription {
  // Cardio: un bloque de 10–20 minutos, sin series ni descansos.
  if (ex.pattern === 'cardio') return { sets: 1, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 0, warmupSets: 0, timeMinSec: 600, timeMaxSec: 1200, unit: 'time' }
  // Potencia: pocas repeticiones, rápidas, lejos del fallo y con descanso largo. Movilidad: una o dos veces por tiempo.
  if (ex.pattern === 'power') return ex.loadType === 'time' ? { sets: 4, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 120, warmupSets: 0, timeMinSec: 10, timeMaxSec: 20, unit: 'time' } : { sets: 3, repMin: ex.id === 'aceleraciones' ? 1 : 3, repMax: ex.id === 'aceleraciones' ? 1 : 5, rirMin: 0, rirMax: 0, restSec: 120, warmupSets: 0, unit: 'reps' }
  if (ex.pattern === 'mobility') return { sets: 1, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 15, warmupSets: 0, timeMinSec: 30, timeMaxSec: 60, unit: 'time' }
  if (ctx.youth) return youthPrescription(ex, role)
  const reference = !!opts.reference
  const c = { goal: ctx.goal, level: ctx.level, role, reference, exposure: opts.exposure, compoundReps: ctx.compoundReps }
  const sets = opts.sets ?? (opts.exposure === 'technique' ? 2 : defaultSetsFor(ex, ctx, role, reference))
  if (isTimeEx(ex)) {
    const [tMin, tMax] = timeRange(ex)
    return { sets, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: restSeconds(ex, c), warmupSets: 0, timeMinSec: tMin, timeMaxSec: tMax, unit: 'time' }
  }
  const [repMin, repMax] = repRange(ex, c)
  const rir = rirRange(ex, c) ?? [2, 3]
  return {
    sets,
    repMin,
    repMax,
    rirMin: rir[0],
    rirMax: rir[1],
    restSec: restSeconds(ex, c),
    warmupSets: warmupSets(ctx.level, ex, role, reference),
    unit: 'reps',
    ...(reference ? { reference: true, ...(opts.exposure ? { exposure: opts.exposure } : {}) } : {}),
    ...(reference && isWeightedBasic(ex) ? { note: 'Con lastre cuando te sobren repeticiones. Si aún no llegas, usa ayuda.' } : {}),
  }
}

function defaultSetsFor(ex: Exercise, ctx: PrescriptionContext, role: SlotRole, reference: boolean): number {
  if (isTimeEx(ex)) return ex.id === 'plancha_lateral' ? 1 : 2
  if (reference && ctx.goal === 'strength') return ctx.level === 'beginner' ? 2 : 3
  if (reference && ctx.goal === 'mixed') return 3
  if (ctx.goal === 'general') return 2
  if (role === 'main' && ctx.level !== 'beginner') return 3
  return 2
}

/** Menores (14–17): itinerario separado y supervisado. Técnica primero, sin fallo, 1–2 series (NSCA 2009; AAP 2020). */
function youthPrescription(ex: Exercise, role: SlotRole): Prescription {
  const isTime = isTimeEx(ex)
  return {
    sets: role === 'accessory' ? 1 : 2,
    repMin: isTime ? 0 : ex.category === 'compound' ? 8 : 10,
    repMax: isTime ? 0 : ex.category === 'compound' ? 12 : 15,
    rirMin: isTime ? 0 : 3,
    rirMax: isTime ? 0 : 4,
    restSec: ex.category === 'compound' ? 120 : 90,
    warmupSets: ex.category === 'compound' && isLoadedDynamic(ex) && ex.loadType !== 'band' ? 1 : 0,
    timeMinSec: isTime ? 15 : undefined,
    timeMaxSec: isTime ? 30 : undefined,
    unit: isTime ? 'time' : 'reps',
    note: 'Con supervisión de un adulto cualificado. Sin llegar al fallo.',
  }
}

/**
 * Familiarización (3.1, motor 2): max(1, ceil(series/2)); aprendizaje 8–12 en dinámicos con carga y 6–12 en flexiones
 * (y demás calistenia), salvo rangos base más altos; RIR 3–4. Isométricos: mismo tiempo, sin RIR. No modifica el original.
 * 2.2: las referencias de fuerza con rangos 4–6/6–8 aprenden con 6–8 y margen (carga elegida por la persona; sin 1RM).
 */
export function applyFamiliarization(p0: Prescription, ex: Exercise | undefined): Prescription {
  // Con objetivos por serie, la dosis temporal usa un único grupo (el primero) con la regla habitual; el plan base no cambia.
  const { setGroups: _g, ...p } = p0
  void _g
  const sets = Math.max(1, Math.ceil(p.sets / 2))
  // El cardio, la potencia y la movilidad no llevan «mitad de series»: su dosis de vuelta ya viene elegida al montar el plan.
  // Lo único que cambia al aprender o al volver: lo exigente se hace suave.
  if (ex?.pattern === 'cardio' && isHard(p.cardio)) return cardioPrescription('easy', [20, 30])
  if (ex?.pattern === 'cardio' || ex?.pattern === 'mobility') return p
  if (ex?.pattern === 'power') return { ...p, sets }
  if (!ex || isTimeEx(ex) || p.unit === 'time') return { ...p, sets }
  let repMin = p.repMin
  let repMax = p.repMax
  if (p.reference && p.repMax <= 8) [repMin, repMax] = [6, 8]
  else if (p.repMin < 10) {
    if (isPushUp(ex) || ex.loadType === 'bodyweight') [repMin, repMax] = [6, 12]
    else [repMin, repMax] = [8, 12]
  }
  return { ...p, sets, repMin, repMax, rirMin: 3, rirMax: 4 }
}

/** Familiarización ANTIGUA (motor 1, por semanas): una serie menos y RIR 3–4. Se conserva para versiones antiguas. */
export function applyRamp(p: Prescription): Prescription {
  return { ...p, sets: Math.max(1, p.sets - 1), rirMin: Math.max(p.rirMin, 3), rirMax: Math.max(p.rirMax, 4) }
}

export function isTimePrescription(p: Prescription, ex?: Exercise): boolean {
  return p.unit === 'time' || (!p.unit && ex?.loadType === 'time')
}

export function describePrescription(p: Prescription, ex?: Exercise): string {
  const sets = `${p.sets} ${p.sets === 1 ? 'serie' : 'series'}`
  const time = timeRangeLabel(p.timeMinSec ?? 15, p.timeMaxSec ?? 30)
  if (ex?.pattern === 'cardio' && p.cardio) return `${time} · ${doseTag(p.cardio)}`
  if (ex?.pattern === 'cardio') return p.sets > 1 ? `${p.sets} × ${time}` : time
  if (isTimePrescription(p, ex)) return `${sets} × ${time}${ex?.unilateral ? ' por lado' : ''}`
  if (p.setGroups?.length) return `${p.setGroups.map((g) => `${g.count}×${g.repMin === g.repMax ? g.repMin : `${g.repMin}–${g.repMax}`}`).join(' + ')} rep${ex?.unilateral ? ' por lado' : ''}`
  const reps = p.repMin === p.repMax ? `${p.repMin}` : `${p.repMin}–${p.repMax}`
  return `${sets} × ${reps} rep${ex?.unilateral ? ' por lado' : ''}`
}

/** La dosis en una línea: «3 × 8–12 · RIR 1–3 · descanso 2:00». En las listas el descanso va aparte, con su icono. */
export function shortDose(p: Prescription, ex?: Exercise, withRest = true): string {
  // Con espacio que no parte: «descanso» y su tiempo no se quedan en líneas distintas.
  const rest = withRest ? ` · descanso\u00a0${Math.floor(p.restSec / 60)}:${String(p.restSec % 60).padStart(2, '0')}` : ''
  const side = ex?.unilateral ? ' por lado' : ''
  if (ex?.pattern === 'cardio') return describePrescription(p, ex)
  if (isTimePrescription(p, ex)) return `${p.sets} × ${timeRangeLabel(p.timeMinSec ?? 15, p.timeMaxSec ?? 30)}${side}${rest}`
  const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`)
  const dose = p.setGroups?.length ? p.setGroups.map((g) => `${g.count}×${range(g.repMin, g.repMax)}`).join(' + ') : `${p.sets} × ${range(p.repMin, p.repMax)}`
  if (ex?.pattern === 'power') return `${dose}${side} rápidas${rest}`
  return `${dose}${side} · RIR\u00a0${range(p.rirMin, p.rirMax)}${rest}`
}

/** Texto de esfuerzo objetivo. Isométricos: sin RIR (F3). */
export function describeRir(p: Prescription, ex?: Exercise): string {
  if (ex?.pattern === 'cardio') return p.cardio ? doseGuide(p.cardio) : 'a un ritmo en el que puedas hablar'
  if (ex?.pattern === 'power') return 'cada una a tope de rápido; para cuando se frene'
  if (ex?.pattern === 'mobility') return 'con tensión, sin dolor'
  if (isTimePrescription(p, ex)) return 'sin RIR (para antes de perder la postura)'
  return p.rirMin === p.rirMax ? `RIR ${p.rirMin}` : `RIR ${p.rirMin}–${p.rirMax}`
}
