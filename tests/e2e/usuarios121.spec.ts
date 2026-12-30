import { expect, test, type Page } from '@playwright/test'
import { appErrors, collectErrors, markDone, readAll } from './helpers'

/** Trece personas inventadas, del alta al progreso, abriendo también lo secundario: hojas, filas plegadas y estados vacíos (1.21). */
interface User { who: string; exp: 'Principiante' | 'Intermedio' | 'Avanzado'; now: 'Entreno con regularidad' | 'Vuelvo tras una pausa' | 'Aún no he empezado'; goal?: string; mode?: string; minutes?: number; days?: string[]; template?: string; extra?: 'gyms' | 'rush' | 'offline' }
const USERS: User[] = [
  { who: 'principiante', exp: 'Principiante', now: 'Aún no he empezado', goal: 'Condición física' },
  { who: 'vuelve tras una pausa', exp: 'Intermedio', now: 'Vuelvo tras una pausa', goal: 'Ganar músculo' },
  { who: 'intermedio', exp: 'Intermedio', now: 'Entreno con regularidad', goal: 'Ambas cosas' },
  { who: 'avanzado, cinco días', exp: 'Avanzado', now: 'Entreno con regularidad', goal: 'Ganar músculo', days: ['lunes', 'martes', 'jueves', 'viernes', 'sábado'], minutes: 90 },
  { who: 'hipertrofia', exp: 'Intermedio', now: 'Entreno con regularidad', goal: 'Ganar músculo', template: 'ul4_gym' },
  { who: 'fuerza', exp: 'Intermedio', now: 'Entreno con regularidad', goal: 'Ganar fuerza' },
  { who: 'powerbuilding', exp: 'Avanzado', now: 'Entreno con regularidad', goal: 'Ambas cosas', template: 'hy_pb5', days: ['lunes', 'martes', 'jueves', 'viernes', 'sábado'], minutes: 75 },
  { who: 'atleta híbrido', exp: 'Intermedio', now: 'Entreno con regularidad', mode: 'Atleta híbrido' },
  { who: 'calistenia', exp: 'Intermedio', now: 'Entreno con regularidad', mode: 'Calistenia' },
  { who: 'resistencia', exp: 'Principiante', now: 'Entreno con regularidad', mode: 'Resistencia' },
  { who: 'varios gimnasios', exp: 'Intermedio', now: 'Entreno con regularidad', goal: 'Ganar músculo', extra: 'gyms' },
  { who: 'poco tiempo', exp: 'Intermedio', now: 'Entreno con regularidad', goal: 'Condición física', minutes: 30, days: ['martes', 'jueves'], extra: 'rush' },
  { who: 'sin conexión', exp: 'Principiante', now: 'Entreno con regularidad', goal: 'Ganar músculo', extra: 'offline' },
]

/** Nada roto a la vista: ni huecos de programación, ni botones o casillas sin nombre, ni la pantalla de error. */
async function healthy(page: Page, at: string, wrong: string[]) {
  const bad = await page.evaluate(() => {
    const out: string[] = [], text = document.body.innerText
    const m = text.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object |\bnull\b|Invalid Date).{0,30}/); if (m) out.push(`texto «${m[0]}»`)
    if (text.includes('no se ha podido abrir')) out.push('pantalla rota')
    const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
    for (const b of document.querySelectorAll('button, a[href], [role=button]')) if (seen(b) && !(b.getAttribute('aria-label') || b.textContent?.trim() || b.querySelector('img[alt]:not([alt=""]), [aria-label]'))) out.push(`sin nombre: ${b.outerHTML.slice(0, 90)}`)
    for (const f of document.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), select, textarea')) if (seen(f) && !(f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || f.labels?.length)) out.push(`casilla sin nombre: ${f.outerHTML.slice(0, 90)}`)
    return [...new Set(out)]
  })
  wrong.push(...bad.map((b) => `${at}: ${b}`))
}
/** Abre todo lo plegado de la pantalla. */
const unfold = (page: Page) => page.evaluate(() => document.querySelectorAll('main details:not([open])').forEach((d) => { (d as HTMLDetailsElement).open = true }))

async function visit(page: Page, route: string, wrong: string[]) {
  await page.evaluate((r) => { location.hash = `#/${r}` }, route)
  await expect(page.locator('.page:not([aria-busy])').first()).toBeVisible()
  await page.waitForTimeout(160)
  await unfold(page)
  await page.waitForTimeout(120)
  await healthy(page, route, wrong)
}
async function sheet(page: Page, name: RegExp | string, wrong: string[]) {
  const b = page.getByRole('button', { name }).first()
  if (!(await b.isVisible().catch(() => false))) return
  await b.click()
  await page.waitForTimeout(200)
  await healthy(page, `hoja ${String(name)}`, wrong)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(420)
}

