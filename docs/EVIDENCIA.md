# Evidencia científica y decisiones del motor de rutinas

Versión vigente del motor: **2.5.1** (16 de diciembre de 2026, `src/domain/engine/params.ts`). App 1.12. La 2.5.0 cambia las sugerencias de peso y la 2.5.1 añade un caso; lo que propone el generador es lo mismo que en la 2.4.0 (`PROPOSAL_VERSION`).
Las rutinas guardadas conservan la versión del motor con la que se crearon (`engineVersion` y `plan` en cada versión de rutina): las reglas nuevas solo se aplican a propuestas y versiones nuevas aceptadas; las sesiones pasadas no cambian.

## Revisión del 16 de diciembre de 2026: peso, esfuerzo, series y progresión

**Quién hizo qué.** La búsqueda la hizo ChatGPT el 16/12/2026 (revisión dirigida en PubMed, PMC, revistas y repositorios; no es una revisión sistemática ni un GRADE formal) y la entregó como D01–D27 y V01–V03. Claude, el mismo día: 1) buscó cada una por DOI o PMID en Europe PMC para no repetir fichas; 2) abrió el texto de las que son de acceso abierto y leyó los apartados que se indican; 3) comprobó las cifras que se citan aquí. **Lectura íntegra: no consta en ninguna.** No hay revisión por pares, ni de un entrenador, ni clínica. Las muestras de varias revisiones se solapan: no se suman.

Alcance de la consulta de Claude (16/12/2026): **TA** = texto abierto en Europe PMC, leídos los apartados que se dicen; **PÁG** = página del artículo consultada con una herramienta que la resume; **RES** = solo el resumen publicado. «ChatGPT declara» recoge lo que dice el encargo; Claude no puede comprobarlo.

### Equivalencias: ninguna ficha repetida

| Encargo | Ya estaba en la app como | Comprobado por |
|---|---|---|
| D01 | E1 (también F01, S01 de 1.5 y S1) | DOI 10.1249/MSS.0000000000003897 · PMID 41843416 |
| D02 | E2 (F04) | DOI 10.1136/bjsports-2023-106807 · PMID 37414459 |
| D03 | F11 | PMID 41276164 · PMC12927080 |
| D09 | E4 (F05) | DOI 10.1007/s40279-024-02069-2 · PMID 38970765 |
| D11 | E5 (F06, S4) | DOI 10.1080/02640414.2024.2321021 · PMID 38393985 |
| D14 | E3 (F02, S2) | DOI 10.1007/s40279-025-02344-w · PMID 41343037 |
| D17 | E6 (F07, S5) | DOI 10.3389/fspor.2024.1429789 · PMID 39205815 |
| D20 | F21 | DOI 10.1519/JSC.0000000000005302 · PMID 42709703 |
| D21 | F16 | DOI 10.7717/peerj.18904 · PMID 39959841 |
| D22 | R1 | DOI 10.1186/s40798-023-00620-5 · PMID 37523092 |
| D23 | R2 **y F20** | DOI 10.1007/s40279-025-02176-8 · PMID 39903375. Quedaba pendiente saber si R2 y F20 eran la misma: lo son, y F20 ya no se enseña aparte |
| D25 | R3 | DOI 10.1007/s40279-026-02428-1 · PMID 41951916 |
| D26 | R5 | DOI 10.3390/jfmk11010080 · PMID 41718208 |
| V01 | E17 (S12) | PMID 43155272. Ya no es solo un borrador: se publicó el 8/12/2026 |
| D04–D08, D10, D12, D13, D15, D16, D18, D19, D24, D27, V02, V03 | **Nuevas** (16) | DOI o PMID en Europe PMC, salvo D12, D15 y D18, que no están allí y se comprobaron en su página o en el repositorio de su universidad |

### Matriz por pregunta

