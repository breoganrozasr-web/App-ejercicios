import { EXERCISES_17 } from '../catalog/exercises17'
import { EXERCISES_18 } from '../catalog/exercises18'
import { EXERCISES_22 } from '../catalog/exercises22'
import { exercisesById, getExercise, hasEquipment } from '../catalog'
import { LEVEL_RANK } from '../catalog/exercises'
import type {
  AdvancedTuning, EquipmentId, Exercise, Exposure, FrequencyPref, Goal, Level, Location, Pattern, Profile, Region, RoutineDay, RoutineExercise, RoutinePlanInfo, RoutineVersion, SessionFocus,
} from '../types'
import { WEEKDAY_NAME, listText, stableHash } from '../util'
import { dayDuration, weeklyRegionVolume, type RegionVolume } from './analysis'
import { BUDGET_REGIONS, DEFAULT_TARGET_REGIONS, REGION_LABEL, contributionOf, directRegions } from './contribution'
import {
  AUTO_SESSION_CAP, ENGINE_VERSION, FAMILIARIZATION_SESSIONS, PRIORITY_CEILING, maxSetsPerExercise, optionalAim, weeklyBudget, type SlotRole,
} from './params'
import { applyFamiliarization, buildPrescription, describePrescription, describeRir, type PrescriptionContext } from './prescription'
import { checkScope } from './scope'
import { prescriptionFor, priorityRegionsOf, targetRegionsFor } from './forProfile'
export { prescriptionFor, priorityRegionsOf, targetRegionsFor }
import { MIN_EXERCISES, balanceWeek, weeklyCap } from './balance'
import { MAX_BASICS, PULLS_FROM_FLOOR, backToBack, basicDaysText, basicProblem, basicsOf, daysThatSeparate, insteadOf, isSbd, kindOf, planBasics, type BasicProblem, type BasicRow, type BasicSlot } from './basics'
import { experienceOf, wantsReturnAdaptation } from '../profile'
import { priorityEffect, type PriorityChange } from './priority'

// ───────────────────────── Tipos públicos ─────────────────────────

export interface GenerateOptions {
  /** Frecuencia elegida desde una alternativa de conflicto. */
  frequencyOverride?: 1 | 2 | 3
  /** Usar este nº de sesiones (de los días disponibles). */
  sessionsOverride?: number
  /** Mantener más días de los que se proponen por nivel (con aviso). */
  acceptManyDays?: boolean
  /** Paso 2 del ajuste de tiempo: una serie menos por ejercicio (mínimo 2) y sin accesorios opcionales. */
  reduceSets?: boolean
  /** Petición explícita de más trabajo: +N series semanales por región prioritaria. Nunca se aplica sola. */
  extraSets?: Partial<Record<Region, number>>
  /** Aceptar el plan con la frecuencia real cuando la pedida no se consigue con el material o el tiempo. */
  acceptRealFrequency?: boolean
  /** Vuelta tras pausa: empezar sin las 4 sesiones de adaptación. */
  skipAdaptation?: boolean
  /**
   * La persona ya completó la fase de Aprendizaje (o está en Progresión): la propuesta empieza con la dosis base, sin otra
   * familiarización de rutina. Los ejercicios nuevos para ella conservan su propio aprendizaje.
   */
  learningDone?: boolean
  /** Básicos con los que probar esta propuesta, sin tocar el perfil. */
  basics?: string[]
  /** No repetir ningún básico en días seguidos, aunque salga menos veces de las pedidas. */
  basicsApart?: boolean
  /** Lo que ya haces cada semana, de tus sesiones (solo lo usa el nivel avanzado). */
  history?: TrainingHistory
}

/** Series directas por semana que vienes haciendo de verdad, contadas en tus sesiones. */
export interface TrainingHistory {
  /** Semanas completas con entrenamientos que se han podido mirar. */
  weeks: number
  sets: Partial<Record<Region, number>>
  /** Más de la mitad de las últimas sesiones acabaron muy duras o empezaron con mucho cansancio. */
  tired: boolean
}
/** Menos de esto no se considera historial: se parte de la base de siempre. */
export const HISTORY_MIN_WEEKS = 3

/** Un básico que se pidió y no ha entrado, con el motivo y lo que se puede hacer. */
export interface MissingBasic { id: string; name: string; reason: BasicProblem | 'time' | 'days'; text: string; alternatives: ConflictAlternative[] }
export interface BasicsReport {
  /** «sbd» = sentadilla, banca y peso muerto; «own» = elegidos por la persona; «auto» = los elige la app. */
  approach: 'sbd' | 'own' | 'auto'
  rows: BasicRow[]
  missing: MissingBasic[]
  notes: string[]
  /** Otras maneras de repartirlos. Nada cambia hasta tocarlas. */
  alternatives: ConflictAlternative[]
}

export interface RoutineDraft {
  name: string
  kind: 'generated' | 'template'
  templateId?: string
  days: RoutineDay[]
  schedule: { weekday: number; dayId: string }[]
  /** Motor 1 (semanas). En versiones nuevas es 0: se usa `familiarization`. */
  rampWeeks: number
  familiarization: { sessions: number; reason: 'beginner' | 'returning' } | null
  plan: RoutinePlanInfo
  rationale: string[]
  warnings: string[]
  engineVersion: string
  youth: boolean
}

export interface FrequencyRow {
  region: Region
  /** Frecuencia pedida para este grupo (null = auto o no es grupo objetivo). */
  desired: number | null
  target: boolean
  directDays: number
  secondaryOnlyDays: number
  direct: number
  estimated: number
}

export interface TimeAdjustment {
  id: 'reduce_sets' | 'add_day'
  label: string
  explanation: string
  options: GenerateOptions
  maxMinutesAfter: number
}

export interface ConflictAlternative {
  label: string
  explanation: string
  options?: GenerateOptions
  /** Cambio que hay que hacer en el perfil (la UI lo pide explícitamente). */
  profileAction?: 'add_days' | 'edit_profile'
  /** Tabla real de la alternativa (calculada generándola), para no prometer lo que no consigue. */
  table?: FrequencyRow[]
  maxMinutes?: number
}

export type GenerateResult =
  | { status: 'ok'; draft: RoutineDraft; notices: string[]; timeAdjustments: TimeAdjustment[]; overBudget: boolean; frequency: FrequencyRow[]; basics?: BasicsReport; caps?: Partial<Record<Region, number>>; priority?: PriorityChange[] }
  | { status: 'conflict'; code: string; message: string; alternatives: ConflictAlternative[] }
  | { status: 'out_of_scope'; reasons: string[]; message: string }

// ───────────────────────── Preferencias de ejercicios ─────────────────────────

/** Orden de preferencia por patrón (de más accesible a más técnico). Se filtra por material, nivel y exclusiones. Desempate estable. */
export const PATTERN_PREFS: Record<Pattern, string[]> = {
  squat: ['prensa', 'sentadilla_banco_mancuernas', 'sentadilla_barra', 'sentadilla_mancuernas', 'sentadilla_multipower', 'prensa_sentada', 'sentadilla_banco_barra', 'sentadilla_sumo_mancuerna', 'sentadilla_banda', 'sentadilla_frontal', 'sentadilla_peso_corporal', 'sentadilla_silla'],
  hinge: ['peso_muerto_rumano_mancuernas', 'peso_muerto_rumano'],
  lunge: ['zancadas_mancuernas', 'subidas_banco', 'zancadas_caminando', 'zancadas_barra', 'zancada_atras_peso_corporal', 'zancada_apoyo', 'subida_escalon'],
  glute: ['puente_gluteo', 'patada_gluteo_polea'],
  back_ext: ['hiperextensiones', 'superman'],
  knee_flex: ['curl_femoral_tumbado', 'curl_femoral_sentado'],
  knee_ext: ['extension_cuadriceps'],
  calves: ['gemelos_maquina_pie', 'gemelos_prensa', 'gemelos_sentado_maquina', 'gemelos_banda', 'gemelos_peso_corporal'],
  shins: ['tibial_anterior'],
  push_h: ['press_pecho_maquina', 'press_banca_mancuernas', 'press_banca_barra', 'press_inclinado_mancuernas', 'press_banca_multipower', 'press_inclinado_barra', 'flexiones', 'flexiones_rodillas', 'flexiones_inclinadas', 'flexiones_pies_elevados', 'flexiones_pared'],
  push_v: ['press_hombro_mancuernas', 'press_hombro_maquina', 'press_militar_barra_sentado', 'press_hombro_unilateral', 'press_arnold'],
  pull_v: ['jalon_pecho', 'jalon_supino', 'jalon_estrecho', 'dominadas_supinas', 'dominadas'],
  pull_h: ['remo_polea_baja', 'remo_mancuerna', 'remo_barra_supino', 'remo_invertido'],
  lats_iso: ['pullover_polea', 'pullover_mancuerna'],
  chest_iso: ['contractor_pecho', 'cruce_poleas', 'aperturas_mancuernas', 'aperturas_banda'],
  shoulder_lat: ['elevaciones_laterales'],
  shoulder_rear: ['pajaros_tumbado', 'aperturas_posteriores_banda'],
  traps: ['encogimientos_mancuernas'],
  biceps: ['curl_mancuernas', 'curl_polea', 'curl_barra_z', 'curl_barra', 'curl_martillo', 'curl_inclinado', 'curl_banda', 'curl_concentrado'],
  triceps: ['extension_triceps_cuerda', 'extension_triceps_polea', 'extension_triceps_sobre_cabeza', 'press_frances', 'patada_triceps'],
  hip_abd: ['abductores_maquina'],
  hip_add: ['aductores_maquina'],
  core_flex: ['crunch_polea', 'encogimientos_abdominales', 'elevacion_cadera_rodillas', 'bicicleta_abdominal', 'elevaciones_piernas'],
  core_stab: ['plancha_frontal', 'plancha_lateral', 'rueda_abdominal_barra'],
  forearms: ['curl_muneca_mancuernas', 'curl_muneca'],
  cardio: [],
  power: [],
  mobility: [],
}

