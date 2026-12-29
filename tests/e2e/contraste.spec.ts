import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, markDone, onboard } from './helpers'

/**
 * Contraste con los colores que se ven de verdad (WCAG 2.1 AA): texto 4,5:1 (3:1 si es grande) e iconos de botones 3:1. Se
 * recorre cada pantalla en claro, en oscuro, en negro puro y con los otros acentos. Lo desactivado queda fuera, como en la norma.
 */
const low = (page: Page) => page.evaluate(() => {
  type C = [number, number, number, number]
  const cv = document.createElement('canvas')
  cv.width = cv.height = 1
  const g = cv.getContext('2d', { willReadFrequently: true })!
  const cache = new Map<string, C>()
  // El propio navegador traduce cualquier notación (color-mix, oklab…) a píxeles.
  const rgba = (s: string): C => {
    const hit = cache.get(s)
    if (hit) return hit
    g.clearRect(0, 0, 1, 1)
    g.fillStyle = s
    g.fillRect(0, 0, 1, 1)
    const d = g.getImageData(0, 0, 1, 1).data
    const c: C = [d[0], d[1], d[2], d[3] / 255]
    cache.set(s, c)
    return c
  }
  const over = (a: C, b: C): C => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1) as C
  const lum = (c: C) => { const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
  const ratio = (a: C, b: C) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  /** Fondos posibles detrás de un elemento: el color sólido y, si hay un degradado, cada uno de sus tonos. */
  const behind = (el: Element): C[] => {
    const layers: C[][] = []
    for (let e: Element | null = el; e; e = e.parentElement) {
      const st = getComputedStyle(e)
      const c = rgba(st.backgroundColor)
      if (st.backgroundImage.includes('gradient')) { const cs = st.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) ?? []; const solid = c[3] > 0 ? [c] : []; layers.push([...solid, ...cs.map(rgba).filter((x) => x[3] > 0.5)]); if (c[3] === 1) break; continue }
      if (c[3] > 0) layers.push([c])
      if (c[3] === 1) break
    }
    let out: C[] = [[...rgba(getComputedStyle(document.documentElement).backgroundColor)] as C]
    if (out[0][3] === 0) out = [rgba(getComputedStyle(document.body).backgroundColor)]
    for (const l of layers.reverse()) out = l.flatMap((c) => out.map((b) => over(c, b)))
    return out
  }
  const alpha = (el: Element) => { let a = 1; for (let e: Element | null = el; e; e = e.parentElement) a *= Number(getComputedStyle(e).opacity); return a }
  const bad: string[] = []
  const seen = new Set<string>()
  const check = (el: Element, color: string, min: number, what: string) => {
    const a = alpha(el)
    const bgs = behind(el)
    const fg = rgba(color)
    const r = Math.min(...bgs.map((b) => ratio(over([fg[0], fg[1], fg[2], fg[3] * a], b), b)))
    if (r >= min - 0.02) return
    const key = `${el.tagName}.${String((el as HTMLElement).className?.toString?.() ?? '').slice(0, 40)} «${what.trim().slice(0, 28)}» ${r.toFixed(2)}`
    if (!seen.has(key)) { seen.add(key); bad.push(key) }
  }
  const off = (el: Element) => !!el.closest('button:disabled, input:disabled, select:disabled, [aria-disabled="true"], .sr-only, .share-canvas')
  const shown = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility === 'visible' && !el.closest('details:not([open]) > :not(summary)') }
  for (const el of document.querySelectorAll('body *')) {
    if (off(el) || !shown(el) || el.closest('svg') && el.tagName !== 'svg') continue
    const st = getComputedStyle(el)
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')
    if (text.trim() && el.tagName !== 'OPTION') {
      const px = parseFloat(st.fontSize)
      check(el, st.color, px >= 24 || (px >= 18.66 && Number(st.fontWeight) >= 700) ? 3 : 4.5, text)
    }
    if (el instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'file'].includes(el.type)) check(el, el.value ? st.color : getComputedStyle(el, '::placeholder').color, 4.5, el.value || el.placeholder)
    // Un botón que solo es un dibujo tiene que verse.
    if (el.tagName === 'svg') { const b = el.closest('button, a'); if (b && !(b.textContent ?? '').trim()) check(el, st.color, 3, b.getAttribute('aria-label') ?? '') }
  }
  return bad
})

