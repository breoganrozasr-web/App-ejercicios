import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getExercise } from '../../src/domain/catalog'
import { anatomyOf } from '../../src/domain/catalog/anatomy'
import { FINE, FINE_IDS, actionsOf, fineOf, groupNames, jointsOf, partsOf } from '../../src/domain/catalog/anatomyFine'
import { EXERCISES, LEVEL_RANK } from '../../src/domain/catalog/exercises'
import { EXERCISES_18 } from '../../src/domain/catalog/exercises18'
import { EXERCISES_22 } from '../../src/domain/catalog/exercises22'
import { VIDEO_MANIFEST, clipForExercise, positionsFor } from '../../src/domain/catalog/media'
import { CHANGES_IDS, changesOf, compareTwo, stepsOf } from '../../src/domain/content/technique'
import { worksOf } from '../../src/domain/content/works'
import { alternativesFor } from '../../src/domain/engine/substitution'
import { exercisesForMuscle } from '../../src/domain/muscleSearch'
import { CYCLIC, MOTION_IDS } from '../../src/domain/motion/ids'
import { MOTIONS } from '../../src/domain/motion/poses'
import { BACK, FRONT } from '../../src/ui/components/bodyPaths'

const e = (id: string) => getExercise(id)!
const strength = EXERCISES.filter((x) => !['cardio', 'power', 'mobility'].includes(x.pattern))

describe('Catálogo 1.18', () => {
  it('40 variantes nuevas, sin repetir identificador, nombre ni sinónimo de otra ficha', () => {
    expect(EXERCISES_18).toHaveLength(40)
    // 199 hasta la 1.21 y dos de isquios sin material en la 1.22.
    expect(EXERCISES).toHaveLength(201)
    const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
    const ids = EXERCISES.map((x) => x.id), names = EXERCISES.map((x) => plain(x.name))
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(names).size).toBe(names.length)
    for (const x of [...EXERCISES_18, ...EXERCISES_22]) for (const y of EXERCISES) if (x !== y) expect(y.synonyms.map(plain), `${x.id} en ${y.id}`).not.toContain(plain(x.name))
  })
  it('cada una con pasos, errores, claves, demostración en movimiento e imágenes que existen', () => {
    for (const x of [...EXERCISES_18, ...EXERCISES_22]) {
      expect(x.instructions.length, x.id).toBeGreaterThanOrEqual(3)
      expect(x.errors.length, x.id).toBeGreaterThanOrEqual(3)
      expect(x.keys?.length, x.id).toBe(3)
      expect(!!clipForExercise(x.id) || MOTION_IDS.has(x.id), x.id).toBe(true)
      expect(positionsFor(x.id).length, x.id).toBe(2)
      for (const f of positionsFor(x.id)) expect(existsSync(resolve(__dirname, '../../public', f)), f).toBe(true)
      for (const l of [x.easier, x.harder]) if (l) expect(getExercise(l), l).toBeTruthy()
      expect(LEVEL_RANK[x.minLevel]).toBeGreaterThanOrEqual(0)
    }
  })
  it('todo ejercicio, salvo natación, «otra actividad» y el 90/90 de cadera, tiene vídeo o animación', () => {
    expect(EXERCISES.filter((x) => !clipForExercise(x.id) && !MOTION_IDS.has(x.id)).map((x) => x.id).sort()).toEqual(['mov_cadera_90', 'natacion', 'otro_cardio'])
    expect([...MOTION_IDS].sort()).toEqual(Object.keys(MOTIONS).sort())
    expect([...CYCLIC].sort()).toEqual(Object.keys(MOTIONS).filter((k) => MOTIONS[k].loop).sort())
    expect(VIDEO_MANIFEST.clips).toHaveLength(74)
  })
})

