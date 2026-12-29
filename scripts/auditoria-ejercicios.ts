/** Genera docs/AUDITORIA-EJERCICIOS.md con lo que hay de verdad en el catálogo. Uso: npm run auditoria */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DISCIPLINE_LABEL, disciplineOf } from '../src/domain/catalog'
import { EQUIPMENT_LABEL, EXERCISES, PATTERN_LABEL } from '../src/domain/catalog/exercises'
import { EXERCISES_18 } from '../src/domain/catalog/exercises18'
import { fineOf, groupNames, jointsOf, type Fine } from '../src/domain/catalog/anatomyFine'
import { externalDemoFor } from '../src/domain/catalog/external'
import { clipForExercise, mediaForExercise, positionsFor } from '../src/domain/catalog/media'
import { RECIPES } from '../src/domain/engine/recipes'
import { hasMotion } from '../src/domain/motion/ids'

const LEVEL_LABEL = { beginner: 'Principiante', returning: 'Con algo de práctica', intermediate: 'Intermedio' }
const used = new Set(RECIPES.flatMap((r) => r.sessions.flatMap((s) => s.items.map((i) => i[0] as string))))
const fresh = new Set(EXERCISES_18.map((e) => e.id))
const cell = (s: string) => s.replace(/\|/g, '/') || '—'
const names = (id: string, role: string) => { const e = EXERCISES.find((x) => x.id === id)!, r = fineOf(e); return groupNames((Object.keys(r) as Fine[]).filter((f) => r[f] === role)).join(', ') }
const PROVIDER: Record<string, string> = { everkinetic: 'Everkinetic', 'wikimedia-commons': 'Wikimedia Commons', repdb: 'RepDB', wger: 'wger (Goulart)', forja: 'Forja' }
const list = [...EXERCISES].sort((a, b) => a.name.localeCompare(b.name, 'es'))
const rows = list.map((e) => {
  const m = mediaForExercise(e.id), c = clipForExercise(e.id), anim = hasMotion(e.id), yt = externalDemoFor(e.id), n = positionsFor(e.id).length
  const mobile = ['cardio', 'power', 'mobility'].includes(e.pattern)
  return [
    `\`${e.id}\`${fresh.has(e.id) ? ' (1.18)' : ''}`, e.name, e.synonyms.join(', '), DISCIPLINE_LABEL[disciplineOf(e)], e.equipment.map((x) => EQUIPMENT_LABEL[x]).join(', ') || 'Ninguno', PATTERN_LABEL[e.pattern],
    m ? `${n === 1 ? 'una lámina' : 'inicio y final'} · ${PROVIDER[m.provider]}` : anim ? 'inicio y final en la animación' : '', c ? 'vídeo' : anim ? 'animación propia' : m ? 'solo láminas' : 'ninguna',
    c ? `${(c.durationMs / 1000).toFixed(1).replace('.', ',')} s` : yt ? `YouTube (${yt.author}), con conexión` : '', c ? `${c.author} · ${c.sourceUrl}` : m ? m.sourceUrl : anim ? 'Dibujo propio' : '', c ? c.license : m ? m.license : anim ? 'Propia del proyecto' : '',
    c || anim || m ? 'sí' : 'no hace falta', mobile ? '—' : names(e.id, 'primary'), mobile ? '—' : names(e.id, 'secondary'), jointsOf(e).join(', '), c ? 'vídeo mirado por fotogramas' : anim ? 'animación con medidas comprobadas y mirada en láminas' : m ? 'láminas miradas' : 'sin demostración',
  ].map(cell).join(' | ')
})
const n = (f: (e: (typeof EXERCISES)[number]) => boolean) => EXERCISES.filter(f).length
const clip = n((e) => !!clipForExercise(e.id)), anim = n((e) => !clipForExercise(e.id) && hasMotion(e.id)), only = n((e) => !clipForExercise(e.id) && !hasMotion(e.id) && !!mediaForExercise(e.id)), none = list.filter((e) => !clipForExercise(e.id) && !hasMotion(e.id) && !mediaForExercise(e.id))
const inTpl = [...used].filter((id) => EXERCISES.some((e) => e.id === id))
const lvl = Object.entries(LEVEL_LABEL).map(([k, v]) => `${v.toLowerCase()}, ${n((e) => e.minLevel === k)}`).join('; ')
const out = `# Auditoría del catálogo de ejercicios

Generado con \`npm run auditoria\` a partir del código: no se edita a mano.

## Resumen

| | |
|---|---|
| Ejercicios | ${EXERCISES.length} (${EXERCISES.length - fresh.size} de antes y ${fresh.size} de la 1.18) |
| Nivel mínimo | ${lvl} |
| Con vídeo local | ${clip} |
| Con animación propia, sin vídeo | ${anim} |
| Solo con láminas | ${only}${only ? ` (${list.filter((e) => !clipForExercise(e.id) && !hasMotion(e.id) && mediaForExercise(e.id)).map((e) => e.name).join(', ')})` : ''} |
| Sin demostración | ${none.length} (${none.map((e) => e.name).join(', ')}) |
| Con láminas de inicio y final | ${n((e) => positionsFor(e.id).length === 2)} |
| De las 50 plantillas | ${inTpl.length} ejercicios: ${inTpl.filter((id) => clipForExercise(id)).length} con vídeo, ${inTpl.filter((id) => !clipForExercise(id) && hasMotion(id)).length} con animación y ${inTpl.filter((id) => !clipForExercise(id) && !hasMotion(id)).length} sin movimiento |

**Qué significa «revisado».** Forja miró los fotogramas de cada vídeo, las láminas y las animaciones para comprobar material, posición y variante. Las animaciones pasan además pruebas automáticas (huesos de longitud fija, manos y pies en su sitio, articulaciones dentro de lo posible, nada atraviesa el suelo). **Ningún entrenador ni fisioterapeuta las ha revisado.** La columna «Sin conexión» dice si el recurso puede guardarse en el teléfono; las animaciones van dentro de la app.

## Pedidos que no se añadieron

| Variante pedida | Por qué |
|---|---|
| Press en máquina unilateral | Es la misma máquina: \`press_pecho_maquina\` se puede apuntar por lados. |
| Fondos lastrados | \`fondos_paralelas\` ya guarda los kilos añadidos. |
| Remo convergente | Es \`remo_maquina\`; se encuentra buscando «remo convergente». |
| Jalón neutro, elevación lateral a una mano, patada de glúteo, hiperextensiones a 45°, gemelos sentado y en prensa, rueda abdominal, paseo del granjero, dominadas supinas, flexiones declinadas y en pica, remo invertido, elevación de rodillas colgado, press inclinado con mancuernas, pullover en polea, pájaros en polea, press francés, sentadilla en multipower, curl femoral sentado y tumbado | Ya estaban. |
| Aperturas en polea sentado | Muy parecidas a \`cruce_poleas\` y \`aperturas_polea_banco\`. |

## Inventario

| Identificador | Nombre | Sinónimos | Categoría | Material | Tipo de movimiento | Ilustración | Demostración | Vídeo | Fuente | Licencia | Sin conexión | Principales | Ayudan | Articulaciones | Revisión |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r} |`).join('\n')}
`
writeFileSync(resolve(process.cwd(), 'docs/AUDITORIA-EJERCICIOS.md'), out)
console.log(`${EXERCISES.length} ejercicios · vídeo ${clip} · animación ${anim} · láminas ${only} · nada ${none.length} · plantillas ${inTpl.length}`)
