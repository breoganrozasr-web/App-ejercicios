import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, applyTemplate, collectErrors, markDone, onboard } from './helpers'

/**
 * Repaso final de la 1.9: todas las pantallas con datos inventados en los tres tamaños de iPhone, en claro y en oscuro, con
 * el texto normal y al 200 %. Nada se sale por los lados, nada queda debajo de las barras fijas y, a 390 × 844, la primera
 * serie de verdad se ve entera sin deslizar.
 */
const SIZES = [[320, 568], [375, 667], [390, 844], [393, 852], [402, 874], [430, 932], [440, 956]] as const

/** Cuatro días completos y uno a medias, hechos a partir de una sesión real de la propia app. */
async function seed(page: Page): Promise<{ done: string; routine: string }> {
  return page.evaluate(() => new Promise((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction('sessions', 'readwrite')
      const os = tx.objectStore('sessions')
      let routine = ''
      os.getAll().onsuccess = (e) => {
        const base = (e.target as IDBRequest).result[0]
        routine = base.routineId
        ;[[16, 57.5], [12, 60], [8, 60], [4, 62.5]].forEach(([ago, kg], i) => {
          const s = structuredClone(base)
          const start = Date.now() - ago * 86_400_000
          Object.assign(s, { id: `inventada-${i}`, status: 'completed', startedAt: start, endedAt: start + 65 * 60_000, pausedTotalMs: 0, date: new Date(start - new Date(start).getTimezoneOffset() * 60_000).toISOString().slice(0, 10) })
          const all = s.exercises.flatMap((x: { sets: object[] }) => x.sets)
          all.forEach((x: { completed: boolean; completedAt: number }, k: number) => { x.completed = true; x.completedAt = start + ((k + 1) / (all.length + 1)) * 65 * 60_000 })
          s.exercises.forEach((x: { loadTypeSnapshot: string; sets: { weightKg: number | null; reps: number | null; rir: number | null; kind: string }[] }, j: number) => x.sets.forEach((st, q) => { st.weightKg = x.loadTypeSnapshot === 'time' ? null : kg - j * 10; st.reps = 10 - (q % 3); st.rir = st.kind === 'work' ? 2 : null }))
          os.put(s)
        })
      }
      tx.oncomplete = () => { r.result.close(); resolve({ done: 'inventada-3', routine }) }
    }
  }))
}

