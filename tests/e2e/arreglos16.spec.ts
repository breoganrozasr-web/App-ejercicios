import { expect, test } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, onboard } from './helpers'

/** Errores corregidos en la 1.6 que solo se ven con la app en marcha (los de lógica: tests/unit/arreglos16.test.ts). */

async function routineCount(page: import('@playwright/test').Page): Promise<{ n: number; current: unknown }> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('forja')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const tx = req.result.transaction(['routines', 'meta'], 'readonly')
      const a = tx.objectStore('routines').count()
      const b = tx.objectStore('meta').get('currentRoutineId')
      tx.oncomplete = () => resolve({ n: a.result, current: (b.result as { value?: unknown } | undefined)?.value ?? null })
    }
  }))
}

test('1 · «Crear la mía» no guarda nada hasta pulsar «Guardar», y pregunta antes de cambiar la actual', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page)
  await acceptProposal(page)
  const before = await routineCount(page)
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Crear la mía' }).click()
  await expect(page.getByText('Nueva rutina')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar rutina' })).toBeDisabled()
  await page.getByRole('button', { name: 'Volver' }).click()
  await expect(page.getByRole('heading', { name: 'Rutinas', exact: true })).toBeVisible()
  expect(await routineCount(page)).toEqual(before)
  // Ahora sí: varios ejercicios de una vez, guardar sin usarla.
  await page.getByRole('link', { name: 'Crear la mía' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Mis martes')
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('curl biceps')
  await dlg.getByRole('button').filter({ hasText: 'Curl con barra' }).first().click()
  await dlg.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('pres banca')
  await dlg.getByRole('button').filter({ hasText: 'Press de banca con barra' }).first().click()
  await dlg.getByRole('button', { name: 'Añadir 2 ejercicios' }).click()
  await expect(page.getByText('1. Curl con barra')).toBeVisible()
  await expect(page.getByText('2. Press de banca con barra')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar rutina' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Solo guardarla' }).click()
  await expect(page.getByRole('heading', { name: 'Mis martes' })).toBeVisible()
  const after = await routineCount(page)
  expect(after).toEqual({ n: before.n + 1, current: before.current })
  expect(errors).toEqual([])
})

