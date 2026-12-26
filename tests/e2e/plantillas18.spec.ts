import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, onboard, openInEditor } from './helpers'

/** Parte 4 · elegir y ajustar una plantilla antes de usarla, la barra fija, menores, días a elegir y volver a una versión. */

async function rows(page: Page, store: string): Promise<Record<string, unknown>[]> {
  return page.evaluate((st) => new Promise((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => { const t = r.result.transaction([st], 'readonly').objectStore(st).getAll(); t.onsuccess = () => resolve(t.result as Record<string, unknown>[]) }
  }), store)
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)

async function adult(page: Page, days: string[] = []) {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('button', { name: /^Intermedio/ }).click()
  await page.getByRole('button', { name: /Entreno con regularidad/ }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  for (const d of days) await page.getByRole('button', { name: d, exact: true }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
}

test('Cambiar ejercicios en la vista previa: recalcula, aguanta abrir una ficha, se descarta al salir y se guarda al usarla', async ({ page }) => {
  const errors = collectErrors(page)
  await adult(page, ['martes', 'miércoles', 'jueves'])
  await page.goto('/#/rutinas/plantillas/ul4_gym')
  const torso = page.getByRole('region', { name: 'Torso A' })
  const list = torso.locator('.list')
  const time = torso.locator('.badge').first()
  const before = await time.textContent()
  const swap = async () => {
    await torso.getByRole('button', { name: 'Cambiar Press de banca con barra' }).click()
    const sheet = page.getByRole('dialog')
    expect(await sheet.locator('.list-item').count()).toBeLessThanOrEqual(4)
    await sheet.getByRole('button', { name: /^Press de pecho en máquina/ }).click()
    await expect(sheet).toHaveCount(0)
    await expect(list).toContainText('Press de pecho en máquina')
  }
  await swap()
  await expect(list).not.toContainText('Press de banca con barra')
  // Sin barra pesada ya no hacen falta las mismas aproximaciones: la sesión dura menos.
  expect(await time.textContent()).not.toBe(before)
  await expect(page.getByText('Has cambiado 1 ejercicio')).toBeVisible()
  // Al mirar la ficha de un ejercicio y volver, el cambio sigue ahí.
  await torso.getByRole('button', { name: /^Press de pecho en máquina/ }).click()
  await expect(page.getByRole('heading', { name: 'Press de pecho en máquina' })).toBeVisible()
  await page.goBack()
  await expect(page.getByText('Has cambiado 1 ejercicio')).toBeVisible()
  // Cambiar a mano de vuelta o con el botón: queda como la plantilla.
  await page.getByRole('button', { name: 'Volver a los originales' }).click()
  await expect(list).toContainText('Press de banca con barra')
  // Salir sin usarla descarta el borrador y no guarda nada.
  await swap()
  await page.getByRole('button', { name: 'Volver', exact: true }).click()
  expect(await rows(page, 'routines')).toHaveLength(0)
  await page.goto('/#/rutinas/plantillas/ul4_gym')
  await expect(list).toContainText('Press de banca con barra')
  await swap()
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  const [v] = await rows(page, 'routineVersions') as { days: { exercises: { exerciseId: string; origin?: { adaptations?: unknown[] } }[] }[]; schedule: { weekday: number }[] }[]
  expect(v.days[0].exercises[0].exerciseId).toBe('press_pecho_maquina')
  expect(v.days[0].exercises[0].origin?.adaptations).toHaveLength(1)
  expect(v.schedule.map((s) => s.weekday)).toEqual([0, 1, 3, 4])
  // La plantilla del catálogo sigue como estaba.
  await page.goto('/#/rutinas/plantillas/ul4_gym')
  await expect(list).toContainText('Press de banca con barra')
  expect(errors).toEqual([])
})

for (const [w, h] of [[375, 667], [390, 844], [430, 932]] as const) {
  test(`Barra «Usar esta plantilla» a ${w}×${h}: a la vista, encima de las pestañas y sin tapar el final`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await adult(page)
    await page.goto('/#/rutinas/plantillas/fb3_gym')
    const use = page.getByRole('button', { name: 'Usar esta plantilla' })
    await expect(use).toBeVisible()
    const box = (await use.boundingBox())!, tabs = (await page.locator('.tabbar').boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.y + box.height).toBeLessThanOrEqual(tabs.y)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.getByText('Más información').click()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const last = (await page.locator('main.page > *').last().boundingBox())!, bar = (await page.locator('.use-bar').boundingBox())!
    expect(last.y + last.height).toBeLessThanOrEqual(bar.y)
    expect(await noHScroll(page)).toBe(true)
  })
}

test('«Usar» desde la recomendación guarda esa plantilla con tus días, y «Deshacer» vuelve a la anterior', async ({ page }) => {
  await adult(page, ['lunes', 'miércoles', 'viernes', 'martes', 'sábado'])
  await acceptProposal(page)
  await page.goto('/#/rutinas/generar')
  const best = page.getByRole('region', { name: 'Plantilla que encaja contigo' })
  await expect(best).toContainText('Cuerpo completo · 2 días')
  await expect(best).toContainText('Martes y sábado')
  await best.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Cuerpo completo · 2 días' })).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByRole('link', { name: /a medida · 2 días/ })).toBeVisible()
  // Ninguna se ha perdido: las dos están en «Mis rutinas».
  expect(await rows(page, 'routines')).toHaveLength(2)
})

test('Cada paso del alta y la propuesta empiezan arriba (Safari recordaba el desplazamiento anterior)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await page.goto('/')
  const bottom = () => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  for (let i = 0; i < 4; i++) {
    await bottom()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  }
  await bottom()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.getByRole('region', { name: 'Plantilla que encaja contigo' })).toBeInViewport()
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('Propuesta: se puede pedir otro número de días y volver a la original', async ({ page }) => {
  await adult(page, ['martes', 'jueves', 'sábado'])
  const days = page.getByRole('group', { name: 'Días por semana' })
  await expect(page.getByRole('region', { name: /^Día [A-F] ·/ })).toHaveCount(5)
  await days.getByRole('button', { name: '3', exact: true }).click()
  await expect(page.getByRole('region', { name: /^Día [A-F] ·/ })).toHaveCount(3)
  await expect(days.getByRole('button', { name: '3', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Volver a la propuesta original' }).click()
  await expect(page.getByRole('region', { name: /^Día [A-F] ·/ })).toHaveCount(5)
})

test('Entre 14 y 17 años, un enlace directo a una plantilla de adultos no la deja usar ni cambiar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: '14–17', exact: true }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.getByRole('heading', { name: 'Programa supervisado para menores' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Plantilla que encaja contigo' })).toHaveCount(0)
  for (const id of ['volume4', 'paired6', 'fb3_gym']) {
    await page.goto(`/#/rutinas/plantillas/${id}`)
    await expect(page.locator('.use-bar')).toContainText('Las plantillas son para adultos. Entre 14 y 17 años, usa el programa supervisado.')
    await expect(page.getByRole('button', { name: 'Usar esta plantilla' })).toBeDisabled()
    await expect(page.getByRole('button', { name: /^Cambiar / })).toHaveCount(0)
  }
})

test('Versiones guardadas: volver a una anterior y deshacerlo no borra ninguna', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver rutina' }).click()
  const firstDay = page.getByRole('region', { name: /^Día A ·/ })
  const first = (await firstDay.locator('.list-item span[style*="650"]').first().textContent())!
  await page.getByRole('link', { name: 'Editar' }).click()
  await (await openInEditor(page)).getByRole('button', { name: 'Quitar' }).click()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar' }).click()
  await expect(firstDay.locator('.list-item').first()).not.toContainText(first)
  await page.getByText('Versiones guardadas (2)').click()
  await page.getByRole('button', { name: 'Volver a esta' }).click()
  await expect(firstDay.locator('.list-item').first()).toContainText(first)
  await page.waitForTimeout(450)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(firstDay.locator('.list-item').first()).not.toContainText(first)
  expect(await rows(page, 'routineVersions')).toHaveLength(2)
})