describe('Mapa anatómico', () => {
  it('cada músculo está en el dibujo de la vista que dice, y lo profundo va aparte', () => {
    const front = new Set(FRONT.muscles.map((p) => p[0])), back = new Set(BACK.muscles.map((p) => p[0])), deep = new Set([...FRONT.deep, ...BACK.deep].map((p) => p[0]))
    for (const f of FINE_IDS) {
      const w = FINE[f].where
      expect(front.has(f) || back.has(f) || deep.has(f), f).toBe(true)
      if (deep.has(f)) { expect(FINE[f].deep, f).toBeTruthy(); expect(front.has(f) || back.has(f), f).toBe(false) }
      else { if (w !== 'back') expect(front.has(f), `${f} delante`).toBe(true); if (w !== 'front') expect(back.has(f), `${f} detrás`).toBe(true) }
    }
    for (const f of ['rhomboids', 'transverse', 'hip_flexors', 'tri_med'] as const) expect(deep.has(f), f).toBe(true)
  })
  it('todo ejercicio de fuerza tiene algún músculo principal, y cada músculo que participa sabe lo que hace', () => {
    for (const x of strength) {
      const parts = partsOf(x)
      expect(parts.some((p) => p.role === 'primary'), x.id).toBe(true)
      for (const p of parts) expect(p.text.length, `${x.id} ${p.fine}`).toBeGreaterThan(8)
      expect(actionsOf(x).length, x.id).toBeGreaterThan(0)
      // El que se nombra como principal tiene una acción escrita en este ejercicio, no una frase general.
      for (const p of parts.filter((q) => q.role === 'primary')) expect(actionsOf(x).some((a) => a.by.includes(p.fine)), `${x.id} ${p.fine}`).toBe(true)
    }
  })
  it('el reparto sigue la anatomía de siempre: ningún grupo cambia de papel hacia arriba', () => {
    const rank = { primary: 3, secondary: 2, stabilizer: 1 }
    const extra = new Set(['cuff', 'serratus', 'transverse', 'hip_flexors', 'rectus_femoris', 'glute_med', 'trap_mid', 'rhomboids', 'brachioradialis', 'obliques', 'trap_low', 'brachialis'])
    for (const x of strength) for (const [f, r] of Object.entries(fineOf(x))) {
      const g = anatomyOf(x).roles[FINE[f as keyof typeof FINE].group]
      if (!extra.has(f)) { expect(g, `${x.id} ${f}`).toBeTruthy(); expect(rank[r], `${x.id} ${f}`).toBeLessThanOrEqual(rank[g!]) }
    }
  })
  it('reparte porciones según el movimiento', () => {
    expect(fineOf(e('press_inclinado_barra'))).toMatchObject({ pec_clav: 'primary', pec_stern: 'secondary' })
    expect(fineOf(e('fondos_paralelas'))).toMatchObject({ pec_stern: 'primary', pec_clav: 'secondary' })
    expect(fineOf(e('encogimientos_mancuernas')).trap_up).toBe('primary')
    expect(fineOf(e('remo_polea_baja'))).toMatchObject({ trap_mid: 'primary', rhomboids: 'primary', lats: 'primary' })
    expect(fineOf(e('gemelos_sentado_maquina'))).toMatchObject({ soleus: 'primary', gastrocnemius: 'secondary' })
    expect(fineOf(e('sentadilla_barra'))).toMatchObject({ vasti: 'primary', rectus_femoris: 'secondary' })
    expect(fineOf(e('extension_cuadriceps'))).toMatchObject({ vasti: 'primary', rectus_femoris: 'primary' })
    expect(fineOf(e('tibial_anterior'))).toEqual({ tibialis: 'primary' })
    expect(jointsOf(e('press_banca_barra'))).toEqual(['Hombro', 'Codo'])
    expect(jointsOf(e('extension_cuadriceps'))).toEqual(['Rodilla'])
    expect(groupNames(['pec_clav', 'pec_stern', 'tri_long', 'tri_lat', 'tri_med'])).toEqual(['pecho', 'tríceps'])
  })
  it('no promete ni mide: sin porcentajes ni «activación» en ningún texto', () => {
    const texts = [...FINE_IDS.flatMap((f) => [FINE[f].does, FINE[f].deep ?? '']), ...EXERCISES.flatMap((x) => [...changesOf(x).map((c) => c.text), ...partsOf(x).map((p) => p.text)])]
    for (const t of texts) expect(t).not.toMatch(/%|activaci|óptim|mejor ejercicio|garantiza|aísla/i)
  })
})

