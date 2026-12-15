/**
 * Cada rutina guarda la explicación con la que se creó. Lo guardado no se toca: al enseñarlo, los textos de versiones
 * anteriores se pasan a lenguaje llano y se ocultan los que solo describen cómo calcula la app.
 */
const HIDE = [/^Dosis base de la plantilla/, /^Frecuencia directa/, /^Volumen: series directas/, /^Repeticiones, (margen|esfuerzo)/, /^Progresión: doble progresión/]
const SWAP: [RegExp, string][] = [
  [/^Referencias provisionales:.*$/, 'Hemos elegido los básicos por tu material. Si prefieres otros, cámbialos en tu perfil.'],
  [/^(Aprendizaje|Adaptación tras la pausa): .*?(\d+) días válidos.*$/, 'Los primeros $2 días válidos llevan la mitad de las series, dejando 3–4 repeticiones en reserva.'],
  [/max\(1, mitad de series\)/gi, 'la mitad de las series'],
  [/\s*\(versión editorial [^)]*\)/g, ''],
]

export function plainReasons(list: string[]): string[] {
  return [...new Set(list.filter((t) => !HIDE.some((r) => r.test(t))).map((t) => SWAP.reduce((a, [r, s]) => a.replace(r, s), t)))]
}

/** Nota de cada versión guardada («Generada por el motor 2.3.0» → «Propuesta de la app»). */
export function plainNote(note: string): string {
  return note.replace(/^Generada por el motor [\d.]+$/, 'Propuesta de la app').replace(/^Desde plantilla \w+ «(.+)» \(versión editorial \d+\)$/, 'Plantilla «$1»')
}
