# Brasa Plus · estado punto por punto

Versión **1.15.0** (27/12/2026), motor 2.6.1, copia formato 5, esquema 4. Rama `claude/brasa`. El encargo y las capturas de referencia están fuera del repositorio.

Estados: Pendiente · En desarrollo · Implementado · Verificado (con pruebas en Chromium y WebKit para Linux) · Publicado · Bloqueado. **Nada se ha comprobado en un iPhone físico.**

## Correcciones

| | Qué | Estado | Prueba |
|---|---|---|---|
| BR01 | «Deshacer» no tapa «Terminar» | @E | `brasa.spec` |
| BR02 | Desmarcar la única serie quita su descanso | @E | `brasa.spec` |
| BR03 | Deshacer «Hacer después» conserva lo escrito después | @E | `brasa.spec` |
| BR04 | Al continuar se ve la serie que toca | @E | `brasa.spec` |
| 3.1–3.2 | Contraste de «Hay una propuesta más nueva» y «Lista sin conexión» | @E | `contraste.spec` |
| 3.3 | Con algo a medias, una sola acción principal | @E | `contraste.spec` |
| 3.4 | Contraste AA general, medido con los colores pintados | @E | `contraste.spec` (23 pantallas × 9 aspectos) |

## Entrenamiento

| | Qué | Estado | Prueba |
|---|---|---|---|
| E01 | Cabecera, propuesta y registro, anterior por serie, calentamiento plegable, un toque | @E | `brasaplus`, `entreno16`, `extras19` |
| E02 | Ajuste rápido y hoja de peso con discos; una serie o las pendientes | @E | `brasaplus`, `brasa` |
| E03 | Descanso, «Equipo ocupado», hacer después, hacer ahora, sustituir | @E | `brasaplus`, `motor2` |
| E04 | Resumen final con marcas y una diferencia comparable | @E | `brasaplus`, `brasa_progreso.test` |

## Pantallas

Hoy, Rutinas (lista, ficha, editor, propuesta, plantillas y comparador), Ejercicios, Ficha, Progreso (resumen, ejercicios, cuerpo, calendario, objetivos, año, comparar, músculo, fase), Ajustes, Gimnasios, Perfil, Bienvenida y Aprender: **@E**. Las vigilan `pantallas19` (375, 390 y 430, claro y oscuro, texto normal y al 200 %), `layout` y `contraste`.

## Las 22 mejoras

| | Qué | Dónde está | Estado | Prueba |
|---|---|---|---|---|
| M01 | Varios gimnasios | Ajustes → Mis gimnasios; Hoy, si hay más de uno | @E | `brasa_sesion.test`, `brasaplus` |
| M02 | Máquinas concretas | Entreno → menú del ejercicio; ficha → Mi máquina | @E | `brasa_sesion.test`, `brasaplus` |
| M03 | Ajustes y foto de la máquina | La misma hoja | @E | `brasa_sesion.test`, `brasaplus` |
| M04 | Repetir una sesión | Resumen de una sesión; Hoy → Más formas de entrenar | @E | `brasa_sesion.test`, `brasaplus` |
| M05 | Tiempo que queda y hora de salida | Hoy y cabecera del entreno | @E | `brasa_sesion.test`, `brasaplus` |
| M06 | Tengo prisa | Hoy → Más formas de entrenar; hoja de la sesión | @E | `brasa_sesion.test`, `brasaplus` |
| M07 | Cronómetro del ejercicio | Ejercicios por tiempo | @E | `brasa_sesion.test`, `brasaplus` |
| M08 | Récords por repeticiones exactas | Ficha → Mi historial; Progreso → Ejercicios | @E | `brasa_progreso.test`, `brasaplus` |
| M09 | Objetivos | Progreso → Objetivos; ficha | @E | `brasa_progreso.test`, `brasaplus` |
| M10 | Tres veces igual | Progreso → Ejercicios; ficha; entreno | @E | `brasaplus`, `progresion.test` |
| M11 | Comparar rutinas | Progreso → Comparar rutinas | @E | `brasa_progreso.test`, `brasaplus` |
| M12 | Resumen de semana y mes | Progreso | @E | `brasa_progreso.test`, `brasaplus` |
| M13 | Comparar fotos | Progreso → Cuerpo | @E | `brasaplus` |
| M14 | Previsto y hecho por músculo | Progreso → mapa o resumen → músculo | @E | `brasa_progreso.test`, `brasaplus` |
| M15 | Un consejo con sus datos | Hoy | @E | `brasa_progreso.test`, `brasaplus` |
| M16 | Marca al guardar | Entreno | @E | `brasaplus` |
| M17 | Imagen para compartir | Resumen de una sesión | @E | `brasa_progreso.test`, `brasaplus` |
| M18 | Calendario de constancia | Progreso → calendario | @E | `brasa_progreso.test`, `brasaplus` |
| M19 | Color de acento | Ajustes → Aspecto | @E | `contraste`, `brasaplus` |
| M20 | Negro puro | Ajustes → Aspecto | @E | `contraste`, `brasaplus` |
| M21 | Tu año | Progreso → Tu año | @E | `brasa_progreso.test`, `brasaplus` |
| M22 | Compartir y traer una rutina | Rutina → más opciones; Rutinas → arriba a la derecha | @E | `brasa_progreso.test`, `brasaplus` |

## Migración, copias y publicación

@FINAL
