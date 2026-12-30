import { describe, expect, it } from 'vitest'
import { PROFILE_02, PROFILE_04, PROFILE_05, calendars, directOf, draftOf, heavyIds, longest, mkProfile, patternOf, repeatsNextDay, rows, structure } from '../../scripts/calendarios'
import { HOME_BASIC_EQUIPMENT, OUTDOOR_EQUIPMENT, getExercise, hasEquipment } from '../../src/domain/catalog'
import { dayDuration, weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { SBD, backToBack, basicProblem, basicsOf, daysThatSeparate, planBasics, separable } from '../../src/domain/engine/basics'
import { generateRoutine, PRIORITY_STEP, type GenerateOptions } from '../../src/domain/engine/generator'
import { usualWeek } from '../../src/domain/engine/history'
import { generateHybrid } from '../../src/domain/hybrid'
import type { Profile, Region, Session } from '../../src/domain/types'
import { addDays } from '../../src/domain/util'
import { breathe } from './breathe'

/** 1.22 · los fallos confirmados en la auditoría de los motores. Cada bloque se vio fallar contra la 1.21.1 antes de corregirlo. */

const ok = (p: Profile, o: GenerateOptions = {}) => { const r = generateRoutine(p, o); if (r.status !== 'ok') throw new Error(`${r.status}: ${r.message}`); return r }
const C4 = calendars(4)
const daysOf = (p: Profile, id: string) => basicsOf(ok(p).draft).find((r) => r.id === id)?.days ?? []
const FULL = [...SBD, 'dominadas']

describe('Powerbuilding: los básicos salen siempre', () => {
  it('los 35 calendarios de cuatro días del perfil 05 llevan sentadilla, press de pecho y bisagra pesados', () => {
    expect(C4).toHaveLength(35)
    for (const d of C4) {
      const kinds = heavyIds(draftOf(PROFILE_05(d))).map(patternOf)
      expect(kinds, d.join()).toEqual(expect.arrayContaining(['squat', 'push_h', 'hinge']))
      // Un jalón pesado no hace de press de banca.
      expect(kinds.some((k) => k === 'pull_v' || k === 'pull_h'), d.join()).toBe(false)
    }
  })
  it('SBD elegido: los tres, un día pesado cada uno, con cualquier calendario de 2 a 6 días y 60 minutos o más', async () => {
    let n = 0
    for (const k of [2, 3, 4, 5, 6]) for (const d of calendars(k)) for (const min of [60, 75, 90, 120]) {
      await breathe(n++, 25)
      const p = mkProfile({ goal: 'mixed', days: d, minutesPerSession: min, strengthRefs: SBD }), r = ok(p), key = `${d} ${min}`
      expect(r.basics!.approach, key).toBe('sbd')
      expect(r.basics!.missing, key).toEqual([])
      expect(r.basics!.rows.map((x) => x.id).sort(), key).toEqual([...SBD].sort())
      for (const x of r.basics!.rows) expect(x.days.filter((y) => y.exposure === 'heavy'), `${key} ${x.id}`).toHaveLength(1)
      expect(backToBack(r.basics!.rows), key).toEqual([])
      expect(longest(r.draft), key).toBeLessThanOrEqual(min)
      // Sigue siendo powerbuilding: además de los básicos hay trabajo de músculo en todos los grupos grandes.
      for (const g of ['chest', 'back', 'quads', 'hamstrings'] as Region[]) expect(directOf(r.draft, g), `${key} ${g}`).toBeGreaterThan(0)
      expect(r.draft.days.flatMap((x) => x.exercises).filter((e) => !e.prescription.reference).length, key).toBeGreaterThanOrEqual(r.draft.days.length * 2)
    }
    expect(n).toBe(4 * (21 + 35 + 35 + 21 + 7))
  })
  it('el convencional nunca sale solo; el isquio que no cubre lleva curl', () => {
    for (const d of C4) for (const goal of ['mixed', 'strength'] as const) expect(rows(draftOf(mkProfile({ goal, days: d }))).some((r) => r.e.exerciseId.startsWith('peso_muerto_convencional') || r.e.exerciseId === 'peso_muerto_sumo')).toBe(false)
    const p = mkProfile({ goal: 'mixed', days: [0, 3], minutesPerSession: 75, strengthRefs: SBD })
    const day = ok(p).draft.days.find((d) => d.exercises.some((e) => e.exerciseId === 'peso_muerto_convencional'))!
    expect(day.exercises.some((e) => patternOf(e.exerciseId) === 'knee_flex')).toBe(true)
  })
  it('se respeta lo elegido: press militar, dominadas con lastre o rumano, hasta cuatro', () => {
    const r = ok(mkProfile({ goal: 'mixed', days: [0, 1, 3, 4], minutesPerSession: 75, strengthRefs: ['press_militar_barra_sentado', 'dominadas', 'peso_muerto_rumano'] }))
    expect(r.basics!.approach).toBe('own')
    expect(r.basics!.rows.map((x) => x.id).sort()).toEqual(['dominadas', 'peso_muerto_rumano', 'press_militar_barra_sentado'])
    const pull = rows(r.draft).find((x) => x.e.exerciseId === 'dominadas' && x.e.prescription.exposure === 'heavy')!.e.prescription
    expect([pull.repMin, pull.repMax, pull.restSec]).toEqual([5, 8, 180])
    expect(pull.note).toMatch(/lastre/)
    expect(ok(mkProfile({ goal: 'mixed', days: [0, 1, 3, 4], minutesPerSession: 75, strengthRefs: FULL })).basics!.rows).toHaveLength(4)
  })
  it('si uno no se puede, dice el motivo y ofrece el más parecido', () => {
    const base = { goal: 'mixed' as const, days: [0, 1, 3, 4], minutesPerSession: 75, strengthRefs: SBD }
    const noBar = ok(mkProfile({ ...base, equipment: ['dumbbell', 'bench', 'chair', 'machine', 'cable'] }))
    expect(noBar.basics!.missing.map((m) => [m.id, m.reason])).toEqual(SBD.map((id) => [id, 'material']))
    expect(noBar.basics!.missing[1].alternatives[0]).toMatchObject({ label: 'Poner press de banca con mancuernas' })
    const swapped = generateRoutine(mkProfile({ ...base, equipment: ['dumbbell', 'bench', 'chair', 'machine', 'cable'] }), noBar.basics!.missing[1].alternatives[0].options)
    expect(swapped.status === 'ok' && swapped.basics!.rows.some((x) => x.id === 'press_banca_mancuernas')).toBe(true)
    const out = ok(mkProfile({ ...base, excludedExercises: ['press_banca_barra'] }))
    expect(out.basics!.missing).toMatchObject([{ id: 'press_banca_barra', reason: 'excluded' }])
    expect(rows(out.draft).some((x) => x.e.exerciseId === 'press_banca_barra')).toBe(false)
    const novice = ok(mkProfile({ ...base, experience: 'beginner' }))
    expect(novice.basics!.missing).toMatchObject([{ id: 'peso_muerto_convencional', reason: 'level' }])
    expect(novice.basics!.missing[0].alternatives[0].label).toBe('Poner peso muerto rumano con barra')
  })
  it('con poco tiempo, ningún básico desaparece en silencio', async () => {
    let n = 0, cut = 0
    for (const k of [2, 3, 4, 5, 6]) for (const d of calendars(k)) for (const min of [30, 45]) for (const goal of ['mixed', 'strength'] as const) {
      await breathe(n++, 25)
      const r = ok(mkProfile({ goal, days: d, minutesPerSession: min, strengthRefs: FULL })), here = new Set(r.basics!.rows.map((x) => x.id))
      for (const id of FULL) if (!here.has(id)) { cut++; expect(r.basics!.missing.find((m) => m.id === id), `${goal} ${d} ${min} ${id}`).toMatchObject({ reason: 'time' }); expect(r.notices.join(' ')).toMatch(/no cabe en \d+ minutos/) }
      expect(r.basics!.missing.every((m) => m.alternatives.length > 0)).toBe(true)
    }
    expect(cut).toBeGreaterThan(0)
  })
})

describe('Fuerza: se mira el calendario de verdad', () => {
  it('ninguno de los 35 calendarios del perfil 04 repite un básico en días seguidos, ni de domingo a lunes', () => {
    for (const d of C4) {
      const r = draftOf(PROFILE_04(d))
      expect(repeatsNextDay(r), d.join()).toEqual([])
      expect(repeatsNextDay(r, false), d.join()).toEqual([])
      expect(basicsOf(r).map((x) => x.id).sort(), d.join()).toEqual(['peso_muerto_rumano', 'press_banca_barra', 'sentadilla_barra'])
      for (const x of basicsOf(r)) expect(x.days.map((y) => y.exposure).sort(), `${d} ${x.id}`).toEqual(['heavy', 'moderate'])
    }
  })
  it('de 2 a 7 días, sin pedir una frecuencia alta, tampoco', async () => {
    let n = 0
    for (const k of [2, 3, 4, 5, 6, 7]) for (const d of calendars(k)) for (const refs of [SBD, ['press_banca_barra'], FULL, undefined]) for (const experience of ['beginner', 'intermediate', 'advanced'] as const) {
      await breathe(n++, 25)
      const r = ok(mkProfile({ goal: 'strength', experience, days: d, minutesPerSession: 60, ...(refs ? { strengthRefs: refs } : {}) }))
      expect(repeatsNextDay(r.draft, false), `${d} ${refs} ${experience}`).toEqual([])
    }
  })
  it('cada exigencia lleva su dosis, y el pesado va delante', () => {
    const r = ok(mkProfile({ goal: 'strength', days: [0, 1, 2, 3, 4], minutesPerSession: 75, strengthRefs: SBD, frequency: 3 }))
    const by = (x: string) => rows(r.draft).find((y) => y.e.prescription.exposure === x)!.e.prescription
    expect([by('heavy').repMin, by('heavy').repMax, by('heavy').restSec]).toEqual([4, 6, 180])
    expect([by('moderate').repMin, by('moderate').repMax, by('moderate').restSec]).toEqual([6, 8, 150])
    expect([by('technique').repMin, by('technique').repMax, by('technique').rirMin, by('technique').sets]).toEqual([3, 5, 4, 2])
    const rank = { heavy: 0, moderate: 1, technique: 2 }
    for (const d of r.draft.days) { const l = d.exercises.filter((e) => e.prescription.reference).map((e) => rank[e.prescription.exposure!]); expect(l).toEqual([...l].sort()); expect(d.exercises.findIndex((e) => !e.prescription.reference)).toBe(l.length) }
  })
  it('una frecuencia alta pedida se respeta: el día pegado es ligero, se dice y hay otras salidas', () => {
    for (const d of calendars(5)) {
      const p = mkProfile({ goal: 'strength', days: d, minutesPerSession: 75, strengthRefs: SBD, frequency: 3 }), r = ok(p), near = backToBack(r.basics!.rows)
      expect(near.filter((x) => x.heavy), d.join()).toEqual([])
      for (const x of r.basics!.rows) expect(x.days, `${d} ${x.id}`).toHaveLength(3)
      if (!near.length) continue
      expect(r.notices.join(' '), d.join()).toMatch(/caen? en días seguidos: el día pegado es ligero/)
      expect(r.basics!.alternatives.map((a) => a.label), d.join()).toEqual(expect.arrayContaining(['Sin repetirlos en días seguidos', 'Cambiar de días']))
      expect(backToBack(ok(p, r.basics!.alternatives[0].options).basics!.rows), d.join()).toEqual([])
    }
  })
  it('un básico por encima de su sitio: el peso muerto, un día pesado como mucho', () => {
    for (const k of [3, 4, 5, 6]) for (const d of calendars(k)) for (const f of ['auto', 3] as const) for (const id of ['peso_muerto_convencional', 'peso_muerto_rumano']) {
      const l = daysOf(mkProfile({ goal: 'strength', days: d, minutesPerSession: 90, strengthRefs: ['sentadilla_barra', 'press_banca_barra', id], frequency: f }), id)
      expect(l.filter((x) => x.exposure === 'heavy').length, `${d} ${f} ${id}`).toBeLessThanOrEqual(1)
    }
  })
  it('la separación se calcula en círculo', () => {
    expect(separable([0, 6])).toBe(1)
    expect(separable([0, 1, 2, 3])).toBe(2)
    expect(separable([0, 2, 4, 6])).toBe(3)
    expect(daysThatSeparate([0, 1, 2, 3], 3)!.length).toBe(4)
    expect(separable(daysThatSeparate([0, 1, 2, 3], 3)!)).toBe(3)
    expect(planBasics({ goal: 'strength', level: 'intermediate', weekdays: [0, 6], ids: ['press_banca_barra'], chosen: true }).filter((d) => d.length)).toHaveLength(1)
    expect(basicProblem('no_existe', { equipment: [], excluded: new Set(), level: 'intermediate' })).toBe('unknown')
  })
})

describe('Prioridades: se notan o se explican', () => {
  const REGIONS: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'calves', 'core']
  it('espalda con el perfil 02: en los 35 calendarios cambia la propuesta, y el texto dice la verdad', () => {
    for (const d of C4) {
      const r = ok(PROFILE_02(d, ['back'])), base = draftOf(PROFILE_02(d)), c = r.priority![0]
      expect(structure(r.draft), d.join()).not.toBe(structure(base))
      expect([c.before.sets, c.after.sets], d.join()).toEqual([directOf(base, 'back'), directOf(r.draft, 'back')])
      expect(c.text, d.join()).toMatch(c.after.sets > c.before.sets ? /^Antes, \d+ series por semana; ahora, \d+/ : /Ya está en el límite previsto.*Hemos adelantado su sitio/)
    }
  })
  it('cada músculo, solo y en pareja: nunca con menos series, nunca de golpe, y con números de verdad', async () => {
    let n = 0
    const combos: Region[][] = [...REGIONS.map((r) => [r]), ['chest', 'back'], ['biceps', 'triceps'], ['quads', 'glutes'], ['delt_side', 'delt_rear'], ['hamstrings', 'glutes', 'calves']]
    for (const goal of ['hypertrophy', 'mixed', 'general', 'strength'] as const) for (const min of [30, 45, 60, 90, 120]) for (const pr of combos) for (const days of [[0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 4, 5]]) {
      await breathe(n++, 20)
      const p = { goal, days, minutesPerSession: min }, a = draftOf(mkProfile(p)), r = ok(mkProfile({ ...p, priorityRegions: pr })), key = `${goal} ${min} ${pr} ${days}`
      expect(r.priority!.map((c) => c.region), key).toEqual(pr)
      for (const c of r.priority!) {
        expect(c.before.sets, key).toBe(directOf(a, c.region))
        expect(c.after.sets, key).toBe(directOf(r.draft, c.region))
        expect(c.after.sets, `${key} pierde`).toBeGreaterThanOrEqual(c.before.sets)
        if (['chest', 'back', 'quads', 'hamstrings'].includes(c.region)) expect(c.after.sets - c.before.sets, `${key} salto`).toBeLessThanOrEqual(PRIORITY_STEP)
        expect(c.text.length, key).toBeGreaterThan(20)
      }
      // Si no se gana nada, a nadie se le quita nada.
      if (r.priority!.every((c) => c.after.sets === c.before.sets)) expect(r.priority![0].less, key).toEqual([])
      for (const g of ['chest', 'back', 'quads', 'hamstrings'] as Region[]) if (directOf(a, g)) expect(directOf(r.draft, g), `${key} ${g}`).toBeGreaterThan(0)
      expect(longest(r.draft), key).toBeLessThanOrEqual(min * 1.05)
    }
  }, 120_000)
  it('un básico pesado sigue delante de la prioridad', () => {
    const r = ok(mkProfile({ goal: 'mixed', days: [0, 1, 3, 4], minutesPerSession: 75, strengthRefs: SBD, priorityRegions: ['back', 'biceps'] }))
    for (const d of r.draft.days) if (d.exercises.some((e) => e.prescription.reference)) expect(d.exercises[0].prescription.reference).toBe(true)
  })
  it('sin material para ese músculo, lo dice en vez de fingir', () => {
    const c = ok(mkProfile({ goal: 'hypertrophy', days: [0, 2, 4], locations: ['home'], equipment: ['chair'], priorityRegions: ['back'] })).priority![0]
    expect(c).toMatchObject({ kind: 'same', after: { sets: 0 } })
    expect(c.text).toMatch(/no hay un ejercicio directo/)
  })
})

