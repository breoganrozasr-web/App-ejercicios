import { expect, test, type Locator, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, onboard } from './helpers'

/** Añadidos de la 1.9: botones de peso, fila que toca, «Última vez» desplegada, estado sin conexión y tiempo real. */

async function addToFree(page: Page, query: string, name: string) {
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click()
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(query)
  await dlg.getByRole('button').filter({ hasText: name }).first().click()
  await dlg.getByRole('button', { name: 'Añadir ejercicio' }).click()
  await expect(page.getByRole('heading', { name: new RegExp(`\\d\\. ${name.replace(/[()]/g, '\\$&')}`) })).toBeVisible()
}
const section = (page: Page, name: string): Locator => page.locator('section.wk-ex').filter({ has: page.getByRole('heading', { name: new RegExp(`\\d\\. ${name}`) }) })

type Raw = { id: string; status: string; date: string; startedAt: number; endedAt: number | null; dayId: string | null; exercises: { exerciseId: string; equipmentContext?: string; sets: { kind: string; completed: boolean; completedAt: number | null; weightKg: number | null; reps: number | null; rir: number | null }[] }[] }
const sessions = (page: Page): Promise<Raw[]> => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('sessions', 'readonly').objectStore('sessions').getAll(); g.onsuccess = () => res(g.result) } }))
/** Copia la sesión guardada a días anteriores, con otros pesos y otra duración (datos inventados). */
async function seedPast(page: Page, list: { daysAgo: number; kg: number; rir?: number | null; minutes?: number; context?: string }[]) {
  await page.evaluate((items) => new Promise<void>((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction('sessions', 'readwrite')
      const os = tx.objectStore('sessions')
      os.getAll().onsuccess = (e) => {
        const base = (e.target as IDBRequest).result[0]
        items.forEach((it, i) => {
          const s = structuredClone(base)
          const start = Date.now() - it.daysAgo * 86400000
          const min = it.minutes ?? 50
          s.id = `pasada-${i}`
          s.status = 'completed'
          s.startedAt = start
          s.endedAt = start + min * 60000
          s.pausedTotalMs = 0
          s.date = new Date(start - new Date(start).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
          const all = s.exercises.flatMap((x: Raw['exercises'][0]) => x.sets)
          all.forEach((x: Raw['exercises'][0]['sets'][0], k: number) => { x.completed = true; x.completedAt = start + ((k + 1) / (all.length + 1)) * min * 60000; x.weightKg = it.kg; x.reps = 10; x.rir = x.kind === 'work' ? it.rir ?? null : null })
          if (it.context) s.exercises[0].equipmentContext = it.context
          os.put(s)
        })
      }
      tx.oncomplete = () => resolve()
    }
  }), list)
  await page.reload()
}

test('A · botones − y +: 62,5 + 2,5 son 65 sin marcar la serie ni cerrar el teclado', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page)
  await acceptProposal(page)
  await page.getByRole('button', { name: 'Sesión libre' }).click()
  await addToFree(page, 'press banca barra', 'Press de banca con barra')
  const bar = section(page, 'Press de banca con barra')
  const kg = bar.getByRole('textbox', { name: 'kg totales, serie 1' })
  // Sin ningún peso de partida no se inventa un salto: solo teclado.
  await kg.click()
  await expect(bar.locator('.kg-steps')).toHaveCount(0)
  await kg.fill('62,5')
  await expect(bar.getByText('1,25 kg por lado')).toBeVisible()
  await bar.getByRole('button', { name: 'Subir 2,5 kg, serie 1' }).click()
  await expect(kg).toHaveValue('65')
  await expect(kg).toBeFocused()
  await expect(bar.getByRole('button', { name: 'Marcar serie 1 como hecha' })).toBeVisible()
  expect((await sessions(page))[0].exercises[0].sets.find((x) => x.kind === 'work')).toMatchObject({ weightKg: 65, completed: false })
  await bar.getByRole('button', { name: 'Bajar 2,5 kg, serie 1' }).click()
  await expect(kg).toHaveValue('62,5')
  // Y se puede seguir escribiendo encima
  await kg.fill('70')
  await expect(kg).toHaveValue('70')
  for (const b of await bar.locator('.kg-steps button').all()) { const box = (await b.boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44); expect(box.width).toBeGreaterThanOrEqual(44) }
  // La 2.ª parte del peso en gris de la 1.ª
  await kg.blur()
  await markDone(bar, 1)
  await expect(bar.locator('.kg-steps')).toHaveCount(0)
  await bar.getByRole('textbox', { name: 'kg totales, serie 2' }).click()
  await bar.getByRole('button', { name: 'Subir 2,5 kg, serie 2' }).click()
  await expect(bar.getByRole('textbox', { name: 'kg totales, serie 2' })).toHaveValue('72,5')
  await addToFree(page, 'curl con mancuernas', 'Curl de bíceps con mancuernas')
  const db = section(page, 'Curl de bíceps con mancuernas')
  await db.getByRole('textbox', { name: 'kg por mancuerna, serie 1' }).fill('12')
  await expect(db.getByText('en cada mancuerna')).toBeVisible()
  await db.getByRole('button', { name: 'Subir 2 kg, serie 1' }).click()
  await expect(db.getByRole('textbox', { name: 'kg por mancuerna, serie 1' })).toHaveValue('14')
  await addToFree(page, 'fondos asistida', 'Fondos en máquina asistida')
  const as = section(page, 'Fondos en máquina asistida')
  await as.getByRole('textbox', { name: 'Asistencia en kg, serie 1' }).fill('30')
  await expect(as.getByText('Con menos ayuda es más difícil')).toBeVisible()
  expect(errors).toEqual([])
})

