import { getExercise, hasEquipment } from '../catalog'
import type { EquipmentId, Exercise, Exposure, Goal, Level, RoutineDay } from '../types'
import { WEEKDAY_NAME, listText } from '../util'

/**
 * Reparto semanal de los básicos (1.22). Decide qué día se practica cada uno y con cuánta exigencia, mirando los días REALES de la
 * semana en círculo (el domingo va antes del lunes). Las frecuencias y los pesos de la puntuación son decisiones de programación de
 * Forja, no leyes: tres ensayos pequeños no vieron diferencias entre entrenar en días seguidos o alternos (docs/EVIDENCIA.md, RV51).
 * Separarlos evita llegar cansado al mismo levantamiento, y nada más se afirma. Sin azar: mismo calendario, mismo reparto.
 */

export type BasicKind = 'squat' | 'bench' | 'hinge' | 'press' | 'pull'
export interface BasicSlot { id: string; exposure: Exposure }

/** Los tres de powerlifting, en el orden en que se ofrecen. */
export const SBD: string[] = ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional']
export const MAX_BASICS = 4
export const isSbd = (ids: string[]): boolean => SBD.every((id) => ids.includes(id))
/** Piden experiencia y nunca salen solos: hay que elegirlos. */
const NEEDS_PRACTICE = new Set(['peso_muerto_convencional', 'peso_muerto_sumo'])
/** Trabajan sobre todo glúteo y espalda: los isquios necesitan algo aparte. */
export const PULLS_FROM_FLOOR = NEEDS_PRACTICE

export function kindOf(id: string): BasicKind | null {
  switch (getExercise(id)?.pattern) {
    case 'squat': case 'lunge': return 'squat'
    case 'hinge': return 'hinge'
    case 'push_h': return 'bench'
    case 'push_v': return 'press'
    case 'pull_v': case 'pull_h': return 'pull'
    default: return null
  }
}
const isLeg = (k: BasicKind | null) => k === 'squat' || k === 'hinge'

export type BasicProblem = 'material' | 'excluded' | 'level' | 'unknown'
/** ¿Se puede poner este básico con este perfil? */
export function basicProblem(id: string, p: { equipment: EquipmentId[]; excluded: ReadonlySet<string>; level: Level }): BasicProblem | null {
  const e = getExercise(id)
  if (!e || e.archived || !kindOf(id)) return 'unknown'
  if (p.excluded.has(id)) return 'excluded'
  if (!hasEquipment(p.equipment, e)) return 'material'
  if (NEEDS_PRACTICE.has(id) && p.level === 'beginner') return 'level'
  return null
}
/** Lo más parecido que sí se puede hacer, por orden. */
const INSTEAD: Record<BasicKind, string[]> = {
  squat: ['sentadilla_barra', 'sentadilla_multipower', 'prensa', 'sentadilla_mancuernas'],
  bench: ['press_banca_barra', 'press_banca_mancuernas', 'press_pecho_maquina', 'press_banca_multipower'],
  hinge: ['peso_muerto_rumano', 'peso_muerto_rumano_mancuernas'],
  press: ['press_militar_barra_sentado', 'press_hombro_mancuernas', 'press_hombro_maquina'],
  pull: ['dominadas', 'jalon_pecho', 'remo_barra_supino', 'remo_mancuerna'],
}
export function insteadOf(id: string, p: { equipment: EquipmentId[]; excluded: ReadonlySet<string>; level: Level }, taken: string[]): Exercise | null {
  const k = kindOf(id)
  if (!k) return null
  const alt = INSTEAD[k].find((x) => x !== id && !taken.includes(x) && basicProblem(x, p) === null)
  return alt ? getExercise(alt)! : null
}

// ───────────────────────── Calendario ─────────────────────────

const nextTo = (a: number, b: number): boolean => (a + 1) % 7 === b || (b + 1) % 7 === a
export function combos(list: number[], k: number): number[][] {
  if (k <= 0) return [[]]
  return list.flatMap((x, i) => combos(list.slice(i + 1), k - 1).map((c) => [x, ...c]))
}
/** Cuántas veces cabe algo en esos días sin que dos caigan seguidos. */
export function separable(weekdays: number[]): number {
  for (let k = Math.min(weekdays.length, 3); k > 1; k--) if (combos(weekdays, k).some((c) => c.every((a, i) => c.every((b, j) => i === j || !nextTo(a, b))))) return k
  return Math.min(1, weekdays.length)
}

