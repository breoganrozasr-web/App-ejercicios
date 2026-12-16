import { expect, test } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, onboard } from './helpers'

/** 1.7 · Ejercicios nuevos, buscador en las tres pantallas, vídeos, dibujos, cardio y deshacer una serie. */

const QUERIES: [string, RegExp][] = [
  ['pres banca', /^Press de banca con barra/], ['curl biceps', /^Curl de bíceps con barra/], ['triceps polea', /^Extensión de tríceps en polea con cuerda/], ['press hombro', /^Press de hombro con mancuernas/],
  ['remo barra', /^Remo con barra/], ['extension cuadriceps', /^Extensión de cuádriceps/], ['extensiones de cuádriceps', /^Extensión de cuádriceps/], ['contractora', /^Contractor de pecho/],
  ['abdominales', /^Encogimiento abdominal/], ['gemelos sentado', /^Elevación de talones sentado/], ['prensa inclinada', /^Prensa de piernas/], ['copa de tríceps', /^Extensión de tríceps sobre la cabeza/],
  ['polea triceps', /^Extensión de tríceps en polea con cuerda/], ['banca pres', /^Press de banca con barra/], ['hack', /^Sentadilla hack/], ['bulgara', /^Sentadilla búlgara/], ['face pull', /^Face pull/],
  ['predicador', /^Curl predicador/], ['remo maquina', /^Remo en máquina/], ['cinta', /^Cinta de correr/],
]

test('Las 20 búsquedas aciertan a la primera en Ejercicios, al añadir y al cambiar', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/ejercicios')
  for (const [q, name] of QUERIES) {
    await page.getByRole('searchbox').fill(q)
    await expect(page.locator('main a.list-item').first(), q).toHaveText(name)
  }
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click()
  for (const [q, name] of QUERIES) {
    await dialog.getByRole('searchbox').fill(q)
    await expect(dialog.locator('button.list-item').first(), q).toHaveText(name)
  }
  await page.getByRole('button', { name: 'Cerrar' }).click()
  const first = page.locator('section.wk-ex').first()
  const current = (await first.locator('h3').innerText()).trim()
  await first.getByRole('button', { name: /^Opciones de (?!serie|calent)/ }).click()
  await dialog.getByRole('button', { name: 'Cambiar por otro ejercicio' }).click()
  for (const [q, name] of QUERIES) {
    if (name.test(current)) continue // el que se está cambiando no se ofrece
    await dialog.getByRole('searchbox').fill(q)
    await expect(dialog.locator('button.list-item').first(), q).toHaveText(name)
  }
  expect(errors).toEqual([])
})

test('Cardio: se anota en minutos y no pide kilos, repeticiones ni margen', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('searchbox').fill('cinta')
  await dialog.getByRole('button', { name: /^Cinta de correr/ }).click()
  await dialog.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const run = page.locator('section.wk-ex').filter({ hasText: 'Cinta de correr' })
  await expect(run.getByRole('textbox', { name: /^Minutos/ })).toHaveCount(1)
  await expect(run.getByRole('textbox', { name: /kg|Repeticiones/ })).toHaveCount(0)
  await expect(run.getByRole('button', { name: /^RIR/ })).toHaveCount(0)
  await run.getByRole('textbox', { name: /^Minutos/ }).fill('25')
  await run.getByRole('button', { name: /^Marcar .* como hecha/ }).click()
  await expect(run.getByRole('button', { name: /^Desmarcar/ })).toBeVisible()
  const sec = await page.evaluate(async () => new Promise<number | null>((resolve) => {
    const req = indexedDB.open('forja')
    req.onsuccess = () => {
      const all = req.result.transaction('sessions', 'readonly').objectStore('sessions').getAll()
      all.onsuccess = () => resolve(all.result.find((s) => s.status === 'active').exercises.find((e: { exerciseId: string }) => e.exerciseId === 'cinta').sets[0].durationSec)
    }
  }))
  expect(sec).toBe(1500)
})