const LOOKS: [string, 'light' | 'dark', { accent?: string; oled?: boolean }][] = [
  ['claro', 'light', {}], ['oscuro', 'dark', {}], ['negro puro', 'dark', { oled: true }],
  ['claro acero', 'light', { accent: 'acero' }], ['oscuro acero', 'dark', { accent: 'acero' }],
  ['claro violeta', 'light', { accent: 'violeta' }], ['oscuro violeta', 'dark', { accent: 'violeta' }],
  ['claro oro', 'light', { accent: 'oro' }], ['oscuro oro', 'dark', { accent: 'oro' }],
]
const look = async (page: Page, theme: string, prefs: object) => page.evaluate(({ theme, prefs }) => new Promise<void>((ok) => {
  const p = { accent: 'brasa', oled: false, celebrate: true, tips: true, timeLeft: true, ...prefs }
  localStorage.setItem('forja-theme', theme)
  localStorage.setItem('forja-prefs', JSON.stringify(p))
  const r = indexedDB.open('forja')
  r.onsuccess = () => { const tx = r.result.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ key: 'prefs', value: p }); tx.oncomplete = () => { r.result.close(); ok() } }
}), { theme, prefs })

test('Contraste AA en todas las pantallas: claro, oscuro, negro puro y los cuatro acentos', async ({ page }) => {
  test.setTimeout(330_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/ajustes/demo')
  await page.getByRole('button', { name: 'Cargar datos de ejemplo' }).click()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await page.locator('section.wk-ex').first().getByRole('textbox', { name: /^kg.*, serie 2$/ }).fill('52,5')
  const workout = page.url().split('#/')[1]
  const routes = [workout, 'rutinas/combinado', 'ajustes/deportes', 'progreso/rendimiento', 'rutinas/plantillas/hy_bal5', 'ejercicios/carrera_exterior', 'ejercicios/dominadas_negativas', 'rutinas/semana', 'progreso/semana', 'ajustes/hoy', 'ajustes/adaptacion', 'ejercicios/cuerpo', 'rutinas/programas', 'rutinas/programas/first5k', 'rutinas/revision', 'hoy', 'rutinas', 'rutinas/plantillas', 'rutinas/plantillas/sh4', 'rutinas/generar', 'ejercicios', 'ejercicios/press_banca_barra', 'ejercicios/press_banca_barra?vista=historial', 'progreso', 'progreso?vista=ejercicios', 'progreso?vista=cuerpo', 'progreso/calendario', 'progreso/anual', 'progreso/objetivos', 'progreso/fase', 'progreso/musculo/chest', 'ajustes/apariencia', 'ajustes/copias', 'ajustes/borrar', 'ajustes/gimnasios/base', 'aprender', 'perfil']
  const wrong: string[] = []
  for (const [name, theme, prefs] of LOOKS) {
    await look(page, theme, prefs)
    await page.reload()
    for (const r of routes) {
      await page.goto(`/#/${r}`)
      await page.waitForTimeout(140)
      for (const b of await low(page)) wrong.push(`${name} · ${r.replace(/ses_.*/, '')}: ${b}`)
    }
  }
  expect([...new Set(wrong)]).toEqual([])
})

test('Contraste en Hoy: a medias, propuesta más nueva y lista sin conexión, en claro y en oscuro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  // Una rutina de una versión anterior del motor: sale el aviso de propuesta más nueva.
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('routineVersions', 'readwrite'); const s = tx.objectStore('routineVersions'); const q = s.getAll(); q.onsuccess = () => { for (const v of q.result) s.put({ ...v, engineVersion: '2.3.0', plan: { ...v.plan, engineVersion: '2.3.0' } }) }; tx.oncomplete = () => { r.result.close(); ok() } } }))
  for (const theme of ['light', 'dark']) {
    await look(page, theme, {})
    await page.goto('/#/hoy')
    await page.reload()
    const card = page.getByRole('region', { name: 'Entrenamiento a medias' })
    await expect(card.getByRole('button', { name: 'Seguir donde lo dejé' })).toBeVisible()
    // El estado sin conexión se dice también con algo a medias (1.15.1)
    await expect(page.getByTestId('offline-line')).toBeVisible()
    expect(await low(page)).toEqual([])
    // Una sola acción principal: lo demás son botones suaves.
    await expect(page.locator('main .btn.primary, main .btn.go')).toHaveCount(1)
    await page.getByRole('button', { name: 'Repetirla otro día' }).isVisible()
  }
  await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  await expect(page.locator('main .btn.primary, main .btn.go')).toHaveCount(1)
  for (const theme of ['light', 'dark']) { await look(page, theme, {}); await page.reload(); await expect(page.getByRole('button', { name: /^Empezar$/ })).toBeVisible(); expect(await low(page)).toEqual([]) }
})