/** Piden mucha fuerza, práctica o un anclaje: la propuesta automática no los elige sola. Se añaden a mano o vienen en una plantilla. */
const BY_HAND = new Set(['curl_nordico', 'buenos_dias', 'peso_muerto_convencional', 'peso_muerto_sumo', 'fondos_paralelas', 'fondos_entre_bancos', 'elevacion_piernas_colgado', 'rueda_abdominal', 'rueda_abdominal_barra', ...EXERCISES_17.map((e) => e.id), ...EXERCISES_18.map((e) => e.id), ...EXERCISES_22.map((e) => e.id)])
/** Trabajo de glúteo para quien lo pide: con carga si hay con qué. */
const HIP_THRUSTS = ['hip_thrust_barra', 'hip_thrust_maquina', 'hip_thrust_multipower', 'puente_gluteo']
/** Variantes para aprender el gesto. */
const EASIER = new Set(['sentadilla_banco_mancuernas', 'sentadilla_banco_barra', 'sentadilla_silla', 'zancada_apoyo', 'subida_escalon', 'flexiones_rodillas', 'flexiones_inclinadas'])

interface Slot {
  pattern: Pattern
  role: SlotRole
  /** ids preferidos (plantillas). '@flexion' = flexión adecuada al nivel. */
  prefer?: string[]
  /** Patrón alternativo si no hay candidato. */
  fallback?: Pattern
  /** Series fijas (plantillas). */
  sets?: number
  /** Referencia de fuerza / pesado del día. */
  reference?: boolean
}

interface Ctx {
  level: Level
  goal: Goal
  youth: boolean
  equipment: EquipmentId[]
  excluded: Set<string>
  priority: Set<Region>
  /** Prioridades que solo cambian el orden: darles más series dejaba menos que sin ellas. */
  lead: Set<Region>
  /** Tope de una prioridad en esta propuesta. */
  limit: Partial<Record<Region, number>>
  minutes: number
  /** Solo con experiencia avanzada. */
  tuning: AdvancedTuning | null
  history: TrainingHistory | null
}

function levelOk(ex: Exercise, ctx: Pick<Ctx, 'youth' | 'level'>): boolean {
  const lvl = ctx.youth ? 'beginner' : ctx.level
  return LEVEL_RANK[ex.minLevel] <= LEVEL_RANK[lvl]
}

/** Tiene imágenes de inicio y final revisadas (desde la 1.10, todos los de la biblioteca). */
export function hasDemo(ex: Exercise): boolean {
  return ex.demoStatus === 'verificada'
}

function expandPrefer(prefer: string[] | undefined, level: Level): string[] {
  const out: string[] = []
  for (const id of prefer ?? []) {
    if (id === '@flexion') out.push(...(level === 'beginner' ? ['flexiones_rodillas', 'flexiones', 'flexiones_inclinadas', 'flexiones_pared'] : ['flexiones', 'flexiones_rodillas', 'flexiones_inclinadas']))
    else out.push(id)
  }
  return out
}

/** Candidatos ordenados para un patrón. Solo ejercicios con demostración, salvo último recurso declarado. */
export function candidatesFor(pattern: Pattern, ctx: Pick<Ctx, 'youth' | 'level' | 'excluded' | 'equipment' | 'goal'>, prefer?: string[], allowPending = false, role: SlotRole = 'accessory'): Exercise[] {
  const ids = [...expandPrefer(prefer, ctx.level), ...PATTERN_PREFS[pattern]]
  const seen = new Set<string>()
  const list: Exercise[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    const ex = getExercise(id)
    if (ex) list.push(ex)
  }
  for (const ex of exercisesById()) if (ex.pattern === pattern && !seen.has(ex.id) && !ex.custom) list.push(ex)
  const all = list.filter((ex) => ex.pattern === pattern && !ex.archived && (allowPending || hasDemo(ex)) && !ctx.excluded.has(ex.id) && levelOk(ex, ctx) && hasEquipment(ctx.equipment, ex) && (!BY_HAND.has(ex.id) || !!prefer?.includes(ex.id)))
  // Con experiencia, las variantes para empezar (a banco, con rodillas, con apoyo) quedan para cuando no hay otra.
  const ok = ctx.level === 'intermediate' && !ctx.youth && !prefer?.length ? [...all.filter((e) => !EASIER.has(e.id)), ...all.filter((e) => EASIER.has(e.id))] : all
  // Fuerza o mixto: en el principal se prioriza la barra si existe (cargas altas), salvo en menores.
  if (!ctx.youth && role === 'main' && (ctx.goal === 'strength' || ctx.goal === 'mixed') && !prefer?.length) {
    return [...ok.filter((e) => e.loadType === 'barbell_total'), ...ok.filter((e) => e.loadType !== 'barbell_total')]
  }
  if (ctx.youth) return [...ok.filter((e) => e.loadType !== 'barbell_total'), ...ok.filter((e) => e.loadType === 'barbell_total')]
  return ok
}

// ───────────────────────── Reparto de días ─────────────────────────

/** Elige k días de los disponibles maximizando la separación mínima (semana circular, incluye domingo→lunes). Determinista. */
export function pickSpacedDays(days: number[], k: number): number[] {
  const sorted = [...new Set(days)].sort((a, b) => a - b)
  if (k >= sorted.length) return sorted
  let best: number[] = []
  let bestScore = -Infinity
  const combo: number[] = []
  const rec = (start: number) => {
    if (combo.length === k) {
      const gaps = combo.map((d, i) => (i < k - 1 ? combo[i + 1] - d : combo[0] + 7 - d))
      const score = Math.min(...gaps) * 100 - gaps.reduce((s, g) => s + (g - 7 / k) ** 2, 0)
      if (score > bestScore + 1e-9) {
        bestScore = score
        best = [...combo]
      }
      return
    }
    for (let i = start; i < sorted.length; i++) {
      combo.push(sorted[i])
      rec(i + 1)
      combo.pop()
    }
  }
  rec(0)
  return best
}

/** Bloques principales: rodilla (cuádriceps/glúteos), cadera (isquios/glúteos), empuje (pecho), tirón (espalda). */
export type Block = 'knee' | 'hip' | 'push' | 'pull'
const BLOCKS: Block[] = ['knee', 'push', 'pull', 'hip']
const BLOCK_REGION: Record<Block, Region> = { knee: 'quads', hip: 'hamstrings', push: 'chest', pull: 'back' }
const STANDARD_DAYS = new Set(['hip,knee,pull,push', 'pull,push', 'hip,knee', 'push', 'pull', 'knee,pull,push', 'hip,pull,push', 'hip,knee,push', 'hip,knee,pull'])

function combos(n: number, k: number): number[][] {
  const out: number[][] = []
  const cur: number[] = []
  const rec = (s: number) => {
    if (cur.length === k) return void out.push([...cur])
    for (let i = s; i < n; i++) {
      cur.push(i)
      rec(i + 1)
      cur.pop()
    }
  }
  rec(0)
  return out
}

/**
 * Asigna cada bloque a exactamente f de las n sesiones. Puntuación: grupos repetidos en días naturales consecutivos
 * (incluye domingo→lunes), equilibrio de tamaño y combinaciones habituales. Determinista (primer mejor).
 */
export function distributeBlocks(n: number, f: number, weekdays: number[], own: Partial<Record<Block, number>> = {}): Block[][] {
  // El reparto solo depende de esto y probar todas las combinaciones es lo más lento del generador: se guarda el resultado.
  const key = `${n}|${f}|${weekdays.join()}|${BLOCKS.map((b) => own[b] ?? '').join()}`
  const known = SPLITS.get(key)
  if (known) return known.map((d) => [...d])
  const made = splitBlocks(n, f, weekdays, own)
  if (SPLITS.size > 300) SPLITS.clear()
  SPLITS.set(key, made)
  return made.map((d) => [...d])
}
const SPLITS = new Map<string, Block[][]>()

function splitBlocks(n: number, f: number, weekdays: number[], own: Partial<Record<Block, number>>): Block[][] {
  const subsetsOf = (b: Block) => combos(n, Math.min(own[b] ?? f, n))
  let best: Block[][] | null = null
  let bestScore = Infinity
  const consecutive: [number, number][] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && weekdays.length === n && (weekdays[i] + 1) % 7 === weekdays[j]) consecutive.push([i, j])
  const mean = BLOCKS.reduce((a, b) => a + Math.min(own[b] ?? f, n), 0) / n
  const [knee, push, pull, hip] = [subsetsOf('knee'), subsetsOf('push'), subsetsOf('pull'), subsetsOf('hip')]
  for (const a of knee) for (const b of push) for (const c of pull) for (const d of hip) {
    const days: Block[][] = Array.from({ length: n }, () => [])
    a.forEach((i) => days[i].push('knee'))
    b.forEach((i) => days[i].push('push'))
    c.forEach((i) => days[i].push('pull'))
    d.forEach((i) => days[i].push('hip'))
    if (days.some((x) => x.length === 0)) continue
    let score = 0
    for (const x of days) score += (x.length - mean) ** 2
    for (const x of days) if (!STANDARD_DAYS.has([...x].sort().join(','))) score += 0.6
    for (const [i, j] of consecutive) score += days[i].filter((x) => days[j].includes(x)).length * 3
    if (score < bestScore - 1e-9) {
      bestScore = score
      best = days.map((x) => BLOCKS.filter((bl) => x.includes(bl)))
    }
  }
  return best ?? []
}

function overlapScore(plan: Block[][], weekdays: number[]): number {
  let s = 0
  for (let i = 0; i < plan.length; i++) for (let j = 0; j < plan.length; j++) if (i !== j && (weekdays[i] + 1) % 7 === weekdays[j]) s += plan[i].filter((x) => plan[j].includes(x)).length
  return s
}

// ───────────────────────── Construcción ─────────────────────────

interface BuiltExercise extends RoutineExercise {
  role: SlotRole
  block?: Block
  region?: Region
}

interface BuiltDay {
  id: string
  weekday: number | null
  blocks: Block[]
  exercises: BuiltExercise[]
  extras: string[]
}

function mk(dayId: string, idx: number, ex: Exercise, role: SlotRole, pctx: PrescriptionContext, opts: { reference?: boolean; exposure?: Exposure; sets?: number; optional?: boolean; block?: Block; region?: Region } = {}): BuiltExercise {
  const prescription = buildPrescription(ex, role, pctx, { reference: opts.reference, exposure: opts.exposure, sets: opts.sets })
  return { uid: `${dayId}-${idx}-${ex.id}`, exerciseId: ex.id, prescription, role, ...(opts.optional ? { optional: true } : {}), block: opts.block, region: opts.region }
}

function clean(re: BuiltExercise): RoutineExercise {
  const out: RoutineExercise = { uid: re.uid, exerciseId: re.exerciseId, prescription: re.prescription }
  if (re.superset) out.superset = re.superset
  if (re.optional) out.optional = true
  return out
}