describe('Fichas', () => {
  it('cada paso tiene su momento y ninguno se pierde', () => {
    for (const x of EXERCISES) {
      const st = stepsOf(x)
      expect(st.map((s) => s.text).sort(), x.id).toEqual([...x.instructions].sort())
      if (strength.includes(x)) { expect(st.every((s) => s.phase), x.id).toBe(true); expect(st.some((s) => s.phase === 'E'), x.id).toBe(true) }
      else expect(st.every((s) => s.phase === null), x.id).toBe(true)
    }
  })
  it('qué cambia: hay detalle para todo ejercicio de fuerza y ninguna frase se repite entre fichas', () => {
    for (const x of strength) expect(CHANGES_IDS, x.id).toContain(x.id)
    for (const id of CHANGES_IDS) expect(getExercise(id), id).toBeTruthy()
    const all = strength.flatMap((x) => [...changesOf(x).map((c) => c.text), ...(worksOf(x)?.own ? [worksOf(x)!.change ?? ''] : [])]).filter(Boolean)
    const count = new Map<string, number>()
    for (const t of all) count.set(t, (count.get(t) ?? 0) + 1)
    expect([...count].filter(([, n]) => n > 1).map(([t]) => t)).toEqual([])
  })
  it('ningún error habitual es una regla universal discutible', () => {
    for (const x of EXERCISES) for (const t of x.errors) expect(t, x.id).not.toMatch(/rodillas? (sobre)?pas(e|en|ar) (de )?(la punta|los pies)/i)
  })
  it('las alternativas dicen qué comparten y qué cambia, con algo propio de esa pareja', () => {
    for (const x of strength) for (const a of alternativesFor(x.id, null, 'intermediate').slice(0, 4)) {
      const c = compareTwo(x, a.exercise)
      expect(c.same, `${x.id} → ${a.exercise.id}`).toMatch(/\.$/)
      expect(c.same).not.toMatch(/undefined| y y |, y/)
    }
    expect(compareTwo(e('press_banca_barra'), e('contractor_pecho')).differs).toContain('el codo no se mueve')
    expect(compareTwo(e('remo_barra_prono'), e('remo_pecho_apoyado')).differs).toContain('la zona lumbar no tiene que aguantar')
    expect(compareTwo(e('press_banca_barra'), e('press_inclinado_barra')).differs).toContain('empuja más hacia arriba')
  })
})

describe('Búsqueda por zona', () => {
  it('lateral, clavicular, dorsal, isquios y gemelos encuentran lo suyo', () => {
    const first = (m: Parameters<typeof exercisesForMuscle>[0]) => exercisesForMuscle(m, { equipment: null, favorites: [], sessions: [] }).filter((h) => h.role === 'primary').map((h) => h.exercise.id)
    expect(first('delt_side')).toEqual(expect.arrayContaining(['elevaciones_laterales', 'elevacion_lateral_polea']))
    expect(first('pec_clav')).toEqual(expect.arrayContaining(['press_inclinado_barra', 'cruce_polea_baja']))
    expect(first('lats')).toEqual(expect.arrayContaining(['jalon_pecho', 'pullover_polea']))
    expect(first('hamstrings')).toEqual(expect.arrayContaining(['curl_femoral_sentado', 'peso_muerto_rumano']))
    expect(first('gastrocnemius')).toContain('gemelos_maquina_pie')
    expect(first('pec_clav').slice(0, 5).every((id) => /inclin|elevados|baja|banco/.test(id))).toBe(true)
    expect(first('tibialis')).toEqual(['tibial_anterior'])
  })
  it('ordena por material, papel, favoritos e historial, y no enseña lo excluido', () => {
    const hits = exercisesForMuscle('lats', { equipment: ['dumbbell', 'bench'], favorites: ['remo_mancuernas'], sessions: [], excluded: ['remo_mancuerna'] })
    expect(hits[0].exercise.id).toBe('remo_mancuernas')
    expect(hits.some((h) => h.exercise.id === 'remo_mancuerna')).toBe(false)
    const cut = hits.findIndex((h) => !h.available)
    expect(hits.slice(cut).every((h) => !h.available)).toBe(true)
  })
})
