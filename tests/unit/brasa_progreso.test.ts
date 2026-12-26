import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup } from '../../src/data/backup'
import { db, useDatabase } from '../../src/data/db'
import { saveGoal, syncGoals } from '../../src/data/goals'
import { createRoutine, getRoutineBundle, saveCustomExercise, saveProfile } from '../../src/data/repo'
import { exportRoutine, findSame, importRoutine, parseRoutineFile, reviewRoutine, routineFileName } from '../../src/data/routineFile'
import { getExercise } from '../../src/domain/catalog'
import { compareRoutines, sideFacts } from '../../src/domain/compareRoutines'
import { muscleMapFor } from '../../src/domain/engine/contribution'
import { generateRoutine } from '../../src/domain/engine/generator'
import { goalView, refreshGoals } from '../../src/domain/goals'
import { allMarks, marksIn } from '../../src/domain/marks'
import { heatDays, periodOf, periodSummary, plannedWeek, shiftPeriod, yearSummary, yearsWithData } from '../../src/domain/periods'
import { defaultProfile } from '../../src/domain/profile'
import { regionSets, sessionRecords, weeklyRegionSets } from '../../src/domain/records'
import { repRecords } from '../../src/domain/repRecords'
import { sessionDiff } from '../../src/domain/sessionDiff'
import { SHARE_DEFAULT, shareContent } from '../../src/domain/shareCard'
import { localTips, tipOfDay } from '../../src/domain/tips'
import type { PersonalGoal, Prescription, RoutineVersion, Session, SessionExercise, SetEntry } from '../../src/domain/types'
import { formatNumber } from '../../src/domain/util'

