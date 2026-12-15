import { describe, expect, it } from 'vitest'
import { ARTICLES, ARTICLE_ALIAS, ARTICLE_GROUPS, SOURCES, SOURCE_BY_CODE } from '../../src/domain/content/learn'

/** Parte 4 · textos de «Aprender»: cortos, con fuentes que existen y sin consejos de adultos para menores. */
describe('Aprender', () => {
  it('cada texto cabe en la pantalla: siete frases como mucho y menos de 420 letras', () => {
    for (const a of ARTICLES) for (const t of [a.body, a.youth ?? '']) {
      expect(t.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length, a.id).toBeLessThanOrEqual(7)
      expect(t.length, a.id).toBeLessThanOrEqual(420)
      expect(t, a.id).not.toMatch(/hipertrofia|metaanálisis|sarcomer|mTOR|óptim/i)
    }
  })
  it('la lista enseña todos una vez y los enlaces antiguos llevan a un texto que existe', () => {
    const ids = ARTICLE_GROUPS.flatMap((g) => g.ids)
    expect([...ids].sort()).toEqual(ARTICLES.map((a) => a.id).sort())
    expect(new Set(ids).size).toBe(ids.length)
    for (const [old, to] of Object.entries(ARTICLE_ALIAS)) {
      expect(ids).not.toContain(old)
      expect(ids).toContain(to)
    }
  })
  it('todas las fuentes citadas existen, tienen enlace y dicen qué se leyó', () => {
    for (const a of ARTICLES) for (const c of a.sources) {
      const s = SOURCE_BY_CODE[c]
      expect(s, `${a.id} → ${c}`).toBeTruthy()
      // Se cita la ficha única, no una copia de la misma publicación.
      expect(s.sameAs, `${a.id} → ${c}`).toBeUndefined()
      if (c !== 'FORJA') expect(s.urls.length, c).toBeGreaterThan(0)
      expect(s.scope.length, c).toBeGreaterThan(10)
    }
    expect(new Set(SOURCES.map((s) => s.code)).size).toBe(SOURCES.length)
    // Lo que solo se conoce por una versión previa se dice y no sostiene ningún texto.
    expect(SOURCE_BY_CODE.E17.scope).toMatch(/versión previa/)
    expect(ARTICLES.flatMap((a) => a.sources)).not.toContain('E17')
  })
  it('comer y dormir: para menores, horas de sueño de su edad y ninguna cifra de proteína ni de peso', () => {
    const a = ARTICLES.find((x) => x.id === 'comer-dormir')!
    expect(a.youth).toMatch(/ocho a diez horas/)
    expect(a.youth).not.toMatch(/prote|gramo|grasa|kilo/i)
    expect(a.body).toMatch(/ni un mínimo ni un máximo/)
  })
})