export interface BasicsInput {
  goal: Goal
  level: Level
  weekdays: number[]
  /** En orden de prioridad. */
  ids: string[]
  /** Los ha elegido la persona: entonces se practican dos días si se puede. */
  chosen: boolean
  /** Días (por índice) en los que cabe cada uno. Sin valor, todos. */
  daysFor?: (id: string) => number[]
  /** Días por semana que se han pedido para cada básico. */
  wanted?: number | null
  /** No repetir ninguno en días seguidos, aunque salgan menos veces de las pedidas. */
  apart?: boolean
  /** Días pesados por básico (ajuste de avanzado). */
  heavyDays?: 1 | 2
  /** Prácticas que se han quitado porque no cabían («índice del día:ejercicio»). */
  without?: ReadonlySet<string>
}

/** Veces por semana de partida. Con pocos días, primero que estén todos. */
function targetOf(id: string, i: BasicsInput, n: number): number {
  const k = kindOf(id), hinge = i.ids.some((x) => kindOf(x) === 'hinge')
  if (i.goal === 'mixed') return i.chosen && k !== 'hinge' && n >= 3 ? 2 : 1
  if (k === 'hinge') return PULLS_FROM_FLOOR.has(id) || n < 3 ? 1 : 2
  if (k === 'squat') return n >= 6 ? 3 : n >= 3 || (n === 2 && !hinge) ? 2 : 1
  return n >= 5 ? 3 : Math.min(n, 2)
}

const WEIGHT: Record<Exposure, number> = { heavy: 1.5, moderate: 1, technique: 0.5 }

/** Qué básicos tocan cada día (por índice) y con qué exigencia. */
export function planBasics(i: BasicsInput): BasicSlot[][] {
  const n = i.weekdays.length
  const all = Array.from({ length: n }, (_, k) => k)
  const wd = (k: number) => i.weekdays[k]
  const open = (id: string) => (i.daysFor?.(id) ?? all).filter((d) => !i.without?.has(`${d}:${id}`))
  const target = new Map<string, number>()
  for (const id of i.ids) {
    const own = open(id)
    const room = separable(own.map(wd))
    const t = i.wanted && !i.apart ? Math.min(i.wanted, own.length) : Math.min(targetOf(id, i, n), own.length, room)
    target.set(id, Math.max(own.length ? 1 : 0, t))
  }
  // Con pocos básicos, que ningún día de fuerza se quede sin ninguno si se puede repetir sin días seguidos.
  if (i.goal === 'strength' && !i.wanted) {
    for (let guard = 0; guard < 6 && [...target.values()].reduce((a, b) => a + b, 0) < n; guard++) {
      const id = i.ids.find((x) => !PULLS_FROM_FLOOR.has(x) && target.get(x)! < Math.min(3, separable(open(x).map(wd))))
      if (!id) break
      target.set(id, target.get(id)! + 1)
    }
  }
  const total = [...target.values()].reduce((a, b) => a + b, 0)
  const perDay = Math.max(n === 1 ? i.ids.length : 2, Math.ceil(total / Math.max(1, n)))

  type Plan = { days: BasicSlot[][]; score: number }
  let beam: Plan[] = [{ days: all.map(() => []), score: 0 }]
  for (const id of i.ids) {
    const own = open(id)
    const t = Math.min(target.get(id) ?? 0, own.length)
    if (!t) continue
    const kind = kindOf(id)
    // Del suelo o rumano, un solo día pesado: es el que más cansa, y la mayoría de quien compite también lo practica menos (RV52).
    const heavyN = kind === 'hinge' ? 1 : Math.min(t, i.heavyDays ?? (t >= 3 ? 2 : 1))
    const next: Plan[] = []
    for (const set of combos(own, t)) {
      // La que cae pegada a otra práctica del mismo básico no puede ser también pesada: se queda en técnica.
      const heavies = combos(set, heavyN).filter((h) => heavyN < 2 || !nextTo(wd(h[0]), wd(h[1])))
      for (const heavy of heavies.length ? heavies : combos(set, 1)) {
        const slot = new Map<number, Exposure>(set.map((d) => [d, heavy.includes(d) ? 'heavy' : heavy.some((h) => nextTo(wd(h), wd(d))) || set.some((x) => x < d && !heavy.includes(x) && nextTo(wd(x), wd(d))) ? 'technique' : 'moderate']))
        let own = 0
        for (const a of set) for (const b of set) if (a < b && nextTo(wd(a), wd(b))) own += i.wanted && !i.apart ? 20 : 200
        const ws = set.map(wd).sort((a, b) => a - b)
        if (ws.length > 1) own += ws.reduce((s, x, k) => s + (((ws[(k + 1) % ws.length] - x + 7) % 7) || 7) ** 2, 0) / 20
        for (const h of heavy) { let rest = 0; while (rest < 3 && !i.weekdays.includes((wd(h) - 1 - rest + 14) % 7)) rest++; own -= rest * 0.3 }
        for (const p of beam) {
          let s = p.score + own
          for (const [d, e] of slot) {
            const load = p.days[d].reduce((a, x) => a + WEIGHT[x.exposure], 0)
            s += (load + WEIGHT[e]) ** 2 - load ** 2
            if (p.days[d].length >= perDay) s += 40
            for (let k = 0; k < n; k++) {
              const same = k === d, near = k !== d && nextTo(wd(k), wd(d))
              if (!same && !near) continue
              for (const x of p.days[k]) {
                const o = kindOf(x.id), both = e === 'heavy' && x.exposure === 'heavy'
                if (isLeg(kind) && isLeg(o)) s += same ? (both ? 8 : 3) : both ? 4 : 1
                else if ((kind === 'bench' || kind === 'press') && (o === 'bench' || o === 'press')) s += same ? (both ? 3 : 1) : both ? 1 : 0
              }
            }
          }
          next.push({ score: s, days: p.days.map((x, k) => (slot.has(k) ? [...x, { id, exposure: slot.get(k)! }] : x)) })
        }
      }
    }
    if (next.length) beam = next.sort((a, b) => a.score - b.score).slice(0, 40)
  }
  const rank: Record<Exposure, number> = { heavy: 0, moderate: 1, technique: 2 }
  return beam[0].days.map((d) => [...d].sort((a, b) => rank[a.exposure] - rank[b.exposure] || i.ids.indexOf(a.id) - i.ids.indexOf(b.id)))
}

