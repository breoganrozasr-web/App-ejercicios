# Forja · cuaderno de entrenamiento

PWA instalable para entrenar en el gimnasio, en casa o en el parque: te propone una rutina adecuada a tu perfil, te enseña cada ejercicio (vídeo corto dentro de la app en los habituales, e imagen de inicio y de final en todos), registra tus series (peso, repeticiones, esfuerzo) y te muestra la evolución. **Funciona sin conexión, sin cuentas, sin anuncios y con coste 0 €/mes.** Tus datos se guardan solo en tu dispositivo.

- Interfaz en español de España, kilos, coma decimal, semana de lunes a domingo.
- Pensada para iPhone y uso con una mano (botones ≥ 44 px, áreas seguras, teclado numérico).
- Motor de rutinas **determinista y explicable** (reglas, no inteligencia artificial), versión 2.7.0 (app 1.22.0): frecuencia y volumen reales con el origen de cada cifra, familiarización por sesiones, fuerza por ejercicios de referencia. Sus valores son **valores iniciales de Forja**, no cifras óptimas demostradas; fuentes y alcance de consulta en [docs/EVIDENCIA.md](docs/EVIDENCIA.md) y en la propia app (Ajustes → Aprender y fuentes).

## Qué incluye

| | |
|---|---|
| **Perfil** | Experiencia (principiante, intermedio, avanzado) y situación actual (entreno con regularidad, vuelvo tras una pausa, aún no he empezado) por separado —«Avanzado» no añade series—, vuelta gradual («Volver poco a poco»), objetivo, días concretos y minutos reales, lugar y material, frecuencia deseada (auto/1/2/3) para los grupos objetivo y, si quieres, para otros; regiones prioritarias (el deltoides en anterior, lateral y posterior), referencias de fuerza, adaptación tras una pausa, ejercicios excluidos, franja de edad, señales de salud y peso corporal opcional. |
| **Rutinas** | Propuesta generada con razones y advertencias, **tabla de frecuencia real** por grupo (directa e indirecta por separado), tiempo estimado con margen, familiarización visible antes de empezar y conflictos con alternativas recalculadas; **50 plantillas con dosis propia** (cuerpo completo, torso/pierna, PPL, por grupos, anterior/posterior, fuerza, fuerza + músculo, prioridad de un músculo, más volumen, máquinas y poleas, casa y parque) en las que se puede cambiar cualquier ejercicio antes de usarlas, con buscador por alias, filtros, «Encajan con tu perfil», favoritas, comparador de hasta tres y vista previa sin cambiar la rutina ([tabla generada](docs/PLANTILLAS.md)); «Por qué estas series»; revisión de rutinas antiguas con «Mantener»; rutina en blanco y sesión libre. **Repeticiones a tu gusto** en los ejercicios principales (6–8, 8–10 u 8–12), también en superseries, con vista previa. Antes de guardar un cambio se ve cómo queda la semana. Editar crea versiones; duplicar, archivar, mover sesiones, sustituir ejercicios. |
| **Entrenamiento** | Qué toca, cómo se hace, qué hiciste la última vez y la sugerencia (diferenciada de lo real). Series de calentamiento y de trabajo, RIR opcional, lastre/asistencia/banda/tiempo/distancia, unilateral por lado, superseries, notas, sustituir en la sesión, deshacer, descanso con marcas de tiempo (+30/+60 s), pausa, guardado inmediato que sobrevive a una recarga, vista opcional de un solo ejercicio. **Sesión parcial** con «retomar lo pendiente», «pasar a la siguiente» o «repetir otro día». **Con una mano**: un toque en ✓ confirma los kilos y las repeticiones que ves (si faltan los kilos, los pide) y se puede deshacer; si la app no sabe si te quedó margen, subir es un botón aparte («Probar 42,5 kg»), y si ese rango lleva 21 días sin hacerse no propone peso («Usar último peso» lo pone si tú quieres), «Hacer después» si la máquina está ocupada, «Cambiar por otro ejercicio» solo hoy o para siempre, material concreto («Polea A») con sugerencias separadas, nota «para próximas veces» y nota «de hoy», y «Qué trabaja» sin salir de la sesión. Si el móvil no deja guardar, avisa y lo sigue intentando. **Objetivos por serie** (p. ej. principal 1×4–6 y complementarias 2×6–8) con progresión por grupo. Planchas en segundos con esfuerzo 0–10 (sin RIR ni kg). Variantes más fácil o difícil (solo con tu material). **Aviso sonoro al acabar el descanso** (también con el iPhone en silencio, o mezclado con tu música) y pantalla encendida mientras entrenas. «¿Cómo llegas hoy?» (sueño, energía, agujetas) con ajuste conservador opcional. Aviso de **récord** en directo. **Calculadora de discos** y calentamiento sugerido. **Nota fija** por ejercicio (asiento, agarre…). **Registrar una sesión pasada** y cambiar la fecha de una sesión. Botones − y + con el salto real de tu material, la serie que toca señalada y las tres últimas veces al tocar «Última vez» |
| **Ejercicios** | 201 fichas: vídeo dentro de la app (74, o «Poner mi vídeo») o animación propia (124), imagen de inicio y de final, mapa del cuerpo para buscar tocando, tres claves, «Qué trabaja» con el dibujo del cuerpo y un error que evitar, alternativas e historial. Buscador por palabras sueltas, sinónimos y erratas. Ejercicios propios con su foto y su vídeo. Cardio en minutos |
| **Progreso** | Tres vistas (Entrenamiento, Ejercicios, Cuerpo); **revisión de cada músculo** con lo que has apuntado (series, días, evolución, dificultad y molestias) para decidir si seguir igual o cambiar una serie; **reparto muscular** realizado por semana (lunes–domingo) y planificado; constancia semanal, calendario, series directas e indirectas por región con el origen de cada cifra (tronco por tiempo aparte), días desde el último entrenamiento de cada músculo, evolución por ejercicio con tabla accesible, récords con criterio explícito, 1RM estimado solo cuando procede, peso corporal, **medidas corporales** con gráfico y **fotos de progreso** opcionales (solo en el dispositivo, con comparación). Resumen al terminar cada sesión con duración, series, repeticiones, récords, comparación con la vez anterior y **calorías en rango aproximado** (3,5–5 MET). |
| **Pesas, cardio y calistenia** | Opcional: atleta híbrido, calistenia, resistencia u objetivo propio, con un nivel para cada disciplina. Plan combinado que se puede reorganizar, cardio con ritmo y esfuerzo, cronómetro de intervalos, movilidad, saltos y «Rendimiento». Quien solo quiere pesas no nota nada. |
| **Fases y técnicas** | Fases del programa (Aprendizaje → Consolidación → Progresión) con revisión propuesta por constancia real, que no cambia tu experiencia declarada. Readaptación ofrecida tras 21 días sin entrenar. **Series descendentes y rest-pause** registradas tramo a tramo (cada uno con su carga, repeticiones y pausa reales) y **superseries** con transición y descanso de la ronda. Propuestas opcionales solo con tu consentimiento; las técnicas no son necesarias para progresar. |
| **Aprender** | 23 textos de cinco frases (cuántas series, repeticiones, descanso, cómo crece un músculo, comer y dormir, elegir reparto…) y biblioteca de fuentes que dice qué parte se leyó de cada estudio. Funcionan sin conexión; los enlaces requieren internet. |
| **Datos** | Hoy dice «Lista sin conexión» cuando la app y los vídeos e imágenes de tu rutina están guardados, o cuántos faltan; copia completa (.json formato 6, fotos solo si lo eliges) y registros (.csv), restauración con vista previa (fusionar o reemplazar, en una transacción), recordatorio de copia, demostraciones descargables y borrables, datos de ejemplo separados. |