function toDay(b: BuiltDay, name: string, focus: SessionFocus): RoutineDay {
  return { id: b.id, name, focus, exercises: b.exercises.map(clean) }
}

/**
 * Orden dentro del día: referencias y principales, secundarios, accesorios y, al final, tronco. Cambia el tiempo: las aproximaciones
 * dependen de qué va primero. Una prioridad pasa delante de lo que no es un básico: los multiarticulares del grupo, los primeros; el
 * hombro lateral, tras el principal; y el resto de lo pequeño, tras los multiarticulares, para no llegar a ellos con el brazo cansado.
 */
function inOrder(exercises: BuiltExercise[], priority?: Set<Region>): BuiltExercise[] {
  const heavy: Record<Exposure, number> = { heavy: 0, moderate: 0.1, technique: 0.2 }
  const base = (e: BuiltExercise) => (e.prescription.reference ? heavy[e.prescription.exposure ?? 'heavy'] : e.role === 'main' ? 1 : e.role === 'secondary' ? 2 : directRegions(e.exerciseId).some((r) => r === 'core' || r === 'core_iso') ? 4 : 3)
  const rank = (e: BuiltExercise) => {
    const b = base(e)
    if (b < 1 || !priority?.size || !directRegions(e.exerciseId).some((r) => priority.has(r))) return b
    return getExercise(e.exerciseId)?.category === 'compound' ? 0.5 + b / 100 : directRegions(e.exerciseId).includes('delt_side') ? 1.5 : Math.min(b, 2.5)
  }
  return exercises.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e) - rank(b.e) || a.i - b.i).map((x) => x.e)
}

const dayMinutes = (b: BuiltDay) => dayDuration({ id: b.id, name: '', focus: 'custom', exercises: b.exercises }).minutes

function ctxFromProfile(p: Profile, youth: boolean, goalOverride?: Goal, equipmentOverride?: EquipmentId[], history?: TrainingHistory): Ctx {
  const advanced = !youth && experienceOf(p) === 'advanced' && p.level === 'intermediate'
  return {
    level: youth ? 'beginner' : p.level,
    goal: youth ? 'general' : goalOverride ?? p.goal,
    youth,
    equipment: equipmentOverride ?? p.equipment,
    excluded: new Set(p.excludedExercises),
    priority: new Set(priorityRegionsOf(p)),
    lead: new Set(priorityRegionsOf(p)),
    limit: {},
    minutes: p.minutesPerSession,
    tuning: advanced ? p.tuning ?? null : null,
    history: advanced && p.tuning?.useHistory !== false && history && history.weeks >= HISTORY_MIN_WEEKS ? history : null,
  }
}

/** Rango de los multiarticulares elegido por alguien avanzado. */
const repsOf = (t: AdvancedTuning | null): [number, number] | undefined => (t?.compoundReps ? (t.compoundReps.split('-').map(Number) as [number, number]) : undefined)

/**
 * Series por semana de un grupo grande con las que se empieza y hasta las que se completa. Sin ajustes de avanzado, las de siempre.
 * Con historial se parte de lo que ya haces y se deja sitio para un 20 % más, sin pasar de 16: en gente entrenada, sumar sobre lo que
 * cada uno hacía fue mejor que una cifra igual para todos, y mantenerlo también funcionó (RV54).
 */
function volumeOf(region: Region, ctx: Ctx): { start: number; cap: number } {
  const b = weeklyBudget(region, ctx.level, ctx.goal, ctx.priority.has(region))
  const cap0 = weeklyCap(ctx.level, ctx.goal)
  let start = b?.start ?? 4, cap = Math.max(cap0, b?.start ?? 0)
  const done = ctx.history?.sets[region]
  if (done !== undefined && ctx.goal !== 'strength') {
    const usual = Math.min(PRIORITY_CEILING, Math.max(6, Math.round(done)))
    start = usual
    cap = ctx.history!.tired ? usual : Math.min(PRIORITY_CEILING, Math.max(usual, Math.round(done * 1.2)))
  }
  const by = ctx.tuning?.volume === 'less' ? -4 : ctx.tuning?.volume === 'more' ? 2 : 0
  if (by) { cap = Math.min(PRIORITY_CEILING, Math.max(6, cap + by)); start = Math.min(cap, Math.max(4, start + (by < 0 ? -2 : 2))) }
  return { start, cap }
}

/** Ejercicio para un bloque en su k-ésima aparición de la semana. */
function blockPatterns(block: Block, k: number): Pattern[] {
  switch (block) {
    case 'knee': return k % 2 === 0 ? ['squat', 'lunge', 'knee_ext'] : ['lunge', 'squat', 'knee_ext']
    case 'hip': return k % 2 === 0 ? ['hinge', 'knee_flex'] : ['knee_flex', 'hinge']
    case 'push': return ['push_h']
    case 'pull': return k % 2 === 0 ? ['pull_v', 'pull_h'] : ['pull_h', 'pull_v']
  }
}

interface PlanState {
  gaps: Set<string>
  choice: Map<string, string>
  notes: string[]
  /** Avisos que se enseñan junto a la propuesta (no solo en «Por qué está así»). */
  alerts: string[]
}

/** Elige un ejercicio estable para el patrón (mismo ejercicio en la semana para principiantes; variedad intencional moderada en el resto). */
function pickExercise(pattern: Pattern, ctx: Ctx, st: PlanState, used: Set<string>, occurrence: number, prefer?: string[], role: SlotRole = 'secondary'): Exercise | null {
  let cands = candidatesFor(pattern, ctx, prefer, false, role).filter((e) => !used.has(e.id))
  if (!cands.length) {
    cands = candidatesFor(pattern, ctx, prefer, true, role).filter((e) => !used.has(e.id))
  }
  if (!cands.length) return null
  const key = `${pattern}`
  const prev = st.choice.get(key)
  let pick: Exercise
  if (prefer?.length) pick = cands[0]
  else if (ctx.level === 'beginner' || ctx.youth) pick = cands.find((c) => c.id === prev) ?? cands[0]
  else pick = cands[occurrence % Math.min(2, cands.length)]
  if (!st.choice.has(key)) st.choice.set(key, pick.id)
  return pick
}

/** Reparte S series semanales entre k días (mínimo 2 por día con trabajo). */
function splitSets(S: number, k: number, minPerDay = 2): number[] {
  if (k <= 0) return []
  const base = Math.floor(S / k)
  const rem = S - base * k
  return Array.from({ length: k }, (_, i) => Math.max(minPerDay, base + (i < rem ? 1 : 0)))
}

function blockBudget(block: Block, ctx: Ctx, extra: Partial<Record<Region, number>>): number {
  const r = BLOCK_REGION[block]
  return Math.min(ctx.limit[r] ?? 99, budgetOf(r, ctx, extra))
}
function budgetOf(r: Region, ctx: Ctx, extra: Partial<Record<Region, number>>): number {
  const b = weeklyBudget(r, ctx.level, ctx.goal, ctx.priority.has(r))
  if (ctx.tuning || ctx.history) {
    const v = volumeOf(r, ctx)
    return Math.min(PRIORITY_CEILING, v.start + (extra[r] ?? 0))
  }
  const base = b ? b.start : 4
  const add = extra[r] ?? 0
  return Math.min(ctx.priority.has(r) ? PRIORITY_CEILING : Math.max(base, b?.max ?? base), base + add)
}

