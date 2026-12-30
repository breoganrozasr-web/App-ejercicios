import { expect, test, type Page } from '@playwright/test'
import { openInEditor, acceptProposal, collectErrors, onboard, markDone } from './helpers'

async function count(page: Page, store: string): Promise<number> {
  return page.evaluate((st) => new Promise<number>((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => { const t = r.result.transaction([st], 'readonly').objectStore(st).count(); t.onsuccess = () => resolve(t.result) }
  }), store)
}

async function noHScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
}

test('C01 · C04 · C20 · catálogo: búsqueda por alias, filtros, conflicto de frecuencia visible y sin desbordes', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { freq: '2' })
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver las 50' }).click()
  await expect(page.getByRole('heading', { name: /Encajan contigo/ })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar plantilla' }).fill('push pull legs')
  await expect(page.getByRole('heading', { name: /^4 resultados/ })).toBeVisible()
  const ppl3 = page.getByRole('region', { name: 'Empuje / tirón / pierna (PPL) · 3 días' })
  await expect(ppl3).toContainText('cada grupo se trabaja una vez por semana')
  await expect(ppl3).toContainText('Pediste 2 días por grupo y sale: pecho 1')
  await page.getByRole('searchbox', { name: 'Buscar plantilla' }).fill('SBD')
  await expect(page.getByRole('heading', { name: /5 resultados/ })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar plantilla' }).fill('')
  await page.getByRole('button', { name: /^Filtros/ }).click()
  await page.getByRole('group', { name: 'Días' }).getByRole('button', { name: '4' }).click()
  await page.getByRole('group', { name: 'Objetivo' }).getByRole('button', { name: 'Fuerza + músculo' }).click()
  await expect(page.getByRole('region', { name: 'Fuerza + hipertrofia · 4 días' })).toBeVisible()
  expect(await noHScroll(page)).toBe(true)
  // Todos los botones de la tarjeta tienen al menos 44 px de alto.
  const heights = await page.getByRole('region', { name: 'Fuerza + hipertrofia · 4 días' }).locator('button, a.btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)
  expect(errors).toEqual([])
})

test('C14 · comparar hasta tres y previsualizar no cambia nada; aceptar guarda; no durante un entrenamiento', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  const routines = await count(page, 'routines')
  await page.goto('/#/rutinas/plantillas')
  await page.getByRole('button', { name: /^Ver todas/ }).click()
  for (const name of ['Torso / pierna · 4 días', 'Fuerza + hipertrofia · 4 días', 'Anterior / posterior · 4 días']) {
    await page.getByRole('region', { name }).first().getByRole('button', { name: 'Comparar' }).click()
  }
  await page.getByRole('button', { name: 'Comparar', exact: true }).first().click()
  await expect(page.locator('header .title', { hasText: 'Comparar plantillas' })).toBeVisible()
  await expect(page.getByText('Peso muerto convencional 1')).toBeVisible()
  expect(await noHScroll(page)).toBe(true)
  await page.getByRole('link', { name: 'Ver la 2' }).click()
  await expect(page.getByRole('heading', { name: 'Fuerza + hipertrofia · 4 días' })).toBeVisible()
  await expect(page.getByText('Los primeros 4 días válidos llevan la mitad de las series.')).toBeVisible()
  // «Por qué estas series»: explicación calculada
  await page.getByText('Por qué estas series').first().click()
  await expect(page.getByText(/Pecho: 10 series a la semana en 2 días, contando las 3 de aquí.*Son las series que trae la plantilla «Fuerza \+ hipertrofia · 4 días»/).first()).toBeVisible()
  await page.getByRole('button', { name: '¿Y con una serie más?' }).first().click()
  await expect(page.getByText(/Con una serie más aquí, la semana quedaría en 11 de pecho \(ahora 10\)/)).toBeVisible()
  await page.goBack()
  await page.goBack()
  expect(await count(page, 'routines')).toBe(routines)
  // Con un entrenamiento en curso no se acepta.
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.getByRole('button', { name: 'Terminar', exact: true })).toBeVisible()
  await page.goto('/#/rutinas/plantillas/sh4')
  await expect(page.getByText(/Termina o descarta el entrenamiento que tienes abierto/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Usar esta plantilla' })).toBeDisabled()
  expect(await count(page, 'routines')).toBe(routines)
})

test('C02 · Hoy explica la adaptación con días válidos; la receta conserva 3 series', async ({ page }) => {
  await onboard(page)
  await page.goto('/#/rutinas/plantillas/fb3_gym')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByTestId('adaptation-line')).toHaveText('Hoy, 10 series en lugar de 16, para aprender los movimientos. Te quedan 4 días válidos.')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('header.wk-head')).toContainText('adaptación 1/4')
})