test('B · al marcar, se señala la siguiente fila sin mover la pantalla ni abrir el teclado; en superserie, la pareja', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }) // como instalada: sin las barras de Safari
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const first = page.locator('section.wk-ex').first()
  // La primera de todas tampoco mueve nada: ni lo de arriba se quita ni la fila cambia de sitio bajo el dedo
  await first.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('50')
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0) })
  await page.waitForTimeout(700)
  const top = (await first.getByRole('button', { name: 'Marcar serie 1 como hecha' }).boundingBox())!.y
  await first.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect(first.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  await page.waitForTimeout(500)
  expect(Math.abs((await first.getByRole('button', { name: 'Desmarcar serie 1' }).boundingBox())!.y - top)).toBeLessThan(1)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await expect(first.locator('[aria-current="step"]')).toHaveAttribute('aria-label', 'Marcar serie 2 como hecha')
  await page.evaluate(() => window.scrollTo(0, 220)) // las dos filas a la vista, lejos del cronómetro
  await page.waitForTimeout(700)
  const before = await page.evaluate(() => window.scrollY)
  const row1 = (await first.getByRole('button', { name: 'Desmarcar serie 1' }).boundingBox())!
  await first.getByRole('button', { name: 'Marcar serie 2 como hecha' }).click()
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  expect(Math.abs((await first.getByRole('button', { name: 'Desmarcar serie 1' }).boundingBox())!.y - row1.y)).toBeLessThan(1)
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT')
  // Solo hay una fila señalada en todo el entrenamiento
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1)
  // Superserie: tras A1, la fila señalada es la de A2
  const n = await page.locator('section.wk-ex').count()
  const a1 = page.locator('section.wk-ex').nth(n - 2)
  const a2 = page.locator('section.wk-ex').nth(n - 1)
  await a1.getByRole('button', { name: /^Opciones de / }).first().click()
  await page.getByRole('dialog').getByText('Más opciones').click()
  await page.getByRole('button', { name: /^Superserie con el siguiente/ }).click()
  await markDone(a1, 1)
  await expect(a2.locator('[aria-current="step"]')).toHaveAttribute('aria-label', 'Marcar serie 1 como hecha')
  await markDone(a2, 1)
  await expect(a1.locator('[aria-current="step"]')).toHaveAttribute('aria-label', 'Marcar serie 2 como hecha')
})