/** Construye los días a partir del reparto de bloques (músculo, mixto, condición general y menores). */
function buildBlockDays(plan: Block[][], weekdays: number[], ids: string[], ctx: Ctx, pctx: PrescriptionContext, st: PlanState, opts: GenerateOptions, basics: BasicSlot[][] | null = null): BuiltDay[] {
  const days: BuiltDay[] = plan.map((blocks, i) => ({ id: ids[i], weekday: weekdays[i] ?? null, blocks, exercises: [], extras: [] }))
  const maxSets = maxSetsPerExercise()
  const occ: Record<Block, number> = { knee: 0, hip: 0, push: 0, pull: 0 }
  // Series por día de cada bloque según su presupuesto semanal.
  const perDay = new Map<string, number>()
  for (const block of BLOCKS) {
    const dayIdx = days.map((d, i) => (d.blocks.includes(block) ? i : -1)).filter((i) => i >= 0)
    if (!dayIdx.length) continue
    let S = blockBudget(block, ctx, opts.extraSets ?? {})
    // Un solo día semanal: sesión equilibrada y manejable, sin amontonar la dosis de un plan de varios días (3.4).
    if (days.length === 1) S = Math.min(S, ctx.level === 'intermediate' ? 4 : 3)
    if (ctx.youth) S = dayIdx.length * 2
    // Fuerza y músculo: los días con básico llevan sus tres series y el resto del trabajo va a los demás días del grupo.
    const refDays = basics ? dayIdx.filter((i) => basics[i].some((b) => blockOfBasic(b.id) === block && !PULLS_FROM_FLOOR.has(b.id))) : []
    const alloc: number[] = []
    if (refDays.length) {
      const remaining = Math.max(0, S - refDays.length * 3)
      const others = dayIdx.filter((i) => !refDays.includes(i))
      const split = splitSets(remaining, others.length)
      // Si todos sus días llevan básico, lo que falta va detrás del menos pesado: es el accesorio de músculo del grupo.
      const light = refDays.find((i) => basics![i].every((b) => b.exposure !== 'heavy' || blockOfBasic(b.id) !== block)) ?? refDays[refDays.length - 1]
      for (const i of dayIdx) alloc[i] = refDays.includes(i) ? 3 + (!others.length && i === light && remaining >= 2 ? Math.min(maxSets, remaining) : 0) : split[others.indexOf(i)]
    } else {
      const split = splitSets(S, dayIdx.length)
      dayIdx.forEach((i, j) => (alloc[i] = split[j]))
    }
    for (const i of dayIdx) {
      let sets = alloc[i] ?? 2
      if (opts.reduceSets) sets = Math.max(2, sets - 1)
      if (ctx.youth) sets = 2
      perDay.set(`${i}:${block}`, sets)
    }
  }
  // Ejercicios de cada bloque (dividiendo en dos si se supera el máximo por ejercicio).
  // Con experiencia, los días sin básico llevan otra variante: repetirlo sin querer sería una práctica más que no se ha decidido.
  const elsewhere = basics && ctx.level !== 'beginner' ? basics.flat().map((b) => b.id) : []
  const pickOther = (p: Pattern, used: Set<string>, k: number, prefer: string[] | undefined, role: SlotRole) => (elsewhere.length ? pickExercise(p, ctx, st, new Set([...used, ...elsewhere, ...EASIER]), k, prefer, role) : null) ?? pickExercise(p, ctx, st, used, k, prefer, role)
  days.forEach((d, i) => {
    const used = new Set<string>()
    d.blocks.forEach((block, bi) => {
      const sets = perDay.get(`${i}:${block}`) ?? 2
      const k = occ[block]++
      const mine = basics?.[i].filter((b) => blockOfBasic(b.id) === block) ?? []
      if (mine.length) {
        let left = sets
        mine.forEach((b, mi) => {
          const ex = getExercise(b.id)!
          const n = b.exposure === 'technique' || opts.reduceSets ? 2 : 3
          used.add(b.id)
          st.choice.set(ex.pattern, st.choice.get(ex.pattern) ?? b.id)
          d.exercises.push(mk(d.id, d.exercises.length, ex, 'main', pctx, { reference: true, exposure: b.exposure, sets: n, block, region: BLOCK_REGION[block] }))
          if (!PULLS_FROM_FLOOR.has(b.id)) left -= mi ? n : 3
        })
        if (left < 2) return
        // Lo que falta del grupo, con otra variante. Tras un peso muerto desde el suelo, curl femoral: es lo que le falta a los isquios.
        const rest = block === 'hip' ? (['knee_flex', 'hinge'] as Pattern[]) : [...blockPatterns(block, 0)].reverse()
        const ex = rest.map((p) => pickOther(p, used, k, undefined, 'secondary')).find(Boolean)
        if (ex) { used.add(ex.id); d.exercises.push(mk(d.id, d.exercises.length, ex, 'secondary', pctx, { sets: Math.min(maxSets, left), block, region: BLOCK_REGION[block] })) }
        return
      }
      const parts = sets > maxSets ? [Math.ceil(sets / 2), Math.floor(sets / 2)] : [sets]
      // Dos ejercicios del mismo bloque: el «principal» del patrón base primero (sentadilla antes que zancada).
      const patterns = parts.length > 1 ? blockPatterns(block, 0) : blockPatterns(block, k)
      const bodyweightOnly = ctx.equipment.every((e) => e === 'chair' || e === 'wall' || e === 'step')
      parts.forEach((partSets, pi) => {
        let ex: Exercise | null = null
        const role: SlotRole = bi === 0 && pi === 0 ? 'main' : 'secondary'
        for (const pattern of pi === 0 ? patterns : [patterns[1] ?? patterns[0], patterns[0]]) {
          ex = pickOther(pattern, used, k + pi, block === 'push' && pattern === 'push_h' && bodyweightOnly ? ['@flexion'] : undefined, role)
          if (ex) break
        }
        if (!ex && block === 'hip') {
          // Sin bisagra ni curl femoral: el puente cubre glúteos, NO los isquios (se avisa).
          ex = pickExercise('glute', ctx, st, used, k)
          st.gaps.add('hip_hams')
        }
        if (!ex) {
          st.gaps.add(block)
          return
        }
        used.add(ex.id)
        d.exercises.push(mk(d.id, d.exercises.length, ex, role, pctx, { sets: ctx.youth ? undefined : partSets, block, region: BLOCK_REGION[block] }))
      })
    })
    // El press de hombro no pertenece a ningún grupo grande: va aparte, en el día que le ha tocado.
    for (const b of basics?.[i].filter((x) => blockOfBasic(x.id) === null) ?? []) {
      d.exercises.push(mk(d.id, d.exercises.length, getExercise(b.id)!, 'main', pctx, { reference: true, exposure: b.exposure, sets: b.exposure === 'technique' || opts.reduceSets ? 2 : 3, region: 'delt_front' }))
    }
  })
  return days
}

/** Grupo grande al que pertenece un básico. El press de hombro, a ninguno. */
function blockOfBasic(id: string): Block | null {
  switch (kindOf(id)) {
    case 'squat': return 'knee'
    case 'hinge': return 'hip'
    case 'bench': return 'push'
    case 'pull': return 'pull'
    default: return null
  }
}

/** Añade accesorios opcionales solo si caben en el tiempo indicado (prioridades primero; luego tronco/gemelos; brazos y hombro según nivel). */
function addOptional(days: BuiltDay[], ctx: Ctx, pctx: PrescriptionContext, opts: GenerateOptions): void {
  if (opts.reduceSets) return
  const budget = ctx.minutes
  const fits = (d: BuiltDay) => dayMinutes(d) <= budget
  const tryAdd = (d: BuiltDay, pattern: Pattern, sets: number, region: Region, prefer?: string[]): boolean => {
    const used = new Set(d.exercises.map((e) => e.exerciseId))
    const cands = candidatesFor(pattern, ctx, prefer).filter((e) => !used.has(e.id) && directRegions(e.id).includes(region))
    const ex = cands[0]
    if (!ex) return false
    const re = mk(d.id, d.exercises.length, ex, 'accessory', pctx, { sets: ctx.youth ? undefined : sets, optional: true, region })
    d.exercises.push(re)
    if (!fits(d)) {
      d.exercises.pop()
      return false
    }
    d.extras.push(ex.id)
    return true
  }
  const regionPatterns: Partial<Record<Region, Pattern[]>> = {
    delt_side: ['shoulder_lat'], delt_rear: ['shoulder_rear'], biceps: ['biceps'], triceps: ['triceps'], calves: ['calves'], core: ['core_flex'], core_iso: ['core_stab'], delt_front: ['push_v'], glutes: ['glute'],
  }
  const relatedBlocks: Partial<Record<Region, Block[]>> = { delt_side: ['push'], triceps: ['push'], delt_front: ['push'], delt_rear: ['pull'], biceps: ['pull'], calves: ['knee', 'hip'], glutes: ['knee', 'hip'] }
  const orderDays = (r: Region) => {
    const rel = relatedBlocks[r]
    return [...days].sort((a, b) => {
      const ra = rel ? (a.blocks.some((x) => rel.includes(x)) ? 0 : 1) : 0
      const rb = rel ? (b.blocks.some((x) => rel.includes(x)) ? 0 : 1) : 0
      return ra - rb || dayMinutes(a) - dayMinutes(b) || a.id.localeCompare(b.id)
    })
  }
  const addRegion = (r: Region, aim: number) => {
    let done = 0
    for (const d of orderDays(r)) {
      if (done >= aim) break
      if (d.exercises.some((e) => directRegions(e.exerciseId).includes(r) && e.optional)) continue
      const pats = regionPatterns[r] ?? []
      for (const pat of pats) if (tryAdd(d, pat, Math.min(2, aim - done), r, r === 'glutes' ? HIP_THRUSTS : undefined)) { done += 2; break }
    }
  }
  // 1) Prioridades sin presupuesto propio (hombro lateral/posterior, brazos, gemelos, tronco).
  for (const r of [...ctx.priority].filter((x) => !BUDGET_REGIONS.includes(x)).sort()) addRegion(r, r === 'glutes' ? 4 : optionalAim(r, true, ctx.goal))
  // 2) Tronco y gemelos (2–4 si encajan): rotación de un elemento por día — plancha, plancha lateral, gemelos.
  const rotation: { pattern: Pattern; prefer: string[]; sets: number; region: Region }[] = [
    { pattern: 'core_stab', prefer: ['plancha_frontal'], sets: 2, region: 'core_iso' },
    { pattern: 'core_stab', prefer: ['plancha_lateral'], sets: 1, region: 'core_iso' },
    { pattern: 'calves', prefer: [], sets: 2, region: 'calves' },
  ]
  const n = days.length
  const items = n >= 3 ? rotation : n === 2 ? [rotation[0], rotation[2]] : [rotation[0]]
  items.forEach((it, j) => {
    const d = days[j % n]
    if (it.region === 'calves' && !ctx.priority.has('calves')) {
      // gemelos en un día con pierna si es posible
      const legDay = [...days].reverse().find((x) => x.blocks.some((b) => b === 'knee' || b === 'hip') && !x.extras.length) ?? d
      if (!legDay.exercises.some((e) => directRegions(e.exerciseId).includes('calves'))) tryAdd(legDay, it.pattern, it.sets, it.region, it.prefer)
      return
    }
    if (it.region === 'calves') return
    if (!d.exercises.some((e) => e.exerciseId === it.prefer[0])) tryAdd(d, it.pattern, it.sets, it.region, it.prefer)
  })
  // 3) Músculo/mixto con experiencia: brazos y hombro (2 series) solo si sobra tiempo; nunca para principiantes.
  if (!ctx.youth && ctx.level !== 'beginner' && (ctx.goal === 'hypertrophy' || ctx.goal === 'mixed')) {
    for (const r of ['delt_side', 'triceps', 'biceps', 'delt_rear'] as Region[]) {
      if (ctx.priority.has(r)) continue
      const aim = optionalAim(r, false, ctx.goal)
      if (aim > 0) addRegion(r, aim)
    }
  }
}

function dayName(b: BuiltDay, letter: string): { name: string; focus: SessionFocus } {
  const regions = new Set(b.exercises.flatMap((e) => directRegions(e.exerciseId)))
  const leg = regions.has('quads') || regions.has('hamstrings') || (regions.has('glutes') && !regions.has('chest'))
  const push = regions.has('chest')
  const pull = regions.has('back')
  const trunk = regions.has('core') || regions.has('core_iso')
  let label: string
  let focus: SessionFocus = 'custom'
  if (leg && push && pull) {
    label = 'Cuerpo completo'
    focus = 'full'
  } else if (push && pull && !leg) {
    label = 'Torso'
    focus = 'upper'
  } else if (leg && !push && !pull) {
    label = 'Pierna'
    focus = 'legs'
  } else {
    const parts = [leg ? 'pierna' : '', push ? 'empuje' : '', pull ? 'tirón' : '', trunk ? 'tronco' : ''].filter(Boolean)
    label = cap(parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0] ?? 'Sesión')
    focus = push && !pull && !leg ? 'push' : pull && !push && !leg ? 'pull' : 'custom'
  }
  return { name: `Día ${letter} · ${label}`, focus }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ───────────────────────── Fuerza: referencias primero ─────────────────────────

/** Referencias por defecto si la persona no ha elegido (se marcan como provisionales). */
function defaultReferences(ctx: Ctx): string[] {
  const out: string[] = []
  for (const pattern of ['squat', 'push_h', 'hinge'] as Pattern[]) {
    const c = candidatesFor(pattern, ctx, undefined, false, 'main').find((e) => e.category === 'compound' && e.loadType !== 'bodyweight')
    if (c) out.push(c.id)
  }
  return out
}

