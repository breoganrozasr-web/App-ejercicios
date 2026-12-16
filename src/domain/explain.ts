import { getExercise } from './catalog'
import { dayDuration, scheduledDays, weeklyRegionVolume, workRowsOf, type VersionLike } from './engine/analysis'
import { weeklyCap } from './engine/balance'
import { BUDGET_REGIONS, REGION_LABEL, contributionOf, muscleMapFor } from './engine/contribution'
import { RECIPE_BY_ID } from './engine/recipes'
import type { ProgramView } from './program'
import { plannedSlot } from './sessions'
import type { Profile, Region, RoutineDay, RoutineExercise, RoutineExerciseOrigin, RoutinePlanInfo, RoutineVersion, Session, SessionExercise } from './types'

/**
 * «Por qué estas series»: explicación CALCULADA a partir de la rutina. Dice de dónde sale la cifra solo si consta: la
 * plantilla, tu cambio, la adaptación de los primeros días o el reparto de la semana. Si no consta, dice cuántas tiene tu
 * plan y nada más: no se inventa una razón.
 */
export interface WhySets {
  sets: number
  region: Region | null
  regionLabel: string
  weeklyDirect: number
  /** Series en las que el músculo ayuda, tal cual (sin convertirlas). */
  weeklyHelp: number
  days: number
  /** De dónde sale: plantilla, cambio tuyo, reparto del generador, o no consta. */
  source: 'template' | 'mine' | 'split' | 'unknown'
  reason: string
  text: string
  plusOne: PlusOne | null
}

/** Vista previa de una serie más en este ejercicio. No cambia nada: solo se compara cuando la persona lo pide. */
export interface PlusOne {
  /** Todos los músculos que la recibirían como principales, no solo el primero. */
  regions: { region: Region; label: string; now: number; after: number }[]
  dayMinutesBefore: number
  dayMinutesAfter: number
  text: string
  /** Lo que conviene saber antes. No bloquea: tu rutina la cambias tú. */
  note: string
  /** Ahora no se recomienda (aprendiendo, volviendo, molestia…). */
  hold: boolean
}

export interface WhyOpts {
  /** Series de hoy si la adaptación las cambia; el plan se enseña aparte. */
  adaptationToday?: number | null
  /** Se pregunta entrenando: lo de hoy primero y el plan al lado. */
  training?: boolean
  profile?: Pick<Profile, 'level' | 'goal' | 'minutesPerSession'> | null
  /** Motivo para no recomendar más series ahora (ver `holdReason`). */
  hold?: string | null
}