for (const u of USERS) test(`${u.who}: alta, rutina, entreno a medias, semana y progreso sin nada roto`, async ({ page, context, browserName }) => {
  test.setTimeout(240_000)
  const errors = collectErrors(page), wrong: string[] = []
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('button', { name: new RegExp(`^${u.exp}`) }).click()
  await page.getByRole('button', { name: new RegExp(`^${u.now}`) }).click()
  if (u.mode) { await page.getByText('O combina pesas, cardio y calistenia').click(); await page.getByRole('button', { name: new RegExp(`^${u.mode}`) }).click() } else await page.getByRole('button', { name: new RegExp(`^${u.goal}`) }).click()
  await healthy(page, 'alta 1', wrong)
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (u.days) for (const d of new Set([...['lunes', 'miércoles', 'viernes'].filter((x) => !u.days!.includes(x)), ...u.days.filter((x) => !['lunes', 'miércoles', 'viernes'].includes(x))])) await page.getByRole('button', { name: d, exact: true }).click()
  if (u.minutes) await page.getByRole('button', { name: `${u.minutes}′` }).click()
  for (let i = 0; i < 3; i++) { await healthy(page, `alta ${i + 2}`, wrong); await page.getByRole('button', { name: 'Continuar' }).click() }
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await page.getByRole('button', { name: u.mode ? 'Usar este plan' : 'Usar esta rutina' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  if (u.template) {
    await visit(page, `rutinas/plantillas/${u.template}`, wrong)
    await page.getByRole('button', { name: /^Usar esta plantilla/ }).click()
    await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  }
  if (u.extra === 'offline') {
    await page.evaluate(async () => { await navigator.serviceWorker?.ready })
    await page.waitForTimeout(2500) // las demás pantallas llegan en ratos libres
    await context.setOffline(true)
  }
  await healthy(page, 'hoy', wrong)
  await sheet(page, 'Cambiar día', wrong)
  await sheet(page, 'Más formas de entrenar', wrong)
  if (u.extra === 'rush') {
    await page.getByRole('button', { name: 'Más formas de entrenar' }).click()
    await page.getByRole('button', { name: /^Tengo prisa/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await healthy(page, 'tengo prisa', wrong)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(420)
  }
  if (u.extra === 'gyms') { await visit(page, 'ajustes/gimnasios', wrong); await visit(page, 'ajustes/gimnasios/nuevo', wrong) }

  // Un entrenamiento que se deja a medias, mirando también sus menús.
  await visit(page, 'hoy', wrong)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('section.wk-ex').first()).toBeVisible()
  await unfold(page)
  await healthy(page, 'entreno', wrong)
  const names = await page.locator('section.wk-ex').evaluateAll((l) => l.findIndex((x) => !!x.querySelector('[aria-label="Marcar serie 1 como hecha"]')))
  const lift = page.locator('section.wk-ex').nth(Math.max(0, names)), can = names >= 0
  if (can) await markDone(lift, 1, '20')
  await healthy(page, 'entreno con una serie', wrong)
  await page.getByRole('button', { name: /^Más opciones|^Opciones de/ }).first().click()
  await page.waitForTimeout(200)
  await healthy(page, 'menú del ejercicio', wrong)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(420)
  // Playwright corta también el service worker en WebKit: la recarga sin red en ese motor está en pwa-real, apagando el servidor.
  if (browserName !== 'webkit' || u.who !== 'sin conexión') await page.reload()
  await expect(page.locator('section.wk-ex').first()).toBeVisible() // también sin conexión
  if (can) {
    await page.getByRole('button', { name: 'Terminar', exact: true }).click()
    await healthy(page, 'pregunta al terminar', wrong)
    await page.getByRole('alertdialog').getByRole('button', { name: /Guardar así|Terminar y guardar/ }).first().click()
    await expect(page.locator('section.wk-ex')).toHaveCount(0)
    await healthy(page, 'resumen', wrong)
    expect((await readAll<{ status: string }>(page, 'sessions')).some((s) => s.status === 'partial' || s.status === 'completed')).toBe(true)
  }
  const v = (await readAll<{ routineId: string; days: { exercises: { exerciseId: string }[] }[] }>(page, 'routineVersions')).pop()!
  for (const r of ['hoy', 'rutinas', `rutinas/${v.routineId}`, `rutinas/${v.routineId}/editar`, 'rutinas/semana', 'rutinas/programas', 'rutinas/revision', 'rutinas/plantillas', 'ejercicios', 'ejercicios/cuerpo', `ejercicios/${v.days[0].exercises[0].exerciseId}`, `ejercicios/${v.days.at(-1)!.exercises.at(-1)!.exerciseId}`, 'progreso', 'progreso?vista=ejercicios', 'progreso?vista=cuerpo', 'progreso/semana', 'progreso/calendario', 'progreso/objetivos', 'progreso/rendimiento', 'progreso/anual', 'progreso/comparar', 'progreso/fase', 'ajustes', 'ajustes/deportes', 'perfil', 'aprender', 'aprender/fuentes']) await visit(page, r, wrong)
  expect(wrong).toEqual([])
  expect(appErrors(errors)).toEqual([])
})