describe('Avanzado', () => {
  const adv = (o: Partial<Profile> = {}) => mkProfile({ experience: 'advanced', goal: 'hypertrophy', days: [0, 1, 3, 4], minutesPerSession: 90, ...o })
  it('decirlo, sin más, no cambia ni una serie', () => {
    for (const goal of ['hypertrophy', 'strength', 'mixed', 'general'] as const) for (const d of C4) expect(structure(draftOf(adv({ goal, days: d }))), `${goal} ${d}`).toBe(structure(draftOf(adv({ goal, days: d, experience: 'intermediate' }))))
  })
  it('los ajustes solo valen con ese nivel', () => {
    const tuning = { volume: 'more', compoundReps: '6-10' } as const
    expect(structure(draftOf(adv({ experience: 'intermediate', tuning })))).toBe(structure(draftOf(adv({ experience: 'intermediate' }))))
    expect(JSON.stringify(draftOf(adv({ experience: 'beginner', tuning })).days)).toBe(JSON.stringify(draftOf(adv({ experience: 'beginner' })).days))
  })
  it('volumen, repeticiones, días pesados y días por músculo hacen lo que dicen', () => {
    const big: Region[] = ['chest', 'back', 'quads', 'hamstrings'], sum = (p: Profile) => big.reduce((a, r) => a + directOf(draftOf(p), r), 0)
    expect(sum(adv({ tuning: { volume: 'less' } }))).toBeLessThan(sum(adv()))
    expect(sum(adv({ tuning: { volume: 'more' }, minutesPerSession: 120 }))).toBeGreaterThan(sum(adv({ minutesPerSession: 120 })))
    for (const r of big) expect(directOf(draftOf(adv({ tuning: { volume: 'more' }, minutesPerSession: 120 })), r)).toBeLessThanOrEqual(16)
    const reps = rows(draftOf(adv({ tuning: { compoundReps: '6-10' } }))).filter((x) => { const e = getExercise(x.e.exerciseId)!; return e.category === 'compound' && e.loadType !== 'bodyweight' })
    expect(reps.every((x) => x.e.prescription.repMin === 6 && x.e.prescription.repMax === 10)).toBe(true)
    const heavy = (h?: 1 | 2) => daysOf(adv({ goal: 'strength', days: [0, 1, 3, 4], strengthRefs: SBD, tuning: h ? { heavyDays: h } : undefined }), 'press_banca_barra').filter((x) => x.exposure === 'heavy').length
    expect([heavy(), heavy(2)]).toEqual([1, 2])
    const f = (r: Region, tuning: Profile['tuning']) => weeklyRegionVolume(draftOf(adv({ tuning }))).find((v) => v.region === r)!.directDays
    expect([f('back', { regionDays: { back: 3 } }), f('back', undefined)]).toEqual([3, 2])
    expect(f('chest', { regionDays: { chest: 1 } })).toBe(1)
  })
  it('parte de lo que ya hace, deja un 20 % y no sube si viene cansado; sin tres semanas, la base de siempre', () => {
    const p = adv({ minutesPerSession: 120 }), h = (back: number, weeks = 4, tired = false) => ({ history: { weeks, tired, sets: { chest: 10, back, quads: 10, hamstrings: 8 } } })
    const back = (o: GenerateOptions) => directOf(ok(p, o).draft, 'back')
    expect(back(h(14))).toBeGreaterThanOrEqual(14)
    expect(back(h(14))).toBeLessThanOrEqual(16)
    expect(back(h(7))).toBeLessThanOrEqual(8)
    expect(back(h(10, 4, true))).toBe(10)
    expect(structure(ok(p, h(14, 2)).draft)).toBe(structure(ok(p).draft))
    expect(structure(ok({ ...p, tuning: { useHistory: false } }, h(14)).draft)).toBe(structure(ok(p).draft))
    expect(ok(p, h(14)).draft.rationale.join(' ')).toMatch(/parten de lo que haces cada semana en tus últimas 4/)
    expect(ok(p).draft.rationale.join(' ')).toMatch(/Con nivel avanzado las series son las mismas que con intermedio/)
  })
  it('el historial sale de las semanas enteras, con la mediana y sin la de ahora ni los ejemplos', () => {
    const today = '2026-12-30' // miércoles
    const ses = (ago: number, n: number, o: Partial<Session> = {}): Session => ({ id: `${ago}`, status: 'completed', date: addDays(today, -ago), startedAt: Date.parse(addDays(today, -ago)), engineVersion: '2.6.1', exercises: [{ uid: 'a', exerciseId: 'jalon_pecho', painFlag: false, prescription: null, sets: Array.from({ length: n }, (_, i) => ({ id: `${i}`, kind: 'work', completed: true, side: 'both', reps: 10, weightKg: 40 })) }], ...o } as unknown as Session)
    const list = [ses(0, 30), ses(5, 10), ses(12, 12), ses(19, 14), ses(13, 50, { isDemo: true })]
    const h = usualWeek(list, today)
    expect(h).toMatchObject({ weeks: 3, tired: false })
    expect(h.sets.back).toBe(12)
    expect(usualWeek(list.map((s) => ({ ...s, tolerance: { difficulty: 'very_hard' } }) as unknown as Session), today).tired).toBe(true)
    expect(usualWeek([], today)).toEqual({ weeks: 0, sets: {}, tired: false })
  })
})