## Usarla en el iPhone

1. Abre **https://breoganrozasr-web.github.io/App-ejercicios/** en **Safari**.
2. Botón **Compartir** → **Añadir a pantalla de inicio**.
3. Ábrela desde el icono. Tras la primera carga funciona sin conexión.
4. Los vídeos e imágenes de tu rutina se guardan solos con conexión, para verlos en un gimnasio sin cobertura.
5. Haz copias de vez en cuando: Ajustes → Copia de seguridad → Exportar (en iPhone se abre el menú Compartir para guardarla en Archivos).

> **Tus datos viven en ese navegador o app instalada.** No se sincronizan entre dispositivos. Otra dirección web, otro navegador o borrar los datos de Safari = base de datos distinta o vacía. Para cambiar de móvil: exporta la copia y restáurala en el nuevo (Ajustes → Copia de seguridad).

## Desarrollo

Requisitos: Node 22 y npm.

```bash
npm install
npm run dev          # servidor de desarrollo (sin service worker)
npm test             # pruebas unitarias e integración (Vitest + fake-indexeddb)
npm run build        # comprobación de tipos + build de producción en dist/
npm run preview      # sirve dist/ en http://localhost:4173 (con service worker)
npm run e2e          # pruebas end-to-end (Playwright, Chromium emulando iPhone; con WebKit y la PWA real, ver docs/PRUEBAS.md)
```

