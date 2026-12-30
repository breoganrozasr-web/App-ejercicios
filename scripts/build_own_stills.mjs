// Láminas de inicio y final sacadas de la animación propia (src/domain/motion), para los ejercicios sin dibujo ni vídeo. Necesita
// esbuild y un Chrome. Uso: node scripts/build_own_stills.mjs <ruta de playwright-core> <ruta de chrome>
import fs from 'node:fs'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
const root = new URL('..', import.meta.url).pathname
const { chromium } = createRequire(import.meta.url)(process.argv[2])
export const IDS = ['dominadas_explosivas', 'remo_alto_maquina', 'curl_bayesian', 'extension_triceps_unilateral', 'sentadilla_pendular', 'tibial_anterior', 'giro_polea', 'puente_talones_lejos', 'curl_femoral_deslizante']
const entry = `
import { MOTIONS } from '${root}src/domain/motion/poses'
import { paint, fitView } from '${root}src/domain/motion/paint'
import { getExercise } from '${root}src/domain/catalog'
import { anatomyOf } from '${root}src/domain/catalog/anatomy'
const th = { body:'#d6d0c7', edge:'rgba(40,34,28,.38)', main:'#d24a12', help:'#d24a12', steel:'#9b9891', pad:'#3d3a37', wood:'#b98d5f', shadow:'rgba(40,34,28,.12)', ink:'#4a4642', band:'#0f8a63' }
window.shot = (id, end) => { const c = document.createElement('canvas'); c.width = c.height = 480; const g = c.getContext('2d'); g.fillStyle = '#f4f1ec'; g.fillRect(0, 0, 480, 480); const m = MOTIONS[id], cam = { yaw: m.view ?? -25, pitch: 7 }; g.scale(2, 2); paint(g, m, end ? 0.5 : 0, cam, fitView(m, cam, 240, 240), anatomyOf(getExercise(id)).roles, th); return c.toDataURL('image/webp', 0.86) }
`
fs.writeFileSync('/tmp/own-stills.ts', entry)
await build({ entryPoints: ['/tmp/own-stills.ts'], bundle: true, format: 'iife', outfile: '/tmp/own-stills.js', logLevel: 'error' })
const b = await chromium.launch({ executablePath: process.argv[3] }), p = await b.newPage()
await p.addScriptTag({ path: '/tmp/own-stills.js' })
const items = []
for (const id of IDS) {
  let bytes = 0
  const frames = []
  for (const end of [0, 1]) {
    const buf = Buffer.from((await p.evaluate(([i, e]) => window.shot(i, e), [id, end])).split(',')[1], 'base64'), f = `media/fj/${id}-${end + 1}.webp`
    fs.writeFileSync(`${root}public/${f}`, buf); bytes += buf.length; frames.push(f)
  }
  items.push({ id: `fj-${id}`, exerciseId: id, kind: 'frames', provider: 'forja', frames, colored: true, sourceUrl: 'https://github.com/breoganrozasr-web/App-ejercicios', author: 'Forja', license: 'Propia del proyecto', licenseUrl: 'https://github.com/breoganrozasr-web/App-ejercicios', attribution: 'Dibujo propio de Forja, sacado de su animación.', cachePolicy: 'offline_permitido', checkedAt: '2026-12-29', verification: 'Revisión visual propia: corresponden a este ejercicio. No las ha revisado un entrenador.', bytes })
}
await b.close()
fs.writeFileSync(`${root}src/domain/catalog/media-manifest-own.json`, JSON.stringify({ generatedAt: '2026-12-29', items }, null, 1))
console.log(items.length, items.reduce((s, i) => s + i.bytes, 0))