/**
 * Las hojas entran con un fundido de 0,2 s: se mide cuando ha terminado. En WebKit, una animación recién acabada que sigue en la
 * lista da una opacidad inventada (0,50 después de 0,99), así que se espera a que no quede ninguna, no solo a que ninguna corra.
 */
const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.effect?.getComputedTiming().iterations === Infinity))

test('Contraste en lo nuevo de la 1.16: sesión olvidada, material, peso y calendario ampliado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  const workout = page.url().split('#/')[1]
  for (const [name, theme, prefs] of [LOOKS[0], LOOKS[1], LOOKS[2], LOOKS[6], LOOKS[7]]) {
    await look(page, theme, prefs)
    const wrong: string[] = []
    const see = async (what: string) => { await page.waitForTimeout(250); await settled(page); for (const b of await low(page)) wrong.push(`${name} · ${what}: ${b}`) }
    // Olvidada desde hace horas y con el material sin elegir.
    await page.goto('/#/ajustes')
    await page.evaluate(() => new Promise<void>((ok) => {
      Object.keys(localStorage).filter((k) => k.startsWith('forja-wal:')).forEach((k) => localStorage.removeItem(k))
      const r = indexedDB.open('forja')
      r.onsuccess = () => { const tx = r.result.transaction(['sessions', 'profile'], 'readwrite'); const s = tx.objectStore('sessions'); const q = s.getAll(); q.onsuccess = () => { const x = q.result.find((y) => y.status === 'active'); const d = 5 * 3_600_000; x.startedAt = Date.now() - d; x.touchedAt = x.startedAt; x.reviewedAt = undefined; x.pausedTotalMs = 0; x.rest = null; x.exercises.forEach((e: { sets: { completedAt: number | null }[] }) => e.sets.forEach((z) => { if (z.completedAt) z.completedAt = x.startedAt + 600_000 })); s.put(x) }; const p = tx.objectStore('profile'); const g = p.get('me'); g.onsuccess = () => p.put({ ...g.result, equipment: [] }); tx.oncomplete = () => { r.result.close(); ok() } }
    }))
    await page.goto('/#/hoy')
    await page.reload()
    await expect(page.getByText('¿Sigues entrenando?')).toBeVisible()
    await see('Hoy olvidada')
    await page.goto(`/#/${workout}`)
    await expect(page.getByRole('dialog', { name: '¿Sigues entrenando?' })).toBeVisible()
    await see('hoja de la sesión olvidada')
    await page.getByRole('button', { name: /Corregir la duración/ }).click()
    await see('duración a mano')
    await page.keyboard.press('Escape')
    await see('entreno con avisos')
    await page.getByRole('button', { name: 'Elegir material' }).click()
    await see('material')
    await page.keyboard.press('Escape')
    await page.locator('.wk-adjust button.mid').first().click()
    await see('peso')
    await page.keyboard.press('Escape')
    await page.goto('/#/progreso/calendario')
    await page.getByRole('button', { name: '26 semanas' }).click()
    await see('26 semanas')
    expect(wrong).toEqual([])
  }
})