Estructura:

```
src/domain/        reglas puras: tipos, catálogo (fichas, vídeos e imágenes), motor (generator, templates, contribution, prescription, progression, analysis, scope), técnicas (bloques y superseries), programa (fases), contenidos de Aprender, récords
src/data/          persistencia IndexedDB (Dexie): esquema versionado, repositorio, copias/CSV, caché de demos, datos de ejemplo
src/ui/            interfaz React: pantallas, componentes, enrutado por hash, PWA
public/media/ek/   dibujos de línea en WebP (Everkinetic, CC BY-SA 4.0)
public/media/rd/   dibujos en color en WebP (RepDB, solo uso dentro de la app)
public/media/vd/   vídeos cortos (wger, CC BY-SA 4.0; FitnessScape, CC BY 3.0)
scripts/           build_media.py, build_repdb_media.py y build_video_media.py: regeneran dibujos, vídeos y manifiestos
docs/              evidencia, licencias, estado, pruebas, formato de copia
tests/unit, tests/e2e
```

## Publicación gratuita

Se publica con **GitHub Pages** (gratis, sin cuentas nuevas) mediante `.github/workflows/deploy-pages.yml`, que se ejecuta en cada push a `main` (y a mano desde Actions): instala, pasa las pruebas, construye con la subruta del repositorio y despliega.

Requisitos que solo puede cambiar la persona propietaria en la web de GitHub (una vez):
1. GitHub Pages gratuito solo publica repositorios **públicos**: Settings → General → Danger Zone → Change visibility → Public. Antes se revisaron archivos e historial (sin credenciales ni datos personales; el correo del commit inicial se sustituyó por la dirección privada de GitHub).
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.

URL: `https://breoganrozasr-web.github.io/App-ejercicios/` (HTTPS, necesario para instalarla y usarla sin conexión).

Alternativas si prefieres mantener el repositorio privado (requieren crear una cuenta gratuita, sin tarjeta, en el servicio): Cloudflare Pages o Netlify, subiendo la carpeta `dist/` generada con `npm run build`. Servirla desde tu ordenador por la red local (http://192.168…) **no** sirve para instalarla en el iPhone: el service worker exige HTTPS.

## Coste

- **Funcionamiento de la app: 0 €/mes.** Sin servidor, sin base de datos remota, sin API de pago, sin IA en ejecución, sin analítica ni publicidad. GitHub Pages es gratuito para repositorios públicos.
- **Desarrollo con Claude:** coste aparte de tu plan de Claude; no afecta al funcionamiento de la app.

## Licencias

Código: MIT. Vídeos: Goulart ([wger](https://wger.de/)), CC BY-SA 4.0, y FitnessScape ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Half_rack_resistance_exercise_workout.webm)), CC BY 3.0; recortados y sin sonido. Dibujos en color: [Exercise data by RepDB (repdb.co)](https://repdb.co/), RepDB Free Tier License v1.0: solo los que usa la app; no se pueden redistribuir como conjunto. Dibujos de línea: Everkinetic (Greg Priday), CC BY-SA 4.0, adaptados (ver [docs/CONTENIDOS_Y_LICENCIAS.md](docs/CONTENIDOS_Y_LICENCIAS.md) y `public/LICENSES/`). Letras Barlow Condensed e Inter (OFL). Iconos Lucide (ISC).

## Aviso

Forja ofrece puntos de partida razonables (valores iniciales propios, apoyados en principios generales de la literatura; no cifras óptimas demostradas), no un programa médico ni promesas de resultados. Con dolor, lesiones, enfermedad, embarazo o en menores, consulta a profesionales cualificados; la app limita sus recomendaciones en esos casos.