test('B · en una pantalla pequeña el descanso no tapa la serie recién marcada ni la siguiente; en una grande no se mueve nada', async ({ page }) => {
  for (const [height, moves] of [[667, true], [844, false]] as const) {
    await page.setViewportSize({ width: 375, height })
    await page.goto('/')
    if (height === 667) { await onboard(page, { level: 'Intermedio' }); await acceptProposal(page) }
    await page.goto('/#/hoy')
    await page.getByRole('button', { name: /^Empezar$/ }).click()
    const first = page.locator('section.wk-ex').first()
    await first.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('50')
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.waitForTimeout(700)
    // La fila que se va a marcar, pegada al borde de abajo en la pantalla pequeña; arriba del todo en la grande
    await page.evaluate((small) => { const r = document.querySelector('[aria-label="Marcar serie 1 como hecha"]')!.getBoundingClientRect(); window.scrollTo(0, small ? window.scrollY + r.bottom - window.innerHeight + 12 : 0) }, height === 667)
    await page.waitForTimeout(200)
    const before = await page.evaluate(() => window.scrollY)
    const box = (await first.getByRole('button', { name: 'Marcar serie 1 como hecha' }).boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    const bar = page.getByRole('timer', { name: 'Descanso' })
    await expect(bar).toBeVisible()
    await page.waitForTimeout(900)
    const top = (await bar.boundingBox())!.y
    for (const name of ['Desmarcar serie 1', 'Marcar serie 2 como hecha']) {
      const b = (await first.getByRole('button', { name }).boundingBox())!
      expect(b.y + b.height, `${name} a ${height}`).toBeLessThanOrEqual(top)
    }
    expect((await page.evaluate(() => window.scrollY)) !== before).toBe(moves)
    await page.getByRole('button', { name: 'Terminar' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
    await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  }
})

test('C · E · «Última vez» enseña las tres últimas con su RIR y aparta otra máquina; Hoy dice lo que sueles tardar', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  await seedPast(page, [{ daysAgo: 20, kg: 70, minutes: 86 }, { daysAgo: 16, kg: 72.5, rir: 2, minutes: 84 }, { daysAgo: 12, kg: 75, rir: 1, minutes: 85 }, { daysAgo: 8, kg: 40, context: 'Prensa vieja', minutes: 87 }])
  await page.goto('/#/hoy')
  // Día A otra vez: con sus tiempos reales, no con el cálculo
  await page.getByRole('button', { name: 'Cambiar día' }).click()
  await page.getByRole('dialog').getByRole('button').filter({ hasText: 'Día A' }).click()
  const ex = page.locator('section.wk-ex').first()
  await ex.locator('details.wk-last > summary').click()
  const list = ex.getByRole('list', { name: 'Últimas veces' })
  await expect(list.getByRole('listitem')).toHaveCount(4)
  await expect(list.getByRole('listitem').nth(1)).toContainText(/75×10 · .*· RIR 1$/)
  await expect(list.getByRole('listitem').nth(2)).toContainText(/72,5×10 · .*· RIR 2$/)
  await expect(list.getByRole('listitem').nth(3)).toContainText('con «Prensa vieja»')
  await expect(list.getByRole('listitem').nth(3)).toContainText('40×10')
  await expect(list).not.toContainText(/récord|▲|▼|↑|↓/i)
  expect(errors).toEqual([])
})

test('E · con tres veces parecidas, Hoy enseña lo que sueles tardar y el resumen ofrece acortar el día', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  const planned = await page.locator('.brasa-hero .meta').textContent()
  expect(planned).toMatch(/\d+–\d+ min/)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  await seedPast(page, [{ daysAgo: 12, kg: 70, minutes: 96 }, { daysAgo: 9, kg: 70, minutes: 94 }])
  await page.goto('/#/hoy')
  await expect(page.getByText(/sueles tardar|Normalmente terminas/)).toHaveCount(0) // con dos no basta
  await seedPast(page, [{ daysAgo: 12, kg: 70, minutes: 96 }, { daysAgo: 9, kg: 70, minutes: 94 }, { daysAgo: 5, kg: 70, minutes: 95 }])
  await page.goto('/#/hoy')
  await expect(page.getByRole('button', { name: /^Normalmente terminas en (unos 95 min|\d+–\d+ min)$/ })).toBeVisible()
  await page.goto('/#/progreso/sesion/pasada-2')
  await expect(page.getByLabel('Resumen de la sesión')).toContainText('Duración1 h 35 min')
  await expect(page.getByText(/^Este día te suele llevar unos 95 min, no \d+\./)).toBeVisible()
  await page.getByRole('link', { name: 'Acortarlo' }).click()
  await expect(page.locator('header .title', { hasText: 'Editar rutina' })).toBeVisible()
})

test('D · Hoy dice «Lista sin conexión» solo cuando es verdad; si falta algo, cuánto y cómo reintentar', async ({ page }) => {
  let block = true
  await page.route('**/media/**', (r) => (block ? r.abort() : r.continue()))
  await onboard(page)
  await acceptProposal(page)
  const line = page.getByTestId('offline-line')
  await expect(line).toContainText(/^(Falta 1 ejercicio|Faltan \d+ ejercicios) por guardar ·/, { timeout: 25_000 })
  block = false
  await line.getByRole('button', { name: 'Reintentar' }).click()
  await expect(line).toHaveText('Lista sin conexión', { timeout: 15_000 })
  // La fecha de la última copia se ve en Ajustes sin abrir nada
  await page.goto('/#/ajustes')
  await expect(page.locator('#s-copias > summary')).toContainText('nunca')
  const dl = page.waitForEvent('download')
  await page.locator('#s-copias > summary').click()
  await page.getByRole('button', { name: /Exportar copia completa/ }).click()
  await dl
  await expect(page.locator('#s-copias > summary')).not.toContainText('nunca')
  await expect(page.getByText(/iCloud/)).toHaveCount(0)
})

test('D · el recordatorio de copia es ocasional: «Ahora no» lo quita dos semanas, también tras recargar', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  const days = (n: number) => page.evaluate((k) => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ key: 'sessionsSinceBackup', value: k }); tx.oncomplete = () => res() } }), n)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await expect(page.getByLabel('Resumen de la sesión')).toBeVisible()
  await page.goto('/#/hoy')
  const card = page.getByRole('region', { name: 'Recordatorio de copia' })
  await expect(page.getByRole('region', { name: 'Entrenamiento a medias' })).toBeVisible()
  await expect(card).toHaveCount(0) // con un entrenamiento no molesta
  await days(5)
  await page.reload()
  await expect(card).toContainText('Llevas 5 entrenamientos sin copia.')
  await card.getByRole('button', { name: 'Ahora no' }).click()
  await expect(card).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('region', { name: 'Entrenamiento a medias' })).toBeVisible()
  await expect(card).toHaveCount(0)
})
