import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, openInEditor } from './helpers'

async function readActive(page: Page): Promise<{ exercises: { exerciseId: string; plannedIndex?: number; movedLater?: boolean; equipmentContext?: string; sets: { completed: boolean; weightKg: number | null; reps: number | null; groupId?: string }[] }[] }> {
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => { const t = r.result.transaction(['sessions'], 'readonly').objectStore('sessions').getAll(); t.onsuccess = () => res((t.result as { status: string }[]).find((s) => s.status === 'active')) }
  })) as never
}

async function onboardWith(page: Page, exp: 'Principiante' | 'Intermedio' | 'Avanzado', cont: 'Entreno con regularidad' | 'Vuelvo tras una pausa' | 'Aún no he empezado') {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('group', { name: 'Tu experiencia' }).getByRole('button', { name: new RegExp(`^${exp}`) }).click()
  await page.getByRole('group', { name: 'Ahora mismo' }).getByRole('button', { name: cont }).click()
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
}

test('D01–D03 · avanzado que vuelve: experiencia y situación separadas, plantilla intermedia con vuelta gradual sin historial', async ({ page }) => {
  const errors = collectErrors(page)
  await onboardWith(page, 'Avanzado', 'Vuelvo tras una pausa')
  await page.goto('/#/rutinas/plantillas/sh4')
  await expect(page.getByRole('heading', { name: 'Fuerza + hipertrofia · 4 días' })).toBeVisible()
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  // La receta conserva su dosis; la vuelta gradual se aplica como dosis temporal.
  await expect(page.getByTestId('adaptation-line')).toContainText(/^Hoy, 9 series en lugar de 16, para volver poco a poco\. Te quedan 4 días válidos\.$/)
  await page.goto('/#/ajustes')
  await expect(page.getByText(/Avanzado · vuelvo tras una pausa/)).toBeVisible()
  expect(errors).toEqual([])
})

test('D03 · «Volver poco a poco» sin historial compara el primer día con el plan y no cambia la plantilla', async ({ page }) => {
  await onboardWith(page, 'Intermedio', 'Entreno con regularidad')
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await page.goto('/#/progreso/fase')
  await page.getByRole('button', { name: 'Volver poco a poco' }).click()
  await expect(page.getByText(/^Los próximos 4 días válidos llevan menos series\. El primero, «.*»: 9 series en lugar de 16 \(/)).toBeVisible()
  await page.getByRole('button', { name: 'Empezar así' }).click()
  await expect(page.getByText(/Vuelta poco a poco: día 1 de 4/)).toBeVisible()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('header.wk-head')).toContainText('adaptación 1/4')
  const s = await readActive(page)
  expect(s.exercises[0].sets.filter((x) => (x as { kind?: string }).kind === 'work').length).toBe(2)
})

test('D10–D13 · registro: sin kilos no se completa, borrador tras recargar, «Hacer después» y material', async ({ page }) => {
  await onboardWith(page, 'Principiante', 'Aún no he empezado')
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const first = page.locator('section.wk-ex').first()
  // Sin kilos (primera vez) no se completa: los pide con el cursor en la casilla (1.6)
  await first.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Faltan los kilos' })).toBeVisible()
  await expect(first.getByRole('textbox', { name: /, serie 1$/ }).first()).toBeFocused()
  await expect(first.getByRole('button', { name: 'Marcar serie 1 como hecha' })).toBeVisible()
  let s = await readActive(page)
  expect(s.exercises[0].sets.some((x) => x.completed)).toBe(false)
  // Borrador con coma decimal que sobrevive a la recarga, sin completar
  await first.getByRole('textbox', { name: /, serie 1$/ }).first().fill('42,5')
  await page.reload()
  await expect(page.locator('section.wk-ex').first().getByRole('textbox', { name: /, serie 1$/ }).first()).toHaveValue('42,5')
  s = await readActive(page)
  expect(s.exercises[0].sets.filter((x) => x.completed)).toHaveLength(0)
  await markDone(page.locator('section.wk-ex').first(), 1)
  // Con todo hecho, «Hacer después» no se ofrece (solo reordena trabajo pendiente)
  s = await readActive(page)
  await page.locator('section.wk-ex').first().getByRole('button', { name: /^Opciones de / }).first().click()
  await expect(page.getByRole('button', { name: /Hacer después/ })).toHaveCount(0)
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  // «Hacer después» sobre el segundo (pendiente): pasa al final, conserva su orden planificado y lo hecho no se toca
  const name1 = s.exercises[1].exerciseId
  await page.locator('section.wk-ex').nth(1).getByRole('button', { name: /^Opciones de / }).first().click()
  await page.getByRole('button', { name: /Hacer después/ }).click()
  s = await readActive(page)
  const last = s.exercises[s.exercises.length - 1]
  expect(last.exerciseId).toBe(name1)
  expect(last.plannedIndex).toBe(1)
  expect(last.movedLater).toBe(true)
  expect(s.exercises[0].sets.some((x) => x.completed && x.weightKg === 42.5)).toBe(true)
  // Material con nombre libre
  const second = page.locator('section.wk-ex').first()
  await second.getByRole('button', { name: /^Opciones de / }).first().click()
  await page.getByRole('dialog').getByText('Más opciones').click()
  await page.getByRole('button', { name: 'Qué máquina uso' }).click()
  await page.getByRole('textbox', { name: 'Nombre del material' }).fill('Prensa del fondo')
  await page.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect.poll(async () => (await readActive(page)).exercises[0].equipmentContext).toBe('Prensa del fondo')
})