| Pregunta | Respuesta breve | Confianza | Muestra y fecha de publicación | Enlace | Sección consultada y alcance | Límites |
|---|---|---|---|---|---|---|
| ¿Qué repeticiones para ganar músculo? | Rangos muy distintos sirven si la serie cuesta. 6–8, 8–10 y 8–12 son opciones prácticas, no una ventaja demostrada de una sobre otra | Media en el principio; baja para elegir una cifra | D02: 119 estudios en la red de músculo, 6/7/2023. D04: 14 entrenados, 9 semanas, 19/8/2025. D07: 7 parejas de gemelos, 13 semanas, 14/12/2026. D08: 8 estudios y 195 personas, 6/10/2026 | [D02](https://doi.org/10.1136/bjsports-2023-106807) · [D04](https://doi.org/10.1152/japplphysiol.00353.2025) · [D07](https://doi.org/10.1186/s13102-026-02343-y) · [D08](https://doi.org/10.3389/fphys.2026.1953601) | D02 y D04: RES. D07: TA, resumen, discusión y límites. D08: TA, resumen, límites y conclusión | D07 no permite decir ni ganador ni equivalencia, no tiene grupo de control, se registró después de hacerse y el grupo de 20 movió más kilos. En D08 todos los intervalos incluyen el cero y no hay datos entre el 53 y el 70 % |
| ¿Y para subir la marca? | Practicar ese levantamiento con mucho peso | Alta | D01: 137 revisiones, 5/3/2026. D02: 178 estudios en la red de fuerza | [D01](https://doi.org/10.1249/MSS.0000000000003897) | D01: leído el 15/12/2026 (copia en PDF). D02: RES | El ejercicio importa: en D04 la ventaja del peso alto salió en el de una articulación y no en el de varias |
| ¿Se pueden pasar los kilos de un rango a otro? | No con una tabla fija: al 80 % salen de media 13,1 repeticiones en prensa (IC 95 % 9,8–17,5) y 8,8 en banca (7,7–10,1) | Alta para no usar una tabla universal | D05: 952 pruebas, 7289 personas, 269 estudios, 4/10/2023 | [D05](https://doi.org/10.1007/s40279-023-01937-7) | TA: resumen, parte de la discusión y límites | Los intervalos son de la media, no de una persona |
| ¿Hay que llegar al límite? | No. Parar antes dio algo más de fuerza (0,24; IC 0,06 a 0,42) y sin diferencia clara en músculo (−0,15; IC −0,39 a 0,09) | Media | D10: 20 ensayos, 556 personas, 6/7/2026. D11: 18 entrenados. D09: metarregresión exploratoria, 6/7/2024. V03: 19 entrenados, 19/8/2026 | [D10](https://doi.org/10.1186/s13102-026-01861-z) · [D11](https://doi.org/10.1080/02640414.2024.2321021) · [D09](https://doi.org/10.1007/s40279-024-02069-2) · [V03](https://pubmed.ncbi.nlm.nih.gov/42617172/) | D10: TA, resultados, discusión, límites y conclusión. D11: leído el 15/12/2026. D09 y V03: RES | Con el volumen igualado, la ventaja de fuerza incluye el cero (0,21; −0,03 a 0,45). Son unidades estandarizadas, no porcentajes. D09 sí asocia acercarse al fallo con más músculo, con un RIR reconstruido |
| ¿Es fiable el RIR? | Es una estimación que mejora con la práctica. El primer día el error medio iba de 1,2 a 4,6 repeticiones; se acierta más con 2 que con 4 y en banca que en prensa | Media | D13: 26 personas, seis sesiones en seis semanas, 20/8/2026. D12: 31 entrenados, 10 semanas, 2025 | [D13](https://doi.org/10.1186/s13102-026-01997-y) · [D12](https://doi.org/10.1007/s42978-025-00338-8) | D13: TA, resultados, discusión y conclusión. D12: PÁG | Muestras pequeñas; en D13 la prensa siempre iba primero y todas las series llegaban al fallo, cosa que la app no pide |
| ¿Dos o tres series? | Una más suele sumar algo, cada vez menos. Ninguno de estos estudios compara justo dos con tres | Media en la tendencia; baja en la cifra | D16: 34 hombres entrenados, 1, 3 o 5 series por ejercicio tres días por semana, 8 semanas, enero de 2019. D14: 67 estudios, 2058 personas, 4/12/2025 | [D16](https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131/) · [D14](https://doi.org/10.1007/s40279-025-02344-w) | D16: TA, resumen y límites. D14: leído el 15/12/2026 | En D16 una serie por ejercicio no era una serie semanal por músculo |
| ¿Más series por ser avanzado? | No por defecto. Deportistas con 1,5 veces las series no mejoraron más | Baja-media | D15: 27 hombres deportistas, 10 + 7 semanas, 2026. D24: revisión narrativa, 2/11/2026 | [D15](https://doi.org/10.1007/s42978-026-00387-7) · [D24](https://doi.org/10.3390/jfmk11040454) | D15: PÁG (copia del repositorio de la universidad). D24: TA, resumen y límites | **Partían de unas 40 series semanales por músculo y subieron a unas 60**: no dice nada de pasar de 8 a 12. Potencia solo para diferencias medianas o grandes. El árbol de decisiones de D24 está sin comprobar, según sus autores |
| ¿Cuántos días por músculo? | Con las mismas series, importa poco para el músculo y algo más para la fuerza | Media | D14 | [D14](https://doi.org/10.1007/s40279-025-02344-w) | Leído el 15/12/2026 | El 0,5 de las series en las que el músculo ayuda es un supuesto del modelo |
| ¿Cuánto descanso? | Más de un minuto parece algo mejor para el músculo. Para la fuerza no hay un ganador ni se ha demostrado que dé igual | Baja-media | D17: 9 estudios, 14/8/2024. D18: 21 ensayos (10 en los cálculos), búsqueda del 8/9/2026, 1/12/2026 | [D17](https://doi.org/10.3389/fspor.2024.1429789) · [D18](https://doi.org/10.3389/fphys.2026.2032957) | D17: leído el 15/12/2026. D18: PÁG | En D18 «más» y «menos» son relativos a cada ensayo (de 20 a 300 s). Tren superior 0,12 (−0,60 a 0,85); inferior 0,23 (−0,36 a 0,81) |
| ¿Subir peso o subir repeticiones? | Las dos maneras sirven | Media; baja para la regla exacta de la app | D19: lo terminaron 38 personas con experiencia, 8 semanas de pierna, 30/9/2022. E10: resumen | [D19](https://doi.org/10.7717/peerj.14142) · [E10](https://doi.org/10.1055/a-2256-5857) | D19: TA, resumen, participantes y límites | No prueba la doble progresión ni el tren superior |
| ¿Con cuánto peso como poco? | Con poco también se progresa si la serie cuesta; el 20 % del máximo se quedó corto en un ensayo | Media; baja para un corte | D06: revisión narrativa, 12/5/2023. D27: 30 hombres, 12 semanas, 22/3/2018 | [D06](https://doi.org/10.1186/s40798-023-00578-4) · [D27](https://doi.org/10.1080/17461391.2018.1450898) | RES las dos | No hay una frontera universal |
| ¿Despacio, recorrido parcial, técnicas? | Ninguna gana por sistema: lento frente a rápido, 0,09 (−0,04 a 0,22) a favor de lo rápido; las parciales con el músculo estirado, como el recorrido completo; las técnicas ahorran tiempo | Media en que no hace falta imponerlas | D20: 14 estudios, 1/12/2025. D21: 30 entrenados, 8 semanas, 12/2/2025. D22: 6 estudios, 31/7/2023. D23: 19 estudios, 4/2/2025. D25: red bayesiana, 8/4/2026. D26: 23 estudios, 16/2/2026 | [D20](https://doi.org/10.1519/JSC.0000000000005302) · [D21](https://doi.org/10.7717/peerj.18904) · [D22](https://doi.org/10.1186/s40798-023-00620-5) · [D23](https://doi.org/10.1007/s40279-025-02176-8) · [D25](https://doi.org/10.1007/s40279-026-02428-1) · [D26](https://doi.org/10.3390/jfmk11010080) | D20 y D25: RES. D21 y D26: TA, resumen y límites. D22 y D23: consulta anterior por apartados | D25 y D26 no coinciden en la fuerza: agrupan los métodos de forma distinta |
| ¿Por qué crece? | Por la tensión repetida en las fibras; ni la congestión ni los picos de hormonas lo predicen | Media | D03: revisión de mecanismos, 21/11/2025 | [D03](https://pmc.ncbi.nlm.nih.gov/articles/PMC12927080/) | TA: puntos destacados | De un mecanismo no se deduce una dosis |
| Para vigilar, sin regla | Series por sesión (V01: la ventaja deja de ser clara hacia 11 para músculo y 2 para fuerza, con un umbral elegido por los autores) y brazo con 20–30 repeticiones (V02) | Baja | V01: 8/12/2026. V02: 201 personas sin experiencia, 22/6/2026 | [V01](https://pubmed.ncbi.nlm.nih.gov/43155272/) · [V02](https://pubmed.ncbi.nlm.nih.gov/42319300/) | RES | Ni el 2 ni el 11 están programados en ningún sitio |

### De la evidencia a la app: qué cambia y qué se mantiene

Las cifras son decisiones de producto revisables. Los estudios apoyan la dirección, no estos números.

| Regla de Forja | Antes (1.10) | Ahora (1.11 y 1.12) | Fundamento | Prueba |
|---|---|---|---|---|
| Un RIR conocido por debajo del objetivo | Si faltaba otro, se perdía: con 0/vacío/2 ofrecía 42,5 | Manda sobre los vacíos: se repite y no hay opción de subir | Diseño; D10, D11 y D13 | `progresion111` 03 y 04 |
| Un 0 anotado | Con un objetivo de mínimo 0 podía subir | Nunca sube solo | Diseño; D10 y D11 | `progresion111` 07 |
| Rango completo sin saber el margen | Proponía 42,5 y el ✓ lo guardaba | Se queda 40. «Probar 42,5 kg» es un botón aparte que no marca ninguna serie | Diseño; D13 (es una estimación) | `progresion111` 05, 06 y 14; e2e «Sin saber el margen» |
| Pesos distintos en las series | Subía desde el más bajo | Cada fila conserva el suyo y no hay una subida común; con grupos, cada uno decide por separado | Diseño | `progresion111` 08 |
| Estancamiento | Comparaba sumas aunque cambiara el número de series | Tres veces comparables de verdad (series, rango, margen pedido, máquina, lados, kilos) y en días distintos. Es una invitación a revisar, con un solo cambio cada vez | Diseño; D19 y E10 | `progresion111` 11 y 12 |
| Pausa de un ejercicio | Más de 21 días | 21 o más, también si se rechaza la vuelta gradual | Diseño: ningún estudio da un día de corte | `progresion111` 16; e2e «A los 20 días» |
| Repeticiones que se proponen | Las de esa serie, salvo con grupos | Las de esa serie siempre que el peso sea el mismo; con otro peso u otro rango, el principio del rango. Botones −1 y +1 | D19 | e2e «12/11/10» |
| Otro rango u otra máquina | Salían los kilos de la última vez | No se proponen: el rango nuevo lleva su cuenta | D05 | `progresion111` 18 |
| Día flojo | La subida seguía puesta y se avisaba dentro del «por qué» | Se repite el peso; subir es la opción | Diseño | e2e «Un día flojo» |
| Después de una molestia | Salía el mismo peso | Se enseña, pero lo eliges tú | Diseño, prudencia | `progresion111` «tras una molestia» |
| Por debajo del rango | Repetir | Repetir o bajar un paso, a elegir | Diseño | `progresion111` 15 |
| Un dato borrado a propósito | Volvía a salir la propuesta | Se queda en blanco, también al recargar | Diseño | `progresion111` «Filas»; e2e |
| Una serie olvidada, corregida en Progreso | Al deshacer quedaba hecha y sin kilos | Cuenta una vez y se deshace entera | Diseño | `progresion111` 10 |
| Tres series por lado | Anotadas por lados contaban seis | Cuentan tres | Diseño | `progresion111` 10 |
| De dónde salen las series | En rutinas generadas y editadas no se sabía | Plantilla, reparto de la semana, adaptación o cambio tuyo; si no consta, «Tu plan tiene 2 series» | Diseño | `series111` |
| «¿Y con una serie más?» | Un músculo y los minutos | Todos los principales, los minutos recalculados y el aviso si no conviene ahora | D14, D15 y D16 | `series111`; e2e |
| Repeticiones en ejercicios principales (1.12) | No existía: había que editar cada ejercicio | Opcional, en la rutina: 6–8, 8–10 u 8–12 en multiarticulares con peso. Los que aún está conociendo salen sin marcar. Con vista previa, versión nueva y sin pasar kilos entre rangos. Se dice que es por comodidad | D02, D04, D07 y D08 (no hay un rango ganador); D05 (los kilos no se trasladan); lo demás, diseño | `repeticiones112` (unitarias y e2e) |
| Saltos de más del 10 % | Los decide la persona | **Se mantiene**; el botón ya está a la vista | Aviso de producto, no un límite de seguridad | `progresion111` 15 |
| Topes de 8 y 12 series directas en la propuesta | — | **Se mantienen**. Llegar a 7 no es «insuficiente» | Decisión de producto | `generador18` |
| RIR 3–4 aprendiendo, 2–3 en básicos, 1–3 en accesorios | — | **Se mantiene** | D10, D11 y D12 | existentes |
| Descansos de partida (120–180 s en compuestos, 60–120 en el resto) | — | **Se mantienen**, con +30 y +60 | D17 y D18 | existentes |
| Las 38 plantillas y sus rangos | — | **Se mantienen**: la matriz de arriba no justifica migrarlas | — | `plantillas18` |
| Tipo de fibras, «músculo ganado», recuperación en % | — | **No existen ni se añaden** | D07 y D08 no lo permiten | — |

### Los dos relojes de 21 días

Son dos preguntas distintas y por eso hay dos fechas. Las dos cuentan días del calendario local: ni la medianoche ni el cambio de hora suman o quitan uno.

| | Pausa general | Pausa de un ejercicio |
|---|---|---|
| Pregunta | ¿Llevas tiempo sin entrenar? | ¿Llevas tiempo sin hacer ESTE ejercicio? |
| Dónde | `program.ts`, `readaptationGapDays` | `progression.ts`, `RETURN_AFTER_DAYS` |
| Desde | El último día válido (al menos el 70 % de las series), de cualquier ejercicio | La última vez que se hizo, aunque la sesión quedara a medias o fuera con otro rango |
| A partir de | 21 días | 21 días (antes, 22) |
| Qué hace | Ofrece cuatro días con la mitad de las series. Solo si lo aceptas | No propone peso: enseña el último con su fecha |
| Si dices que no, o que has entrenado fuera | No insiste ni cambia las series | Sigue sin proponer peso hasta que lo hagas una vez |
| Fundamento | Regla de producto | Regla de producto. No se supone ninguna pérdida de músculo |

### Dudas que siguen abiertas

- Cuál es la mejor cifra de repeticiones, RIR, series o segundos para una persona concreta. Nada de lo leído la da.
- Si la regla exacta de subir al completar el rango (doble progresión) es mejor que otras. No se ha ensayado.
- Dos series frente a tres con el resto igual, en personas entrenadas.
- D25 y D26 no coinciden sobre si agrupar técnicas da más fuerza.
- V02 (más brazo con 20–30 repeticiones) contradice a otros trabajos: habrá que leer el artículo completo.
- D04, D09, D20, D27, V01, V02 y V03 no son de acceso abierto: solo se ha leído el resumen.

## Revisión del 15 de diciembre de 2026: cómo crece el músculo

Síntesis preparada por ChatGPT (S1–S12) y contrastada por Claude el mismo día con los textos que se pudieron abrir. «Leído» quiere decir que la herramienta de lectura recorrió el texto de la página (hasta 100 000 caracteres por artículo, sin la lista final de referencias) y extrajo las cifras que se citan; **no** es una revisión sistemática propia, ni por pares, ni de un entrenador, ni clínica. La certeza es una valoración para decidir en la app, no un GRADE formal.

### Fuentes

| Código | Publicación | Acceso el 15/12/2026 | Coincide con |
|---|---|---|---|
| S1 | Currier et al., posición del ACSM. *Med Sci Sports Exerc* 2026;58(4):851–872. [10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897). 137 revisiones, más de 30 000 adultos sanos | Leído (copia en PDF) | E1, F01, S01 de 1.5 |
| S2 | Pelland et al., *Sports Med* 2025. [10.1007/s40279-025-02344-w](https://doi.org/10.1007/s40279-025-02344-w). 67 estudios, 2058 personas (79 % hombres, 25 años de media) | Leído (copia en PDF) | Nueva lectura completa |
| S3 | Schoenfeld et al., *Sports* 2021;9(2):32. [10.3390/sports9020032](https://doi.org/10.3390/sports9020032). Revisión narrativa | Leído | — |
| S4 | Refalo et al., *J Sports Sci* 2024. [10.1080/02640414.2024.2321021](https://doi.org/10.1080/02640414.2024.2321021). 18 personas entrenadas (12 hombres y 6 mujeres), 8 semanas, cada pierna con un método | Leído (copia en PDF) | E5, F06 |
| S5 | Singer et al., *Front Sports Act Living* 2024. [10.3389/fspor.2024.1429789](https://doi.org/10.3389/fspor.2024.1429789). 9 estudios | Leído | E6 |
| S6 | Pedrosa, Pereira y Kassiano, *Sports Med Int Open* 2026;10:a27337605. [10.1055/a-2733-7605](https://doi.org/10.1055/a-2733-7605). Revisión narrativa | Leído (PMC12951042) | — |
| S7 | Kinoshita et al., *Front Physiol* 2023. [10.3389/fphys.2023.1272106](https://doi.org/10.3389/fphys.2023.1272106). 14 no entrenados, 12 semanas, resonancia | Leído | F19 |
| S8 | Mecanismos moleculares, *Front Physiol* 2016. [10.3389/fphys.2016.00547](https://doi.org/10.3389/fphys.2016.00547) | Leído hasta 100 000 de 140 434 caracteres. Minirrevisión con mucho trabajo en células y animales: solo contexto | — |
| S9 | Morton et al., *Br J Sports Med* 2018;52(6):376–384. [10.1136/bjsports-2017-097608](https://doi.org/10.1136/bjsports-2017-097608). 49 ensayos, 1863 personas | Leído hasta 100 000 de 124 668 caracteres (PMC5867436) | — |
| S10 | Helms et al., *Sports Med Open* 2023;9:102. [10.1186/s40798-023-00651-y](https://doi.org/10.1186/s40798-023-00651-y). 17 entrenados terminaron (15 hombres), 8 semanas | Leído (PMC10620361) | — |
| S11 | CDC, *About Sleep* (revisada el 20/11/2023) | Leído | — |
| S12 | Remmert et al. 2025, series por sesión. Figura como PubMed 43155272 | **Solo la versión previa a la revisión (SportRxiv)**; la ficha de PubMed no se pudo abrir. Pista, sin regla en la app | — |
| M1 | Maeo et al., *Med Sci Sports Exerc* 2021. PMC7969179. Curl femoral sentado frente a tumbado, 20 adultos, 12 semanas | Resumen y S6 | — |
| M2 | Maeo et al., *Eur J Sport Sci* 2023. [10.1080/17461391.2022.2100279](https://doi.org/10.1080/17461391.2022.2100279). Tríceps sobre la cabeza frente a brazo abajo, 21 adultos, 12 semanas | Resumen y S6 | — |

### Respuestas

| Pregunta | Respuesta en una frase | Para quién | Certeza | Fuente |
|---|---|---|---|---|
| ¿Cuántas series por músculo a la semana? | Más series dan más músculo, cada vez menos: con unas 4 ya hay efecto medible, 10 o más suelen dar más y la posición del ACSM sitúa el freno hacia 18–20 | Adultos sanos, la mayoría jóvenes | Media para la tendencia; baja para una cifra por músculo | S1 (tabla 4), S2 (3.6.1 y tabla 3) |
| ¿Cómo se cuentan? | Contar 1 si el músculo es el que mueve y 0,5 si ayuda es el modelo que mejor ajusta, pero el 0,5 es un supuesto | Igual | Media | S2 (2.5 y 4.6) |
| ¿Cuántos días por músculo? | Con las mismas series, repartirlas en más días cambia poco el músculo; para la fuerza, repetir el gesto sí ayuda | Igual | Media | S1, S2 (3.5) |
| ¿Cuánto peso? | Para músculo sirve casi cualquier peso desde ~30 % del máximo si la serie acaba cerca del límite; para fuerza máxima, pesado (≥ 80 %) | Entrenados y no entrenados | Media en músculo, alta en fuerza | S1, S3 |
| ¿Hay que llegar al fallo? | No: parar a 1–2 repeticiones del límite dio el mismo crecimiento de cuádriceps (+6,98 % frente a +6,96 %) con menos caída de repeticiones entre series (prensa −16 % frente a −20 %; extensión −21 % frente a −30 %) | 18 entrenados; prensa y extensión a 8–12, un solo punto de medida | Media | S1, S4 |
| ¿Cuánto descanso? | Más de 60 s parece algo mejor que menos; por encima de 90 s no se ve más músculo, aunque sí puede hacer falta para rendir | Casi todos jóvenes y no entrenados; nada de torso | Baja-media | S5 |
| ¿Qué ejercicios? | Máquinas y pesos libres dan resultados parecidos: manda poder progresar sin molestias | Igual | Media | S1 |
| ¿Importa entrenar estirado? | A menudo sí, cuando el músculo está largo **y** además soporta carga; no en todos los casos | Muestras pequeñas, 5–15 semanas | Baja-media | S6 |
| ¿En qué orden? | Primero lo que más te interesa mejorar, sobre todo si es fuerza; en músculo influye menos | Igual | Alta en fuerza, baja en músculo | S1 |
| ¿Un avanzado necesita otra cosa? | La experiencia cambió poco los resultados: no se le dan más series por antigüedad | La mayoría de los datos son de novatos | Media | S1 (Discusión) |
| ¿Cuándo subir peso? | Subir al completar el rango con margen es una forma práctica de sobrecarga; ningún ensayo valida este algoritmo exacto | — | Baja para la regla concreta | S1 |
| ¿Cuántas series en una sesión? | Una versión previa a revisión deja de ver mejoras claras hacia 11 series fraccionadas por músculo y sesión; sus umbrales son arbitrarios | Metarregresión sin revisar | Baja: no se convierte en regla | S12 |
| ¿Cuánta proteína? | Tomar más suma un poco (unos 0,3 kg de masa sin grasa) y el efecto se aplana hacia 1,6 g/kg al día, con un margen amplio (1,0–2,2) y un modelo que no llegó a ser significativo | Adultos sanos que entrenan; un autor recibe fondos del sector lácteo | Media en que ayuda; baja en la cifra exacta | S9 |
| ¿Hay que comer mucho de más? | No para crecer: ganar peso más deprisa aumentó sobre todo la grasa; los autores sugieren un 0,25–0,5 % del peso corporal por semana | 17 entrenados, 8 semanas | Baja: muestra pequeña | S10 |
| ¿Y el sueño? | 7 h o más de 18 a 60 años; 8–10 h de 13 a 17 | Población general | Alta como guía general, no como medida de músculo | S11 |

### Biomecánica: qué se usa en las fichas

Medido en ensayos de 12 semanas o en S6 (muestras pequeñas, casi siempre no entrenados):

| Músculo | Comparación | Resultado | Qué hace la app |
|---|---|---|---|
| Gemelo | De pie frente a sentado | Gemelo lateral +12,4 % frente a +1,7 %; medial +9,2 % frente a +0,6 %; sóleo parecido (S7) | Las plantillas nuevas llevan siempre la elevación de pie y añaden la sentada |
| Isquios | Curl sentado frente a tumbado | +14 % frente a +9 % en conjunto (M1) | El curl sentado va primero cuando hay los dos |
| Tríceps | Sobre la cabeza frente a brazo abajo | +20 % frente a +14 %; cabeza larga +29 % frente a +20 % (M2). Otro ensayo no vio diferencia en la cabeza larga (S6) | Las plantillas con trabajo de brazo combinan los dos |
| Bíceps | Predicador frente a inclinado | Igual en conjunto y mejor el predicador cerca del codo (~10 % frente a ~3 %) (S6) | Los dos están en el catálogo; el predicador aparece en las plantillas nuevas |
| Cuádriceps | Extensión con la cadera más abierta | El recto femoral creció más (~12 % frente a ~5 %); el vasto lateral, igual (S6) | Se explica en la ficha, sin obligar a reclinar el respaldo |
| Hombro lateral | Polea frente a mancuerna | Parecido (3–5 %) (S6) | Se ofrecen como equivalentes |

La propia revisión S6 dice que pecho, dorsal y trapecio **no se han estudiado** así. El resto de las fichas (pecho, espalda, glúteo, agarres, posición de los pies) es **anatomía e inferencia práctica**, no ensayos: por eso dicen «suele» y no prometen aislar una parte.

### Reglas de la app

| Regla | Antes | Ahora | Por qué | Fuente | Prueba |
|---|---|---|---|---|---|
| Series semanales por grupo grande | 6–8 principiante; 8–12 intermedio | **Se mantiene**, con tope de 8 y 12 en la propuesta automática | Dentro de lo que da resultado medible; más solo si se elige | S1, S2; el tope es decisión de producto | `generador18.test.ts` |
| Plantillas de más volumen | No había | A35 y A36, hasta 12 por grupo y brazos 6–7, solo para intermedios o avanzados que las eligen | Hay margen por encima de 10, con rendimiento decreciente | S2 | `plantillas18.test.ts` |
| Días por músculo | 2 si se puede | **Se mantiene** y se avisa una vez cuando es 1 | Reparto práctico; a igual volumen cambia poco | S1, S2 | `plantillas18.test.ts` |
| Margen (RIR) | 3–4 aprendiendo, 2–3 básicos, 1–3 accesorios | **Se mantiene** | El fallo no aporta más y cansa más | S1, S4 | existentes |
| Descansos | 180 s fuerza, 150 compuestos, 90 accesorios | **Se mantiene**; nunca se acortan para meter series | Por debajo de 60 s puede perderse algo | S5 | existentes |
| Subir de peso | Doble progresión | **Se mantiene** | Sobrecarga progresiva | S1 | existentes |
| Avanzado | Igual que intermedio | **Se mantiene**; puede elegir las plantillas de volumen y seis días | No hay base para darle más series por antigüedad | S1 | existentes |
| Gemelos, isquios y tríceps | Una variante | De pie + sentado, sentado + tumbado, sobre la cabeza + polea cuando hay sitio | Variantes con el músculo largo y cargado | S6, S7, M1, M2 | `plantillas18.test.ts` |
| Espalda en fuerza corta | Podía faltar | Se quita una serie antes que el único remo o jalón | Cobertura: decisión de producto | — | `arreglos16.test.ts` |
| Mínimo de ejercicios por día | 2 posibles | 3; si el material no da para tres, se proponen menos días o se dice | Decisión de producto, no biológica | — | `generador18.test.ts` |
| Tiempo libre en la propuesta | Se quedaba como estaba | Con más de 30 min se completa hasta el 90 % con básicos y, con experiencia, trabajo pequeño; por debajo del 80 % se dice cuánto sobra | Decisión de producto: disponer de tiempo no obliga a llenarlo | — | `generador18.test.ts` |
| Movimientos que no se proponen solos | Podían salir | Curl nórdico, buenos días, peso muerto convencional y sumo, fondos y rueda abdominal, solo a mano o en una plantilla | Piden fuerza, práctica o un anclaje: decisión de producto | — | `generador18.test.ts` |

### Propuesta automática: medida antes y después

Con `npx vite-node scripts/medir-generador.ts` (mismos perfiles, `scripts/perfiles.ts`, en todas las versiones). Matriz: 4 objetivos × 3 niveles × 1–6 días × 7 duraciones, gimnasio con material estándar.

| 504 perfiles de gimnasio | 1.5.0 | 1.6–1.7 | Parche 1.5.4 | 1.8 |
|---|---|---|---|---|
| Falta un grupo grande | 46 | 21 | 0 | 0 |
| Algún día con menos de 3 ejercicios | 82 | 70 | 0 | 0 |
| Algún día se pasa del tiempo, aunque sea un minuto | 115 | 121 | 25 | 4 |
| Algún día se pasa más del 5 % | 98 | 104 | 8 | 0 |
| Algún día usa menos del 60 % del tiempo | 178 | 178 | 111 | 85 |
| Algún día usa menos del 80 % | 279 | 279 | 221 | 198 |
| Más de 8 o 12 series directas de un grupo | 21 | 18 | 0 | 0 |

| 196 perfiles difíciles (avanzado, vuelta, frecuencia pedida, fin de semana, 7 días, casa, parque, exclusiones, prioridades) | 1.5.0 | 1.6–1.7 | Parche 1.5.4 | 1.8 |
|---|---|---|---|---|
| Falta un grupo grande y no lo dice | 7 | 0 | 0 | 0 |
| Algún día con menos de 3 ejercicios | 31 | 30 | 0 | 0 |
| Algún día se pasa más del 5 % | 54 | 55 | 5 | 0 |
| Algún día usa menos del 60 % del tiempo | 75 | 75 | 50 | 37 |

Los que siguen por debajo del 60 % son sobre todo principiantes y objetivo general con 75–90 min: no se añade trabajo para ocupar el rato. Los cuatro que se pasan lo hacen en un minuto, con una serie por ejercicio, y se dice qué día. No son comparables con otras muestras de perfiles.

## Ampliación 1.5 (motor 2.3.0): experiencia, vuelta tras una pausa, esquema muscular y comodidad

Procede del **«Prompt 4: experiencia, mapa muscular y comodidad en el gimnasio» (15/11/2026)**. Las consultas (U01–U03, S01–S04, T01–T02, V01–V04) las hizo y declaró quien redactó el encargo, con el alcance que se indica; **el entorno de desarrollo de Forja no abrió esos enlaces** (red restringida). No se afirma haber leído un texto completo ni visto un vídeo.

### Fuentes (también en la app: Aprender → Biblioteca de fuentes, salvo U01–U03)

| Código | Fuente | Alcance declarado | Uso en Forja | Límites |
|---|---|---|---|---|
| S01 | ACSM 2026, overview of reviews (PMC12965823, DOI 10.1249/MSS.0000000000003897) | Texto completo; individualización, progresión, limitaciones | **Misma publicación que F01 (y E1)**: no se cuenta como estudio nuevo. Adaptar a objetivo, experiencia y rendimiento; el fallo no es obligatorio | No valida reglas de interfaz ni un «nivel avanzado» automático |
| S02 | Does Taking a Break Matter?, 2024 (PubMed 39364857; Wiley sms.14739) | Resumen indexado y fragmentos de resultados | Apoya ofrecer una vuelta gradual prudente tras una pausa | Personas no entrenadas al inicio; no fija cuánto tarda alguien ni valida 4 días como readaptación universal; no se extrapola a avanzados |
| S03 | NSCA/CSCCa, Safe Return to Training, 2019 | Resumen oficial (excepción de antigüedad: transiciones tras inactividad) | Transición prudente | No se trasladan porcentajes, pruebas ni calendario |
| S04 | OpenStax, Anatomy and Physiology 2e, 11.5 y 11.6 | Texto de ambas secciones | Regiones y acciones del esquema muscular (principal, colabora, estabiliza) | Anatomía de referencia; sin porcentajes de activación ni mapas de recuperación |
| T01 | Screen Wake Lock (MDN, W3C) | Documentación técnica | Pedir, detectar rechazo/liberación y volver a pedir al recuperar visibilidad | Preferencia dependiente del sistema, no garantía |
| T02 | WebKit, web push en apps de la pantalla de inicio | Documentación técnica | Forja sigue local y sin push | No promete avisos exactos con la pantalla bloqueada |
| U01 | Ficha de App Store indexada como «Lifta» (Mateo Tadic) que abre como «CyberBeef» | Ficha pública con discrepancia de nombre | Patrones generales (registro con rendimiento anterior, objetivos, gráficos) | No se identifica con certeza como la app que recuerda el usuario |
| U02 | Lyfta (Lindberg Development AS): ficha y documentación de registro | Ficha pública y documentación | Continuidad plan → sesión, historial junto al registro, notas y tipos de serie a mano | Sin catálogo enorme ni funciones sociales |
| U03 | Hevy: páginas de registro, opciones de programación y gráfico | Páginas funcionales | Editar/reordenar/sustituir durante el entrenamiento, notas persistentes frente a de sesión, objetivos por serie, trabajo por grupos | — |

U01–U03 son documentación comercial de sus autores, no pruebas independientes. Se adoptan **patrones de interacción comunes con diseño y código originales**: no se ha extraído código, base de ejercicios, vídeos, imágenes, textos, marcas ni programas. Diferencia expresa de Forja: un dato anterior o sugerido **nunca** se convierte en serie hecha sin confirmación.

### Reglas de producto 1.5 (decisiones de Forja, revisables)

- **P24 · Experiencia y situación actual separadas.** Experiencia (principiante, intermedio, avanzado, sin confirmar) es una autodescripción: no depende de marcas, edad ni días en la app y Forja no la sube sola. Situación actual (entreno con regularidad, vuelvo tras una pausa, aún no he empezado) es independiente. «Avanzado» tiene la misma elegibilidad que intermedio, **no añade series** ni activa técnicas, y PPL 6 sigue siendo elección expresa; edad, salud y consentimiento siguen mandando.
- **P25 · Vuelta gradual.** Dosis temporal (4 días válidos, prolongable) aceptada por la persona, también sin historial («Preparar mi vuelta», con comparación hoy frente al plan base). Tras 21 días sin registros se **pregunta** «¿Has entrenado fuera de Forja?» en lugar de asumir una pausa. Tras la pausa no se propone un porcentaje de la carga anterior: se muestra la última carga con su fecha y se pide elegir una carga actual con margen.
- **P26 · Esquema muscular.** Papeles anatómicos por patrón y variante (S04), separados de los factores de cómputo 1/0,5 de los mapas históricos 1 y 2, que no cambian. Planificado (semana tipo) y realizado (semana lunes–domingo local, solo series de trabajo completadas, sin datos de ejemplo, bloques aparte) no se mezclan.
- **P27 · Registro con una mano.** Tocar ✓ con campos vacíos prepara los valores del día (no completa); otro toque confirma. «Usar valores anteriores (sin completar)». «Hacer después» conserva lo hecho y el orden planificado (una superserie se mueve como grupo). «Sustituir hoy» no cambia la rutina ni copia kg. Notas «para próximas veces» frente a «de hoy». Contexto de material: la sugerencia solo compara el mismo material.
- **P28 · Objetivos por serie.** Grupos con id estable (p. ej. principal 1×4–6 y complementarias 2×6–8); cada grupo progresa con su propia referencia; reordenar no cambia la identidad; las series omitidas no cuentan como objetivo cumplido.

## Ampliación 1.4 (motor 2.2.0): 26 plantillas, dosis explicable y fuerza + hipertrofia

Procede del **«Prompt 3: 26 plantillas, dosis explicable y fuerza + hipertrofia» (15/11/2026)**. La investigación (F01–F21) la hizo y declaró quien redactó el encargo; **el entorno de desarrollo de Forja no pudo abrir esos enlaces** (red restringida: PubMed, PMC, Springer, NASM, YouTube y PureGym respondieron sin conexión). Se conservan sus fuentes, alcance de consulta y conclusiones acotadas; no se atribuye a ninguna la validación de las recetas como conjunto. Las 26 recetas son **propuestas editoriales de Forja**, no rutinas evaluadas en ensayos.

### Tabla de equivalencias (sin duplicar fuentes)

| Nuevo | Equivale a | Nota |
|---|---|---|
| F01 ACSM / Currier 2026 | E1 | Misma publicación; F01 declara texto completo (PMC12965823). |
| F02 Pelland 2025/2026 | E3 | Misma publicación. |
| F03 Ramos-Campo 2024 | E7 | Misma publicación. |
| F04 Currier 2023 | E2 | Misma publicación. |
| F05 Robinson 2024 | E4 | Misma publicación (enlace editorial distinto). |
| F06 Refalo 2024 | E5 | Misma publicación. |
| F07 Singer 2024 | E6 | Misma publicación. |
| F20 Superset vs traditional 2025 | ¿R2? | No se ha comprobado si coincide con R2 (Zhang 2025): se listan por separado. |
| F08–F19, F21 | — | Nuevas en la biblioteca. |

Los identificadores E/R/T anteriores se conservan con sus enlaces. En la app, cada F con equivalencia muestra «Misma publicación que …». Novedades exploradas que **no** se convierten en reglas: preprint de volumen por sesión (Remmert/Pelland, apertura 403), reanálisis preprint de Boutagy/McKean (oct. 2026), Pancar 2026 sobre descargas (registro parcial) y TikTok (inaccesible; no se copiaron rutinas).

### Reglas de producto 1.4 (decisiones de Forja, revisables)

- **P15 · Dosis propia por receta.** Series y rangos del anexo A tal cual; el perfil no los aplana (un principiante ve 3 series donde la receta dice 3). El perfil decide elegibilidad (edad, salud, material), orden del catálogo y la dosis **temporal** de aprendizaje/readaptación. Tres capas guardadas: receta base (`origin.base` con id y versión editorial), adaptaciones aceptadas (`origin.adaptations`) y dosis de hoy (en la sesión).
- **P16 · Aprendizaje.** 4 días válidos (uno por fecha, ≥ 70 %), contados en **todas** las rutinas: cambiar de plantilla no reinicia ni acelera. Hoy: max(1, ceil(base/2)), RIR 3–4; referencias 4–6/6–8 → 6–8; demás compuestos → 8–12; planchas en segundos sin RIR. Sin test de 1RM.
- **P17 · Valores iniciales (3.3).** Referencias de fuerza (sentadilla, banca y convencional a ≤ 8 repeticiones en A14–A18): RIR 2–3 y 180 s (convencional: se ofrece 240–300 s). Compuestos: 150 s, RIR 2–3 (desde cero) o 1–3. Accesorios: 90 s, RIR 1–3. Calistenia de tirón/empuje: 120 s. Tronco: 60 s. Editables y con +30/+60 s.
- **P18 · Mapa muscular 2 (anexo B).** Principales 1, secundarios 0,5; nuevos: convencional (glúteo 1; cuádriceps e isquios 0,5), press vertical con deltoides lateral 0,5, contractor solo pecho, abductores aparte, tronco dinámico. **Versionado**: las rutinas y sesiones de motores ≤ 2.1 se siguen contando con el mapa 1 (no se reescribe el historial).
- **P19 · Selección determinista (4.3).** Orden: elegibilidad (edad/salud, material, lugar), días reales (objetivo = min(días marcados, 3/4/5 según nivel)), reparto preferido, objetivo, frecuencia pedida (se informa, no se oculta), tiempo, y desempate fijo: A01, A02, A06, A15, A14, A17, A18, A16, A11, A08, A13, A12, A09, A05, A21, A22, A20, A23, A26, A25, A24, A03, A04, A07, A19, A10. PPL 6 solo por elección explícita; A19 solo con prioridad de pierna/glúteos. Criterios de interfaz, no una clasificación científica de repartos.
- **P20 · Modelo de tiempo (4.4).** Preparación ≈4 min; aproximaciones: primer básico pesado ≈8 min, otro ≈4, resto 2–3; ejecución 3 s por repetición del punto medio (ambos lados en unilaterales +15 s); (n−1) descansos por ejercicio; entre ejercicios max(descanso, 60 s). Intervalo ±10 % redondeado a 5 min; duración de aprendizaje aparte. Si no cabe, se comparan alternativas (más minutos, variante breve, otro reparto, edición concreta); nada se recorta sin aceptación.
- **P21 · Contexto de prescripción (6.3).** La sugerencia de carga usa la última exposición del **mismo rango** (banca 4–6 y banca 8–10 se siguen por separado); sin exposición del rango, se trata como cambio de esquema. No se trasladan kg entre ejercicios ni se cambia el 1RM estimado.
- **P22 · Adopción y correcciones.** Rutinas de un motor o versión editorial anterior: tarjeta discreta «Hay nuevas opciones…», comparación y «Mantener»; aceptar crea versión o rutina nueva, nunca durante un entrenamiento. Correcciones de sesiones guardadas con vista previa y «deshacer la última», incluidos tramos de bloques (40×10 → 30×8 sigue siendo dos tramos); no cambian fechas ni decisiones de fase aceptadas.
- **P23 · Tolerancia (6.6).** Dificultad, molestia limitante y tiempo suficiente, opcionales. Si 2 de las 3 últimas sesiones son «muy duras» o con molestia limitante, se ofrece revisar descanso, carga o dosis; nunca se añaden series ni descargas automáticas.

Tabla generada desde las recetas (series, frecuencias, duración, material, conflictos): [docs/PLANTILLAS.md](PLANTILLAS.md).

## Ampliación 1.3 (motor 2.1.0): series descendentes, rest-pause, superseries y fases

La investigación y las reglas de esta sección proceden del **«Prompt 2: series descendentes y progresión de nivel» (14/11/2026)** entregado por la persona usuaria. Forja **no ha hecho una revisión propia**: se conservan las fuentes, el alcance de consulta y las conclusiones tal como se declararon. No se atribuye a estos artículos la validación de las cifras ni de los algoritmos de Forja.

### Fuentes R1–R5 (también en la app: Aprender → Biblioteca de fuentes)

| Código | Fuente | Alcance de la consulta declarado | Conclusión usada | Decisión en Forja |
|---|---|---|---|---|
| R1 | Sødal et al., 2023. Revisión sistemática y metaanálisis de *drop sets*. https://link.springer.com/article/10.1186/s40798-023-00620-5 | Resumen, métodos y secciones del texto abierto | 6 estudios, 142 participantes; sin diferencia significativa de hipertrofia entre métodos; posible ahorro de tiempo | Descendentes como opción para ahorrar tiempo, desactivadas por defecto; sin prometer más crecimiento |
| R2 | Zhang et al., 2025. Revisión sistemática y metaanálisis de superseries. https://link.springer.com/article/10.1007/s40279-025-02176-8 | Resumen y secciones del texto abierto | Adaptaciones crónicas similares y sesiones más breves; más esfuerzo percibido; depende del emparejamiento | Proponer parejas de grupos distintos; las del mismo músculo, solo a mano y etiquetadas |
| R3 | Cowley et al., 2026. Revisión y metaanálisis en red de métodos avanzados. https://link.springer.com/article/10.1007/s40279-026-02428-1 | Resumen y secciones del texto abierto | Sin superioridad consistente de los métodos avanzados frente a los tradicionales en las poblaciones estudiadas | Técnicas opcionales; no son requisito para progresar; series convencionales siempre visibles |
| R4 | Enes et al., 2021. Ensayo de rest-pause y *drop sets*. https://pubmed.ncbi.nlm.nih.gov/34260860/ | Resumen | Ensayo pequeño en hombres entrenados; hipertrofia similar, alguna ventaja de fuerza para rest-pause | No extrapolar a todos los ejercicios ni personas |
| R5 | Tsartsapakis et al., 2026. https://pubmed.ncbi.nlm.nih.gov/41718208/ | Resumen | Señales favorables en métodos o subgrupos concretos, incluido rest-pause, sin ventaja global de hipertrofia | La discrepancia con R3 aconseja no prometer superioridad |

Ningún estudio valida que 12 sesiones, seis semanas o una racha conviertan a alguien en intermedio. **Los umbrales de fase y los límites de los bloques son reglas de producto de Forja** (proponer una revisión, ofrecer una opción), no equivalencias de dosis ni pruebas de dominio físico, y no están validados clínicamente.

### Reglas de producto implementadas (P1–P14)

| # | Regla | Dónde |
|---|---|---|
| P1 | **Tres conceptos separados**: experiencia declarada (perfil; nunca cambia sola), fase del programa (Aprendizaje → Consolidación → Progresión) y familiaridad con cada ejercicio (desconocido, en aprendizaje, conocido). | `src/domain/program.ts` |
| P2 | **Día válido**: sesión terminada sin datos de ejemplo con ≥ 70 % de las series de trabajo previstas (sin calentamiento); como máximo uno por fecha local. Sustituye al recuento por sesiones de la 1.2 (prevalece esta regla). | `src/domain/sessions.ts`, `familiarizationStatus` |
| P3 | **Aprendizaje** = las 4 sesiones de familiarización del motor 2, contadas en días válidos. Al completarlas se pasa a **Consolidación** automáticamente, con aviso y la dosis base de la propuesta aceptada; se puede prolongar a petición. Un intermedio declarado no empieza de cero: conserva su programa y la app indica que su experiencia procede de la declaración. Fuera de Aprendizaje, las propuestas nuevas no imponen otra familiarización. | `computeProgram`, generador (`learningDone`) |
| P4 | **Revisión de fase** (Consolidación): ≥ 12 días válidos, ≥ 42 días desde la primera sesión válida, ≥ 3 sesiones completas con series normales en 2 ejercicios de referencia (las del plan o, si no hay, los multiarticulares más practicados) y sin bloqueo de salud. La fecha sola nunca basta; los datos de ejemplo y los duplicados no cuentan; el RIR no es necesario. | `computeProgram` |
| P5 | **Tarjeta única y no intrusiva** con datos verificables (días, semanas, referencias). Revisión breve de autorregistro (control, tolerancia, tiempo). «Revisar y continuar» muestra una propuesta comparada; «Seguir como estoy» y «Más adelante» no borran nada y no vuelven a ofrecerse antes de 14 días **y** 4 días válidos más. | `Phase.tsx` |
| P6 | **Propuesta comparada**: mantener la rutina siempre vale. Solo con prioridad expresa, tiempo y respuestas favorables se ofrece **como opción** +1 serie semanal de ese grupo (en un ejercicio que lo trabaje, en un día que se hace una vez por semana, dentro de la duración disponible). Fuerza: práctica de referencias, sin máximos ni todo a 4–6 repeticiones. Un cambio crea versión nueva; nunca durante una sesión de esa rutina. Aceptar no asciende a «intermedio» ni activa técnicas. | `reviewProposal`, `addOneSet` |
| P7 | **Pausa ≥ 21 días**: se OFRECE readaptación de 4 días válidos (mitad de series, RIR 3–4); nunca se aplica en silencio y no borra fase ni historial. Pauta orientativa, no una medida de pérdida muscular. Un ejercicio nuevo conserva su propio aprendizaje. | `computeProgram`, `startSessionFromDay` |
| P8 | **Técnicas: registro ≠ recomendación.** Registrar un bloque siempre es posible (salvo ejercicios por tiempo; en superserie hay que separarla). Proponer requiere: consentimiento «Quiero usar técnicas para ahorrar tiempo o variar», adulto, sin señal de salud, fuera de familiarización y readaptación, fase Progresión o intermedio declarado; por ejercicio, 4 exposiciones ordinarias completas + confirmación, o experiencia previa declarada. Subir de fase no las activa. | `techniqueGate`, `techniqueCandidates` |
| P9 | **Dónde se proponen**: aislamientos estables (extensión de rodilla, curl femoral, curl de bíceps con mancuernas/polea, extensión de tríceps en polea, elevaciones laterales), después de los multiarticulares del día, fuera de superseries; un bloque por sesión y como máximo 2 por semana. Nunca en sentadilla libre, peso muerto, levantamientos técnicos ni press de banca libre pesado. Sin combinaciones descendente + rest-pause ni técnicas dentro de superseries; sin repeticiones forzadas, negativas asistidas ni restricción de flujo. | `TECHNIQUE_FRIENDLY`, `techniqueCandidates` |
| P10 | **Descendente** (variante conservadora): tramo inicial 8–12, una bajada de 6–12 (otra solo si se elige; máximo 3 tramos), RIR orientativo 1–2 opcional (se admite 0). Carga sugerida **estrictamente menor y disponible** en la rejilla del material, la más cercana al 20 % de reducción (empate → la menor); si ninguna queda entre el 10 y el 40 %, se pide a mano. No usa el aviso de subida > 10 %. Muchos protocolos estudiados llegan al fallo: no se afirma reproducir sus resultados. | `dropSuggestion` |
| P11 | **Rest-pause**: misma carga, inicial 10–15, pausa breve de 20 s ampliable, una miniserie de 3–5 (otra solo si se elige). Si la carga cambia, el bloque queda «modificado» y fuera de comparaciones automáticas. No se llama «myo-reps». | `blockModified`, `Workout.tsx` |
| P12 | **Reorganizar / prolongar**: reorganizar sustituye dos series normales aún no hechas por un bloque, con antes/después y sin garantizar equivalencia; prolongar convierte una serie pendiente en bloque y se presenta como trabajo añadido. Nunca se tocan series hechas; se puede volver a series normales mientras el bloque no haya empezado. | `reorganizePending`, `extendSet`, `revertBlock` |
| P13 | **Superseries**: A1 → transición (15 s orientativos, sin pitido) → A2 → descanso de la ronda = el mayor de los dos descansos. Separarlas conserva lo registrado; las referencias y multiarticulares quedan al principio con descansos completos. | `supersetStep`, `supersetProposals` |
| P14 | **Métricas**: series convencionales y bloques por separado (sin convertir un bloque en N series); los bloques no entran en récords, 1RM ni doble progresión, ni activan subidas de kg; se comparan solo con bloques del mismo ejercicio, método, tramos y pausa; un cambio de contexto (bloque, superserie) inicia una referencia nueva y no se interpreta como retroceso. Tonelaje anotado por tramo, sin duplicar, y sin equipararlo a crecimiento. | `records.ts`, `progression.ts` |

## Motor 2 (14/11/2026): base consultada y decisiones adoptadas

La investigación y las decisiones de entrenamiento de esta sección proceden de la **especificación de mejoras del 14/11/2026** entregada por la persona usuaria. Forja **no ha hecho una revisión bibliográfica propia** para esta versión: se conservan las referencias, el alcance de consulta y las decisiones tal como se declararon. Donde la especificación dice «resumen», no se afirma haber leído el texto completo.

**Los valores de programación son VALORES INICIALES DE FORJA, no cifras óptimas universales demostradas.** Los estudios justifican principios generales; no validan este algoritmo ni garantizan resultados individuales. Estas conclusiones no permiten diagnosticar recuperación, garantizar ausencia de lesión, estimar crecimiento individual ni certificar que una rutina sea «la mejor científicamente».

### Registro de fuentes del motor 2 (también en la app: Ajustes → Aprender y fuentes, sin conexión)

| # | Fuente | Enlace | Tipo y alcance de consulta declarado | Síntesis | Decisión en Forja |
|---|---|---|---|---|---|
| E1 | ACSM 2026. *Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults* | PubMed 41843416 · doi:10.1249/MSS.0000000000003897 | Posicionamiento. Resumen, página oficial y fragmentos indexados; acceso directo al texto de PMC interrumpido por verificación | Muchas configuraciones eficaces; cargas altas para fuerza máxima; más volumen puede favorecer hipertrofia; individualizar y sostener | Distinguir objetivos; empezar con dosis moderadas; 10 series no son un mínimo |
| E2 | Currier et al., 2023. Revisión sistemática y metaanálisis en red | PubMed 37414459 | Resumen y secciones indexadas | Toda prescripción supera a no entrenar; fuerza favorece cargas mayores; hipertrofia sin combinación única | Rangos prácticos, sin frontera mágica entre fuerza y músculo |
| E3 | Pelland et al., online 2025, impreso 2026. *The Resistance Training Dose Response* | PubMed 41343037 · doi:10.1007/s40279-025-02344-w | Resumen; texto completo restringido | Volumen y frecuencia con relaciones distintas según resultado y rendimientos decrecientes; el recuento fraccionado del trabajo indirecto ajustó mejor | Separar dosis y frecuencia; 0,5 indirecto como convención aproximada, no equivalencia biológica ni permiso para contar estabilizadores |
| E4 | Robinson et al., 2024. Proximidad al fallo | PubMed 38970765 | Resumen | Acercarse al fallo se asoció a más hipertrofia, sin RIR óptimo exacto; RIR estimado de descripciones | Margen moderado y ajustable; sin fallo impuesto; RIR no es una medición precisa |
| E5 | Refalo et al., 2024 | PubMed 38393985 | Resumen y resumen divulgativo | 1–2 RIR ≈ fallo en cuádriceps (8 semanas) con menos fatiga aguda; no generalizable a todos | Ninguna plantilla exige fallo sistemático |
| E6 | Singer et al., 2024. *Give it a rest* | frontiersin.org (fspor.2024.1429789) | Texto completo | Posible pequeña ventaja de descansos más largos; sin número universal | Descansos editables (+30/+60 s), suficientes para repetir con calidad |
| E7 | Ramos-Campo et al., 2024. Split vs full-body | PubMed 38595233 | Resumen | Sin diferencias relevantes al igualar volumen | Reparto por calendario, tiempo y preferencias; ninguno «superior» |
| E8 | Haugen et al., 2023. Máquinas vs peso libre | BMC Sports Sci Med Rehabil (s13102-023-00713-4) | Texto completo | Sin superioridad para hipertrofia; la fuerza depende de la modalidad practicada; evidencia de hipertrofia limitada | Ambas sirven; para fuerza se siguen ejercicios concretos |
| E9 | Revisión de variación de ejercicios, 2022 | PubMed 35438660 | Resumen | — | Variedad intencional con referencias estables; no rotar cada semana |
| E10 | Ensayo de progresión por carga o repeticiones, 2024 | PubMed 38286426 | Resumen | — | Subir repeticiones también es progresar; la fórmula exacta de doble progresión es una regla de producto de Forja |
| E11 | Maeo et al., 2021. Curl femoral a distinta longitud | PubMed 33009197 | Resumen | — | Curl sentado interesante si está disponible; tumbado válido; combinar rodilla y bisagra |
| E12 | Maeo et al., 2023 (online 2022). Extensión de tríceps elevada vs al costado | PubMed 35819335 | Resumen | — | Ofrecer ambas variantes; no obligar a extensiones por encima de la cabeza |
| E13 | Strey et al., 2026. Parciales largas vs cortas | doi:10.1007/s11332-025-01586-5 | Resumen | — | Recorrido controlado y adecuado; sin recomendar parciales largas de forma universal |
| E14 | AAP 2020. *Resistance Training for Children and Adolescents* | publications.aap.org (e20201011) | Recomendaciones recuperadas | — | Itinerario separado y supervisado para 14–17; las tablas adultas no se aplican a menores |

Fuentes técnicas de las fichas (T1–T9, NASM, ACE y University of Wyoming): ver `docs/CONTENIDOS_Y_LICENCIAS.md`. Las fichas usan redacción original de Forja; no se copian imágenes ni se traducen páginas.

### Parámetros del motor 2 (valores iniciales de Forja, adultos sin señales de salud que bloqueen el generador)

| Regla | Valor | Base |
|---|---|---|
| **M1 · Familiarización (3.1)** | Desde cero: primeras **4 sesiones completadas** (≥ 70 % de las series de trabajo; sin caducidad por ausencias). Vuelta tras pausa: 4 sesiones de adaptación, opcionales. Cada ejercicio a max(1, ⌈series/2⌉); 8–12 en dinámicos con carga, 6–12 en flexiones y calistenia (salvo rangos base más altos); RIR 3–4; sin subidas automáticas. Se ve la dosis de hoy y la posterior en la propuesta y en Hoy. Las versiones de rutina antiguas conservan la familiarización por semanas (motor 1). | Decisión práctica revisable (no umbral clínico). E4. |
| **M2 · Repeticiones, RIR y descansos (3.2)** | Músculo: compuestos 8–12, 2–3 series, RIR 2–3 (1–3 intermedios), 120 s; aislamientos 10–15 (laterales y gemelos 12–20), RIR 1–3, 90 s. Fuerza desde cero: referencias 6–10, 2 series, RIR 2–3, 180 s. Fuerza intermedio: referencias 4–6, 3 series, RIR 2–3, 180 s; accesorios 8–12 / 10–15, 90–120 s. Vuelta tras pausa (no especificado): referencias 5–8 (decisión de Forja). Mixto: 1–2 referencias por sesión a 5–8, 3 series, RIR 2–3, 180 s (rotando pierna+empuje / cadera+tirón); resto como músculo. Condición general: compuestos 8–15, 2 series, RIR 2–3, 120 s; accesorios 90 s. Calistenia: 6–15; sentadillas y puentes sin carga 10–20; zancadas 6–12 por lado. Plancha 2×15–30 s, lateral 1×10–25 s por lado, 60 s. Descanso ampliable +30/+60 s. No se deduce %1RM ni se inventa la carga inicial. | E1, E2, E4, E5, E6. Rangos solapados a propósito. |
| **M3 · Volumen (3.3)** | Presupuesto inicial de series DIRECTAS semanales en pecho, espalda, cuádriceps e isquios: desde cero y vuelta tras pausa 6–8 (empieza en 6; prioridad 8); intermedio 8–12 (empieza en 8; prioridad 12; 12–16 solo a petición, +1 serie cada vez, con comparación antes/después). Condición general 4–6. Glúteos se cuentan con los patrones que ya los trabajan. Hombro anterior/lateral/posterior por separado. Brazos y hombro lateral/posterior: 0–4 directas según prioridad y tiempo (sin aviso de «déficit»). Gemelos y tronco 2–4 si encajan. Fuerza: referencias primero; sin completar barras de hipertrofia. Ningún aumento por calendario o agujetas. Un solo día semanal: sesión equilibrada (máx. 3–4 series por grupo). | E1, E3, E7. Presupuestos, no mínimos. |
| **M4 · Frecuencia (3.4)** | Se guardan por separado frecuencia deseada, directa conseguida, días solo indirectos y práctica de cada ejercicio. Directa = días con ≥ 1 serie de trabajo con contribución 1. No se suman ni se redondean medias series. Auto: reparto manejable y resultado real (sin prometer «todos 2/3»). Explícita 1/2/3: se aplica a pecho, espalda, cuádriceps, isquios y glúteos + prioridades (+ opción avanzada); si no se consigue, conflicto con tabla real; una alternativa no se llama «conseguida» si algún grupo objetivo se queda corto. Frecuencia 3 con 2 días: imposible (conflicto). Domingo→lunes cuenta como consecutivo; con días seguidos se reparten grupos (sin afirmar que sea peligroso). Mover una sesión recalcula la semana sin tocar el historial. | E3, E7. |
| **M5 · Repartos (3.5)** | Auto: cuerpo completo con 1–3 días, torso/pierna con 4, 5 días con frecuencia 3, 6 solo a petición (nunca a principiantes). Bloques: rodilla (cuádriceps/glúteos), cadera (isquios/glúteos), empuje (pecho), tirón (espalda). Selección: material y exclusiones → patrón/cobertura → tiempo → estabilidad. Desempate estable por id, sin azar. Ejercicios estables; variedad intencional moderada. Fuerza: hasta 3 referencias elegidas (o provisionales avisadas), la prioritaria del día primero, con su frecuencia real. | E7, E8, E9. |
| **M6 · Tiempo (3.6)** | 3 s/repetición; segundos indicados en isométricos; +15 s por cambio de lado; 60 s de transición; entre ejercicios max(descanso previo, transición); entre series el descanso pautado; aproximaciones 1 min. Se muestra con margen y redondeo a 5 min. Si no cabe: los accesorios opcionales solo se añaden si caben; después se ofrece menos series; por último, otro reparto (más días). Nunca se acortan descansos ni se aplica nada sin aceptación. | Valores de cálculo, no tempos prescritos. |
| **M7 · Contabilidad muscular (4)** | Principal 1 · secundario 0,5 · estabilizador 0, por familias asignadas a mano por id (15 familias, 73 ejercicios; tabla en `src/domain/engine/contribution.ts`). Press de pecho/flexiones: pecho 1, tríceps 0,5, deltoides anterior 0,5. Press vertical: deltoides anterior 1, tríceps 0,5. Remo: espalda 1, bíceps 0,5, deltoides posterior 0,5 solo donde corresponde. Jalón/dominada: espalda 1, flexores de codo 0,5. Sentadilla/prensa/zancada: cuádriceps 1, glúteos 1 (isquios 0). Rumano: isquios 1, glúteos 1. Curl femoral: isquios 1. Puente: glúteos 1 (no cubre isquios). Extensión de rodilla, elevación lateral, pájaros, curl, extensión de tríceps, gemelos: grupo objetivo 1. Plancha: tronco por tiempo, apartado propio. Los 22 ejercicios fuera de esas familias conservan la clasificación antigua, marcada como «heredada». Unilateral: 2 series por pierna = 2 series para cada pierna; el tiempo sí cuenta ambos lados. | Política conservadora de contabilidad, no porcentajes medidos. E3. |
| **M8 · Doble progresión (5.1)** | Solo series de trabajo comparables (mismo ejercicio y esquema). Todas las series previstas completadas y en el máximo del rango; si hay RIR de todas, todas ≥ RIR mínimo objetivo (12/12/12 con RIR 2/2/2 sí; 12/10/8 no; RIR 1/1/1 no); sin RIR suficiente «podrías subir si te quedó margen». Sin subidas en familiarización. Un ejercicio completo en una sesión parcial sí se evalúa; uno con series pendientes, no. Siguiente incremento real; si supera el 10 % no se preselecciona (mantener o elegir). Asistencia: reducir ayuda. Bandas: sin kilos equivalentes. Nunca se trasladan kg entre ejercicios o máquinas. | E10 (subir repeticiones también es progresar); la fórmula es regla de producto. El 10 % es un umbral de revisión de interfaz, no un límite de seguridad. |
| **M9 · Estancamiento (5.2)** | Tres exposiciones comparables sin mejora → «Llevas varias sesiones parecido» con opciones (mantener, descanso, ajuste de carga, variante). Sin descargas, series añadidas ni «sobreentrenamiento» automáticos. | Disparador de ayuda, no diagnóstico. |
| **M10 · Isométricos (5.3)** | Unidad por tiempo; sin RIR; esfuerzo percibido 0–10 opcional (no se convierte a RIR). Progreso dentro del rango y luego variante más exigente (con confirmación), sin alargar indefinidamente. El RIR antiguo de planchas se conserva como dato legado sin usarse. | Pauta práctica editable. |
| **M11 · Sesión parcial (5.4)** | Retomar lo pendiente (misma sesión, sin duplicar series ni récords), cerrar y pasar a la siguiente, o repetir el día otro día (sesión nueva). La parcial aparece primero en Hoy. | Decisión de producto. |
| **M12 · Casa sin material (6)** | Principiante, músculo, L/X/V, 30 min, sin material: A sentadilla 2×10–20 · flexión adecuada 2×6–15 · puente 2×10–20 · plancha 2×15–30 s; B zancada atrás 2×6–12/lado · flexión · puente · plancha lateral 1×10–25 s/lado; C sentadilla · flexión · puente · gemelos 2×12–20. Flexión con rodillas apoyadas para principiantes (pared o manos elevadas solo con soporte confirmado). Avisos: falta tirón progresable y límites en isquios. Sin superman como sustituto, sin rellenar minutos. | Propuesta de diseño, no un programa validado en ensayo. |

Reglas del motor 1 sustituidas por el motor 2 para propuestas nuevas: R1 (frecuencia), R3 (volumen), R5 (repeticiones), R6 (RIR), R7 (descansos), R8 (familiarización por semanas → por sesiones), R10 (doble progresión), R12 (la revisión tras dos sesiones flojas → estancamiento M9), R16 (en días seguidos ya no se reduce automáticamente una serie: se reparten grupos y se avisa). Se mantienen R2 (sesiones automáticas por nivel), R9 (aproximaciones), R11 y R22 (récords), R13–R14 (alcance y menores), R15 (peso corporal), R17 (material) y R18–R21 (calorías, preparación, días por grupo, calentamiento).

---

# Registro anterior (motor 1, app 1.0 y 1.1)

Fecha de consulta de estas fuentes: **13 de noviembre de 2026**. Versión del motor entonces: **1.0.0**. Reglas R18–R22 añadidas en la versión 1.1 de la app (no cambian la generación de rutinas). Se conserva para trazabilidad; las propuestas nuevas usan el motor 2.

## Cómo se ha hecho y qué límites tiene (léelo primero)

- La red de esta sesión de desarrollo **bloqueaba** pubmed.ncbi.nlm.nih.gov, pmc.ncbi.nlm.nih.gov y otras webs de revistas. **No se pudo leer ningún texto completo.** Toda la información procede de búsquedas web: resúmenes (abstracts) y páginas de editorial/repositorio tal como los devuelve el buscador, y en algunos casos fuentes secundarias.
- Cada fuente lleva un nivel de verificación:
  - **[A]** abstract o página de la editorial/repositorio (lo más fiable que se pudo obtener; no equivale a texto completo).
  - **[S]** solo fuente secundaria (nota de prensa, blog que cita). No verificado en la fuente primaria.
  - **[M]** solo metadatos (autores, revista, año, DOI).
- Los DOI se incluyen solo cuando aparecieron de forma consistente.
- **Pendiente real:** contrastar este documento con los textos completos cuando haya acceso (ver «Cómo verificar» al final).
- Los valores por defecto de la app son **decisiones prácticas de programación**: puntos de partida razonables y compatibles con la evidencia, **no** fórmulas óptimas para todo el mundo. La app no promete resultados.

## 1. Registro de fuentes

### Fuentes obligatorias

| # | Cita | URL / DOI | Tipo y población | Hallazgo relevante | Limitaciones / certeza | Reglas que sustenta |
|---|---|---|---|---|---|---|
| A | Currier BS, D'Souza AC, Fiatarone Singh MA, et al. *ACSM Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews.* Med Sci Sports Exerc. 2026;58(4):851–872 | https://pubmed.ncbi.nlm.nih.gov/41843416/ · https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/ · doi:10.1249/MSS.0000000000003897 | Revisión de revisiones (137 revisiones sistemáticas, >30.000 adultos sanos). Revisada por pares, no preprint. | [A] Fuerza: cargas ≥80 % 1RM, rango completo, 2–3 series, ejercicio al inicio de la sesión, ≥2 sesiones/semana. Hipertrofia: asociada a volúmenes mayores (≥10 series/semana) y sobrecarga excéntrica. Fallo, tipo de equipo, tiempo bajo tensión y periodización **no** cambiaron los resultados de forma consistente. [S] Mensaje de “constancia” y trabajar grupos principales ≥2/semana. | Hereda sesgos de las revisiones incluidas. El “≥10 series” es una **asociación**, no un mínimo. No se verificaron detalles sobre descansos, principiantes ni certeza GRADE. | R1, R3, R5, R6, R9, R17 |
| B | Currier BS, McLeod JC, Banfield L, et al. *Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis.* Br J Sports Med. 2023;57(18):1211–1220 | https://pubmed.ncbi.nlm.nih.gov/37414459/ · doi:10.1136/bjsports-2023-106807 | RS + metaanálisis en red bayesiano. Fuerza: 178 estudios (n=5097); hipertrofia: 119 (n=3364). Adultos sanos, mayoría no entrenados. | [A] Todas las prescripciones superan al control. Fuerza: mejor con cargas >80 % 1RM (mejor clasificada: carga alta, varias series, 3/semana). Hipertrofia: todas comparables (mejor clasificada: carga alta, varias series, 2/semana). | SUCRA no indica magnitud; comparaciones indirectas; estudios cortos. | R1, R5, R10 |
| C | Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC. *The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains.* Sports Med. Online 4-dic-2025 (preprint previo en SportRxiv) | https://pubmed.ncbi.nlm.nih.gov/41343037/ · doi:10.1007/s40279-025-02344-w | Metarregresiones bayesianas, 67 estudios, 2058 participantes. Revisado por pares. | [A] Series directas = 1; indirectas = 0,5 (método “fraccional”, el que mejor predijo). Más volumen → más ganancia con **rendimientos decrecientes** (más marcados en fuerza). Frecuencia: efecto sobre hipertrofia compatible con despreciable; positivo para fuerza. | Clasificación directa/indirecta a posteriori; pocos datos a volúmenes altos; **no se verificaron** los umbrales numéricos citados en prensa (~31 series, etc.). | R1, R3, R4 |
| D | Robinson ZP, Pelland JC, Remmert JF, et al. *Exploring the Dose–Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions.* Sports Med. 2024;54(9):2209–2231 | https://pubmed.ncbi.nlm.nih.gov/38970765/ · doi:10.1007/s40279-024-02069-2 | Metarregresiones exploratorias. | [A] Fuerza similar en un rango amplio de RIR. Hipertrofia aumenta algo al acercarse al fallo (efecto modesto, probablemente no lineal). | El RIR se **estimó** a partir de las descripciones, no se midió. Ajuste modesto. | R6 |
| E | Singer A, Wolf M, Generoso L, et al. *Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy.* Front Sports Act Living. 2024;6:1429789 | https://pubmed.ncbi.nlm.nih.gov/39205815/ · doi:10.3389/fspor.2024.1429789 | RS + MA bayesiano; 9 estudios, 19 mediciones; adultos sanos. | [A] Pequeño beneficio hipertrófico con descansos >60 s; sin diferencias apreciables por encima de 90 s. | Pocos estudios, intervalos que cruzan 0, heterogeneidad. **Certeza baja.** | R7 |
| F | Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ. *Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals.* J Sports Sci. 2024;42(1):85–101 | https://pubmed.ncbi.nlm.nih.gov/38393985/ · doi:10.1080/02640414.2024.2321021 | Ensayo de 8 semanas en personas entrenadas (cuádriceps). | [A] Terminar con 1–2 RIR puede bastar para una hipertrofia similar al fallo. | Muestra pequeña, solo cuádriceps, 8 semanas. | R6 |

### Fuentes ampliadas

| # | Cita | URL / DOI | Hallazgo relevante | Limitaciones | Reglas |
|---|---|---|---|---|---|
| G1 | Faigenbaum AD, Kraemer WJ, Blimkie CJR, et al. *Youth Resistance Training: Updated Position Statement Paper From the NSCA.* J Strength Cond Res. 2009;23(Suppl 5):S60–S79 | doi:10.1519/JSC.0b013e31819df407 | [A] Seguro y eficaz con programa bien diseñado y **supervisado por adulto cualificado**; técnica primero; 2–3 sesiones/semana no consecutivas; progresión de carga del 5–10 %; sin llegar al fallo en trabajo de potencia. | Posición de expertos de 2009. No se verificó su postura sobre 1RM. | R14 |
| G2 | Lloyd RS, Faigenbaum AD, Stone MH, et al. *Position statement on youth resistance training: the 2014 International Consensus.* Br J Sports Med. 2014;48(7):498–505 | doi:10.1136/bjsports-2013-092952 | [M/S] Supervisión cualificada; competencia técnica antes que carga. | No se pudo leer el texto. | R14 |
| G3 | Bull FC, Al-Ansari SS, Biddle S, et al. *WHO 2020 guidelines on physical activity and sedentary behaviour.* Br J Sports Med. 2020;54(24):1451–1462 | doi:10.1136/bjsports-2020-102955 | [A] 5–17 años: ≥60 min/día de actividad; fortalecimiento ≥3 días/semana dentro de la actividad total. | Guía general de actividad, no de programación. | R14 |
| G4 | Stricker PR, Faigenbaum AD, McCambridge TM. *Resistance Training for Children and Adolescents.* Pediatrics. 2020;145(6):e20201011 | doi:10.1542/peds.2020-1011 | [A/S] Con supervisión y técnica correcta, lesiones poco frecuentes. | No se verificó su postura sobre 1RM. | R14 |
| H1 | Ratamess NA, et al. *ACSM position stand. Progression models in resistance training for healthy adults.* Med Sci Sports Exerc. 2009;41(3):687–708 | doi:10.1249/MSS.0b013e3181915670 | [A] Principiantes 8–12 RM; hipertrofia 1–12 RM con énfasis 6–12; 2–3 d/semana principiantes; **subir 2–10 % al superar el objetivo en 1–2 rep**. | Sustituida en parte por ACSM 2026; mucha opinión experta. | R2, R10 |
| H2 | Krieger JW. *Single versus multiple sets…: a meta-regression.* J Strength Cond Res. 2009;23:1890–1901 · *…for muscle hypertrophy: a meta-analysis.* 2010;24:1150–1159 | — | [A] 2–3 series por ejercicio > 1 serie (fuerza e hipertrofia); 2–3 vs 4–6 sin diferencia clara. | Razones de tamaño de efecto, no % de crecimiento. | R3 |
| H3 | Schoenfeld BJ, Ogborn D, Krieger JW. *Dose-response relationship between weekly resistance training volume and increases in muscle mass.* J Sports Sci. 2017;35(11):1073–1082 | doi:10.1080/02640414.2016.1210197 | [A] Relación dosis-respuesta; [S] <5 series/semana ya producen ganancia. | Pocos datos a volumen alto. | R3 |
| H4 | Androulakis-Korakakis P, Fisher JP, Steele J. *The Minimum Effective Training Dose Required to Increase 1RM Strength in Resistance-Trained Men.* Sports Med. 2020;50:751–765 | doi:10.1007/s40279-019-01236-0 | [A] Una serie 1–3 veces/semana basta para ganancias significativas de 1RM (subóptimas). | Solo hombres, 6 estudios. | R3 |
| H5 | Iversen VM, et al. *No Time to Lift? Designing Time-Efficient Training Programs for Strength and Hypertrophy.* Sports Med. 2021;51(10):2079–2095 | doi:10.1007/s40279-021-01490-1 | [A] ≥4 series semanales por grupo con 6–15 RM; multiarticulares; máquinas eficientes en tiempo para principiantes; superseries ahorran tiempo. | Revisión narrativa. | R3, R5, ajustes de tiempo |
| H6 | Remmert JF, et al. *Is There Too Much of a Good Thing? Meta-Regressions of the Effect of Per-Session Volume…* SportRxiv #537 (2025) | **Preprint** | [A del preprint] Rendimientos decrecientes por sesión; [S] ~11 series fraccionales/sesión. | **Preprint**, evidencia débil. | R4 |
| — | Schoenfeld BJ, Grgic J, Krieger J. *How many times per week should a muscle be trained to maximize muscle hypertrophy?* J Sports Sci. 2019;37(11):1286–1295 | — | [S] Con volumen igualado, la frecuencia no cambia la hipertrofia. | Críticas a la definición de volumen. | R1 |
| — | Grgic J, et al. *Effect of Resistance Training Frequency on Gains in Muscular Strength.* Sports Med. 2018;48(5):1207–1220 | — | [A] Sin efecto de la frecuencia sobre fuerza con volumen igualado. | — | R1 |
| — | Grgic J, Schoenfeld BJ, Orazem J, Sabol F. *Effects of resistance training performed to repetition failure or non-failure…* J Sport Health Sci. 2022;11(2):202–211 | doi:10.1016/j.jshs.2021.01.007 | [A] Sin diferencias significativas fallo vs no-fallo en fuerza ni hipertrofia; ligera ventaja de hipertrofia al fallo en entrenados. | — | R6 |
| — | Grgic J, et al. *Effects of Rest Interval Duration… on Measures of Muscular Strength.* Sports Med. 2018;48(1):137–151 · Schoenfeld BJ, et al. *Longer interset rest periods…* J Strength Cond Res. 2016;30(7):1805–1812 | doi:10.1519/JSC.0000000000001272 (2016) | [A] Entrenados: >2 min maximiza fuerza; no entrenados: 60–120 s bastan. 3 min > 1 min en entrenados. | Muestras pequeñas. | R7 |
| I1 | Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. *Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training.* J Strength Cond Res. 2017;31(12):3508–3523 | doi:10.1519/JSC.0000000000002200 | [A] Hipertrofia similar con carga baja y alta (al fallo); 1RM mejor con carga alta. | Todas las series al fallo. | R5 |
| I2 | Lopez P, et al. *Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis.* Med Sci Sports Exerc. 2021;53(6):1206–1216 | DOI no verificado | [A] Sin diferencias de hipertrofia entre cargas bajas/moderadas/altas (al fallo); fuerza: alta y moderada > baja. | — | R5 |
| I3–I6 | Kikuchi & Nakazato 2017 (J Exerc Sci Fit 15(1):37–42); Calatayud et al. 2015 (J Strength Cond Res 29(1):246–253); Kotarsky et al. 2018 (J Strength Cond Res 32(3):651–659); Thomas et al. 2017 (Isokinetics Exerc Sci 25(3):215–222) | — | [A] Flexiones (progresivas o con banda) pueden igualar al press de banca en ganancias de fuerza/hipertrofia a cargas equivalentes; la calistenia progresiva mejora la fuerza. | Muestras pequeñas, cortas, mayormente hombres jóvenes. | R15 |
| J1 | Zourdos MC, et al. *Novel Resistance Training–Specific RPE Scale Measuring Repetitions in Reserve.* J Strength Cond Res. 2016;30(1):267–275 | — | [A] Novatos subestiman el esfuerzo cerca del máximo. | n=29. | R6, explicación de RIR |
| J2 | Halperin I, et al. *Accuracy in Predicting Repetitions to Task Failure in Resistance Exercise.* Sports Med. 2022;52:377–390 | doi:10.1007/s40279-021-01559-x | [A] Se subestiman las repeticiones hasta el fallo en ~1 rep; el nivel de entrenamiento no moderó la precisión. | Alta heterogeneidad. | R6 |
| J3 | Steele J, et al. *Ability to predict repetitions to momentary failure is not perfectly accurate…* PeerJ. 2017;5:e4105 | — | [A] Error de ~2,6–3,4 rep; mejora con la experiencia. | — | R6 |
| K1 | LeSuer DA, et al. *The accuracy of prediction equations for estimating 1-RM performance…* J Strength Cond Res. 1997;11(4):211–213 | — | [A] Correlaciones altas pero errores sistemáticos; todas las ecuaciones subestimaron el peso muerto. | Universitarios no entrenados. | R11 |
| K2 | Reynolds JM, Gordon TJ, Robergs RA. *Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry.* J Strength Cond Res. 2006;20(3):584–592 | — | [A/S] 5RM predice mejor que 10RM y 20RM. | — | R11 |
| L1 | Bell L, et al. *Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach.* Sports Med Open. 2023;9:87 | doi:10.1186/s40798-023-00633-0 | [A] Descarga = periodo de menor estrés; lo habitual es reducir volumen. | Opinión de expertos. | R12 |
| L2 | Coleman M, et al. *Gaining more from doing less? The effects of a one-week deload period…* PeerJ. 2024;12:e16777 | — | [A] Una semana sin entrenar a mitad de programa no mejoró la hipertrofia y empeoró algo la fuerza del tren inferior. | — | R12 |
| L3 | Ogasawara R, et al. *Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training.* Eur J Appl Physiol. 2013 | doi:10.1007/s00421-012-2511-9 | [A] Pausas de 3 semanas: lo perdido se recupera rápido; resultado final similar. | n=14, no entrenados. | R12 |
| L4 | Encarnação IGA, et al. *Effects of Detraining on Muscle Strength and Hypertrophy Induced by Resistance Training.* Muscles. 2022;1(1):1 | doi:10.3390/muscles1010001 | [A] El desentrenamiento reduce adaptaciones pero no se pierden del todo. | Evidencia insuficiente sobre plazos. | R12 |
| M1 | Riebe D, et al. *Updating ACSM's Recommendations for Exercise Preparticipation Health Screening.* Med Sci Sports Exerc. 2015;47(11):2473–2479 | — | [A] Cribado según actividad actual, enfermedad cardiovascular/metabólica/renal conocida o síntomas, e intensidad deseada. | No se verificaron los criterios exactos. | R13 |
| M2 | PAR-Q+ (PAR-Q+ Collaboration; Warburton et al. 2011) | — | [A] Preguntas generales sobre corazón, dolor torácico, mareos, enfermedad crónica, medicación, problemas articulares, indicación médica. Un “sí” → seguimiento o consulta. | La app **no copia** el formulario; usa preguntas propias inspiradas en esos criterios. | R13 |
| M3 | Mottola MF, et al. *2019 Canadian guideline for physical activity throughout pregnancy.* Br J Sports Med. 2018;52(21):1339–1346 | — | [A/S] Sin contraindicaciones, actividad recomendada incluyendo fuerza; contraindicaciones requieren consulta. | Listas de contraindicaciones difieren entre fuentes. | R13 |
| M4 | ACOG Committee Opinion n.º 804 (2020). *Physical Activity and Exercise During Pregnancy and the Postpartum Period.* | — | [S] Evaluación clínica antes de empezar un programa. | No verificado en primaria. | R13 |
| — | Fisher J, et al. *The Role of Supervision in Resistance Training; an Exploratory Systematic Review and Meta-Analysis.* Int J Strength Cond. 2022;2(1) | doi:10.47206/ijsc.v2i1.101 | [A] Supervisión: efecto pequeño-moderado sobre fuerza. | Sin datos de adherencia. | R14, avisos de técnica |

### Fuentes añadidas en la versión 1.1 (13 de noviembre de 2026)

| # | Cita | URL / DOI | Tipo y población | Hallazgo relevante | Limitaciones / certeza | Reglas que sustenta |
|---|---|---|---|---|---|---|
| N1 | Herrmann SD, et al. *2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities.* J Sport Health Sci. 2024 | PubMed 38242596 | [A] Compendio de valores MET por actividad (adultos 19–59 años). Código 02054 «ejercicios de fuerza múltiples, 8–15 repeticiones» = 3,5 MET; 02052 «sentadillas, peso muerto… lento o explosivo» = 5,0 MET. | Valores medios de grupo: no tienen en cuenta la composición corporal, el descanso entre series ni la eficiencia individual. Existe un compendio aparte para mayores de 60 años (no aplicado). | R18 |
| N2 | Saw AE, Main LC, Gastin PB. *Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures: a systematic review.* Br J Sports Med. 2016;50(5):281–291 | doi:10.1136/bjsports-2015-094758 | [A] Revisión sistemática (56 estudios, deportistas): las medidas subjetivas (bienestar, estrés percibido) reflejaron la carga de entrenamiento aguda y crónica con más sensibilidad y consistencia que las objetivas. | Deportistas, no población general; cuestionarios diversos. | R19 |
| N3 | Craven J, et al. *Effects of Acute Sleep Loss on Physical Performance: A Systematic and Meta-Analytical Review.* Sports Med. 2022;52(11):2669–2690 | doi:10.1007/s40279-022-01706-y | [A] Dormir ≤ 6 h redujo el rendimiento físico en torno a un 7–8 % de media, con heterogeneidad muy alta; efecto más claro en tareas de tarde y con privación total o restricción al final de la noche. | 89 % hombres; el efecto en fuerza parece pequeño según comentarios secundarios. | R19 |
| N4 | Ribeiro AS, et al. *Effect of Different Warm-up Procedures on the Performance of Resistance Training Exercises.* Percept Mot Skills. 2014 · Ribeiro et al. *The Role of Specific Warm-up during Bench Press and Squat Exercises: A Novel Approach.* Int J Environ Res Public Health. 2020;17(18):6882 | — | [A] 2014: el tipo de calentamiento no cambió las repeticiones hasta el fallo al 80 % 1RM. 2020: series de aproximación con cargas crecientes mejoraron la producción de fuerza; pocas repeticiones con cargas bajas no bastaron en sentadilla. | Estudios pequeños, cruzados, en hombres entrenados; resultados no del todo concordantes. | R21 |

## 2. Síntesis

### 2.1 Conclusiones relativamente consistentes
1. Cualquier entrenamiento de fuerza progresivo supera a no entrenar; lo que más importa es empezar y mantenerse (A, B).
2. **No hay una zona mágica de 8–12 repeticiones** para la hipertrofia: resultados similares en un rango amplio de cargas si las series se acercan al fallo (I1, I2).
3. **Las cargas altas son mejores para la fuerza máxima** (1RM dinámico) (A, B, I1, I2).
4. **Más volumen da más resultado con rendimientos decrecientes**; volúmenes bajos ya producen ganancias, así que **10 series no son un mínimo** (C, H2–H5).
5. Con el volumen igualado, **frecuencia 3 no es siempre superior a 2 o 1** para hipertrofia (C, Schoenfeld 2019); para fuerza hay una señal positiva modesta.
6. **Cerca del fallo ≠ al fallo**; el fallo no es necesario (F, D, Grgic 2022, A).
7. La estimación del RIR es imperfecta: la gente suele creerse más cerca del fallo de lo que está (J1–J3).
8. La estimación del 1RM empeora con más repeticiones (K1, K2).
9. Los jóvenes pueden entrenar fuerza con **supervisión cualificada, técnica primero y progresión gradual** (G1–G4).
10. La calistenia progresiva puede igualar al press de banca a cargas equivalentes (I3–I6).

### 2.2 Evidencia limitada o incierta
- Umbrales exactos donde el volumen deja de aportar (preprints y prensa, no verificados).
- Efecto del descanso: pequeño, certeza baja (E).
- Si los principiantes estiman peor el RIR (resultados mixtos: J1/J3 frente a J2).
- Descargas: sobre todo opinión de expertos; una semana sin entrenar no mostró beneficio (L1, L2).
- Curso temporal del desentrenamiento (L4).
- Calistenia frente a pesos a largo plazo y en entrenados.
- Adherencia como variable: poca evidencia directa (supervisión: Fisher 2022).
- Detalles de ACSM 2026 sobre descanso, principiantes y certeza: **no verificados** (sin texto completo).

### 2.3 Decisiones prácticas de esta app (reglas del motor)

Todas son **editables** por la persona y se muestran con su explicación en la app.

| Regla | Valor por defecto | Respaldo y estado |
|---|---|---|
| **R1 · Frecuencia** | “Auto”: con 1–3 sesiones, cuerpo completo (frecuencia = sesiones); con 4–5, torso/pierna o combinaciones (frecuencia 2). Se puede pedir 1, 2 o 3. La frecuencia **solo reparte** el volumen. Si se pide más frecuencia que sesiones → **conflicto explicado** con alternativas; nunca se cambia en silencio. | A, B, C, Schoenfeld 2019, Grgic 2018. Decisión práctica. |
| **R2 · Sesiones por semana** | Lo que el motor propone automáticamente: principiante 3, tras pausa 4, intermedio 5 (aunque se marquen más días; se avisa y se puede cambiar). **Empuje/tirón/pierna 6 días nunca es la recomendación automática** (solo plantilla para nivel intermedio). Días elegidos con la máxima separación posible. | H1 (2–3 d principiantes). Decisión práctica. |
| **R3 · Volumen semanal** | Series “fraccionales” (directa = 1, indirecta = 0,5, **estimación**). Orientativo: principiante 6–9 en grupos grandes (4–8 bíceps/tríceps, 3–6 gemelos/abdomen); tras pausa 8–12; intermedio 10–16. Condición física general: algo menos. Prioridad muscular: +1/+2. **No es un mínimo**: si no cabe en el tiempo, se avisa y se ofrece completar. | C, H2–H5. El rango 6–10 propuesto en el encargo es razonable como punto de partida, no un mínimo. |
| **R4 · Volumen por sesión** | Aviso si un grupo supera ~10 series fraccionales en una sesión. | H6 (preprint, débil). |
| **R5 · Repeticiones** | Hipertrofia: pesados 6–10 (principiante 8–12), multiarticulares 8–12, accesorios 10–15 y 12–20 en laterales/posteriores/gemelos. Fuerza: principal pesado 6–8 (principiante), 5–8 (tras pausa), 4–6 (intermedio); **nunca 1–3 repeticiones** ni máximos para principiantes. Mixta: principal 5–8 (principiante 6–10). Peso corporal 8–20 y luego variante más difícil. | I1, I2, A, B, H1, H5. Límites concretos: decisión práctica. |
| **R6 · Esfuerzo (RIR)** | Principiante RIR 2–3; general 1–3; accesorios en intermedios con hipertrofia 1–2; principal de fuerza 2–3; **nunca fallo por defecto**. RIR opcional al registrar: si no se anota, no se inventa. | F, D, Grgic 2022, J1–J3. |
| **R7 · Descansos** | 2:30 en principal pesado (3:00 si fuerza), 2:00 en multiarticulares, 1:30 en accesorios, 1:00 en core. Aviso si se baja de 60 s. Modificables. | E, Grgic 2018, Schoenfeld 2016. |
| **R8 · Familiarización** | Principiante 2 semanas, tras pausa 1: una serie menos y RIR 3–4 al crear cada sesión. | Imprecisión del RIR (J) y aprendizaje técnico (consenso). Decisión práctica. |
| **R9 · Orden y aproximaciones** | Ejercicios exigentes primero; 2–3 series de aproximación en el principal, 1 en secundarios; no cuentan como volumen. | A (ejercicio al inicio de la sesión). |
| **R10 · Doble progresión** | Subir solo si **todas** las series requeridas llegan al máximo del rango con la misma carga y RIR anotado ≥1. Incremento = el menor disponible (configurable). Si el salto previsto haría caer por debajo del rango (estimación Epley), no se impone. Sin RIR → subida opcional. | H1 (2–10 %). Método de consenso; no hay ensayos que lo comparen con otros. |
| **R11 · Récords y 1RM estimado** | Mejor carga para N repeticiones (mismo ejercicio, solo series de trabajo). 1RM estimado (Epley) **solo** en multiarticulares con peso libre, con series de 1–10 repeticiones, etiquetado como estimación y nunca en menores. | K1, K2. |
| **R12 · Pausas y descargas** | Sesión floja aislada: nada. Dos seguidas por debajo del rango: sugerir revisar carga/descanso/recuperación. Tras >21 días sin un ejercicio: vuelta con ~15 % menos y más margen. Sin descargas obligatorias. | L1–L4. Cifras: heurística. |
| **R13 · Fuera de alcance** | Dolor persistente, lesión reciente, enfermedad cardiovascular/metabólica/renal o síntomas, embarazo/posparto u otra condición → no se genera programa automático ni se sugiere subir cargas; se recomienda valoración profesional. El registro manual sigue disponible. Se puede reactivar declarando autorización profesional. Molestia marcada en un ejercicio → sin sugerencia de subida. | M1–M4. |
| **R14 · Menores** | <14: sin programa automático (programa supervisado). 14–17: programa específico (técnica primero, 1–2 series, 8–15 repeticiones, RIR 3–4, sin fallo, sin 1RM, ≤3 días), con confirmación de supervisión adulta cualificada. **No se aplica el motor de adultos.** | G1–G4. Aplicación conservadora. |
| **R15 · Peso corporal** | Progresión por repeticiones y variantes más difíciles; asistencia: menos = más difícil. Sin material no se simula un tirón cargado: se muestra la carencia y alternativas. | I3–I6. |
| **R16 · Días consecutivos** | El reparto evita repetir grupos en días naturales seguidos (incluido domingo→lunes). Si no se puede, el segundo día lleva una serie menos y +1 RIR en esos ejercicios. | Decisión práctica (no hay evidencia directa). |
| **R17 · Material** | Máquinas, pesos libres, bandas y peso corporal se consideran válidos; se elige según disponibilidad. Los kg de máquinas/variantes distintas no se comparan ni se trasladan. | A (equipo no es factor consistente), H5. |
| **R18 · Calorías (estimación)** | Rango = 3,5–5,0 MET × peso corporal (kg) × horas de sesión sin pausas, redondeado a 10 kcal. Solo si hay peso anotado y la sesión dura ≥ 5 min. Se muestra como «aprox.» e incluye el gasto en reposo. | N1. Es una estimación de grupo, no una medida. |
| **R19 · Preparación del día** | Pregunta opcional al empezar: sueño, energía y agujetas (1–5). «Con menos margen» si sueño ≤ 2, energía ≤ 2 o agujetas ≥ 4: se sugiere +1 RIR, no buscar récords, mantener la carga si tocaba subir y, si se quiere, quitar una serie pendiente por ejercicio (con deshacer). Nunca bloquea el entrenamiento. | N2, N3. Umbrales: decisión práctica. |
| **R20 · Días desde el último entrenamiento** | Por músculo, fecha más reciente con series de trabajo completadas donde es músculo **principal**. Se muestra como dato, sin «porcentaje de recuperación». | Decisión práctica: no hay forma fiable de estimar la recuperación con estos datos. |
| **R21 · Series de aproximación** | Con la carga de trabajo prevista: 1 serie → 60 %×6; 2 → 50 %×8 y 75 %×4; 3 → 40 %×8, 60 %×5 y 80 %×3; 4 → 30 %×10, 50 %×6, 70 %×4 y 85 %×2. Redondeado al incremento del material y nunca por debajo de la barra. Se rellena sin marcar. | N4. Convención práctica; la evidencia es limitada. |
| **R22 · Récords en directo y en el resumen** | Solo si hay historial previo del mismo ejercicio (la primera vez no es récord). Con carga: más kg que nunca con al menos esas repeticiones, o más repeticiones que nunca con al menos esa carga. Peso corporal/banda: más repeticiones sin asistencia (y con igual o más lastre). Tiempo: más segundos. Asistida: menos asistencia con ≥ repeticiones. Un récord por ejercicio en el resumen. | Extiende R11 (mismo ejercicio, solo series de trabajo). |

### 2.4 Comprobación de los principios del encargo
- (a) Sin frontera mágica en 8–12: **se sostiene**.
- (b) Cargas altas mejores para fuerza máxima: **se sostiene** (1RM dinámico).
- (c) Volumen con rendimientos decrecientes; 10 series no es mínimo: **se sostiene**.
- (d) Frecuencia 3 no siempre superior: **se sostiene**.
- (e) Cerca del fallo ≠ fallo: **se sostiene**.
- (f) Descansos muy cortos pueden restar algo: **se sostiene con baja certeza**.
- (g) Adherencia y técnica importan: **plausible y de consenso**, evidencia directa limitada.

## 3. Cómo verificar o actualizar

1. Permitir acceso a pubmed/pmc y webs de editoriales y leer los textos completos de A–F.
2. Revisar especialmente: rangos y certeza de ACSM 2026 (A), umbrales de Pelland (C), detalles de G2/G4 sobre 1RM en menores.
3. Si cambia una regla, modificar `src/domain/engine/params.ts`, subir `ENGINE_VERSION` y actualizar esta tabla. Las rutinas guardadas conservan la versión del motor con la que se generaron.