/** Brasa Plus, fases 6 a 8 (M08–M22): criterios de aceptación con datos inventados. */
let n = 0
const RX: Prescription = { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 0 }
const st = (p: Partial<SetEntry> = {}): SetEntry => ({ id: `w${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: false, completedAt: null, ...p })
const ok = (kg: number, reps = 10, p: Partial<SetEntry> = {}) => st({ weightKg: kg, reps, completed: true, ...p })
const exo = (id: string, sets: SetEntry[], p: Partial<SessionExercise> = {}): SessionExercise => ({ uid: `u${n++}`, exerciseId: id, nameSnapshot: getExercise(id)?.name ?? id, loadTypeSnapshot: getExercise(id)!.loadType, unilateralSnapshot: false, prescription: { ...RX, sets: sets.filter((x) => x.kind === 'work').length }, sets, notes: '', painFlag: false, ...p })
const at = (date: string, h = 18) => Date.parse(`${date}T${String(h).padStart(2, '0')}:00:00`)
const ses = (date: string, exercises: SessionExercise[], p: Partial<Session> = {}): Session => {
  const t = p.startedAt ?? at(date)
  exercises.forEach((e) => e.sets.forEach((x, i) => { if (x.completed && x.completedAt === null) x.completedAt = t + (i + 1) * 240000 }))
  return { id: `s${n++}`, status: 'completed', routineId: 'r', routineVersionId: 'v', dayId: 'd', title: 'Torso', date, startedAt: t, endedAt: t + 50 * 60000, pausedAt: null, pausedTotalMs: 0, exercises, notes: '', rampApplied: false, engineVersion: '2.6.1', updatedAt: 1, rest: null, ...p }
}
const BB = 'press_banca_barra'
beforeEach(() => { useDatabase(`brasa2-${Date.now()}-${n++}`) })

describe('M08 · récords por repeticiones', () => {
  it('70 × 5 y 72,5 × 6 son dos marcas exactas; ni calentamiento, ni tramo, ni ejemplo, ni a medias sin guardar', () => {
    const drop = st({ method: 'drop', completed: true, block: { plannedSegments: 2, segments: [{ id: 'g1', weightKg: 90, reps: 5, rir: null, pauseSec: null, completedAt: 1 }], nextStartedAt: null, ended: 'early', target: {} as never, origin: 'routine' } })
    const list = [
      ses('2026-12-01', [exo(BB, [ok(80, 5, { kind: 'warmup' }), ok(70, 5), ok(72.5, 6), drop])]),
      ses('2026-12-02', [exo(BB, [ok(100, 5)])], { isDemo: true }), ses('2026-12-03', [exo(BB, [ok(110, 5)])], { status: 'active' }),
    ]
    expect(repRecords(list, BB, 'barbell_total')!.map((r) => [r.reps, r.kg])).toEqual([[5, 70], [6, 72.5]])
    list[0].exercises[0].sets[1].weightKg = 67.5 // corregir recalcula
    expect(repRecords(list, BB, 'barbell_total')![0].kg).toBe(67.5)
  })
  it('con ayuda gana la menor; en tiempo no hay kilos; otro material va aparte', () => {
    const id = 'dominadas_asistidas'
    const a = getExercise(id)
    if (a) expect(repRecords([ses('2026-12-01', [exo(id, [ok(0, 8, { weightKg: null, assistKg: 30 }), ok(0, 8, { weightKg: null, assistKg: 20 })])])], id, 'assisted')![0].kg).toBe(20)
    expect(repRecords([], 'plancha_frontal', 'time')).toBeNull()
    const two = [ses('2026-12-01', [exo('jalon_pecho', [ok(60, 10)])]), ses('2026-12-02', [exo('jalon_pecho', [ok(80, 10)], { equipmentContext: 'Polea B' })])]
    expect(repRecords(two, 'jalon_pecho', 'cable', null)![0].kg).toBe(60)
    expect(repRecords(two, 'jalon_pecho', 'cable', 'Polea B')![0].kg).toBe(80)
  })
})

describe('M09 · objetivos', () => {
  const g = (p: Partial<PersonalGoal> = {}): PersonalGoal => ({ id: 'g', kind: 'load', exerciseId: BB, kg: 80, reps: 5, context: null, from: '2026-12-01', status: 'active', createdAt: 1, updatedAt: 1, ...p })
  it('80 × 3 no cumple 80 × 5; 80 × 6 sí, y no inventa una marca de cinco', () => {
    const three = [ses('2026-12-05', [exo(BB, [ok(80, 3)])])]
    expect(goalView(g(), three, '2026-12-06')).toMatchObject({ met: null, now: null })
    const six = [...three, ses('2026-12-08', [exo(BB, [ok(80, 6)])])]
    expect(goalView(g(), six, '2026-12-09').met).toMatchObject({ date: '2026-12-08' })
    expect(repRecords(six, BB, 'barbell_total')!.map((r) => r.reps)).toEqual([3, 6])
  })
  it('lo hecho antes de ponérselo no lo cumple, con otra máquina tampoco, y una corrección lo reabre', () => {
    expect(goalView(g(), [ses('2026-11-20', [exo(BB, [ok(90, 8)])])], '2026-12-02').met).toBeNull()
    expect(goalView(g(), [ses('2026-12-20', [exo(BB, [ok(90, 8)], { equipmentContext: 'Otra' })])], '2026-12-21').met).toBeNull()
    const s = ses('2026-12-08', [exo(BB, [ok(80, 6)])])
    const done = refreshGoals([g()], [s], '2026-12-09')[0]
    expect(done).toMatchObject({ status: 'done', doneAt: '2026-12-08', doneSessionId: s.id })
    s.exercises[0].sets[0].reps = 4
    expect(refreshGoals([done], [s], '2026-12-09')[0]).toMatchObject({ status: 'active', doneSessionId: null })
    // Lo marcado a mano y lo pausado no se toca.
    expect(refreshGoals([g({ status: 'done', doneSessionId: null }), g({ status: 'paused' })], [], '2026-12-09')).toEqual([])
  })
  it('12 entrenamientos este mes: solo cuentan los de ese mes y, si acaba, se dice', () => {
    const m = g({ kind: 'sessions', exerciseId: undefined, count: 3, period: 'month' })
    const l = ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((d) => ses(d, [exo(BB, [ok(50)])]))
    expect(goalView(m, l, '2026-12-31')).toMatchObject({ now: '2 de 3', over: false, title: '3 entrenamientos en diciembre' })
    expect(goalView(m, l, '2027-01-02').over).toBe(true)
  })
  it('se guarda, se cumple solo al sincronizar y va en la copia', async () => {
    await saveGoal(g())
    await db().sessions.put(ses('2026-12-08', [exo(BB, [ok(82.5, 5)])]))
    expect(await syncGoals()).toHaveLength(1)
    expect(await syncGoals()).toHaveLength(0)
    expect((await exportBackup({})).tables.goals).toHaveLength(1)
  })
})

describe('Marcas del historial', () => {
  it('en una pasada dan lo mismo que «Récords de hoy» sesión a sesión', () => {
    const list = Array.from({ length: 40 }, (_, i) => ses(`2026-${String(1 + (i >> 2)).padStart(2, '0')}-${String(1 + (i % 4) * 7).padStart(2, '0')}`, [
      exo(BB, [ok(60 + ((i * 7) % 11) * 2.5, 5 + ((i * 5) % 7)), ok(60 + ((i * 3) % 9) * 2.5, 4 + (i % 9))]),
      exo('jalon_pecho', [ok(40 + (i % 13), 8 + (i % 5))], i % 3 ? {} : { equipmentContext: 'B' }),
      exo('plancha_frontal', [st({ durationSec: 20 + ((i * 13) % 50), completed: true })]),
      exo('dominadas', [st({ reps: 4 + (i % 6), addedKg: i % 4 ? null : 5, assistKg: i % 7 ? null : 10, completed: true })]),
    ]))
    const by = allMarks(list)
    for (const s of list) {
      const want = sessionRecords(s, list, formatNumber).map((r) => `${r.exerciseId}|${r.rec.value}|${r.rec.detail}`).sort()
      expect(by.filter((m) => m.sessionId === s.id).map((r) => `${r.exerciseId}|${r.rec.value}|${r.rec.detail}`).sort()).toEqual(want)
    }
  })
})

describe('M12 · M18 · M21 · semanas, meses y años', () => {
  it('domingo y lunes son semanas distintas; dos sesiones el mismo día son dos y un día activo; una parcial suma lo hecho', () => {
    const l = [ses('2026-12-20', [exo(BB, [ok(50)])]), ses('2026-12-21', [exo(BB, [ok(50), ok(50)])]), ses('2026-12-21', [exo(BB, [ok(50), st()])], { status: 'partial', startedAt: at('2026-12-21', 20) })]
    const w = periodSummary(l, periodOf('week', '2026-12-24'))
    expect(w).toMatchObject({ sessions: 2, partial: 1, activeDays: 1, sets: 3 })
    expect(periodSummary(l, shiftPeriod(w.period, -1)).sessions).toBe(1)
    expect(w.regions).toEqual(regionSets(l.slice(1)))
  })
  it('cambio de mes, de año y de hora en Madrid: cada sesión en su fecha', () => {
    expect(periodOf('month', '2028-02-10')).toMatchObject({ from: '2028-02-01', to: '2028-02-29' })
    expect(shiftPeriod(periodOf('month', '2026-01-31'), -1)).toMatchObject({ from: '2025-12-01', to: '2025-12-31' })
    const l = ['2026-10-24', '2026-10-25', '2026-10-26', '2026-12-31', '2027-01-01'].map((d) => ses(d, [exo(BB, [ok(50)])]))
    const h = heatDays(l, '2026-10-19', 12, '2026-12-31')
    expect(h.filter((d) => d.sessions.length).map((d) => d.date)).toEqual(['2026-10-24', '2026-10-25', '2026-10-26', '2026-12-31', '2027-01-01'])
    expect(h.find((d) => d.date === '2026-10-20')!.state).toBe('before')
    expect(h.find((d) => d.date === '2026-11-03')!.state).toBe('none')
    expect(h.find((d) => d.date === '2027-01-03')!.state).toBe('future')
  })
  it('el año cuenta una sesión real por año, sin ejemplos, y los meses suman lo mismo', () => {
    const l = [ses('2026-12-31', [exo(BB, [ok(50)])]), ses('2027-01-01', [exo(BB, [ok(55)])]), ses('2027-01-02', [exo(BB, [ok(200)])], { isDemo: true })]
    for (const y of [2026, 2027]) { const r = yearSummary(l, y); expect(r.sessions).toBe(1); expect(r.months.reduce((a, m) => a + m.sessions, 0)).toBe(1) }
    expect(yearsWithData(l)).toEqual([2027, 2026])
    expect(yearSummary(l, 2026).since).toBe('2026-12-31')
    expect(marksIn(l, '2027-01-01', '2027-12-31').map((m) => m.rec.value)).toEqual(['55 kg × 10'])
  })
  it('un tiempo que no cuadra no se suma: se dice cuántas faltan', () => {
    const s = ses('2026-12-21', [exo(BB, [ok(50)])], { endedAt: at('2026-12-21') + 9 * 3600000 })
    expect(periodSummary([s], periodOf('week', '2026-12-21'))).toMatchObject({ minutes: 0, unknownTime: 1 })
  })
})

describe('M11 · comparar rutinas', () => {
  it('8 sesiones en 4 semanas y 16 en 8 son 2 por semana en las dos, y sin comunes no hay nada que comparar', () => {
    const mk = (r: string, start: string, weeks: number, id: string) => Array.from({ length: weeks * 2 }, (_, i) => ses(new Date(at(start, 12) + ((i >> 1) * 7 + (i % 2) * 3) * 86400000).toISOString().slice(0, 10), [exo(id, [ok(50)])], { routineId: r, routineVersionId: `${r}v` }))
    const all = [...mk('a', '2026-06-01', 4, BB), ...mk('b', '2026-08-03', 8, 'jalon_pecho')]
    const c = compareRoutines(all, { routineId: 'a' }, { routineId: 'b' }, [])
    expect([c.a.weeks, c.a.perWeek, c.b.weeks, c.b.perWeek]).toEqual([4, 2, 8, 2])
    expect(c.common).toEqual([])
    expect([c.onlyA, c.onlyB].map((x) => x.length)).toEqual([1, 1])
    expect(sideFacts(all, { routineId: 'b', from: '2026-08-03', to: '2026-08-16' }, []).perWeek).toBe(2)
  })
})

describe('M14 · previsto y hecho', () => {
  it('6 directas de 10: ni la ayuda ni un bloque suben el contador, y un mapa anterior no se mezcla', async () => {
    await saveProfile({ ...defaultProfile(0), days: [0, 2, 4] })
    const r = generateRoutine({ ...defaultProfile(0), days: [0, 2, 4] })
    if (r.status !== 'ok') throw new Error()
    const day = r.draft.days[0]
    const v = { ...r.draft, id: 'v', routineId: 'r', version: 1, createdAt: at('2026-11-01'), changeNote: '', days: [{ ...day, exercises: [{ uid: 'x', exerciseId: 'jalon_pecho', prescription: { ...RX, sets: 10 } }] }], schedule: [{ weekday: 0, dayId: day.id }] } as RoutineVersion
    const block = st({ method: 'drop', completed: true, block: { plannedSegments: 2, segments: [{ id: 'g', weightKg: 30, reps: 9, rir: null, pauseSec: null, completedAt: 1 }], nextStartedAt: null, ended: 'early', target: {} as never, origin: 'routine' } })
    const s = ses('2026-12-21', [exo('jalon_pecho', [...Array.from({ length: 6 }, () => ok(50)), block]), exo('curl_mancuernas', [ok(10)])].filter((e) => e.nameSnapshot))
    const p = plannedWeek([s], [v], '2026-12-21', { routineId: 'r', today: '2026-12-23' })
    expect(p?.direct.back).toBe(10)
    expect(regionSets([s]).direct.back).toBe(6)
    expect(weeklyRegionSets([s], 1, '2026-12-23')[0].blocks.back?.blocks).toBe(1)
    const old = { ...s, engineVersion: '2.1.0' }
    expect(muscleMapFor(old)).not.toBe(muscleMapFor(v))
    expect(plannedWeek([old], [v], '2026-12-21', { routineId: 'r', today: '2026-12-23' })).toBeNull()
    // Si la versión nació a mitad de semana, no se reconstruye lo previsto.
    expect(plannedWeek([s], [{ ...v, createdAt: at('2026-12-22') }], '2026-12-21', { routineId: 'r', today: '2026-12-23' })).toBeNull()
  })
})

describe('M15 · un consejo cada vez', () => {
  const day = { id: 'd', name: 'Torso', focus: 'custom' as const, exercises: [{ uid: 'x', exerciseId: 'jalon_pecho', prescription: { ...RX, sets: 2 } }] }
  const base = { today: '2026-12-23', versions: [], goals: [], pace: null, next: { day, routineId: 'r' } }
  it('sin historial no dice nada; con él, lo hecho y su registro; con otro material hoy, nada', () => {
    expect(localTips({ ...base, sessions: [] })).toEqual([])
    const s = ses('2026-12-16', [exo('jalon_pecho', [ok(50, 9), ok(50, 8)])])
    const [t] = localTips({ ...base, sessions: [s] })
    expect(t).toMatchObject({ id: 'last', text: 'La última vez hiciste 9/8 con 50 kg, el 16 dic.' })
    expect(t.data[0].sessionId).toBe(s.id)
    expect(localTips({ ...base, sessions: [s], contextOf: () => 'Polea B' })).toEqual([])
    expect(tipOfDay([], '2026-12-23')).toBeNull()
  })
})

describe('E04 · M17 · resumen y tarjeta', () => {
  it('la diferencia solo sale con lo comparable: ni a medias, ni con molestia, ni la primera vez', () => {
    const a = ses('2026-12-14', [exo(BB, [ok(60, 8), ok(60, 8)])])
    const b = ses('2026-12-21', [exo(BB, [ok(62.5, 8), ok(62.5, 8)])])
    expect(sessionDiff(b, [a, b])).toMatchObject({ before: '60 kg · 8/8', after: '62,5 kg · 8/8', way: 'up' })
    expect(sessionDiff(a, [a, b])).toBeNull()
    expect(sessionDiff(ses('2026-12-21', [exo(BB, [ok(62.5, 8), st()])]), [a])).toBeNull()
    expect(sessionDiff(ses('2026-12-21', [exo(BB, [ok(62.5, 8), ok(62.5, 8)], { painFlag: true })]), [a])).toBeNull()
  })
  it('por defecto la tarjeta no lleva nada personal, y con todo marcado tampoco notas, lugar ni salud', () => {
    const s = ses('2026-12-21', [exo(BB, [ok(60, 8)], { notes: 'SECRETO nota', equipmentContext: 'SECRETO máquina', painFlag: true })], { title: 'SECRETO nombre', notes: 'SECRETO', gymName: 'SECRETO gimnasio', tolerance: { difficulty: 'hard' } })
    const copy = structuredClone(s)
    const min = JSON.stringify(shareContent(s, [s], SHARE_DEFAULT))
    expect(min).not.toMatch(/SECRETO|banca|diciembre/i)
    const all = JSON.stringify(shareContent({ ...s, title: 'Torso' }, [s], { title: true, date: true, exercises: true, records: true }))
    expect(all).toMatch(/Torso/)
    expect(all).not.toMatch(/SECRETO/)
    expect(all).not.toContain(s.id)
    expect(s).toEqual(copy)
  })
})

describe('M22 · compartir e importar una rutina', () => {
  async function shared() {
    await saveProfile({ ...defaultProfile(0), days: [0, 2, 4] })
    const custom = { ...getExercise('jalon_pecho')!, id: 'propio_x', name: 'Jalón SECRETO no', synonyms: ['SECRETO'], instructions: ['SECRETO'], custom: true, name2: undefined } as never as Parameters<typeof saveCustomExercise>[0]
    await saveCustomExercise({ ...custom, name: 'Mi jalón raro' })
    const day = { id: 'd1', name: 'Día 1', focus: 'custom' as const, exercises: [
      { uid: 'a', exerciseId: BB, prescription: { ...RX, note: 'SECRETO' }, superset: 'ss', origin: { adaptations: [{ kind: 'dose' as const, text: 'SECRETO', at: 1 }] } },
      { uid: 'b', exerciseId: 'propio_x', prescription: RX, superset: 'ss', technique: { method: 'drop' as const, mode: 'extend' as const, extra: 1 as const } },
    ] }
    const rt = await createRoutine({ name: 'Mi torso', kind: 'custom', days: [day], schedule: [{ weekday: 0, dayId: 'd1' }], rampWeeks: 0, rationale: ['SECRETO'], warnings: ['SECRETO'], engineVersion: '2.6.1' })
    return (await getRoutineBundle(rt.id))!
  }
  it('solo salen los campos permitidos', async () => {
    const b = await shared()
    const raw = JSON.stringify(exportRoutine(b.routine.name, b.version))
    expect(raw).not.toMatch(/SECRETO|"d1"|"uid"|propio_x|note|createdAt/)
    expect(Object.keys(JSON.parse(raw).days[0].exercises[0]).sort()).toEqual(['group', 'id', 'repMax', 'repMin', 'restSec', 'rirMax', 'rirMin', 'sets', 'warmupSets'])
    expect(exportRoutine('x', b.version, { propio_x: 'jalon_pecho' }).days[0].exercises[1]).toMatchObject({ id: 'jalon_pecho' })
    expect(routineFileName('Día A · Pecho/Ñ')).toBe('forja-rutina-dia-a-pecho-n.json')
  })
  it('entra como rutina nueva sin activar, reconoce el ejercicio propio y avisa del duplicado', async () => {
    const b = await shared()
    const before = await db().meta.get('currentRoutineId')
    const file = parseRoutineFile(JSON.stringify(exportRoutine(b.routine.name, b.version)))
    expect((await findSame(file))?.id).toBe(b.routine.id)
    const lines = reviewRoutine(file, { ...defaultProfile(0), excludedExercises: [BB] })
    expect(lines.map((l) => l.issue)).toEqual(['excluded', 'custom_same'])
    const r = await importRoutine(file, lines, { '0-0': 'press_banca_mancuernas' }, file.name, defaultProfile(0))
    expect(r.name).toBe('Mi torso (2)')
    const v = (await getRoutineBundle(r.id))!.version
    expect(v.days[0].exercises.map((e) => e.exerciseId)).toEqual(['press_banca_mancuernas', 'propio_x'])
    expect(v.days[0].exercises[0].superset).toBe(v.days[0].exercises[1].superset)
    expect(await db().meta.get('currentRoutineId')).toEqual(before)
    expect(await db().customExercises.count()).toBe(1)
  })
  it('en otro móvil crea el ejercicio propio mínimo; dejar uno fuera deshace la superserie; un menor no recibe bloques', async () => {
    const b = await shared()
    const file = parseRoutineFile(JSON.stringify(exportRoutine(b.routine.name, b.version)))
    useDatabase(`brasa2-otro-${n++}`)
    const { loadCustomExercises } = await import('../../src/data/repo')
    await loadCustomExercises()
    const lines = reviewRoutine(file, defaultProfile(0))
    expect(lines[1].issue).toBe('custom_new')
    const young = { ...defaultProfile(0), ageBand: '14to17' as never }
    const r = await importRoutine(file, lines, { '0-0': null }, 'X', young)
    const e = (await getRoutineBundle(r.id))!.version.days[0].exercises
    expect(e).toHaveLength(1)
    expect([e[0].superset, e[0].technique]).toEqual([undefined, undefined])
    expect((await db().customExercises.toArray())[0]).toMatchObject({ name: 'Mi jalón raro', instructions: [], synonyms: [] })
  })
  it('un archivo roto, de otra versión, una copia completa o cifras imposibles no escriben nada', async () => {
    const b = await shared()
    const good = exportRoutine(b.routine.name, b.version)
    const count = async () => [await db().routines.count(), await db().customExercises.count()]
    const was = await count()
    for (const [raw, msg] of [
      ['{"app":"forja"', /incompleto/], [JSON.stringify({ ...good, formatVersion: 9 }), /más nueva/], [JSON.stringify(await exportBackup({})), /copia de seguridad/],
      [JSON.stringify({ ...good, days: [{ ...good.days[0], exercises: [{ ...good.days[0].exercises[0], sets: 1e9 }] }] }), /no se entienden/],
      [JSON.stringify({ ...good, name: 'x'.repeat(500) }), /nombre/], [JSON.stringify([1]), /no es una rutina/], ['x'.repeat(300_000), /grande/],
      [JSON.stringify({ ...good, days: [{ ...good.days[0], exercises: [{ ...good.days[0].exercises[0], repMin: 12, repMax: 5 }] }] }), /no se entienden/],
    ] as [string, RegExp][]) expect(() => parseRoutineFile(raw)).toThrow(msg)
    // Un id que no existe, aunque sea «__proto__», es un desconocido.
    const odd = parseRoutineFile(JSON.stringify({ ...good, days: [{ ...good.days[0], exercises: [{ ...good.days[0].exercises[0], id: '__proto__' }] }] }))
    expect(reviewRoutine(odd, defaultProfile(0))[0].issue).toBe('unknown')
    await expect(importRoutine(odd, reviewRoutine(odd, null), {}, 'x', null)).rejects.toThrow(/ningún ejercicio/)
    expect(await count()).toEqual(was)
  })
})