test('D05 · D12 · ficha en capas con esquema muscular; desde la sesión, la hoja conserva el registro', async ({ page }) => {
  await onboardWith(page, 'Principiante', 'Aún no he empezado')
  await page.goto('/#/ejercicios/press_banca_barra')
  const works = page.getByRole('region', { name: 'Qué trabaja' })
  await expect(works.getByRole('img', { name: /Músculos de Press de banca con barra: Pecho, parte alta \(clavicular\) \(principal\)/ })).toBeVisible()
  await expect(works).toContainText(/Principal\s*Pecho/)
  await expect(works).toContainText(/Ayuda\s*Hombro anterior y tríceps/)
  await expect(page.getByRole('region', { name: 'Errores habituales' })).toContainText('Rebotar la barra en el pecho.')
  await works.getByText('Dónde se nota').click()
  await expect(works).toContainText('Lo habitual:')
  await expect(works).toContainText(/cuenta así: pecho 1 · /)
  await page.getByRole('button', { name: 'Mi historial' }).click()
  await expect(page.getByText(/Aún no lo has hecho|Tu historial/).first()).toBeVisible()
  // Vídeo del convencional: el de la app, sin nada de terceros
  await page.goto('/#/ejercicios/peso_muerto_convencional')
  await expect(page.getByRole('region', { name: /^Vídeo de / })).toContainText('Vídeo: Goulart (wger), CC BY-SA 4.0')
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('D16 · series distintas entre sí: principal 1×4–6 + complementarias 2×6–8 crea versión y la sesión usa grupos', async ({ page }) => {
  await onboardWith(page, 'Intermedio', 'Entreno con regularidad')
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver rutina' }).click()
  await page.getByRole('link', { name: 'Editar' }).click()
  const card = await openInEditor(page)
  await card.getByText('Series distintas entre sí').click()
  await card.getByRole('button', { name: 'Separar las series' }).click()
  const g1 = card.locator('[aria-label="Grupo 1"]')
  await g1.getByRole('combobox', { name: 'Etiqueta del grupo 1' }).selectOption('principal')
  await g1.getByRole('textbox', { name: 'Series' }).fill('1')
  await card.getByRole('button', { name: 'Duplicar' }).click()
  const g2 = card.locator('[aria-label="Grupo 2"]')
  await g2.getByRole('combobox', { name: 'Etiqueta del grupo 2' }).selectOption('complementaria')
  await g2.getByRole('textbox', { name: 'Series' }).fill('2')
  await g2.getByRole('textbox', { name: 'Rep. mín.' }).fill('6')
  await g2.getByRole('textbox', { name: 'Rep. máx.' }).fill('8')
  await expect(card).toContainText('1×4–6 principal + 2×6–8 complementaria')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Versiones guardadas (2)')).toBeVisible()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('section.wk-ex').first()).toBeVisible() // la sesión ya está guardada
  const s = await readActive(page)
  const groups = s.exercises[0].sets.filter((x) => x.groupId).map((x) => x.groupId)
  expect(groups).toHaveLength(3)
  expect(new Set(groups).size).toBe(2)
  await expect(page.locator('section.wk-ex').first().getByLabel(/Sugerencia del grupo Principal 1×4–6/)).toBeVisible()
})

test('D18 · D24 · Ajustes agrupados con estado sin conexión real; Progreso en tres vistas conserva cuerpo y medidas', async ({ page }) => {
  await onboardWith(page, 'Principiante', 'Aún no he empezado')
  await acceptProposal(page)
  await page.goto('/#/ajustes')
  for (const h of ['Entrenamiento', 'Gimnasios y material', 'Apariencia', 'Datos y copias', 'Privacidad e información', 'Zona delicada']) await expect(page.locator('h2.section-title', { hasText: h }).first()).toBeVisible()
  // Todo plegado: cada fila enseña su valor y se abre al tocarla.
  await expect(page.locator('details.set-row[open]')).toHaveCount(0)
  await page.getByText('Usarla sin conexión').click()
  const st = page.getByRole('list', { name: 'Estado sin conexión de tu rutina' })
  await expect(st).toContainText(/Vídeos e imágenes de tu rutina: \d+ de \d+ ejercicios guardados/)
  await expect(st).toContainText('Solo necesitan conexión los vídeos de YouTube que pongas tú')
  await page.goto('/#/progreso')
  await expect(page.getByRole('region', { name: 'Reparto muscular' })).toBeVisible()
  await page.getByRole('button', { name: 'Planificado' }).click()
  await expect(page.getByRole('list', { name: /Planificado en tu rutina: por grupo/ })).toBeVisible()
  await page.getByRole('button', { name: 'Cuerpo' }).click()
  await expect(page.getByRole('textbox', { name: 'Peso corporal de hoy en kg' })).toBeVisible()
  await page.getByRole('button', { name: 'Ejercicios' }).click()
  await expect(page.getByText(/Aquí verás cómo avanzas|Evolución de un ejercicio/).first()).toBeVisible()
})

test('D23 · texto al 200 % sin desplazamiento horizontal en las pantallas nuevas', async ({ page }) => {
  await onboardWith(page, 'Principiante', 'Aún no he empezado')
  await acceptProposal(page)
  for (const r of ['ejercicios/press_banca_barra', 'progreso', 'ajustes', 'rutinas/plantillas', 'perfil']) {
    await page.goto(`/#/${r}`)
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
    await page.waitForTimeout(150)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(over, r).toBeLessThanOrEqual(2)
  }
})