/** Lo que se sale por la derecha sin estar dentro de una tira que se desliza a propósito. */
const spill = (page: Page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth
  const scrolls = (e: Element | null): boolean => !!e && e !== document.body && (/(auto|scroll|hidden|clip)/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement))
  const range = document.createRange()
  const outside = (b: DOMRect) => b.width > 0 && b.height > 0 && (b.right > w + 1.5 || b.left < -1.5)
  const out = [...document.querySelectorAll('body *')].filter((e) => {
    if (e.closest('[aria-hidden=true], .sr-only, svg') || scrolls(e.parentElement)) return false
    // La caja y también el texto: una palabra larga puede salirse de una caja que cabe.
    return outside(e.getBoundingClientRect()) || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() && !scrolls(e) && (range.selectNodeContents(n), outside(range.getBoundingClientRect())))
  })
  // Un botón estrecho deja fuera parte de su texto, y un número que no cabe en su casilla se corta: nada se sale y aun así no se lee.
  for (const b of document.querySelectorAll<HTMLElement>('.btn, .chip, .seg button, .tab')) if (b.clientWidth && !b.closest('[aria-hidden=true]') && b.scrollWidth > b.clientWidth + 1) out.push(b)
  // Con el texto normal, ninguna palabra partida en dos líneas («Ejercicio-s»).
  if (!document.documentElement.style.fontSize) {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const e = t.parentElement!
      if (!e.getClientRects().length || e.closest('[aria-hidden=true], .sr-only, svg, select, script, style')) continue
      for (const m of t.textContent!.matchAll(/[\p{L}\d]{4,}/gu)) {
        range.setStart(t, m.index)
        range.setEnd(t, m.index + m[0].length)
        const tops = [...range.getClientRects()].map((r) => Math.round(r.top))
        if (tops.length && Math.max(...tops) - Math.min(...tops) > 8) out.push(e)
      }
    }
  }
  const pen = document.createElement('canvas').getContext('2d')!
  for (const i of document.querySelectorAll<HTMLInputElement>('input.num-input')) {
    const c = getComputedStyle(i)
    pen.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`
    if (i.clientWidth && pen.measureText(i.value || i.placeholder).width > i.clientWidth - parseFloat(c.paddingLeft) * 2 + 1) out.push(i)
  }
  return { page: document.documentElement.scrollWidth - w, out: out.slice(0, 5).map((e) => `${e.tagName}.${(e as HTMLElement).className} «${((e as HTMLInputElement).value || (e.textContent ?? '')).slice(0, 30)}»`) }
})

/** Al llegar abajo del todo, ¿queda algo tocable o algún texto debajo de las barras fijas? */
const covered = (page: Page) => page.evaluate(async () => {
  // Abajo del todo de verdad: si la página todavía está creciendo, se vuelve a bajar.
  for (let k = 0, before = -1; k < 25; k++) {
    const height = document.documentElement.scrollHeight
    window.scrollTo(0, height)
    await new Promise((r) => setTimeout(r, 60))
    if (height === before && document.documentElement.scrollHeight === height) break
    before = height
  }
  const bars = [...document.querySelectorAll('.tabbar, .wk-foot, .wk-zone, .use-bar')].map((b) => b.getBoundingClientRect().top)
  const top = Math.min(window.innerHeight, ...bars)
  // Ni lo plegado ni lo que tiene su propio desplazamiento (listas con alto fijo) cuenta como tapado.
  const inner = (e: Element | null): boolean => !!e && e !== document.body && (/(auto|scroll)/.test(getComputedStyle(e).overflowY) || inner(e.parentElement))
  const shut = (e: Element): boolean => { for (let d = e.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])') ?? null) if (!d.querySelector(':scope > summary')?.contains(e)) return true; return false }
  const last = [...document.querySelectorAll('main *, .page *')].filter((e) => !e.closest('.tabbar, .wk-foot, .wk-zone, .use-bar') && e.getClientRects().length && !inner(e.parentElement) && !shut(e) && (e.matches('button, a, input, summary') || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())))
  const low = last.filter((e) => e.getBoundingClientRect().bottom > top + 1 && e.getBoundingClientRect().height > 0)
  window.scrollTo(0, 0)
  return low.slice(0, 3).map((e) => `${e.tagName} «${(e.textContent ?? '').slice(0, 30)}»`)
})

/**
 * Deja cada vídeo en su imagen, con el mismo sitio. WebKit para Linux se cuelga alguna vez al cambiar deprisa de una ficha a otra: se
 * bloquea su biblioteca de vídeo, GStreamer, que el iPhone no usa. Aquí se mira dónde cae cada cosa; que se reproducen, en «videos110».
 */
const stillVideos = (page: Page) => page.addInitScript(() => {
  const set = Element.prototype.setAttribute
  Element.prototype.setAttribute = function (name: string, value: string) { if (!(this instanceof HTMLVideoElement && name === 'src')) set.call(this, name, value) }
})

for (const [w, h] of SIZES) {
  test(`Todas las pantallas a ${w} × ${h}: sin desplazamiento lateral ni nada tapado, en claro, en oscuro y con el texto al 200 %`, async ({ page, browserName }) => {
    test.setTimeout(210_000)
    const errors = collectErrors(page)
    if (browserName === 'webkit') await stillVideos(page)
    await page.setViewportSize({ width: w, height: h })
    await onboard(page, { level: 'Intermedio' })
    await acceptProposal(page)
    await page.getByRole('button', { name: /^Empezar$/ }).click()
    await markDone(page.locator('section.wk-ex').first(), 1, '50')
    const { done, routine } = await seed(page)
    await page.reload()
    const workout = page.url().split('#/')[1]
    const routes = ['hoy', 'rutinas', `rutinas/${routine}`, `rutinas/${routine}/editar`, 'rutinas/plantillas', 'rutinas/plantillas/sh4', 'rutinas/plantillas/guided4', 'rutinas/plantillas/comparar?ids=ul4_gym,sh4,antpost4', 'rutinas/generar',
      'rutinas/combinado', 'ajustes/deportes', 'progreso/rendimiento', 'rutinas/plantillas/hy_bal5', 'ejercicios/carrera_exterior', 'ejercicios/dominadas_negativas', 
      'rutinas/semana', 'progreso/semana', 'ajustes/hoy', 'ajustes/adaptacion', 'ejercicios/cuerpo', 'rutinas/programas', 'rutinas/programas/first5k', 'rutinas/revision', 'ejercicios', 'ejercicios/nuevo', 'ejercicios/press_banca_barra', 'ejercicios/sentadilla_hack', 'ejercicios/plancha', 'progreso', 'progreso?vista=ejercicios', 'progreso?vista=cuerpo', 'progreso/fase', 'progreso/calendario', 'progreso/objetivos', 'progreso/anual', 'progreso/comparar', `progreso/sesion/${done}`, 'progreso/musculo/chest', 'progreso/musculo/core_iso',
      'ajustes', 'ajustes/copias', 'ajustes/material', 'ajustes/entreno', 'ajustes/licencias', 'ajustes/apariencia', 'ajustes/gimnasios', 'ajustes/gimnasios/base', 'ajustes/gimnasios/nuevo', 'perfil', 'aprender', 'aprender/fuentes', workout]
    const wrong: string[] = []
    for (const zoom of ['', '200%']) {
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        for (const route of routes) {
          await page.goto(`/#/${route}`)
          await page.evaluate((z) => document.documentElement.style.setProperty('font-size', z, 'important'), zoom)
          await page.waitForTimeout(route.startsWith('ajustes/') ? 260 : 120) // Ajustes baja solo hasta la fila pedida
          const s = await spill(page)
          if (s.page > 1 || s.out.length) wrong.push(`${route} ${scheme} ${zoom || '100%'}: ${s.page}px ${s.out.join(' | ')}`)
          const c = await covered(page)
          if (c.length) wrong.push(`${route} ${scheme} ${zoom || '100%'} tapado: ${c.join(' | ')}`)
        }
      }
    }
    expect(wrong).toEqual([])
    expect(appErrors(errors)).toEqual([])
  })
}