test('Inicio y final lado a lado en todos, con crédito; los que no tenían dibujo llevan fotos', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios/sentadilla_hack')
  const demo = page.getByRole('group', { name: /^Inicio y final: Sentadilla hack/ })
  await expect(demo.locator('figcaption')).toHaveText(['Inicio', 'Final'])
  await expect(page.getByRole('link', { name: 'Exercise data by RepDB (repdb.co)' })).toHaveAttribute('href', 'https://repdb.co/')
  for (const img of await demo.locator('img').all()) await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(420)
  // Dibujo de línea: también los dos a la vez, sin tener que esperar a que cambie
  await page.goto('/#/ejercicios/contractor_pecho')
  await expect(page.getByRole('group', { name: /^Inicio y final: Contractor/ }).locator('figcaption')).toHaveText(['Inicio', 'Final'])
  await page.goto('/#/ejercicios/press_inclinado_maquina')
  const photos = page.getByRole('group', { name: /^Inicio y final: Press inclinado en máquina/ })
  for (const img of await photos.locator('img').all()) await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(480)
  await expect(page.getByText(/Fotos: Goulart/)).toBeVisible()
  // Una postura que se mantiene lleva una sola imagen
  await page.goto('/#/ejercicios/plancha_frontal')
  await expect(page.getByRole('group', { name: 'Imagen: Plancha frontal' }).locator('img')).toHaveCount(1)
  await page.goto('/#/ajustes/licencias')
  await expect(page.getByRole('link', { name: 'Exercise data by RepDB (repdb.co)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'wger' })).toBeVisible()
})

test('5000 kg se pregunta antes de guardarlo; deshacer quita solo esa serie y no el descanso de otra', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  await ex.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('5000')
  await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  const ask = page.getByRole('alertdialog')
  await expect(ask).toContainText('5000 kg')
  await ask.getByRole('button', { name: 'Corregir' }).click()
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toHaveCount(0)
  await expect(page.getByRole('timer')).toHaveCount(0)
  await ex.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('52,5')
  await page.waitForTimeout(700)
  await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  await markDone(ex, 2)
  const timer = page.getByRole('timer', { name: 'Descanso' })
  await expect(timer).toBeVisible()
  // Desmarcar la primera no para el descanso, que es de la segunda.
  await page.waitForTimeout(700)
  await ex.getByRole('button', { name: 'Desmarcar serie 1' }).click()
  await expect(ex.getByRole('button', { name: 'Marcar serie 1 como hecha' })).toBeVisible()
  await expect(timer).toBeVisible()
  await expect(ex.getByRole('textbox', { name: /^kg.*, serie 1$/ })).toHaveValue('52,5')
  // «Deshacer la última serie» quita la segunda y su descanso.
  await timer.getByRole('button', { name: 'Deshacer la última serie' }).click()
  await expect(ex.getByRole('button', { name: 'Marcar serie 2 como hecha' })).toBeVisible()
  await expect(page.getByRole('timer')).toHaveCount(0)
})

test('Guardar dos veces seguidas una rutina nueva crea una sola', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/rutinas/nueva/editar')
  await page.getByRole('button', { name: 'Añadir ejercicio' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('searchbox').fill('prensa')
  await dialog.locator('button.list-item').first().click()
  await dialog.getByRole('button', { name: 'Añadir ejercicio' }).click()
  await page.getByRole('button', { name: 'Guardar rutina' }).dblclick()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Solo guardarla' }).click()
  await expect(page.getByText('Rutina guardada')).toBeVisible()
  const n = await page.evaluate(async () => new Promise<number>((resolve) => {
    const req = indexedDB.open('forja')
    req.onsuccess = () => { const c = req.result.transaction('routines', 'readonly').objectStore('routines').count(); c.onsuccess = () => resolve(c.result) }
  }))
  expect(n).toBe(2)
})
