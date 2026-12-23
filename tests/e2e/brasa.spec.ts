// Casos de regresión para la copia 1.5.4. Ajusta el montaje y los nombres a tu rama.
// Ejecútalos solo contra el servidor local de pruebas. Cada prueba crea su propia base temporal.
import { test, expect, type Page, type Locator } from '@playwright/test'
import { onboard, acceptProposal } from './helpers'

test.use({ viewport:{width:390,height:844} })
const btn = (root:Page|Locator, name:string|RegExp) => root.getByRole('button',{name,exact:typeof name==='string'}).first()
const first = (p:Page) => p.locator('.wk-ex').first()
const kg = (e:Locator) => e.getByLabel('kg de la máquina, serie 1',{exact:true})
async function start(p:Page) {
  await onboard(p, { level:'Intermedio' })
  await acceptProposal(p)
  await btn(p,'Empezar').click()
  await expect(first(p).getByRole('heading').first()).toContainText('Prensa de piernas')
}
async function logFirst(p:Page) {
  await start(p)
  const e=first(p)
  await kg(e).fill('65')
  await btn(e,'Marcar serie 1 como hecha').click()
  await expect(btn(e,'Desmarcar serie 1')).toBeVisible()
}
const reachesControl = (c:Locator) => c.evaluate(el=>{
  const r=el.getBoundingClientRect()
  const at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
  return !!at && el.contains(at)
})
test('BR01 · Deshacer no intercepta Terminar', async ({page:p})=>{
  await logFirst(p)
  const undo=btn(p,'Deshacer')
  await expect(undo).toBeVisible()
  expect(await reachesControl(undo)).toBe(true)
  expect(await reachesControl(btn(p,'Terminar'))).toBe(true)
})
test('BR02 · Desmarcar la única serie retira su descanso', async ({page:p})=>{
  await logFirst(p)
  const timer=p.getByRole('timer',{name:'Descanso'})
  await expect(timer).toBeVisible()
  // Espera deliberada para superar el bloqueo de doble toque de 600 ms de la base.
  await p.waitForTimeout(750)
  await btn(first(p),'Desmarcar serie 1').click()
  await expect(btn(first(p),'Marcar serie 1 como hecha')).toBeVisible()
  await expect(timer).toBeHidden({timeout:1500})
  await p.reload()
  await expect(btn(first(p),'Marcar serie 1 como hecha')).toBeVisible()
  await expect(timer).toBeHidden()
})
test('BR03 · Deshacer Hacer después conserva los kg escritos después',async ({page:p})=>{
  await start(p)
  await btn(first(p),/Opciones de Prensa/).click()
  await btn(p,/Hacer después/).click()
  await expect(first(p)).toContainText('Press de pecho en máquina')
  await kg(first(p)).fill('67,5')
  await expect(kg(first(p))).toHaveValue('67,5')
  await btn(p,'Deshacer').click({timeout:2500})
  await expect(first(p)).toContainText('Prensa de piernas')
  const press=p.locator('.wk-ex').filter({hasText:'Press de pecho en máquina'}).first()
  await expect.soft(kg(press)).toHaveValue('67,5',{timeout:1200})
  await p.reload()
  await expect(kg(press)).toHaveValue('67,5',{timeout:1800})
})
test('BR04 · Continuar tras la prensa deja accesible la primera serie del press',async ({page:p})=>{
  await logFirst(p)
  const e=first(p)
  const n=await e.getByRole('button',{name:/^Marcar serie [0-9]+ como hecha$/}).count()
  for(let k=2;k<=n+1;k++) {
    await btn(e,'Marcar serie '+k+' como hecha').click()
    await expect(btn(e,'Desmarcar serie '+k)).toBeVisible()
  }
  await btn(p,/Volver a Hoy/).click()
  await p.getByRole('link',{name:/Continuar/}).click()
  const press=p.locator('.wk-ex').filter({hasText:'Press de pecho en máquina'}).first()
  const next=btn(press,'Marcar serie 1 como hecha')
  await expect(next).toBeVisible()
  for (const pass of ['continuar','recargar']) {
    if (pass==='recargar') {await p.reload();await expect(next).toBeVisible()}
    // Comprobar el área real sin click() para no provocar scroll automático de Playwright.
    await expect.soft(next).toBeInViewport({ratio:1,timeout:1600})
    expect.soft(await reachesControl(next)).toBe(true)
  }
})

test('E02 · la fila − / + cambia solo la serie activa, sin marcarla ni abrir el teclado', async ({page:p})=>{
  await start(p)
  const e=first(p)
  const adj=e.getByRole('group',{name:/Ajuste rápido/})
  await expect(adj).toHaveCount(0) // sin valor de partida no se supone nada
  const w=e.getByLabel('kg de la máquina, calentamiento 1',{exact:true})
  await w.fill('20')
  await expect(adj).toBeVisible()
  await btn(adj,/Subir .* kg/).click()
  await expect(w).not.toHaveValue('20')
  await e.getByLabel('Repeticiones, calentamiento 1',{exact:true}).fill('8')
  await btn(adj,/Una repetición más/).click()
  await expect(e.getByLabel('Repeticiones, calentamiento 1',{exact:true})).toHaveValue('9')
  await expect(btn(e,'Marcar calentamiento 1 como hecha')).toBeVisible()
  await expect(e.getByLabel('kg de la máquina, serie 2',{exact:true})).toHaveValue('')
  await expect(p.locator('input:focus')).toHaveCount(0)
})
test('E01 · tres series, tres toques con kg y reps visibles', async ({page:p})=>{
  await start(p)
  const e=first(p)
  await kg(e).fill('65')
  for (const k of [1,2,3]) { await p.waitForTimeout(700); await btn(e,'Marcar serie '+k+' como hecha').click(); await expect(btn(e,'Desmarcar serie '+k)).toBeVisible() }
})