export function referenceCandidates(p: Profile): Exercise[] {
  const ctx = ctxFromProfile(p, false)
  const ids = ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional', 'peso_muerto_rumano', 'press_militar_barra_sentado', 'press_militar_pie', 'dominadas', 'peso_muerto_sumo', 'sentadilla_frontal', 'prensa', 'sentadilla_mancuernas', 'press_banca_mancuernas', 'press_pecho_maquina', 'peso_muerto_rumano_mancuernas', 'press_hombro_mancuernas', 'jalon_pecho', 'remo_barra_supino', 'flexiones']
  return ids.map((id) => getExercise(id)).filter((e): e is Exercise => !!e && basicProblem(e.id, ctx) === null)
}

function buildStrengthDays(n: number, weekdays: number[], ids: string[], ctx: Ctx, pctx: PrescriptionContext, basics: BasicSlot[][], st: PlanState, opts: GenerateOptions): BuiltDay[] {
  const days: BuiltDay[] = Array.from({ length: n }, (_, i) => ({ id: ids[i], weekday: weekdays[i] ?? null, blocks: [], exercises: [], extras: [] }))
  days.forEach((d, i) => {
    for (const b of basics[i]) d.exercises.push(mk(d.id, d.exercises.length, getExercise(b.id)!, 'main', pctx, { reference: true, exposure: b.exposure, sets: opts.reduceSets ? 2 : undefined }))
  })
  // Accesorios para cubrir bloques sin referencia (equilibrio básico). No se rellenan dianas de hipertrofia.
  // Ningún grupo grande se queda a cero por falta de tiempo: antes se quita una serie que un grupo (y balanceWeek lo remata).
  const covered = new Set(days.flatMap((d) => d.exercises.flatMap((e) => directRegions(e.exerciseId))))
  const missing = BLOCKS.filter((b) => !covered.has(BLOCK_REGION[b]))
  const occ: Record<Block, number> = { knee: 0, hip: 0, push: 0, pull: 0 }
  const daysWith: Record<Block, number> = { knee: 0, hip: 0, push: 0, pull: 0 }
  for (const d of days) {
    const used = new Set(d.exercises.map((e) => e.exerciseId))
    for (const block of missing) {
      const k = occ[block]++
      let ex: Exercise | null = null
      // Con peso muerto desde el suelo, a los isquios les falta sobre todo flexión de rodilla: el curl, primero.
      for (const pattern of block === 'hip' && basics.flat().some((b) => PULLS_FROM_FLOOR.has(b.id)) ? (['knee_flex', 'hinge'] as Pattern[]) : blockPatterns(block, k)) {
        ex = pickExercise(pattern, ctx, st, used, k)
        if (ex) break
      }
      if (!ex) {
        st.gaps.add(block)
        continue
      }
      const re = mk(d.id, d.exercises.length, ex, 'accessory', pctx, { sets: 2, optional: true, block, region: BLOCK_REGION[block] })
      const before = d.exercises.map((e) => e.prescription.sets)
      d.exercises.push(re)
      trimSets(d, ctx.minutes)
      // Con el grupo ya cubierto dos días, uno que se pase de tiempo sí se puede dejar fuera.
      if (dayMinutes(d) > ctx.minutes && daysWith[block] >= 2) {
        d.exercises.pop()
        d.exercises.forEach((e, i) => { e.prescription.sets = before[i] })
      } else {
        used.add(ex.id)
        daysWith[block]++
      }
    }
    d.blocks = BLOCKS.filter((b) => d.exercises.some((e) => directRegions(e.exerciseId).includes(BLOCK_REGION[b])))
  }
  return days
}

/** Quita series (nunca por debajo de 2) hasta que el día quepa en el tiempo. */
function trimSets(d: BuiltDay, minutes: number): void {
  while (dayMinutes(d) > minutes) {
    const top = Math.max(...d.exercises.map((e) => e.prescription.sets))
    if (top <= 2) break
    const last = [...d.exercises].reverse().find((e) => e.prescription.sets === top)
    if (!last) break
    last.prescription.sets--
  }
}

// ───────────────────────── API principal ─────────────────────────

const GOAL_TEXT: Record<Goal, string> = { hypertrophy: 'ganar músculo', strength: 'ganar fuerza', mixed: 'ganar fuerza y músculo', general: 'estar en forma' }

function frequencyTable(days: RoutineDay[], schedule: { weekday: number; dayId: string }[], targets: Region[], desired: FrequencyPref): FrequencyRow[] {
  const vol = new Map(weeklyRegionVolume({ days, schedule }).map((v) => [v.region, v]))
  const rows: FrequencyRow[] = []
  const order: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'calves', 'core', 'core_iso']
  for (const r of order) {
    const v = vol.get(r) as RegionVolume | undefined
    const target = targets.includes(r)
    rows.push({ region: r, desired: target && desired !== 'auto' ? desired : null, target, directDays: v?.directDays ?? 0, secondaryOnlyDays: v?.secondaryOnlyDays ?? 0, direct: v?.direct ?? 0, estimated: v?.estimated ?? 0 })
  }
  return rows
}

function maxMinutesOf(days: RoutineDay[]): number {
  return Math.max(0, ...days.map((d) => dayDuration(d).minutes))
}

/** Sesiones que se pueden pedir a mano: los días marcados, con un tope según la experiencia. */
export function maxSessionsFor(profile: Pick<Profile, 'days' | 'level'>, youth: boolean): number {
  return Math.min(youth ? 3 : profile.level === 'beginner' ? 4 : 6, new Set(profile.days).size)
}

/**
 * Genera una propuesta (motor 2). No guarda nada: la persona la acepta o no.
 * Mismo perfil + misma versión de reglas = mismo resultado (sin azar; desempates por id).
 */
export function generateRoutine(profile: Profile, options: GenerateOptions = {}): GenerateResult {
  const wanted = priorityRegionsOf(profile)
  if (!wanted.length || checkScope(profile).kind !== 'adult') return generate(profile, options, new Set())
  // La misma propuesta sin prioridades: con ella se compara, y desde ella se cuenta lo que se suma.
  const base = generate({ ...profile, priorityRegions: [], priorityMuscles: [] }, { ...options, extraSets: undefined, acceptRealFrequency: true }, new Set())
  if (base.status !== 'ok') return generate(profile, options, new Set())
  const sets = (x: { frequency: FrequencyRow[] }, g: Region) => x.frequency.find((f) => f.region === g)?.direct ?? 0
  const limit = Object.fromEntries(wanted.map((g) => [g, sets(base, g) + PRIORITY_STEP + (options.extraSets?.[g] ?? 0)])) as Partial<Record<Region, number>>
  const r = generate(profile, options, new Set(), { limit })
  if (r.status !== 'ok') return r
  // Si no gana ninguna serie, o pierde, no se le quita nada a los demás: solo se adelanta su sitio.
  // Tampoco compensa ganar una serie quitando muchas: como mucho, dos de otros por cada una (decisión de Forja).
  const gain = wanted.reduce((a, g) => a + sets(r, g) - sets(base, g), 0)
  const loss = r.frequency.filter((f) => !wanted.includes(f.region)).reduce((a, f) => a + Math.max(0, sets(base, f.region) - f.direct), 0)
  const dear = gain > 0 && loss > gain * 2 + 1
  const worse = wanted.some((g) => sets(r, g) < sets(base, g)) || (gain <= 0 && loss > 0) || dear
  const ordered = worse ? generate(profile, { ...options, acceptRealFrequency: true }, new Set(), { onlyOrder: true }) : r
  const out = ordered.status === 'ok' ? { ...ordered, caps: { ...r.caps, ...ordered.caps } } : r
  const ctx = ctxFromProfile(profile, false)
  return { ...out, priority: priorityEffect({ wanted, base, now: out, minutes: profile.minutesPerSession, goal: profile.goal, dear: dear ? { gain, loss } : null, possible: (g) => exercisesById().some((e) => !e.custom && directRegions(e.id).includes(g) && !ctx.excluded.has(e.id) && levelOk(e, ctx) && hasEquipment(ctx.equipment, e)) }) }
}
/** Lo más que suma sola una prioridad sobre lo que saldría sin ella, en series por semana. Decisión de Forja: un paso, no un salto. */
export const PRIORITY_STEP = 4
interface Pass { onlyOrder?: boolean; limit?: Partial<Record<Region, number>> }