describe('Todo a la vez', () => {
  it('niveles, objetivos, material, duraciones y calendarios: cabe, cubre, respeta lo excluido y es siempre igual', async () => {
    const places = [{}, { locations: ['home'] as Profile['locations'], equipment: HOME_BASIC_EQUIPMENT }, { locations: ['outdoor'] as Profile['locations'], equipment: OUTDOOR_EQUIPMENT }, { equipment: ['machine', 'cable'] as Profile['equipment'] }]
    let n = 0
    for (const k of [2, 3, 4, 5, 6]) for (const [i, days] of calendars(k).entries()) for (const goal of ['hypertrophy', 'strength', 'mixed', 'general'] as const) {
      const experience = (['beginner', 'intermediate', 'advanced'] as const)[(i + k) % 3], min = [30, 45, 60, 75, 90, 120][(i * 5 + k) % 6], place = places[(i + n) % 4], excluded = [[], ['press_banca_barra', 'jalon_pecho'], ['sentadilla_barra', 'prensa']][i % 3]
      await breathe(n++, 20)
      const p = mkProfile({ goal, experience, days, minutesPerSession: min, excludedExercises: excluded, ...place }), r = ok(p), key = `${goal} ${experience} ${days} ${min} ${JSON.stringify(place).slice(0, 40)}`
      for (const { weekday, e } of rows(r.draft)) {
        expect(days, key).toContain(weekday)
        expect(excluded, key).not.toContain(e.exerciseId)
        expect(hasEquipment(p.equipment, getExercise(e.exerciseId)!), `${key} ${e.exerciseId}`).toBe(true)
      }
      const out = r.draft.days.filter((d) => dayDuration(d).minutes > min)
      if (out.length) expect(r.notices.join(' '), key).toMatch(/sale en unos \d+ min y tienes/)
      for (const [g, words] of [['back', /espalda|tirón/i], ['hamstrings', /isquio/i], ['chest', /pecho/i], ['quads', /cuádriceps|sentadilla/i]] as [Region, RegExp][]) if (!directOf(r.draft, g)) expect(r.draft.warnings.join(' '), `${key} ${g}`).toMatch(words)
      expect(repeatsNextDay(r.draft), key).toEqual([])
      expect(JSON.stringify(ok(p)), key).toBe(JSON.stringify(r))
    }
    expect(n).toBe(4 * 119)
  }, 120_000)
  it('el híbrido de fuerza lleva los básicos elegidos y el estético, hombro lateral y brazos', () => {
    const sport = { cardioLevel: 'intermediate' as const, cardioSince: 'now' as const, activities: ['carrera_exterior', 'bici'] }
    const h = (o: Partial<Profile>) => { const g = generateHybrid(mkProfile({ modality: 'hybrid', days: [0, 1, 2, 4, 5], minutesPerSession: 75, ...o })); if (g.status !== 'ok') throw new Error(g.message); return g.plan }
    const s = h({ goal: 'strength', strengthRefs: SBD, sport: { ...sport, focus: 'strength' } })
    expect(basicsOf(s.draft).map((x) => x.id).sort()).toEqual([...SBD].sort())
    expect(backToBack(basicsOf(s.draft))).toEqual([])
    const look = h({ goal: 'hypertrophy', sport: { ...sport, focus: 'hypertrophy', secondary: ['aesthetic'] } }), plain = h({ goal: 'hypertrophy', sport: { ...sport, focus: 'hypertrophy' } })
    const arms = (x: typeof look) => (['delt_side', 'biceps', 'triceps'] as Region[]).reduce((a, r) => a + directOf(x.draft, r), 0)
    expect(arms(look)).toBeGreaterThan(arms(plain))
    expect(look.notes.join(' ')).toMatch(/Prioridad estética/)
  })
})
