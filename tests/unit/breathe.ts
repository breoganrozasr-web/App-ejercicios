/**
 * Deja respirar al proceso en los recorridos largos. Vitest habla con cada proceso de pruebas y da la conexión por perdida si pasa un
 * minuto sin respuesta («Timeout calling "onTaskUpdate"»): un bucle que calcula 1500 planes de un tirón lo provoca en un equipo lento.
 */
export const breathe = (i: number, every = 10): Promise<void> | void => (i % every === 0 ? new Promise((r) => setTimeout(r, 0)) : undefined)