test('El alta, las hojas y las filas abiertas de Ajustes tampoco se salen, ni con el texto al 200 %', async ({ page }) => {
  test.setTimeout(210_000)
  const errors = collectErrors(page)
  const wrong: string[] = []
  const zoom = (z: string) => page.evaluate((v) => document.documentElement.style.setProperty('font-size', v, 'important'), z)
  /** En una hoja, que se desliza por dentro, cuenta su propio ancho. */
  const look = async (name: string) => {
    for (const z of ['200%', '']) {
      await zoom(z)
      await page.waitForTimeout(90)
      const s = await spill(page)
      const sheet = await page.locator('.sheet, .dialog').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => {
        const r = e.getBoundingClientRect().right
        return [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > r + 1).slice(0, 3).map((x) => `${x.tagName}.${x.getAttribute('class')} «${(x.textContent ?? '').slice(0, 30)}»`).join(' | ') || `hoja ${e.scrollWidth - e.clientWidth}px`
      }))
      if (s.page > 1 || s.out.length || sheet.length) wrong.push(`${name} ${z || '100%'}: ${s.page}px ${[...s.out, ...sheet].join(' | ')}`)
    }
  }
  const close = async () => { await page.keyboard.press('Escape'); await expect(page.locator('.scrim')).toHaveCount(0) }
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Empezar \(2 minutos\)/ })).toBeVisible()
  await look('bienvenida')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('button', { name: /Intermedio/ }).click()
  for (let k = 1; k <= 4; k++) { await look(`alta ${k}`); await page.getByRole('button', { name: 'Continuar' }).click() }
  await look('alta 5')
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
  await look('propuesta')
  await acceptProposal(page)
  await page.getByRole('button', { name: 'Cambiar día' }).click()
  await look('otro día')
  await close()
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  const name = ((await ex.locator('h3').textContent()) ?? '').replace(/^\d+\.\s*/, '')
  await ex.getByRole('button', { name: 'Ver cómo se hace' }).click()
  await look('cómo se hace')
  await close()
  await ex.getByRole('button', { name: `Opciones de ${name}` }).click()
  await look('opciones')
  await page.getByRole('button', { name: 'Cambiar por otro ejercicio' }).click()
  await look('cambiar')
  await page.waitForTimeout(400) // la primera alternativa sale justo donde se acaba de tocar: a velocidad humana no es un doble toque
  await page.getByRole('dialog').locator('.list-item').first().click()
  await look('solo hoy o siempre')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Solo hoy' }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await look('descanso')
  await page.locator('section.wk-ex').first().getByRole('button', { name: /^RIR|RIR, serie 1|Repeticiones en reserva/ }).first().click()
  await look('RIR')
  await close()
  await page.getByRole('button', { name: 'Terminar' }).click()
  await look('terminar')
  await page.keyboard.press('Escape')
  await page.goto('/#/ajustes')
  for (const row of await page.locator('details.set-row > summary').all()) {
    await row.click()
    await look(`ajustes: ${(await row.innerText()).split('\n')[0]}`)
    await row.click()
  }
  expect(wrong).toEqual([])
  expect(errors).toEqual([])
})

