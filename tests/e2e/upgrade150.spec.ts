import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { acceptProposal, onboard } from './helpers'

/**
 * Datos creados con la interfaz de la 1.5.0 y abiertos con la versión actual (prueba del parche de ChatGPT, adaptada).
 * FORJA_150 apunta al `dist` de e6507b5 construido con BASE=/. Sin esa carpeta, la prueba se omite.
 */
test.use({ serviceWorkers: 'block' })
test('1.5.0 → actual: base en uso y copia restaurada en un dispositivo limpio', async ({ page, browser, baseURL }, info) => {
  const root = process.env.FORJA_150
  test.skip(!root, 'Requiere la compilación original (FORJA_150)')
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    return route.fulfill({ path: root + (path === '/' ? '/index.html' : path) })
  })
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: 'Empezar', exact: true }).click()
  const e = page.locator('.wk-ex').first()
  await e.getByLabel('kg de la máquina, serie 1').fill('52,5')
  await e.getByLabel('Repeticiones, serie 1').fill('9')
  await e.getByLabel('Marcar serie 1 como hecha', { exact: true }).click()
  await page.goto('/#/ajustes/copias')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exportar copia completa/ }).click()])
  const file = info.outputPath('original.json')
  await dl.saveAs(file)
  const copy = JSON.parse(readFileSync(file, 'utf8'))
  expect(copy).toMatchObject({ appVersion: '1.5.0', formatVersion: 4 })
  const session = copy.tables.sessions[0]
  expect(session.exercises[0].sets).toContainEqual(expect.objectContaining({ completed: true, weightKg: 52.5, reps: 9 }))
  // Misma base de datos con la versión actual
  await page.unrouteAll({ behavior: 'wait' })
  await page.reload()
  const clean = await browser.newPage({ baseURL, serviceWorkers: 'block' })
  try {
    await clean.goto('/#/ajustes/copias')
    // Con el contenido y no con la ruta: Chromium no elige archivos cuya carpeta lleve «→» o «·» en el nombre.
    await clean.locator('#s-copias input[type=file]').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: readFileSync(file) })
    await clean.getByRole('button', { name: 'Reemplazar mis datos' }).click()
    await clean.waitForTimeout(400) // la app ignora un segundo toque en el mismo sitio antes de 0,35 s
    await clean.getByRole('alertdialog').getByRole('button', { name: 'Reemplazar' }).click()
    await clean.getByText('Datos reemplazados por la copia').waitFor()
    for (const p of [page, clean]) {
      await p.goto('/#/entreno/' + session.id)
      await expect(p.locator('.wk-ex').first().getByLabel('kg de la máquina, serie 1')).toHaveValue('52,5')
      await expect(p.locator('.wk-ex').first().getByLabel('Desmarcar serie 1', { exact: true })).toBeVisible()
      const [sessions, versions] = await p.evaluate(async () => Promise.all(['sessions', 'routineVersions'].map((name) => new Promise((resolve) => {
        const r = indexedDB.open('forja')
        r.onsuccess = () => { const req = r.result.transaction(name).objectStore(name).getAll(); req.onsuccess = () => { resolve(req.result); r.result.close() } }
      }))))
      expect(versions).toEqual(copy.tables.routineVersions)
      expect(sessions).toMatchObject([{ id: session.id, exercises: session.exercises }])
    }
  } finally { await clean.close() }
})
