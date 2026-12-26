import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, onboard } from './helpers'

/** Parte 2 de la 1.6: anotar rápido y con poco texto. */

const bottom = async (page: Page, sel: string, n = 0) => page.locator(sel).nth(n).evaluate((e) => e.getBoundingClientRect().bottom)

async function finishPartial(page: Page) {
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await expect(page.getByText('Quedó a medias. ¿Qué hacemos?')).toBeVisible()
}
async function dayA(page: Page) {
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: 'Cambiar día' }).click()
  await page.getByRole('dialog').getByRole('button').filter({ hasText: 'Día A' }).click()
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
}

test('Al empezar se ven foto, nombre y la primera serie sin deslizar; la segunda vez, también lo que hiciste', async ({ page }) => {
  // Alto útil de un iPhone de 6,1" con la app instalada (844 menos las zonas seguras).
  await page.setViewportSize({ width: 390, height: 763 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  await expect(ex.getByRole('button', { name: 'Ver cómo se hace' })).toBeVisible()
  await expect(ex.locator('h3')).toBeVisible()
  expect(await bottom(page, 'section.wk-ex .wk-photo')).toBeLessThan(763)
  const row1 = ex.getByRole('button', { name: 'Marcar serie 1 como hecha' })
  expect((await row1.boundingBox())!.y + (await row1.boundingBox())!.height).toBeLessThan(763)
  // «¿Cómo llegas hoy?» en una línea
  expect((await page.getByRole('heading', { name: '¿Cómo llegas hoy?' }).boundingBox())!.y).toBeLessThan(120)
  await expect(page.getByRole('button', { name: 'Sueño 3' })).toBeHidden()
  await markDone(ex, 1, '50')
  await finishPartial(page)
  await dayA(page)
  const again = page.locator('section.wk-ex').first()
  await expect(again.getByText('Última vez:')).toBeVisible()
  await expect(again.getByText(/^50×/)).toBeVisible()
  const r1 = again.getByRole('button', { name: 'Marcar serie 1 como hecha' })
  expect((await r1.boundingBox())!.y + (await r1.boundingBox())!.height).toBeLessThan(600)
  // 1.15: la explicación de «primera vez» va detrás de «Por qué», para que se vean más series; su frase corta siempre está
  await expect(page.locator('.wk-tip[open]')).toHaveCount(0)
  const fresh = page.locator('section.wk-ex').nth(1).locator('.wk-tip')
  await expect(fresh.locator('summary')).toContainText('Primera vez: empieza ligero')
  await fresh.locator('summary').click()
  await expect(fresh.getByText(/podrías hacer/)).toBeVisible()
})

test('Cambiar un ejercicio: «Solo hoy» no toca la rutina; «Siempre» sale la próxima vez y se puede deshacer', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const second = page.locator('section.wk-ex').nth(1)
  const title = async (n: number) => ((await page.locator('section.wk-ex').nth(n).locator('h3').textContent()) ?? '').replace(/^\d+\.\s*/, '')
  await expect(second).toBeVisible()
  const original = await title(1)
  const swap = async (choice: 'Solo hoy' | 'Siempre, también en mi rutina') => {
    const name = await title(1)
    await page.locator('section.wk-ex').nth(1).getByRole('button', { name: `Opciones de ${name}` }).click()
    await page.getByRole('button', { name: 'Cambiar por otro ejercicio' }).click()
    // Las cuatro mejores, con foto y motivo
    await expect(page.getByRole('dialog').locator('.list-item')).toHaveCount(4)
    await page.waitForTimeout(400) // la primera alternativa sale justo donde se acaba de tocar
    await page.getByRole('dialog').locator('.list-item').first().click()
    // Como una persona: la app no hace caso a un segundo toque en el mismo sitio en menos de 350 ms (sería un doble toque)
    await page.getByRole('alertdialog').waitFor()
    await page.waitForTimeout(400)
    await page.getByRole('alertdialog').getByRole('button', { name: choice }).click()
    await expect(page.locator('section.wk-ex').nth(1).locator('h3')).not.toContainText(name)
    return title(1)
  }
  const onlyToday = await swap('Solo hoy')
  expect(onlyToday).not.toBe(original)
  await markDone(page.locator('section.wk-ex').first(), 1)
  await finishPartial(page)
  await dayA(page)
  expect(await title(1)).toBe(original)
  // Siempre + Deshacer
  await swap('Siempre, también en mi rutina')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.locator('section.wk-ex').nth(1).locator('h3')).toContainText(original)
  await page.waitForTimeout(300)
  // Siempre
  const forever = await swap('Siempre, también en mi rutina')
  await expect(page.getByText(`Tu rutina lleva ahora ${forever}`)).toBeVisible()
  await markDone(page.locator('section.wk-ex').first(), 1)
  await finishPartial(page)
  await dayA(page)
  expect(await title(1)).toBe(forever)
  expect(errors).toEqual([])
})