const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
const joined = (l: string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`)
const nSets = (n: number) => `${n} ${n === 1 ? 'serie' : 'series'}`

/** ¿Consta que las series de esta versión son las que repartió la app? Lo que cambie la persona va apuntado en cada ejercicio. */
export const setsFromSplit = (v: { plan?: Partial<RoutinePlanInfo> | null; version?: number; setsFrom?: 'split' }): boolean => !!v.plan && !v.plan.template && ((v.version ?? 1) === 1 || v.setsFrom === 'split')

export function whySets(re: RoutineExercise, dayId: string, version: VersionLike & Partial<Pick<RoutineVersion, 'version' | 'setsFrom'>>, opts: WhyOpts = {}): WhySets {
  const map = muscleMapFor(version)
  const direct = contributionOf(re.exerciseId, map).items.filter((i) => i.weight === 1).map((i) => i.region)
  const main = direct[0] ?? null
  const all = weeklyRegionVolume(version)
  const volOf = (r: Region) => all.find((v) => v.region === r)
  const vol = main ? volOf(main) : undefined
  const rows = workRowsOf(re)
  const sets = rows.conventional
  const base = re.origin?.base
  const r = base ? RECIPE_BY_ID[base.templateId] : undefined
  const name = r ? `la plantilla «${r.name}»` : 'la plantilla de origen'
  const changed = (re.origin?.adaptations ?? []).filter((a) => a.kind === 'dose').pop()
  const source: WhySets['source'] = base ? (base.sets === re.prescription.sets ? 'template' : 'mine') : changed ? 'mine' : setsFromSplit(version) ? 'split' : 'unknown'
  let reason = source === 'template' ? `Son las series que trae ${name}.`
    : source === 'mine' ? (base ? `${cap(name)} trae ${base.sets}; tú guardaste ${re.prescription.sets}.` : (changed as { text: string }).text)
    : source === 'split' ? 'Es su parte del trabajo de la semana, repartido entre tus días y tu tiempo.'
    : `Tu plan tiene ${nSets(re.prescription.sets)}.`
  const others = (re.origin?.adaptations ?? []).filter((a) => a.kind !== 'dose').map((a) => a.text)
  if (others.length) reason += ` ${others.join(' ')}`
  const light = opts.adaptationToday != null && opts.adaptationToday !== sets
  if (light && !opts.training) reason += ` Los primeros días, ${opts.adaptationToday} en lugar de ${sets}.`
  if (rows.blocks) reason += ' El bloque especial se cuenta aparte.'
  const regionLabel = main ? REGION_LABEL[main].toLowerCase() : 'ningún grupo contabilizado'
  const weeklyDirect = vol?.direct ?? 0
  const weeklyHelp = vol?.secondary ?? 0
  const days = vol?.directDays ?? 0
  const unil = getExercise(re.exerciseId)?.unilateral ? ' Las series por lado no cuentan doble.' : ''
  const text = main
    ? `${cap(regionLabel)}: ${nSets(weeklyDirect)} a la semana en ${days} ${days === 1 ? 'día' : 'días'}, contando ${sets === 1 ? 'la' : `las ${sets}`} de aquí${weeklyHelp ? `, y otras ${weeklyHelp} en las que ayuda` : ''}.${unil} ${reason}`
    : reason
  const today = light && opts.training ? `Ahora haces ${nSets(opts.adaptationToday as number)} por adaptación. Tu plan tiene ${sets}. ` : ''

  let plusOne: PlusOne | null = null
  const day = version.days.find((d) => d.id === dayId)
  if (day && main) {
    const times = Math.max(1, scheduledDays(version).filter((s) => s.day.id === dayId).length)
    const bumped = { ...day, exercises: day.exercises.map((e) => (e.uid === re.uid ? { ...e, prescription: { ...e.prescription, sets: e.prescription.sets + 1 } } : e)) }
    const before = dayDuration(day).minutes
    const after = dayDuration(bumped).minutes
    const regions = direct.map((region) => ({ region, label: REGION_LABEL[region].toLowerCase(), now: volOf(region)?.direct ?? 0, after: (volOf(region)?.direct ?? 0) + times }))
    const limit = opts.profile ? weeklyCap(opts.profile.level, opts.profile.goal) : null
    const over = limit === null ? [] : regions.filter((x) => BUDGET_REGIONS.includes(x.region) && x.after > limit)
    const late = opts.profile && after > opts.profile.minutesPerSession && before <= opts.profile.minutesPerSession
    plusOne = {
      regions,
      dayMinutesBefore: before,
      dayMinutesAfter: after,
      text: `Con una serie más aquí, la semana quedaría en ${joined(regions.map((x) => `${x.after} de ${x.label} (ahora ${x.now})`))} y el día pasaría de unos ${before} a ${after} min.`,
      hold: !!opts.hold,
      note: opts.hold ? `Ahora mejor no: ${opts.hold}.`
        : [over.length ? `Son más de las ${limit} que la app propone sola para un músculo; puedes hacerlas igual.` : '', late ? `Te pasarías de tus ${opts.profile?.minutesPerSession} minutos.` : '', 'Si ya avanzas, seguir igual es lo más sencillo.'].filter(Boolean).join(' '),
    }
  }
  return { sets, region: main, regionLabel, weeklyDirect, weeklyHelp, days, source, reason, text: today + text, plusOne }
}

/** Dos de las tres últimas sesiones marcadas como muy duras o con molestia limitante (dato declarado, no diagnóstico). */
export function toughStreak(done: Session[]): boolean {
  const last = done.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')).sort((a, b) => b.startedAt - a.startedAt).slice(0, 3)
  return last.filter((s) => s.tolerance?.difficulty === 'very_hard' || s.tolerance?.limitingDiscomfort === true).length >= 2
}

/** Por qué ahora no se recomienda añadir una serie. Null: nada lo desaconseja. */
export function holdReason(exerciseId: string, program: Pick<ProgramView, 'phase' | 'readaptation'> | null, sessions: Session[]): string | null {
  if (program?.phase === 'learning') return 'todavía estás aprendiendo los movimientos'
  if (program?.readaptation.active) return 'estás volviendo poco a poco'
  if (program?.readaptation.offer) return `llevas ${program.readaptation.gapDays} días sin entrenar`
  const last = sessions.filter((s) => (s.status === 'completed' || s.status === 'partial') && !s.isDemo && s.exercises.some((e) => e.exerciseId === exerciseId)).sort((a, b) => b.startedAt - a.startedAt)[0]
  if (last?.exercises.some((e) => e.exerciseId === exerciseId && e.painFlag)) return 'la última vez te molestó'
  return toughStreak(sessions) ? 'dos de tus últimas sesiones se te hicieron muy duras' : null
}

/**
 * Al guardar una edición a mano, deja apuntado en cada ejercicio si lo pusiste tú o si cambiaste sus series o sus
 * repeticiones. Sin esto no se sabría si la cifra es de la app o de la persona. (Las series de una plantilla ya se comparan
 * con su dosis de origen.)
 */
export function noteDoseEdits(before: RoutineDay[], after: RoutineDay[], at: number): RoutineDay[] {
  const old = new Map(before.flatMap((d) => d.exercises).map((e) => [e.uid, e.prescription]))
  const range = (p: RoutineExercise['prescription']) => `${p.repMin}–${p.repMax}`
  return after.map((d) => ({
    ...d,
    exercises: d.exercises.map((e) => {
      const was = old.get(e.uid)
      const now = e.prescription
      const mine: NonNullable<RoutineExerciseOrigin['adaptations']> = []
      if (!was) {
        if (!e.origin?.base) mine.push({ kind: 'dose', text: `Lo pusiste tú con ${nSets(now.sets)}.`, at })
      } else if (was.sets !== now.sets && !e.origin?.base) mine.push({ kind: 'dose', text: `Las cambiaste tú de ${was.sets} a ${now.sets}.`, at })
      if (was && now.unit !== 'time' && range(was) !== range(now)) mine.push({ kind: 'range', text: `Cambiaste las repeticiones de ${range(was)} a ${range(now)}.`, at })
      if (!mine.length) return e
      const rest = (e.origin?.adaptations ?? []).filter((a) => !mine.some((m) => m.kind === a.kind))
      return { ...e, origin: { ...e.origin, adaptations: [...rest, ...mine] } }
    }),
  }))
}

/** La semana tal como queda hoy: con los ejercicios cambiados solo para este entrenamiento. No guarda nada. */
export function withTodaySwaps<T extends VersionLike>(version: T, dayId: string, list: SessionExercise[]): T {
  return {
    ...version,
    days: version.days.map((d) => {
      if (d.id !== dayId) return d
      const swaps = new Map(list.map((e) => [plannedSlot(d, e), e.exerciseId]))
      return { ...d, exercises: d.exercises.map((x, i) => { const id = swaps.get(i); return id && id !== x.exerciseId ? { ...x, exerciseId: id } : x }) }
    }),
  }
}