/** `without`: prácticas de básicos que ya se ha visto que no caben en el tiempo («índice del día:ejercicio»). */
function generate(profile: Profile, options: GenerateOptions, without: ReadonlySet<string>, pass: Pass = {}): GenerateResult {
  const scope = checkScope(profile)
  if (scope.kind === 'out') return { status: 'out_of_scope', reasons: scope.reasons, message: scope.message }
  const youth = scope.kind === 'youth'
  const ctx = ctxFromProfile(profile, youth, undefined, undefined, options.history)
  if (pass.onlyOrder) ctx.priority = new Set()
  ctx.limit = pass.limit ?? {}
  const notices: string[] = []
  const available = [...new Set(profile.days)].sort((a, b) => a - b)
  if (!available.length) {
    return { status: 'conflict', code: 'no_days', message: 'No has marcado ningún día disponible.', alternatives: [{ label: 'Elegir días', explanation: 'Marca al menos un día de la semana en tu perfil.', profileAction: 'add_days' }] }
  }

  // 1) Número de sesiones
  const levelCap = youth ? 3 : AUTO_SESSION_CAP[ctx.level]
  const hardCap = Math.min(6, available.length)
  let n: number
  if (options.sessionsOverride) n = Math.min(maxSessionsFor(profile, youth), Math.max(1, options.sessionsOverride))
  else if (options.acceptManyDays) n = maxSessionsFor(profile, youth)
  else n = Math.min(hardCap, levelCap)
  if (available.length > n && !options.sessionsOverride) {
    notices.push(`Usamos ${n} de tus ${available.length} días: ${youth || ctx.level === 'beginner' ? 'al empezar bastan' : 'el resto es descanso'}.`)
  }

  // 2) Frecuencia pedida y grupos a los que se aplica
  const targets = youth ? DEFAULT_TARGET_REGIONS : targetRegionsFor(profile)
  const requested: 1 | 2 | 3 | null = options.frequencyOverride ?? (profile.frequency === 'auto' ? null : profile.frequency)
  const desired: FrequencyPref = requested ?? 'auto'
  if (requested !== null && requested > n && ctx.goal !== 'strength') {
    return frequencyConflict(profile, options, requested, n, available.length, targets)
  }

  const weekdays = pickSpacedDays(available, n)
  const ids = Array.from({ length: n }, (_, i) => `d${i + 1}`)
  const pctx: PrescriptionContext = { level: ctx.level, goal: ctx.goal, youth, compoundReps: repsOf(ctx.tuning) }
  const st: PlanState = { gaps: new Set(), choice: new Map(), notes: [], alerts: [] }

  let built: BuiltDay[]
  let caps: Partial<Record<Region, number>> = {}
  // Básicos: los elegidos que se pueden hacer o, si no hay ninguno, los que elige la app por el material. En jalón, nunca en lugar de la banca.
  const withBasics = !youth && (ctx.goal === 'strength' || ctx.goal === 'mixed')
  const asked = withBasics ? [...new Set(options.basics ?? profile.strengthRefs ?? [])].slice(0, MAX_BASICS) : []
  const own = asked.filter((id) => basicProblem(id, ctx) === null)
  const chosen = own.length > 0
  const refs0 = !withBasics ? [] : chosen ? own : defaultReferences(ctx)
  const refsProvisional = withBasics && !chosen
  let basics: BasicSlot[][] = weekdays.map(() => [])
  const plan0 = { goal: ctx.goal, level: ctx.level, weekdays, ids: refs0, chosen, apart: options.basicsApart, heavyDays: ctx.tuning?.heavyDays, without }
  let f: number
  if (ctx.goal === 'strength' && !youth) {
    basics = planBasics({ ...plan0, wanted: requested })
    built = buildStrengthDays(n, weekdays, ids, ctx, pctx, basics, st, options)
    f = 0
  } else {
    // Auto: cuerpo completo con 1–3 días; torso/pierna con 4; 5 días → frecuencia 3; 6 días → 2.
    const autoF = n <= 3 ? n : n === 4 ? 2 : n === 5 ? 3 : 2
    f = requested ?? autoF
    // Días por grupo elegidos a mano (avanzado). El resto, como siempre.
    const byHand = Object.fromEntries(BLOCKS.flatMap((b) => { const k = ctx.tuning?.regionDays?.[BLOCK_REGION[b]]; return k ? [[b, Math.min(k, n)]] : [] })) as Partial<Record<Block, number>>
    let plan = distributeBlocks(n, f, weekdays, byHand)
    if (requested === null && n >= 2 && overlapScore(plan, weekdays) > 0 && f > 1) {
      // Días seguidos: probar a repartir grupos con una frecuencia menor y quedarse con la que menos repite.
      const alt = distributeBlocks(n, f - 1, weekdays, byHand)
      if (alt.length && overlapScore(alt, weekdays) < overlapScore(plan, weekdays)) {
        plan = alt
        f = f - 1
        notices.push('Tus días disponibles incluyen días seguidos: el reparto evita repetir los mismos grupos en días consecutivos.')
      }
    }
    if (refs0.length) {
      const has = (i: number, id: string) => { const b = blockOfBasic(id); return plan[i].includes(b ?? 'push') }
      basics = planBasics({ ...plan0, daysFor: (id) => plan.map((_, i) => i).filter((i) => has(i, id)) })
    }
    built = buildBlockDays(plan, weekdays, ids, ctx, pctx, st, options, refs0.length ? basics : null)
  }
  if (youth) addYouthCore(built, ctx, pctx)
  else {
    addOptional(built, ctx, pctx, options)
    const b = balanceWeek({
      days: built, level: ctx.level, goal: ctx.goal, minutes: ctx.minutes, priority: ctx.priority, minutesOf: (d) => dayMinutes({ ...d, exercises: inOrder(d.exercises, ctx.lead) }), fill: !options.reduceSets,
      asked: Object.fromEntries(BUDGET_REGIONS.map((r) => [r, (ctx.tuning || ctx.history ? volumeOf(r, ctx).start : weeklyBudget(r, ctx.level, ctx.goal, ctx.priority.has(r))?.start ?? 0) + (options.extraSets?.[r] ?? 0)])),
      limit: ctx.limit,
      ...(ctx.tuning || ctx.history ? { caps: Object.fromEntries(BUDGET_REGIONS.map((r) => [r, volumeOf(r, ctx).cap])) } : {}),
      candidates: (pattern) => candidatesFor(pattern, ctx),
      add: (d, ex, sets, optional) => mk(d.id, d.exercises.length, ex, optional ? 'accessory' : 'secondary', pctx, { sets, optional, region: directRegions(ex.id)[0] }),
    })
    caps = b.caps
    // Un básico que no deja que el día quepa: se quita una práctica (la menos exigente del que se practica más veces) y se vuelve a repartir.
    const cut = withBasics && without.size < 12 ? practiceToCut(built, weekdays, ctx, basics, refs0) : null
    if (cut) return generate(profile, options, new Set([...without, cut]), pass)
    // Mejor un día menos que una sesión de dos ejercicios (salvo que se haya pedido ese número de días o esa frecuencia).
    if (b.tooShort && n > 1 && !options.sessionsOverride && (requested ?? 1) < n) {
      const fewer = generate(profile, { ...options, sessionsOverride: n - 1 }, new Set(), pass)
      if (fewer.status === 'ok' && fewer.draft.days.every((d) => d.exercises.length >= MIN_EXERCISES)) {
        return { ...fewer, notices: dedupe([`Te proponemos ${n - 1} ${n - 1 === 1 ? 'día' : 'días'} en vez de ${n}: así cada sesión tiene al menos tres ejercicios.`, ...fewer.notices]) }
      }
    }
    for (const block of BLOCKS) if (built.some((d) => d.exercises.some((e) => directRegions(e.exerciseId).includes(BLOCK_REGION[block])))) st.gaps.delete(block)
    if (b.tooShort) st.alerts.push('Algún día se queda con menos de tres ejercicios. Prueba con menos días o marca más material.')
    st.alerts.push(...b.notices)
  }

  for (const d of built) {
    d.exercises = inOrder(d.exercises, ctx.lead)
    d.exercises.forEach((e, i) => (e.uid = `${d.id}-${i}-${e.exerciseId}`))
  }

  const homeBodyweight = !st.gaps.has('pull') ? false : ctx.equipment.every((e) => e === 'chair' || e === 'wall' || e === 'step')
  const letters = 'ABCDEF'
  const days: RoutineDay[] = built.map((b, i) => {
    const { name, focus } = dayName(b, letters[i])
    return toDay(b, name, focus)
  })
  const schedule = built.filter((b) => b.weekday !== null).map((b) => ({ weekday: b.weekday as number, dayId: b.id }))
  const table = frequencyTable(days, schedule, targets, desired)

  // 3) Frecuencia pedida no conseguida (material o tiempo): conflicto con la tabla real, salvo que se acepte.
  if (requested !== null && ctx.goal !== 'strength' && !youth && !options.acceptRealFrequency) {
    const short = table.filter((r) => r.target && r.directDays < requested)
    if (short.length) {
      const realAlt: ConflictAlternative = {
        label: 'Seguir con lo que sale',
        explanation: `Se quedan por debajo: ${listText(short.map((r) => `${REGION_LABEL[r.region].toLowerCase()} (${r.directDays})`))}.`,
        options: { ...options, acceptRealFrequency: true },
        table,
        maxMinutes: maxMinutesOf(days),
      }
      const alts: ConflictAlternative[] = [realAlt]
      if (requested > 1) alts.push(previewAlternative(profile, { ...options, frequencyOverride: (requested - 1) as 1 | 2 | 3 }, requested - 1, targets))
      alts.push({ label: 'Revisar mi material o mis días', explanation: 'Quizá falte marcar algo que sí tienes.', profileAction: 'edit_profile' })
      return {
        status: 'conflict',
        code: 'frequency_not_met',
        message: `Pediste entrenar cada grupo ${requested} días, pero con tu material y tu tiempo no todos llegan. ¿Cómo seguimos?`,
        alternatives: alts,
      }
    }
  }

  // 4) Familiarización (desde cero) o adaptación (vuelta tras pausa)
  // Menores: su itinerario ya es de aprendizaje (1–2 series, RIR 3–4); no se le aplican reglas adultas de familiarización.
  const famReason: 'beginner' | 'returning' | null = youth || options.learningDone ? null : ctx.level === 'beginner' ? 'beginner' : !options.skipAdaptation && wantsReturnAdaptation(profile) ? 'returning' : null
  const familiarization = famReason ? { sessions: FAMILIARIZATION_SESSIONS, reason: famReason } : null
  if (options.learningDone && !youth && (ctx.level === 'beginner' || ctx.level === 'returning')) st.notes.push('Ya pasaste el aprendizaje: empiezas con todas las series. En un ejercicio nuevo, la primera vez usa una carga cómoda.')

  const report = withBasics ? basicsReport({ profile, options, days, schedule, asked, chosen, refs: refs0, ctx, weekdays, requested: ctx.goal === 'strength' ? requested : null, dropped: without }) : undefined
  const refs = report ? [...report.rows].sort((a, b) => refs0.indexOf(a.id) - refs0.indexOf(b.id)).map((r) => r.id) : []
  if (ctx.history) st.notes.push(`Las series parten de lo que haces cada semana en tus últimas ${ctx.history.weeks}${ctx.history.tired ? ' y no suben, porque has acabado cansado a menudo' : ', con sitio para un poco más'}.`)
  else if (experienceOf(profile) === 'advanced' && !youth && ctx.goal !== 'strength') st.notes.push('Con nivel avanzado las series son las mismas que con intermedio: todavía no hay semanas suficientes para partir de las tuyas.')
  const plan: RoutinePlanInfo = { engineVersion: ENGINE_VERSION, goal: ctx.goal, level: ctx.level, desiredFrequency: desired, targetRegions: targets, references: refs, minutes: ctx.minutes }
  const draft = finalizeDraft({ days, schedule, ctx, youth, n, f, desired, table, st, refs, refsProvisional, familiarization, plan, homeBodyweight, location: profile.locations, basics: report })

  notices.push(...(report?.missing.map((m) => m.text) ?? []), ...(report?.notes ?? []), ...st.alerts)
  const maxMin = maxMinutesOf(days)
  const overBudget = maxMin > ctx.minutes * 1.05
  const timeAdjustments: TimeAdjustment[] = overBudget ? computeTimeAdjustments(profile, options, available.length > n) : []
  if (youth && maxMin > ctx.minutes) notices.push(`La sesión más larga sale en unos ${Math.round(maxMin)} min y tienes ${ctx.minutes}.`)
  return { status: 'ok', draft, notices: dedupe(notices), timeAdjustments, overBudget, frequency: table, ...(report ? { basics: report } : {}), caps }
}

