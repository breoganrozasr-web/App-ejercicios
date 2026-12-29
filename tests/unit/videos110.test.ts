import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getExercise } from '../../src/domain/catalog'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { VIDEO_MANIFEST, clipForExercise, demoBytes, demoUrls, mediaForExercise, positionsFor } from '../../src/domain/catalog/media'
import { RECIPES } from '../../src/domain/engine/recipes'

/** 1.10 · Vídeos dentro de la app e imágenes de inicio y final en todos los ejercicios. */

const root = resolve(__dirname, '../..')
const file = (p: string) => resolve(root, 'public', p)

/** Cajas de primer nivel de un MP4 y los códecs que declara. */
function mp4(buf: Buffer): { boxes: string[]; video: boolean; audio: boolean } {
  const boxes: string[] = []
  for (let i = 0; i + 8 <= buf.length; ) {
    const size = buf.readUInt32BE(i)
    boxes.push(buf.toString('latin1', i + 4, i + 8))
    if (size < 8) break
    i += size
  }
  const all = buf.toString('latin1')
  return { boxes, video: all.includes('avc1'), audio: all.includes('mp4a') || all.includes('soun') }
}

describe('Vídeos de la app', () => {
  it('cada vídeo es de un ejercicio de la biblioteca, existe, pesa poco y lleva autor, licencia y cambios', () => {
    expect(VIDEO_MANIFEST.clips.length).toBeGreaterThanOrEqual(59)
    expect(new Set(VIDEO_MANIFEST.clips.map((c) => c.exerciseId)).size).toBe(VIDEO_MANIFEST.clips.length)
    for (const c of VIDEO_MANIFEST.clips) {
      expect(getExercise(c.exerciseId), c.exerciseId).toBeTruthy()
      expect(statSync(file(c.file)).size, c.file).toBe(c.bytes)
      expect(statSync(file(c.poster)).size, c.poster).toBe(c.posterBytes)
      expect(c.bytes, c.file).toBeLessThan(600_000)
      expect(c.posterBytes, c.poster).toBeLessThan(40_000)
      expect(c.durationMs, c.file).toBeGreaterThan(1900)
      expect(c.durationMs, c.file).toBeLessThan(7000)
      expect(c.modifications).toMatch(/Recortado/)
      if (c.license === 'CC BY-SA 4.0') {
        expect(c.author).toBe('Goulart (wger)')
        expect(c.licenseUrl).toBe('https://creativecommons.org/licenses/by-sa/4.0/')
        expect(c.sourceFile).toMatch(/^https:\/\/wger\.de\/media\/exercise-video\/\d+\//)
      } else {
        expect([c.license, c.author]).toEqual(['CC BY 3.0', 'FitnessScape'])
        expect(c.sourceFile).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      }
    }
  })
  it('son H.264 sin pista de sonido (no cortan la música) y con el índice delante (arrancan enseguida)', () => {
    for (const c of VIDEO_MANIFEST.clips) {
      const m = mp4(readFileSync(file(c.file)))
      expect(m.video, c.file).toBe(true)
      expect(m.audio, c.file).toBe(false)
      expect(m.boxes.indexOf('moov'), c.file).toBeGreaterThan(-1)
      expect(m.boxes.indexOf('moov'), c.file).toBeLessThan(m.boxes.indexOf('mdat'))
    }
  })
  it('en la carpeta no sobra ni falta ningún archivo', () => {
    const used = [...VIDEO_MANIFEST.clips.flatMap((c) => [c.file, c.poster]), ...VIDEO_MANIFEST.stills.flatMap((s) => s.frames!)]
    expect(readdirSync(file('media/vd')).sort()).toEqual(used.map((f) => f.split('/').pop()!).sort())
  })
  it('lo que cambia respecto a la ficha se dice bajo el vídeo', () => {
    expect(clipForExercise('press_frances')?.note).toMatch(/barra Z/)
    expect(clipForExercise('gemelos_maquina_pie')?.note).toMatch(/multipower/)
    expect(clipForExercise('zancadas_mancuernas')?.note).toMatch(/no da el paso/)
    expect(clipForExercise('remo_mancuerna')?.note).toMatch(/sin la rodilla en el banco/)
    // No se pudo comprobar el giro de muñeca: mejor sin vídeo que con el de otro press.
    expect(clipForExercise('press_arnold')).toBeUndefined()
  })
  it('la mayoría de lo que hay en las plantillas tiene vídeo', () => {
    const items = RECIPES.flatMap((r) => r.sessions.flatMap((s) => s.items.map((i) => i[0])))
    expect(items.filter((id) => clipForExercise(id)).length / items.length).toBeGreaterThan(0.7)
  })
})

describe('Inicio y final', () => {
  it('todos los ejercicios tienen dos imágenes distintas, o una sola si la postura se mantiene', () => {
    const one: string[] = []
    for (const e of EXERCISES) {
      const p = positionsFor(e.id)
      // Sin un dibujo que le corresponda se dice y ninguna propuesta lo elige sola (1.17).
      if (e.demoStatus === 'pendiente') { expect(p, e.id).toEqual([]); continue }
      expect(p.length, e.id).toBeGreaterThan(0)
      expect(new Set(p).size, e.id).toBe(p.length)
      for (const f of p) expect(existsSync(file(f)), f).toBe(true)
      if (p.length === 1) one.push(e.id)
    }
    expect(one.sort()).toEqual([
      'bici', 'bici_exterior', 'caminata', 'caminata_inclinada', 'carrera_exterior', 'cinta', 'comba', 'eliptica', 'escaleras', 'mov_gato', 'mov_gemelo', 'mov_hombro', 'mov_muneca', 'mov_nino', 'mov_sentadilla', 'mov_tobillo',
      'paseo_granjero', 'plancha_frontal', 'plancha_lateral', 'suspension_barra', 'trineo_empuje',
    ])
  })
  it('el orden es el de la repetición: se empieza donde dicen los pasos de la ficha', () => {
    const first = (id: string) => positionsFor(id)[0]
    expect(first('press_banca_barra')).toBe('media/ek/press_banca_barra-2.webp') // brazos estirados
    expect(first('jalon_pecho')).toBe('media/ek/jalon_pecho-2.webp') // brazos arriba
    expect(first('sentadilla_barra')).toBe('media/ek/sentadilla_barra-1.webp') // de pie
    expect(first('elevaciones_laterales')).toBe('media/ek/elevaciones_laterales-2.webp') // brazos abajo
    expect(positionsFor('sentadilla_peso_corporal')).toEqual(['media/wc/sentadilla_peso_corporal-11.webp', 'media/wc/sentadilla_peso_corporal-1.webp'])
    expect(positionsFor('subidas_banco')).toEqual(['media/ek/subidas_banco-1.webp', 'media/ek/subidas_banco-3.webp'])
  })
  it('los dos que no tenían dibujo llevan fotos de su propio vídeo', () => {
    for (const id of ['press_inclinado_maquina', 'prensa_sentada']) {
      expect(getExercise(id)?.demoStatus).toBe('verificada')
      expect(mediaForExercise(id)?.provider).toBe('wger')
      expect(positionsFor(id)).toHaveLength(2)
    }
  })
})

describe('Para usarla sin conexión', () => {
  it('se guardan las imágenes antes que los vídeos, y solo las que se enseñan', () => {
    const urls = demoUrls(['press_banca_barra', 'sentadilla_peso_corporal', 'press_banca_barra'])
    expect(urls).toEqual([
      '/media/ek/press_banca_barra-2.webp', '/media/ek/press_banca_barra-1.webp',
      '/media/wc/sentadilla_peso_corporal-11.webp', '/media/wc/sentadilla_peso_corporal-1.webp',
      '/media/vd/press_banca_barra.webp', '/media/vd/press_banca_barra.mp4',
    ])
  })
  it('la rutina más cargada cabe en menos de 10 MB y la biblioteca entera en menos de 30', () => {
    const sizes = RECIPES.map((r) => demoBytes(r.sessions.flatMap((s) => s.items.map((i) => i[0]))))
    expect(Math.max(...sizes)).toBeLessThan(10 * 1024 * 1024)
    expect(demoBytes(EXERCISES.map((e) => e.id))).toBeLessThan(30 * 1024 * 1024)
  })
})

describe('Sin salir de la app', () => {
  const ui = (dir: string): string[] => readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? ui(`${dir}/${d.name}`) : [`${dir}/${d.name}`]))
  it('ninguna pantalla lleva a YouTube, a MuscleWiki ni a una búsqueda de vídeos', () => {
    for (const f of ui('src')) {
      const t = readFileSync(resolve(root, f), 'utf8')
      expect(/musclewiki\.com|results\?search_query/.test(t), f).toBe(false)
      if (f.endsWith('.tsx')) expect(/href=(\{`|")https:\/\/(www\.)?(youtube\.com|youtu\.be)/.test(t), f).toBe(false)
    }
  })
})
