import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getExercise, isCardio } from '../../src/domain/catalog'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { MUSCLEWIKI_IDS, externalDemoFor, muscleWikiUrl, videoSearchUrl } from '../../src/domain/catalog/external'
import { REPDB_MANIFEST, mediaForExercise, youTubeId } from '../../src/domain/catalog/media'
import { WORKS_IDS, worksOf } from '../../src/domain/content/works'
import { weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { contributionOf, directRegions } from '../../src/domain/engine/contribution'
import { prescriptionFor } from '../../src/domain/engine/generator'
import { describePrescription } from '../../src/domain/engine/prescription'
import { RECIPES } from '../../src/domain/engine/recipes'
import { defaultProfile } from '../../src/domain/profile'
import { searchExercises } from '../../src/domain/search'
import { listText } from '../../src/domain/util'

/** Las 99 fichas de la 1.5 (commit e6507b5). Si falta una, se rompen rutinas e historiales guardados. */
const ORIGINAL_99 = `
  abductores_maquina aductores_maquina aperturas_banda aperturas_mancuernas aperturas_posteriores_banda bicicleta_abdominal contractor_pecho cruce_poleas crunch_polea
  curl_banda curl_barra curl_barra_z curl_concentrado curl_femoral_sentado curl_femoral_tumbado curl_inclinado curl_mancuernas curl_martillo curl_polea dominadas
  dominadas_supinas elevacion_cadera_rodillas elevaciones_laterales elevaciones_piernas encogimientos_abdominales encogimientos_mancuernas extension_cuadriceps
  extension_triceps_cuerda extension_triceps_polea extension_triceps_sobre_cabeza flexiones flexiones_cerradas flexiones_inclinadas flexiones_pared
  flexiones_pies_elevados flexiones_rodillas fondos_asistidos fondos_entre_bancos gemelos_banda gemelos_maquina_pie gemelos_peso_corporal gemelos_prensa
  gemelos_sentado_maquina hip_thrust_barra hiperextensiones jalon_estrecho jalon_pecho jalon_supino pajaros_tumbado patada_gluteo_polea patada_triceps
  peso_muerto_convencional peso_muerto_rumano peso_muerto_rumano_mancuernas plancha_frontal plancha_lateral prensa prensa_sentada press_arnold press_banca_barra
  press_banca_cerrado press_banca_mancuernas press_banca_multipower press_frances press_hombro_mancuernas press_hombro_maquina press_hombro_unilateral
  press_inclinado_barra press_inclinado_mancuernas press_militar_barra_sentado press_pecho_maquina puente_gluteo pullover_mancuerna pullover_polea remo_banda_anclaje
  remo_barra_supino remo_invertido remo_mancuerna remo_pecho_apoyado remo_polea_baja rueda_abdominal_barra sentadilla_banco_barra sentadilla_banco_mancuernas
  sentadilla_banda sentadilla_barra sentadilla_frontal sentadilla_mancuernas sentadilla_multipower sentadilla_peso_corporal sentadilla_silla sentadilla_sumo_mancuerna
  subida_escalon subidas_banco superman zancada_apoyo zancada_atras_peso_corporal zancadas_barra zancadas_caminando zancadas_mancuernas
`.trim().split(/\s+/)

describe('Catálogo 1.7', () => {
  it('conserva las 99 fichas originales y no repite ninguna', () => {
    expect(ORIGINAL_99).toHaveLength(99)
    expect(ORIGINAL_99.filter((id) => !getExercise(id))).toEqual([])
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    expect(new Set(EXERCISES.map((e) => e.name)).size).toBe(EXERCISES.length)
  })
  it('tiene los que faltaban en un gimnasio', () => {
    for (const id of ['face_pull', 'sentadilla_hack', 'sentadilla_bulgara', 'remo_maquina', 'remo_t', 'remo_barra_prono', 'curl_predicador', 'elevacion_lateral_polea', 'elevacion_lateral_maquina', 'pajaros_maquina', 'press_inclinado_maquina', 'press_inclinado_multipower', 'fondos_paralelas', 'elevacion_piernas_colgado', 'rueda_abdominal', 'hip_thrust_maquina', 'peso_muerto_sumo', 'buenos_dias', 'curl_nordico', 'curl_muneca', 'cinta', 'bici', 'eliptica', 'remo_ergometro']) expect(getExercise(id), id).toBeTruthy()
  })
  it('cada ejercicio de fuerza cuenta para su músculo; el cardio no suma series a ninguno', () => {
    for (const e of EXERCISES) {
      if (e.pattern === 'cardio') expect(contributionOf(e.id).items, e.id).toEqual([])
      else expect(directRegions(e.id).length, e.id).toBeGreaterThan(0)
    }
    const p = { ...defaultProfile(0), level: 'intermediate' as const }
    const days = [{ id: 'a', name: 'A', focus: 'full' as const, exercises: [{ uid: '1', exerciseId: 'remo_ergometro', prescription: prescriptionFor('remo_ergometro', 'accessory', p)! }] }]
    expect(weeklyRegionVolume({ days, schedule: [{ weekday: 0, dayId: 'a' }] }).filter((v) => v.direct + v.secondary > 0)).toEqual([])
  })
  it('el cardio se planifica en minutos: un bloque, sin repeticiones, margen ni descanso', () => {
    const p = { ...defaultProfile(0), level: 'intermediate' as const }
    for (const e of EXERCISES.filter((x) => isCardio(x.id))) {
      const rx = prescriptionFor(e.id, 'accessory', p)!
      expect(rx, e.id).toMatchObject({ sets: 1, restSec: 0, warmupSets: 0 })
      expect(describePrescription(rx, e), e.id).toMatch(/min$/)
      expect(describePrescription(rx, e)).not.toMatch(/RIR|rep|kg/)
    }
    expect(getExercise('remo_ergometro')!.pattern).not.toBe(getExercise('remo_polea_baja')!.pattern)
  })
})

describe('Buscador · consultas del encargo', () => {
  const FIRST: Record<string, string> = {
    'pres banca': 'press_banca_barra', 'curl biceps': 'curl_barra', 'triceps polea': 'extension_triceps_cuerda', 'press hombro': 'press_hombro_mancuernas', 'remo barra': 'remo_barra_prono',
    'extension cuadriceps': 'extension_cuadriceps', 'extensiones de cuádriceps': 'extension_cuadriceps', contractora: 'contractor_pecho', abdominales: 'encogimientos_abdominales',
    'gemelos sentado': 'gemelos_sentado_maquina', 'prensa inclinada': 'prensa', 'copa de tríceps': 'extension_triceps_sobre_cabeza', 'polea triceps': 'extension_triceps_cuerda', 'banca pres': 'press_banca_barra',
    hack: 'sentadilla_hack', bulgara: 'sentadilla_bulgara', 'face pull': 'face_pull', predicador: 'curl_predicador', 'remo maquina': 'remo_maquina', cinta: 'cinta',
    'PRESS   BANCA!!': 'press_banca_barra', 'remo con barra': 'remo_barra_prono', 'prensa horizontal': 'prensa_sentada',
  }
  it.each(Object.entries(FIRST))('«%s» enseña primero %s', (q, id) => {
    expect(searchExercises(EXERCISES, q)[0]?.id).toBe(id)
  })
  it('perdona una errata sin ensuciar las búsquedas cortas', () => {
    expect(searchExercises(EXERCISES, 'bicpes').some((e) => e.id === 'curl_mancuernas')).toBe(true)
    expect(searchExercises(EXERCISES, 'sentadila')[0].id).toBe('sentadilla_barra')
    expect(searchExercises(EXERCISES, 'remo').some((e) => e.id.includes('femoral'))).toBe(false)
    expect(searchExercises(EXERCISES, 'prensa inclinada').map((e) => e.id)).not.toContain('prensa_sentada')
  })
})

describe('«Qué trabaja»', () => {
  it('cada ejercicio de las plantillas y cada ficha nueva tiene su propio texto, corto y sin promesas', () => {
    const used = new Set(RECIPES.flatMap((r) => r.sessions.flatMap((d) => d.items.map((i) => i[0]))))
    const fresh = EXERCISES.filter((e) => !ORIGINAL_99.includes(e.id) && e.pattern !== 'cardio').map((e) => e.id)
    for (const id of [...used, ...fresh]) expect(WORKS_IDS, id).toContain(id)
    for (const id of WORKS_IDS) expect(getExercise(id), id).toBeTruthy()
    for (const e of EXERCISES) {
      const w = worksOf(e)!
      expect(w, e.id).toBeTruthy()
      for (const t of [w.move, w.feel, w.change].filter(Boolean) as string[]) {
        expect(t, e.id).toMatch(/\.$/)
        expect(t.length, t).toBeLessThanOrEqual(125)
        expect(t, e.id).not.toMatch(/aísla|garantiza|porción|óptim|activación|%/i)
      }
    }
  })
  it('las comparaciones medidas en ensayos están en el ejercicio correcto', () => {
    expect(worksOf(getExercise('gemelos_maquina_pie')!)!.change).toMatch(/de pie el gemelo crece más/i)
    expect(worksOf(getExercise('curl_femoral_sentado')!)!.change).toMatch(/ensayo.*creció más que tumbado/)
    expect(worksOf(getExercise('extension_triceps_sobre_cabeza')!)!.change).toMatch(/ensayo.*creció más/)
  })
  it('los ejercicios propios no reciben un texto inventado', () => {
    expect(worksOf({ id: 'propio_x', pattern: 'push_h', custom: true })).toBeNull()
  })
  it('las listas se leen bien', () => {
    expect(listText([])).toBe('')
    expect(listText(['pecho'])).toBe('pecho')
    expect(listText(['pecho', 'tríceps', 'hombro'])).toBe('pecho, tríceps y hombro')
    expect(listText(['glúteos', 'isquios'])).toBe('glúteos e isquios')
  })
})

describe('Vídeos y dibujos', () => {
  it('solo acepta enlaces de vídeo de YouTube', () => {
    for (const u of ['https://www.youtube.com/watch?v=CayG6UYqL8g', 'https://youtu.be/CayG6UYqL8g?si=abc', 'https://youtube.com/shorts/CayG6UYqL8g', 'https://m.youtube.com/watch?v=CayG6UYqL8g&t=3s', ' https://www.youtube.com/embed/CayG6UYqL8g ']) expect(youTubeId(u), u).toBe('CayG6UYqL8g')
    for (const u of ['javascript:alert(1)', 'https://youtube.com.malo.es/watch?v=CayG6UYqL8g', 'https://notyoutube.com/watch?v=CayG6UYqL8g', 'https://www.youtube.com/watch?v=corto', 'https://www.youtube.com/@canal', 'data:text/html,x', 'ftp://youtu.be/CayG6UYqL8g', 'youtube', '']) expect(youTubeId(u), u).toBeNull()
  })
  it('«Ver vídeo» lleva a la página de ese ejercicio y, si no hay, se busca por su nombre', () => {
    expect(MUSCLEWIKI_IDS).toHaveLength(30)
    for (const id of MUSCLEWIKI_IDS) {
      expect(getExercise(id), id).toBeTruthy()
      expect(muscleWikiUrl(id)).toMatch(/^https:\/\/musclewiki\.com\/es-es\/exercise\/[a-z-]+$/)
    }
    expect(muscleWikiUrl('toString')).toBeNull()
    expect(videoSearchUrl('Curl de bíceps & más')).toBe('https://www.youtube.com/results?search_query=Curl%20de%20b%C3%ADceps%20%26%20m%C3%A1s%20t%C3%A9cnica')
    expect(externalDemoFor('peso_muerto_convencional')?.videoUrl).toBeTruthy()
  })
  it('de RepDB solo van los dibujos que se usan, y nunca se duplica una imagen sola', () => {
    const dir = resolve(__dirname, '../../public/media/rd')
    const used = REPDB_MANIFEST.items.flatMap((m) => m.frames!)
    expect(readdirSync(dir).sort()).toEqual(used.map((f) => f.split('/').pop()!).sort())
    for (const m of REPDB_MANIFEST.items) {
      expect(getExercise(m.exerciseId), m.exerciseId).toBeTruthy()
      expect(new Set(m.frames).size).toBe(m.frames!.length)
      for (const f of m.frames!) expect(existsSync(resolve(__dirname, '../../public', f)), f).toBe(true)
    }
    // Sin dibujo exacto: se dice, no se tapa con el de otra variante.
    expect(mediaForExercise('press_inclinado_maquina')).toBeUndefined()
    expect(mediaForExercise('prensa_sentada')).toBeUndefined()
  })
})