/** La práctica que sobra en un día que no cabe: solo si ese día lleva dos básicos o más, y antes la de quien se practica más veces. */
function practiceToCut(built: BuiltDay[], weekdays: number[], ctx: Ctx, basics: BasicSlot[][], order: string[]): string | null {
  const times = (id: string) => basics.flat().filter((b) => b.id === id).length
  const cost: Record<Exposure, number> = { technique: 0, moderate: 1, heavy: 2 }
  for (let i = 0; i < weekdays.length; i++) {
    const d = built[i]
    if (!d || basics[i].length < 2 || dayMinutes({ ...d, exercises: inOrder(d.exercises, ctx.lead) }) <= ctx.minutes) continue
    const pick = [...basics[i]].sort((a, b) => Number(times(b.id) > 1) - Number(times(a.id) > 1) || cost[a.exposure] - cost[b.exposure] || order.indexOf(b.id) - order.indexOf(a.id))[0]
    return `${i}:${pick.id}`
  }
  return null
}

const PROBLEM: Record<BasicProblem, string> = { material: 'con tu material no se puede hacer', excluded: 'lo tienes excluido en tu perfil', level: 'pide experiencia con los básicos', unknown: 'no sirve como básico' }

/** Qué ha pasado con los básicos: cuáles van, qué días y con qué exigencia, cuáles se han quedado fuera, por qué y qué se puede hacer. */
function basicsReport(i: { profile: Profile; options: GenerateOptions; days: RoutineDay[]; schedule: { weekday: number; dayId: string }[]; asked: string[]; chosen: boolean; refs: string[]; ctx: Ctx; weekdays: number[]; requested: number | null; dropped: ReadonlySet<string> }): BasicsReport {
  const { ctx, options, asked, refs, weekdays } = i
  const rows = basicsOf(i)
  const placed = new Set(rows.map((r) => r.id))
  const nameOf = (id: string) => getExercise(id)?.name ?? id
  const missing: MissingBasic[] = []
  for (const id of [...asked, ...refs.filter((x) => !asked.includes(x))]) {
    if (placed.has(id)) continue
    const why = basicProblem(id, ctx)
    const alts: ConflictAlternative[] = []
    const rest = (asked.length ? asked : refs).filter((x) => x !== id)
    if (why) {
      const alt = insteadOf(id, ctx, rest)
      if (alt) alts.push({ label: `Poner ${lowerFirst(alt.name)}`, explanation: 'El más parecido que sí puedes hacer.', options: { ...options, basics: (asked.length ? asked : refs).map((x) => (x === id ? alt.id : x)) } })
      if (why !== 'unknown') alts.push({ label: 'Revisar mi perfil', explanation: why === 'excluded' ? 'Puedes volver a permitirlo.' : why === 'level' ? 'Si ya lo dominas, cambia tu experiencia.' : 'Quizá falte marcar algo que sí tienes.', profileAction: 'edit_profile' })
    } else {
      if (rest.length) alts.push({ label: `Dejarlo fuera y seguir con ${listText(rest.map((x) => lowerFirst(nameOf(x))))}`, explanation: 'La propuesta que ves.', options: { ...options, basics: rest } })
      alts.push({ label: 'Más minutos o más días', explanation: 'Con más tiempo por sesión o un día más, cabe.', profileAction: 'edit_profile' })
    }
    missing.push({ id, name: nameOf(id), reason: why ?? 'time', text: why ? `${nameOf(id)} no entra: ${PROBLEM[why]}.` : `${nameOf(id)} no cabe en ${ctx.minutes} minutos sin acortar los descansos.`, alternatives: alts })
  }
  const notes: string[] = [], alternatives: ConflictAlternative[] = []
  const near = backToBack(rows)
  if (near.length) {
    const ids = [...new Set(near.map((x) => x.id))]
    notes.push(`Pediste practicar cada básico ${i.requested} días. Con tus días, ${listText(ids.map((x) => lowerFirst(nameOf(x))))} ${ids.length > 1 ? 'caen' : 'cae'} en días seguidos: el día pegado es ligero.`)
    alternatives.push({ label: 'Sin repetirlos en días seguidos', explanation: 'El reparto que haría la app: menos días de cada uno, con al menos uno por medio.', options: { ...options, basicsApart: true } })
    const other = daysThatSeparate(weekdays, i.requested ?? 2)
    if (other) alternatives.push({ label: 'Cambiar de días', explanation: `Con ${listText(other.map((d) => WEEKDAY_NAME[d]))} no caerían seguidos.`, profileAction: 'edit_profile' })
    if (refs.length > 1) alternatives.push({ label: `Practicar solo ${listText(refs.slice(0, -1).map((x) => lowerFirst(nameOf(x))))}`, explanation: 'Menos básicos y más sitio para cada uno.', options: { ...options, basics: refs.slice(0, -1) } })
  }
  if (i.chosen && !missing.length && [...i.dropped].length) notes.push('Alguna práctica se ha quitado para que el día quepa: todos tus básicos están, con menos repeticiones en la semana.')
  return { approach: !i.chosen ? 'auto' : isSbd(refs) ? 'sbd' : 'own', rows, missing, notes, alternatives }
}

const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1)

function addYouthCore(days: BuiltDay[], ctx: Ctx, pctx: PrescriptionContext): void {
  const d = days[0]
  if (!d) return
  const ex = candidatesFor('core_stab', ctx, ['plancha_frontal'])[0]
  if (ex) {
    d.exercises.push(mk(d.id, d.exercises.length, ex, 'accessory', pctx, { optional: true, region: 'core_iso' }))
    if (dayMinutes(d) > ctx.minutes) d.exercises.pop()
  }
}

function dedupe(list: string[]): string[] {
  return [...new Set(list)]
}

function previewAlternative(profile: Profile, options: GenerateOptions, f: number, targets: Region[]): ConflictAlternative {
  const r = generateRoutine(profile, { ...options, acceptRealFrequency: true })
  const times = `${f} ${f === 1 ? 'día' : 'días'} por grupo`
  if (r.status !== 'ok') return { label: times, explanation: 'No se pudo calcular.', options }
  const short = r.frequency.filter((x) => x.target && x.directDays < f)
  const achieved = short.length === 0
  return {
    label: achieved ? times : `Probar con ${times}`,
    explanation: achieved ? `Sale en ${listText(targets.map((t) => REGION_LABEL[t].toLowerCase()))}.` : `Se quedan por debajo: ${listText(short.map((x) => `${REGION_LABEL[x.region].toLowerCase()} (${x.directDays})`))}.`,
    options: { ...options, acceptRealFrequency: !achieved || options.acceptRealFrequency },
    table: r.frequency,
    maxMinutes: maxMinutesOf(r.draft.days),
  }
}

function frequencyConflict(profile: Profile, options: GenerateOptions, f: number, n: number, availableCount: number, targets: Region[]): GenerateResult {
  const alts: ConflictAlternative[] = []
  if (availableCount >= f && n < f) {
    const r = generateRoutine(profile, { ...options, sessionsOverride: f })
    alts.push({
      label: `Usar ${f} de tus días disponibles`,
      explanation: `Tienes ${availableCount} marcados: con ${f} sesiones, cada grupo puede tener sus ${f} días.`,
      options: { ...options, sessionsOverride: f },
      ...(r.status === 'ok' ? { table: r.frequency, maxMinutes: maxMinutesOf(r.draft.days) } : {}),
    })
  }
  if (n >= 1) alts.push(previewAlternative(profile, { ...options, frequencyOverride: Math.min(3, n) as 1 | 2 | 3 }, Math.min(3, n), targets))
  if (availableCount < f) alts.push({ label: 'Añadir días a mi disponibilidad', explanation: `Hacen falta al menos ${f} sesiones por semana.`, profileAction: 'add_days' })
  return {
    status: 'conflict',
    code: 'frequency_exceeds_sessions',
    message: `Pediste entrenar cada grupo ${f} días, pero solo hay ${n} ${n === 1 ? 'sesión' : 'sesiones'} por semana. ¿Cómo seguimos?`,
    alternatives: alts,
  }
}

function computeTimeAdjustments(profile: Profile, base: GenerateOptions, canAddDay: boolean): TimeAdjustment[] {
  const out: TimeAdjustment[] = []
  if (!base.reduceSets) {
    const r = generateRoutine(profile, { ...base, reduceSets: true, acceptRealFrequency: base.acceptRealFrequency })
    if (r.status === 'ok') out.push({ id: 'reduce_sets', label: 'Una serie menos por ejercicio', explanation: 'Y sin ejercicios opcionales. Los descansos no se tocan.', options: { ...base, reduceSets: true }, maxMinutesAfter: maxMinutesOf(r.draft.days) })
  }
  if (canAddDay && !base.acceptManyDays) {
    const r = generateRoutine(profile, { ...base, acceptManyDays: true })
    if (r.status === 'ok') out.push({ id: 'add_day', label: 'Más días', explanation: `${r.draft.days.length} sesiones más cortas.`, options: { ...base, acceptManyDays: true }, maxMinutesAfter: maxMinutesOf(r.draft.days) })
  }
  return out
}

interface FinalizeInput {
  days: RoutineDay[]
  schedule: { weekday: number; dayId: string }[]
  ctx: Ctx
  youth: boolean
  n: number
  f: number
  desired: FrequencyPref
  table: FrequencyRow[]
  st: PlanState
  refs: string[]
  refsProvisional: boolean
  familiarization: RoutineDraft['familiarization']
  plan: RoutinePlanInfo
  homeBodyweight: boolean
  location: Location[]
  basics?: BasicsReport
}