test('C16 · corregir una sesión guardada con vista previa y deshacer; tolerancia opcional', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  await ex.getByRole('textbox', { name: /, serie 1$/ }).first().fill('40')
  await ex.getByRole('textbox', { name: 'Repeticiones, serie 1' }).fill('10')
  await markDone(ex, 1)
  await page.getByRole('button', { name: 'Terminar', exact: true }).click()
  await page.getByRole('button', { name: 'Guardar así' }).click()
  await page.getByRole('button', { name: 'Pasar a la siguiente' }).click()
  await page.goto('/#/progreso')
  await page.locator('a[href^="#/progreso/sesion/"]').first().click()
  await page.getByRole('group', { name: 'Dificultad' }).getByRole('button', { name: 'Muy dura' }).click()
  await expect(page.getByRole('group', { name: 'Dificultad' }).getByRole('button', { name: 'Muy dura' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Editar sesión' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Editar' }).click()
  await page.getByRole('textbox', { name: 'Peso Serie 1' }).first().fill('42,5')
  await page.getByRole('textbox', { name: 'RIR Serie 1' }).first().fill('2')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  const dlg = page.getByRole('alertdialog')
  await expect(dlg).toContainText('serie 1: 40 → 42,5 kg')
  await expect(dlg).toContainText('— → 2 RIR')
  await dlg.getByRole('button', { name: 'Guardar corrección' }).click()
  await expect(page.getByText(/42,5 kg/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer la última corrección' }).click()
  await expect(page.getByText(/^40 kg/).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Deshacer la última corrección' })).toHaveCount(0)
})

test('6.1 · rutina de un motor anterior: tarjeta discreta, comparar y mantener', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  // Simula una rutina guardada por un motor anterior (como las del navegador de revisión).
  await page.evaluate(() => new Promise<void>((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['routineVersions'], 'readwrite')
      const os = tx.objectStore('routineVersions')
      os.getAll().onsuccess = (e) => {
        for (const v of (e.target as IDBRequest).result) { v.engineVersion = '1.0.0'; delete v.plan; os.put(v) }
      }
      tx.oncomplete = () => resolve()
    }
  }))
  await page.goto('/#/hoy')
  await page.reload()
  await page.getByRole('link', { name: 'Hay una propuesta más nueva' }).click()
  const card = page.getByRole('region', { name: 'Propuesta más nueva para tu rutina' })
  await card.getByRole('button', { name: 'Comparar', exact: true }).click()
  await expect(card.getByRole('table')).toContainText('Sesión más larga')
  const versions = await count(page, 'routineVersions')
  await card.getByRole('button', { name: 'Mantener la mía' }).click()
  await expect(card).toHaveCount(0)
  expect(await count(page, 'routineVersions')).toBe(versions)
  // Editarla después no vuelve a sacar el aviso.
  await page.getByRole('link', { name: 'Editar' }).click()
  await (await openInEditor(page)).getByRole('button', { name: 'Quitar' }).click()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Versiones guardadas (2)')).toBeVisible()
  await expect(card).toHaveCount(0)
})

test('C18 · catálogo, plantillas, artículos y fichas nuevas funcionan sin conexión', async ({ page, context, browserName }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas')
  // Con la app ya guardada, la siguiente carga la sirve el propio teléfono: solo entonces se corta la red.
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller != null)
  // En WebKit, Playwright corta también el service worker: aquí se espera a que la app traiga sus pantallas. El corte de verdad, con el
  // servidor apagado y sin esperar, está en pwa-real para los dos motores.
  if (browserName === 'webkit') await page.waitForFunction(() => ['Catalog', 'Learn', 'Exercises', 'BodyFigure', 'MotionCanvas'].every((n) => performance.getEntriesByType('resource').some((e) => e.name.includes(`/${n}-`) && e.name.endsWith('.js'))))
  await context.setOffline(true)
  await page.goto('/#/rutinas/plantillas/sh4')
  await expect(page.getByRole('heading', { name: 'Fuerza + hipertrofia · 4 días' })).toBeVisible()
  await page.goto('/#/aprender/dos-o-tres-series')
  await expect(page.getByText(/Cuenta las series que recibe cada músculo en la semana/)).toBeVisible()
  await page.getByText('De dónde sale').click()
  await expect(page.getByText(/^Seguridad: media en que más series ayudan/)).toBeVisible()
  await page.goto('/#/ejercicios/peso_muerto_convencional')
  await expect(page.getByRole('heading', { name: 'Peso muerto convencional con barra' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Qué trabaja' })).toContainText(/Principal\s*Glúteo mayor/)
  await page.goto('/#/aprender/fuentes?f=F01')
  // F01 y E1 son la misma publicación: el enlace antiguo abre la ficha única.
  await expect(page.locator('#src-E1')).toHaveAttribute('open', '')
  await expect(page.locator('#src-F01')).toHaveCount(0)
  await context.setOffline(false)
})
