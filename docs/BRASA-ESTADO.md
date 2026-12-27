# Brasa Plus · estado punto por punto

Versión **1.15.1** (27/12/2026), motor 2.6.1, copia formato 5, esquema 4. Rama `claude/brasa`. El encargo y las capturas de referencia están fuera del repositorio.

Estados: Pendiente · En desarrollo · Implementado · Verificado (con pruebas en Chromium y WebKit para Linux) · Publicado · Bloqueado. **Nada se ha comprobado en un iPhone físico.**

## Correcciones

| | Qué | Estado | Prueba |
|---|---|---|---|
| BR01 | «Deshacer» no tapa «Terminar» | Verificado | `brasa.spec` |
| BR02 | Desmarcar la única serie quita su descanso | Verificado | `brasa.spec` |
| BR03 | Deshacer «Hacer después» conserva lo escrito después | Verificado | `brasa.spec` |
| BR04 | Al continuar se ve la serie que toca | Verificado | `brasa.spec` |
| 3.1–3.2 | Contraste de «Hay una propuesta más nueva» y «Lista sin conexión» | Verificado | `contraste.spec` |
| 3.3 | Con algo a medias, una sola acción principal | Verificado | `contraste.spec` |
| 3.4 | Contraste AA general, medido con los colores pintados | Verificado | `contraste.spec` (23 pantallas × 9 aspectos) |

## Entrenamiento

| | Qué | Estado | Prueba |
|---|---|---|---|
| E01 | Cabecera, propuesta y registro, anterior por serie, calentamiento plegable, un toque | Verificado | `brasaplus`, `entreno16`, `extras19` |
| E02 | Ajuste rápido y hoja de peso con discos; una serie o las pendientes | Verificado | `brasaplus`, `brasa` |
| E03 | Descanso, «Equipo ocupado», hacer después, hacer ahora, sustituir | Verificado | `brasaplus`, `motor2` |
| E04 | Resumen final con marcas y una diferencia comparable | Verificado | `brasaplus`, `brasa_progreso.test` |

## Pantallas

Hoy, Rutinas (lista, ficha, editor, propuesta, plantillas y comparador), Ejercicios, Ficha, Progreso (resumen, ejercicios, cuerpo, calendario, objetivos, año, comparar, músculo, fase), Ajustes, Gimnasios, Perfil, Bienvenida y Aprender: **Verificado**. Las vigilan `pantallas19` (375, 390 y 430, claro y oscuro, texto normal y al 200 %), `layout` y `contraste`.

## Las 22 mejoras

| | Qué | Dónde está | Estado | Prueba |
|---|---|---|---|---|
| M01 | Varios gimnasios | Ajustes → Mis gimnasios; Hoy, si hay más de uno | Verificado | `brasa_sesion.test`, `brasaplus` |
| M02 | Máquinas concretas | Entreno → menú del ejercicio; ficha → Mi máquina | Verificado | `brasa_sesion.test`, `brasaplus` |
| M03 | Ajustes y foto de la máquina | La misma hoja | Verificado | `brasa_sesion.test`, `brasaplus` |
| M04 | Repetir una sesión | Resumen de una sesión; Hoy → Más formas de entrenar | Verificado | `brasa_sesion.test`, `brasaplus` |
| M05 | Tiempo que queda y hora de salida | Hoy y cabecera del entreno | Verificado | `brasa_sesion.test`, `brasaplus` |
| M06 | Tengo prisa | Hoy → Más formas de entrenar; hoja de la sesión | Verificado | `brasa_sesion.test`, `brasaplus` |
| M07 | Cronómetro del ejercicio | Ejercicios por tiempo | Verificado | `brasa_sesion.test`, `brasaplus` |
| M08 | Récords por repeticiones exactas | Ficha → Mi historial; Progreso → Ejercicios | Verificado | `brasa_progreso.test`, `brasaplus` |
| M09 | Objetivos | Progreso → Objetivos; ficha | Verificado | `brasa_progreso.test`, `brasaplus` |
| M10 | Tres veces igual | Progreso → Ejercicios; ficha; entreno | Verificado | `brasaplus`, `progresion.test` |
| M11 | Comparar rutinas | Progreso → Comparar rutinas | Verificado | `brasa_progreso.test`, `brasaplus` |
| M12 | Resumen de semana y mes | Progreso | Verificado | `brasa_progreso.test`, `brasaplus` |
| M13 | Comparar fotos | Progreso → Cuerpo | Verificado | `brasaplus` |
| M14 | Previsto y hecho por músculo | Progreso → mapa o resumen → músculo | Verificado | `brasa_progreso.test`, `brasaplus` |
| M15 | Un consejo con sus datos | Hoy | Verificado | `brasa_progreso.test`, `brasaplus` |
| M16 | Marca al guardar | Entreno | Verificado | `brasaplus` |
| M17 | Imagen para compartir | Resumen de una sesión | Verificado | `brasa_progreso.test`, `brasaplus` |
| M18 | Calendario de constancia | Progreso → calendario | Verificado | `brasa_progreso.test`, `brasaplus` |
| M19 | Color de acento | Ajustes → Aspecto | Verificado | `contraste`, `brasaplus` |
| M20 | Negro puro | Ajustes → Aspecto | Verificado | `contraste`, `brasaplus` |
| M21 | Tu año | Progreso → Tu año | Verificado | `brasa_progreso.test`, `brasaplus` |
| M22 | Compartir y traer una rutina | Rutina → más opciones; Rutinas → arriba a la derecha | Verificado | `brasa_progreso.test`, `brasaplus` |

## Migración, copias y publicación

| | Estado | Detalle |
|---|---|---|
| Base: esquema 3 → 4 | Verificado | Cuatro tablas nuevas y vacías. Actualización real con un entrenamiento abierto desde 1.5, 1.10, 1.11, 1.12, 1.13 y 1.14, en Chromium y WebKit: sesiones, series, rutinas y perfil idénticos |
| Copia: formato 4 → 5 | Verificado | Las de 1.5 a 1.14 se restauran en un móvil limpio. Una de la 1.15 en la 1.14: la rechaza con un mensaje y no toca nada |
| Publicación | Publicado | 1.15.1 en GitHub Pages, comprobada en la dirección real |

## Pendiente de verdad

- Probarla en un iPhone físico: teclado, sonido, menú de compartir con la imagen, foto con la cámara y VoiceOver.
- Lo que ya estaba pendiente antes de Brasa sigue en [ESTADO.md](ESTADO.md) (importar de Lyfta, vídeos propios que faltan).