// ───────────────────────── Lo que se cuenta ─────────────────────────

export const EXPOSURE_LABEL: Record<Exposure, string> = { heavy: 'pesado', moderate: 'moderado', technique: 'técnica' }
export interface BasicRow { id: string; name: string; days: { weekday: number; exposure: Exposure }[] }
/** Básicos de una rutina, leídos de lo que lleva puesto. Las rutinas anteriores a la 1.22 no distinguían la exigencia: cuentan como pesado. */
export function basicsOf(v: { days: RoutineDay[]; schedule: { weekday: number; dayId: string }[] }): BasicRow[] {
  const out = new Map<string, BasicRow>()
  for (const s of [...v.schedule].sort((a, b) => a.weekday - b.weekday)) for (const e of v.days.find((d) => d.id === s.dayId)?.exercises ?? []) {
    if (!e.prescription.reference) continue
    const r = out.get(e.exerciseId) ?? { id: e.exerciseId, name: getExercise(e.exerciseId)?.name ?? e.exerciseId, days: [] }
    r.days.push({ weekday: s.weekday, exposure: e.prescription.exposure ?? 'heavy' })
    out.set(e.exerciseId, r)
  }
  return [...out.values()]
}
export const basicDaysText = (r: BasicRow): string => listText(r.days.map((d) => `${WEEKDAY_NAME[d.weekday]} (${EXPOSURE_LABEL[d.exposure]})`))
/** Los que se repiten en días naturales seguidos. */
export function backToBack(rows: BasicRow[]): { id: string; a: number; b: number; heavy: boolean }[] {
  return rows.flatMap((r) => r.days.flatMap((x) => r.days.filter((y) => (x.weekday + 1) % 7 === y.weekday).map((y) => ({ id: r.id, a: x.weekday, b: y.weekday, heavy: x.exposure === 'heavy' && y.exposure === 'heavy' }))))
}
/** El calendario más parecido al actual, con los mismos días, en el que algo cabe `times` veces sin caer seguido. */
export function daysThatSeparate(current: number[], times: number): number[] | null {
  const want = combos([0, 1, 2, 3, 4, 5, 6], current.length).filter((c) => separable(c) >= times)
  if (!want.length) return null
  return want.map((c) => ({ c, moved: c.filter((d) => !current.includes(d)).length })).sort((a, b) => a.moved - b.moved || a.c.join().localeCompare(b.c.join()))[0].c
}