test('Una pregunta se cierra con Escape y al volver atrás, sin guardar ni borrar nada', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  const ask = page.getByRole('alertdialog')
  await page.getByRole('button', { name: 'Terminar' }).focus()
  await page.keyboard.press('Enter')
  await expect(ask).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeFocused()
  await page.getByRole('button', { name: 'Terminar' }).click()
  await expect(ask).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await expect(ask).toHaveCount(0)
  // El entrenamiento sigue abierto con su serie
  await page.getByRole('link', { name: 'Continuar' }).click()
  await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
})

test('A 390 × 844, la primera serie de verdad se ve entera al abrir: la primera vez y con calentamientos, en claro y en oscuro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  // Una rutina con barra, que pide series de aproximación
  await page.goto('/#/rutinas/plantillas/sh4')
  await applyTemplate(page)
  /** Borde inferior de la fila de la serie 1 y borde superior de lo primero que tapa por abajo, con la página arriba del todo. */
  const measure = async (when: string) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      const m = await page.evaluate(() => {
        const row = [...document.querySelectorAll('section.wk-ex')][0].querySelector('[aria-label="Marcar serie 1 como hecha"]')!.closest('.set-line')!
        const bars = [...document.querySelectorAll('.tabbar, .wk-foot, .restbar, .toast-zone:not(.over)')].map((b) => b.getBoundingClientRect().top)
        const head = document.querySelector('.wk-head')!.getBoundingClientRect().bottom
        return { scroll: window.scrollY, top: row.getBoundingClientRect().top, bottom: row.getBoundingClientRect().bottom, limit: Math.min(window.innerHeight, ...bars), head, warm: document.querySelectorAll('section.wk-ex:first-of-type .set-tag.warm').length }
      })
      console.log(test.info().project.name, when, `${scheme}: fila de ${Math.round(m.top)} a ${Math.round(m.bottom)} px; límite ${Math.round(m.limit)} px; calentamientos en la tabla ${m.warm}`)
      expect(m.scroll, when).toBe(0)
      expect(m.top, when).toBeGreaterThanOrEqual(m.head)
      expect(m.bottom, when).toBeLessThanOrEqual(m.limit)
    }
  }
  const open = async () => {
    await page.goto('/#/hoy')
    await page.getByRole('button', { name: 'Cambiar día' }).click()
    await page.getByRole('dialog').getByRole('button').filter({ hasText: 'fuerza' }).first().click()
    await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
    await page.waitForTimeout(300)
  }
  await open()
  await measure('primera vez')
  const ex = page.locator('section.wk-ex').first()
  await ex.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('65')
  await page.waitForTimeout(700)
  await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  await open()
  await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Marcar calentamiento 3 como hecha' })).toBeVisible()
  await measure('segunda vez')
})