function finalizeDraft(i: FinalizeInput): RoutineDraft {
  const { days, schedule, ctx, youth, n, table, st } = i
  const rationale: string[] = []
  const warnings: string[] = []
  const splitDesc = describeSplit(days, i.homeBodyweight, ctx.goal === 'strength' && !youth)
  rationale.push(`${n} ${n === 1 ? 'día' : 'días'} (${listText(schedule.map((s) => WEEKDAY_NAME[s.weekday]))}), ${splitDesc.toLowerCase()}, para ${GOAL_TEXT[ctx.goal]}${youth ? ', con un programa para menores' : ''}.`)
  if (i.basics?.rows.length) {
    rationale.push(`Primero van tus básicos: ${i.basics.rows.map((r) => `${lowerFirst(r.name)}, ${basicDaysText(r)}`).join('; ')}.`)
    if (i.basics.approach === 'sbd') rationale.push('Es un enfoque SBD: sentadilla, banca y peso muerto mandan, y el resto los acompaña.')
    if (i.refsProvisional) warnings.push('Hemos elegido los básicos por tu material. Si prefieres otros, cámbialos en tu perfil.')
  }
  // Frecuencia: SIEMPRE calculada de la propuesta final (A02).
  const targetRows = table.filter((r) => r.target)
  rationale.push(`Días con trabajo directo: ${targetRows.map((r) => `${REGION_LABEL[r.region].toLowerCase()} ${r.directDays}`).join(', ')}.${i.desired === 'auto' ? '' : ` Pediste ${i.desired}.`}`)
  if (!youth) rationale.push(`Series directas por semana: ${BUDGET_REGIONS.map((r) => `${REGION_LABEL[r].toLowerCase()} ${table.find((x) => x.region === r)?.direct ?? 0}`).join(', ')}. Es un punto de partida, no un mínimo.`)
  rationale.push(youth ? 'De 8 a 15 repeticiones dejando 3 o 4 en reserva: primero la técnica, sin fallo y sin máximos.' : 'Cada serie termina con alguna repetición en reserva y los descansos no se recortan.')
  rationale.push('Cuando completes todas las series en lo alto del rango, la app te propone el siguiente peso. Tú decides.')
  if (i.familiarization) rationale.push(`${i.familiarization.reason === 'beginner' ? 'Tus primeros' : 'Para volver,'} ${i.familiarization.sessions} días válidos llevan la mitad de las series, dejando 3–4 repeticiones en reserva.`)
  if (st.notes.length) rationale.push(...st.notes)
  if (youth) warnings.push('Programa para menores: con un adulto cualificado delante, sin llegar al fallo y sin máximos.')
  // Si el hueco lo dejan los ejercicios excluidos y no el material, se dice.
  const excluded = (patterns: Pattern[]) => ctx.excluded.size > 0 && patterns.some((p) => candidatesFor(p, { ...ctx, excluded: new Set() }).length > 0)
  const gap = (patterns: Pattern[], group: string, text: string) => warnings.push(excluded(patterns) ? `Has excluido todos los ejercicios que trabajan ${group}. Vuelve a permitir alguno en tu perfil.` : text)
  if (st.gaps.has('pull')) gap(['pull_h', 'pull_v'], 'la espalda', 'Falta tirón para la espalda: con tu material no hay remo ni dominada. Una banda con anclaje o una barra lo arregla; márcalo en tu perfil.')
  if (st.gaps.has('hip_hams') || st.gaps.has('hip')) gap(['hinge', 'knee_flex'], 'los isquiosurales', 'Los isquiosurales quedan a medias: sin peso muerto rumano ni curl femoral, el puente trabaja sobre todo glúteos.')
  if (st.gaps.has('push')) gap(['push_h', 'chest_iso'], 'el pecho', 'Falta un empuje para el pecho con tu material o nivel.')
  if (st.gaps.has('knee')) gap(['squat', 'lunge', 'knee_ext'], 'los cuádriceps', 'Falta una sentadilla o zancada con tu material o nivel.')
  // «A medida» la distingue de la plantilla del mismo reparto en «Mis rutinas».
  const name = youth ? 'Programa supervisado para menores' : i.homeBodyweight ? 'Casa sin material' : `${splitDesc} a medida · ${n} ${n === 1 ? 'día' : 'días'}`
  const id = stableHash(JSON.stringify(days.map((d) => d.exercises.map((e) => e.exerciseId))))
  return {
    name,
    kind: 'generated',
    templateId: `gen-${id}`,
    days,
    schedule,
    rampWeeks: 0,
    familiarization: i.familiarization,
    plan: i.plan,
    rationale: dedupe(rationale),
    warnings: dedupe(warnings),
    engineVersion: ENGINE_VERSION,
    youth,
  }
}

function describeSplit(days: RoutineDay[], home: boolean, strength = false): string {
  if (home) return 'Casa sin material'
  if (strength) return 'Fuerza'
  const f = days.map((d) => d.focus)
  if (f.every((x) => x === 'full')) return 'Cuerpo completo'
  if (f.every((x) => x === 'upper' || x === 'legs')) return 'Torso / pierna'
  if (f.every((x) => x === 'push' || x === 'pull' || x === 'legs')) return 'Empuje / tirón / pierna'
  return 'Rutina combinada'
}

// ───────────────────────── Plantillas (misma maquinaria) ─────────────────────────

export interface TemplateSessionSpec {
  name: string
  focus: SessionFocus
  slots: Slot[]
}

export interface TemplateDef {
  id: string
  name: string
  description: string
  location: Location
  equipment: EquipmentId[]
  goal?: Goal
  minLevel: Level
  weekdays: number[]
  sessions: TemplateSessionSpec[]
  notes: string[]
}

export function buildFromTemplate(t: TemplateDef, profile: Profile, opts: { learningDone?: boolean } = {}): { draft: RoutineDraft; warnings: string[] } {
  const scope = checkScope(profile)
  const youth = scope.kind === 'youth'
  const ctx = ctxFromProfile(profile, youth, t.goal, t.equipment)
  const pctx: PrescriptionContext = { level: ctx.level, goal: ctx.goal, youth }
  const tctx: Ctx = { ...ctx, level: LEVEL_RANK[ctx.level] >= LEVEL_RANK[t.minLevel] ? ctx.level : t.minLevel }
  const st: PlanState = { gaps: new Set(), choice: new Map(), notes: [], alerts: [] }
  const occurrence = new Map<string, number>()
  const days: RoutineDay[] = t.sessions.map((s, i) => {
    const id = `d${i + 1}`
    const used = new Set<string>()
    const exercises: RoutineExercise[] = []
    s.slots.forEach((slot) => {
      const k = occurrence.get(slot.pattern) ?? 0
      occurrence.set(slot.pattern, k + 1)
      let ex = pickExercise(slot.pattern, tctx, st, used, k, slot.prefer, slot.role)
      if (!ex && slot.fallback) ex = pickExercise(slot.fallback, tctx, st, used, k, undefined, slot.role)
      if (!ex) {
        st.gaps.add(slot.pattern)
        return
      }
      used.add(ex.id)
      const reference = !!slot.reference && (ctx.goal === 'strength' || ctx.goal === 'mixed') && !youth
      exercises.push(clean(mk(id, exercises.length, ex, slot.role, pctx, { reference, sets: youth ? undefined : slot.sets })))
    })
    return { id, name: s.name, focus: s.focus, exercises }
  })
  const schedule = t.weekdays.slice(0, days.length).map((w, i) => ({ weekday: w, dayId: days[i].id }))
  const targets = targetRegionsFor(profile)
  const table = frequencyTable(days, schedule, targets, 'auto')
  const warnings: string[] = [...t.notes.filter((x) => x.startsWith('⚠')).map((x) => x.slice(1).trim())]
  if (!youth && LEVEL_RANK[profile.level] < LEVEL_RANK[t.minLevel]) warnings.push(`Pensada para nivel ${t.minLevel === 'intermediate' ? 'intermedio' : 'de vuelta tras una pausa'}.`)
  if (youth) warnings.push('Programa para menores: con un adulto cualificado delante, sin llegar al fallo y sin máximos.')
  const gaps = table.filter((r) => r.target && r.direct === 0)
  const noteText = t.notes.join(' ').toLowerCase()
  const explained = (r: Region) => (r === 'back' && /tirón|espalda/.test(noteText)) || (r === 'hamstrings' && /isquio/.test(noteText))
  for (const g of gaps) if (!explained(g.region)) warnings.push(`${REGION_LABEL[g.region]}: sin series directas en esta plantilla.`)
  const famReason: 'beginner' | 'returning' | null = youth || opts.learningDone ? null : ctx.level === 'beginner' ? 'beginner' : wantsReturnAdaptation(profile) ? 'returning' : null
  const familiarization = famReason ? { sessions: FAMILIARIZATION_SESSIONS, reason: famReason } : null
  const freq = table.filter((r) => r.target).map((r) => `${REGION_LABEL[r.region].toLowerCase()} ${r.directDays}`).join(', ')
  const rationale = dedupe([t.description, ...t.notes.filter((x) => !x.startsWith('⚠')), `Días con trabajo directo: ${freq}.`])
  if (familiarization) rationale.push(`Tus primeros ${familiarization.sessions} días válidos llevan la mitad de las series, dejando 3–4 repeticiones en reserva.`)
  const plan: RoutinePlanInfo = { engineVersion: ENGINE_VERSION, goal: ctx.goal, level: ctx.level, desiredFrequency: 'auto', targetRegions: targets, references: [], minutes: ctx.minutes }
  return {
    draft: { name: t.name, kind: 'template', templateId: t.id, days, schedule, rampWeeks: 0, familiarization, plan, rationale, warnings: dedupe(warnings), engineVersion: ENGINE_VERSION, youth },
    warnings: dedupe(warnings),
  }
}

/** Convierte un borrador en una versión de rutina almacenable. */
export function draftToVersion(draft: RoutineDraft, routineId: string, versionId: string, version: number, changeNote: string): RoutineVersion {
  return {
    id: versionId, routineId, version, createdAt: Date.now(), engineVersion: draft.engineVersion, days: draft.days, schedule: draft.schedule, rampWeeks: draft.rampWeeks,
    familiarization: draft.familiarization, plan: draft.plan, rationale: draft.rationale, warnings: draft.warnings, changeNote,
  }
}

export type { Slot }

/** Dosis de familiarización frente a la dosis posterior (para mostrarlas antes de empezar). */
export function familiarizationPreview(re: RoutineExercise): { today: string; after: string } {
  const ex = getExercise(re.exerciseId)
  const fam = applyFamiliarization(re.prescription, ex)
  return { today: `${describePrescription(fam, ex)} · ${describeRir(fam, ex)}`, after: `${describePrescription(re.prescription, ex)} · ${describeRir(re.prescription, ex)}` }
}

/** Contribución de un ejercicio, re-exportada para la interfaz. */
export { contributionOf }
