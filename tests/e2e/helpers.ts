import { expect, type Locator, type Page } from '@playwright/test'

export async function onboard(page: Page, opts: { days?: string[]; freq?: string; home?: boolean; level?: 'Intermedio' | 'Vuelvo tras una pausa' } = {}) {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  if (opts.level) await page.getByRole('button', { name: new RegExp(opts.level) }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.days) {
    for (const d of ['lunes', 'miércoles', 'viernes']) await page.getByRole('button', { name: d, exact: true }).click()
    for (const d of opts.days) await page.getByRole('button', { name: d, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.home) {
    await page.getByRole('button', { name: 'Gimnasio' }).click()
    await page.getByRole('button', { name: 'Casa' }).click()
  }
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.freq) await page.getByRole('group', { name: 'Frecuencia' }).getByRole('button', { name: opts.freq }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
}

export async function acceptProposal(page: Page) {
  await page.getByRole('button', { name: 'Usar esta rutina' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
}

export async function countSessions(page: Page, status?: string): Promise<number> {
  return page.evaluate(async (st) => {
    return await new Promise<number>((resolve, reject) => {
      const req = indexedDB.open('forja')
      req.onsuccess = () => {
        const tx = req.result.transaction('sessions', 'readonly')
        const all = tx.objectStore('sessions').getAll()
        all.onsuccess = () => resolve((all.result as { status: string }[]).filter((s) => !st || s.status === st).length)
        all.onerror = () => reject(all.error)
      }
      req.onerror = () => reject(req.error)
    })
  }, status)
}

export function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text())) errors.push(m.text()) })
  return errors
}

/** Editor de rutinas (1.9): cada ejercicio ocupa una línea; al tocarla salen sus campos. */
export async function openInEditor(page: Page, n = 0): Promise<Locator> {
  const card = page.locator('main .card.flat.tight').filter({ has: page.locator('button[aria-expanded]') }).nth(n)
  await card.locator('button[aria-expanded]').click()
  return card
}

/**
 * Completa la serie n (1.6): un toque basta si la fila enseña kilos y repeticiones, escritos o propuestos. La primera vez
 * que se hace un ejercicio no hay kilos que proponer: la app los pide, se escriben y se vuelve a tocar.
 */
export async function markDone(scope: Page | Locator, n: number | string, kg = '20'): Promise<void> {
  const page = 'page' in scope && typeof scope.page === 'function' ? (scope as Locator).page() : (scope as Page)
  const name = typeof n === 'number' ? `serie ${n}` : n
  const b = scope.getByRole('button', { name: `Marcar ${name} como hecha` })
  await b.first().click()
  const done = scope.getByRole('button', { name: `Desmarcar ${name}` })
  if (!(await done.count())) {
    const box = scope.getByRole('textbox', { name: new RegExp(`^(kg|Asistencia en kg).*, ${name}$`) })
    if ((await box.count()) && !(await box.first().inputValue())) await box.first().fill(kg)
    await page.waitForTimeout(700)
    await b.first().click()
  }
  await expect(done.first()).toBeVisible()
}
