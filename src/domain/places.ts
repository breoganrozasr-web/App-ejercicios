import { getExercise, hasEquipment } from './catalog'
import { DEFAULT_INCREMENTS } from './profile'
import type { EquipmentId, Exercise, Gym, Increments, Machine, Profile, Session, SessionExercise } from './types'
import { newId } from './util'

/**
 * Lugares y máquinas (M01–M03). Lo que decide si dos días se comparan sigue siendo `equipmentContext`: aquí solo se elige
 * cuál toca. El lugar de siempre no lo rellena, así que el historial de antes sigue valiendo tal cual.
 */
export const BASE_GYM = 'base'

const FIXED: EquipmentId[] = ['machine', 'cable', 'smith']
/** ¿Los kilos dependen del aparato concreto? Una mancuerna de 20 pesa igual en todas partes; una polea, no. */
export const dependsOnMachine = (ex: Pick<Exercise, 'equipment' | 'loadType'> | undefined): boolean => !!ex && (ex.loadType === 'assisted' || ex.equipment.some((q) => FIXED.includes(q)))

/** El perfil tal como vale en ese lugar: su material y sus saltos de carga. */
export function profileAt(p: Profile, gym: Gym | null | undefined): Profile {
  if (!gym || gym.id === BASE_GYM) return p
  return { ...p, equipment: gym.equipment ?? p.equipment, noEquipment: gym.equipment ? gym.noEquipment : p.noEquipment, increments: gym.increments ?? p.increments ?? DEFAULT_INCREMENTS }
}

/** Nombre estable y distinto de los que ya hay: «Polea 1», y si existe en otro sitio, «Polea 1 · Casa». */
export function uniqueContext(name: string, place: string, used: string[]): string {
  const n = name.trim()
  if (!used.includes(n)) return n
  const two = `${n} · ${place}`
  if (!used.includes(two)) return two
  let k = 2
  while (used.includes(`${two} ${k}`)) k++
  return `${two} ${k}`
}

/** Con qué se comparan los kilos de este ejercicio aquí. Sin valor = como siempre. */
export function contextAt(exerciseId: string, gym: Pick<Gym, 'id' | 'name'> | null | undefined, machine?: Pick<Machine, 'context' | 'name'> | null): string | undefined {
  if (machine?.name) return machine.context ?? machine.name
  if (!gym || gym.id === BASE_GYM || !dependsOnMachine(getExercise(exerciseId))) return undefined
  return gym.name
}

const LOADS = { weightKg: null, assistKg: null, addedKg: null } as const
/** Las series por hacer pierden los kilos: son de otro aparato. Repeticiones, RIR y lo hecho se quedan. */
const clearPending = (e: SessionExercise): SessionExercise => ({
  ...e,
  sets: e.sets.map((x) => (x.completed || x.block?.segments.length ? x : { ...x, ...LOADS, ...(x.block?.draft ? { block: { ...x.block, draft: { ...x.block.draft, weightKg: null } } } : {}) })),
})

/**
 * Cambia el material de un ejercicio. Lo ya hecho con otro aparato se queda con él: si había series hechas y otras por hacer,
 * se parte en dos entradas del mismo ejercicio, como al sustituirlo.
 */
export function changeMaterial(e: SessionExercise, to: { context?: string; machineId?: string; gymId?: string }): SessionExercise[] {
  const same = (e.equipmentContext ?? '') === (to.context ?? '')
  const tag = (x: SessionExercise): SessionExercise => {
    const y: SessionExercise = { ...x, equipmentContext: to.context, machineId: to.machineId, gymId: to.gymId }
    if (to.context === undefined) delete y.equipmentContext
    if (to.machineId === undefined) delete y.machineId
    if (to.gymId === undefined) delete y.gymId
    return y
  }
  const done = e.sets.filter((x) => x.completed || x.block?.segments.length)
  const todo = e.sets.filter((x) => !(x.completed || x.block?.segments.length))
  const work = done.filter((x) => x.kind === 'work')
  // Ponerle nombre a la máquina que ya se estaba usando no separa nada.
  if (same || !work.length || (e.equipmentContext === undefined && e.gymId === to.gymId)) return [same ? tag(e) : work.length ? tag(e) : clearPending(tag(e))]
  if (!todo.some((x) => x.kind === 'work')) return [e]
  return [{ ...e, sets: done }, clearPending(tag({ ...e, uid: newId('se'), sets: todo.filter((x) => x.kind === 'work') }))]
}

export interface MoveLine { name: string; what: 'missing' | 'other_machine' | 'same' }
/** Cambiar de lugar con la sesión abierta: primero se enseña qué pasaría y solo se aplica al aceptar. */
export function moveSession(s: Session, gym: Gym, equipment: EquipmentId[]): { session: Session; lines: MoveLine[] } {
  const lines: MoveLine[] = []
  const gymId = gym.id === BASE_GYM ? undefined : gym.id
  const exercises = s.exercises.flatMap((e) => {
    const ex = getExercise(e.exerciseId)
    if (!e.sets.some((x) => !x.completed)) return [e]
    const here = ex ? hasEquipment(equipment, ex) : true
    const next = changeMaterial(e, { context: contextAt(e.exerciseId, gym), gymId })
    lines.push({ name: e.nameSnapshot, what: !here ? 'missing' : dependsOnMachine(ex) ? 'other_machine' : 'same' })
    return next
  })
  return { session: { ...s, exercises, gymId: gym.id, gymName: gym.name }, lines }
}

/** «Asiento 4 · Respaldo 2»: como mucho una línea en la sesión. */
export function fitText(m: Pick<Machine, 'seat' | 'back' | 'pulley' | 'grip'> | null | undefined): string {
  if (!m) return ''
  return [m.seat && `Asiento ${m.seat}`, m.back && `Respaldo ${m.back}`, m.pulley && `Polea ${m.pulley}`, m.grip && `Agarre ${m.grip}`].filter(Boolean).join(' · ')
}

/** Los saltos que valen ahora mismo en un ejercicio: máquina, después lo puesto en el ejercicio y, si no, el lugar. */
export const stepFor = (machine: Pick<Machine, 'incrementKg'> | null | undefined, own: number | undefined): number | undefined => (machine?.incrementKg && machine.incrementKg > 0 ? machine.incrementKg : own)

export const sameIncrements = (a: Increments, b: Increments): boolean => (['barbellKg', 'dumbbellKg', 'machineKg', 'cableKg', 'barKg'] as const).every((k) => a[k] === b[k])