test('2 · 3 · 10 · calentamiento con su peso, un toque por serie y buscar sin perder el teclado', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: 'Sesión libre' }).click()
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const dlg = page.getByRole('dialog')
  // El reloj repinta la pantalla cada segundo: antes la hoja robaba el foco y solo se podía escribir una letra.
  await dlg.getByRole('searchbox', { name: 'Buscar ejercicio' }).click()
  await page.keyboard.type('press banca barra', { delay: 140 })
  await expect(dlg.getByRole('searchbox', { name: 'Buscar ejercicio' })).toHaveValue('press banca barra')
  await dlg.getByRole('button').filter({ hasText: 'Press de banca con barra' }).first().click()
  await dlg.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const ex = page.locator('section.wk-ex').first()
  // Sin kilos no se completa
  await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect(page.getByText('Faltan los kilos')).toBeVisible()
  await ex.getByRole('textbox', { name: 'kg totales, serie 1' }).fill('80')
  // Los calentamientos proponen menos que el trabajo y cada uno el suyo
  const warm = ex.getByRole('textbox', { name: /^kg totales, calentamiento/ })
  const ph = (await warm.evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).placeholder.replace(',', '.')))))
  expect(ph.length).toBeGreaterThan(0)
  for (const [i, v] of ph.entries()) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(80); if (i) expect(v).toBeGreaterThan(ph[i - 1]) }
  await page.waitForTimeout(650)
  await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  // La 2.ª enseña 80 en gris: un solo toque
  await ex.getByRole('button', { name: 'Marcar serie 2 como hecha' }).click()
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 2' })).toBeVisible()
  await expect(ex.getByRole('textbox', { name: 'kg totales, serie 2' })).toHaveValue('80')
  // Un peso absurdo se pregunta y la casilla enseña lo que se guarda
  if (!(await ex.getByRole('textbox', { name: 'kg totales, serie 3' }).count())) await ex.getByRole('button', { name: 'Serie', exact: true }).click()
  await ex.getByRole('textbox', { name: 'kg totales, serie 3' }).fill('800')
  await ex.getByRole('button', { name: 'Marcar serie 3 como hecha' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('¿800 kg?')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Corregir' }).click()
  await expect(ex.getByRole('button', { name: 'Marcar serie 3 como hecha' })).toBeVisible()
  await ex.getByRole('textbox', { name: 'kg totales, serie 3' }).fill('5000')
  await ex.getByRole('textbox', { name: 'kg totales, serie 3' }).blur()
  // 1.7: ninguna cifra se recorta en silencio; se enseña y se pregunta antes de guardarla.
  await expect(ex.getByRole('textbox', { name: 'kg totales, serie 3' })).toHaveValue('5000')
  // 7 · En el resumen no salen los calentamientos que no se hicieron
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await expect(page.getByText('80 kg × ').first()).toBeVisible()
  await expect(page.getByText(/^Calent/)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('4 · buscar en Ejercicios: erratas, filtros que esconden y crear lo que falta', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios')
  const box = page.getByRole('searchbox', { name: 'Buscar ejercicio' })
  await box.fill('bicpes')
  await expect(page.getByRole('link', { name: /Curl con barra/ }).first()).toBeVisible()
  await box.fill('sentadilla')
  await page.getByRole('button', { name: 'Músculo', exact: true }).click()
  await page.getByRole('group', { name: 'Filtrar por músculo' }).getByRole('button', { name: 'Bíceps' }).click()
  await page.getByRole('button', { name: /Quitar filtros/ }).click()
  await expect(page.getByRole('link', { name: /Sentadilla con barra/ }).first()).toBeVisible()
  await box.fill('press marciano')
  await page.getByRole('button', { name: 'Crear «press marciano»' }).click()
  await expect(page.getByLabel('Nombre')).toHaveValue('Press marciano')
})

test('8 · los vídeos e imágenes de la rutina se guardan solos', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ajustes/demos')
  await expect(page.getByText(/Vídeos e imágenes de tu rutina: (\d+) de \1 ejercicios guardados/)).toBeVisible({ timeout: 20_000 })
})

test('9 · bienvenida: «Ya tengo una copia» recupera los datos sin pasar por el cuestionario', async ({ page, browser }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ajustes/copias')
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: /Exportar copia completa/ }).click()
  const path = (await (await dl).path())!
  const ctx = await browser.newContext({ locale: 'es-ES', timezoneId: 'Europe/Madrid', baseURL: 'http://localhost:4173' })
  const p2 = await ctx.newPage()
  await p2.goto('/')
  await p2.locator('input[type=file]').setInputFiles({ name: 'mala.json', mimeType: 'application/json', buffer: Buffer.from('{"roto') })
  await expect(p2.getByRole('alert')).toBeVisible()
  await p2.locator('input[type=file]').setInputFiles(path)
  await p2.getByRole('button', { name: 'Recuperar mis datos' }).click()
  await expect(p2.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await expect(p2.getByRole('button', { name: /^Empezar$/ })).toBeVisible()
  await ctx.close()
})

test('Un entrenamiento entero con un toque por serie la segunda vez', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const first = page.locator('section.wk-ex').first()
  await expect(first.getByRole('button', { name: 'Marcar serie 1 como hecha' })).toBeVisible()
  const count = await first.getByRole('button', { name: /^Marcar serie \d+ como hecha$/ }).count()
  for (let n = 1; n <= count; n++) await markDone(first, n, '50')
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await expect(page.getByText('Quedó a medias. ¿Qué hacemos?')).toBeVisible()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: 'Cambiar día' }).click()
  await page.getByRole('dialog').getByRole('button').filter({ hasText: 'Día A' }).click()
  const again = page.locator('section.wk-ex').first()
  for (let n = 1; n <= count; n++) {
    await again.getByRole('button', { name: `Marcar serie ${n} como hecha` }).click()
    await expect(again.getByRole('button', { name: `Desmarcar serie ${n}` })).toBeVisible()
  }
})