test('Con el teclado abierto, la casilla en la que se escribe no queda debajo de la cabecera ni del descanso', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
  // 844 px menos un teclado de 336: lo que queda a la vista al escribir.
  await page.setViewportSize({ width: 390, height: 508 })
  const hidden: string[] = []
  // La lista se mira cada vez: al bajar, los calentamientos ya hechos se pliegan y hay menos casillas.
  const boxes = page.locator('section.wk-ex input')
  for (let i = 0; i < await boxes.count(); i++) {
    const box = boxes.nth(i)
    await box.focus()
    // La app la lleva al centro, con suavidad, cuando el teclado ya ha salido: se espera a que pare.
    let m = { name: '', top: 0, bottom: 0, head: 0, rest: 0 }
    for (let k = 0; k < 8; k++) {
      await page.waitForTimeout(350)
      const was = m.top
      m = await box.evaluate((e) => ({ name: e.getAttribute('aria-label') ?? '', top: e.getBoundingClientRect().top, bottom: e.getBoundingClientRect().bottom, head: document.querySelector('.wk-head')!.getBoundingClientRect().bottom, rest: document.querySelector('.restbar')!.getBoundingClientRect().top }))
      if (k && Math.abs(m.top - was) < 1 && m.top >= m.head - 1 && m.bottom <= m.rest + 1) break
    }
    if (m.top < m.head - 1 || m.bottom > m.rest + 1) hidden.push(`${m.name}: ${Math.round(m.top)}–${Math.round(m.bottom)} entre ${Math.round(m.head)} y ${Math.round(m.rest)}`)
  }
  expect(hidden).toEqual([])
})

test('Si el navegador pisa el movimiento, la casilla acaba a la vista; si la persona desliza, se queda donde la deja', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 508 })
  // Un móvil que va justo: el movimiento suave se queda en nada porque el navegador está moviendo la página a la vez.
  await page.evaluate(() => {
    const go = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (a) { if (typeof a !== 'object' || a.behavior !== 'smooth') go.call(this, a) }
  })
  const box = page.locator('section.wk-ex').nth(1).getByRole('textbox', { name: /^kg.*, serie 1$/ })
  const seen = () => box.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.top + 3, r.bottom - 3].every((y) => document.elementFromPoint(r.left + r.width / 2, y) === e) })
  /** Se enfoca cuando está justo debajo de la barra de descanso. */
  const focusUnder = (drag: boolean) => box.evaluate((e, drag) => {
    ;(e as HTMLInputElement).blur()
    window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - document.querySelector('.restbar')!.getBoundingClientRect().top - 10)
    ;(e as HTMLInputElement).focus({ preventScroll: true })
    if (drag) window.dispatchEvent(new Event('touchmove'))
  }, drag)
  await focusUnder(false)
  expect(await seen()).toBe(false)
  await expect.poll(seen).toBe(true)
  await page.waitForTimeout(1300)
  await focusUnder(true)
  const y = await page.evaluate(() => window.scrollY)
  await page.waitForTimeout(1600)
  expect(await page.evaluate(() => window.scrollY)).toBe(y)
})
