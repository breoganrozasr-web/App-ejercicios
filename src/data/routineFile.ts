import { loadCustomExercises, log } from './repo'
import { db } from './db'
import { ENGINE_VERSION } from '../domain/engine/params'
import { buildImport, customsIn, exportRoutine, parseRoutineFile, reviewRoutine, routineSignature, type ImportLine, type SharedRoutine } from '../domain/routineShare'
import type { Profile, Routine, RoutineVersion } from '../domain/types'
import { newId, toLocalDate } from '../domain/util'

export { customsIn, exportRoutine, parseRoutineFile, reviewRoutine }

export const routineFileName = (name: string): string => `forja-rutina-${name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'rutina'}.json`

/** Una rutina que ya se tiene con la misma estructura, aunque se llame de otra forma. */
export async function findSame(r: SharedRoutine): Promise<Routine | null> {
  const sig = routineSignature(r)
  const versions = new Map((await db().routineVersions.toArray()).map((v) => [v.id, v]))
  for (const x of await db().routines.toArray()) {
    const v = versions.get(x.currentVersionId)
    if (v && routineSignature(exportRoutine(x.name, v)) === sig) return x
  }
  return null
}

/** Guarda la rutina nueva y sus ejercicios propios de una vez, sin activarla. Si algo falla, no queda nada a medias. */
export async function importRoutine(r: SharedRoutine, lines: ImportLine[], choice: Record<string, string | null>, name: string, profile: Profile | null | undefined): Promise<Routine> {
  const now = Date.now()
  const { days, schedule, customs } = buildImport(r, lines, choice, profile, now)
  if (!days.some((d) => d.exercises.length)) throw new Error('No queda ningún ejercicio que guardar.')
  const [id, versionId] = [newId('rt'), newId('rv')]
  const names = new Set((await db().routines.toArray()).map((x) => x.name))
  const base = name.trim().slice(0, 80) || r.name
  let title = base
  for (let n = 2; names.has(title); n++) title = `${base} (${n})`
  const routine: Routine = { id, name: title, kind: 'custom', status: 'active', currentVersionId: versionId, createdAt: now, updatedAt: now, startedOn: toLocalDate() }
  const version: RoutineVersion = { id: versionId, routineId: id, version: 1, createdAt: now, engineVersion: ENGINE_VERSION, days, schedule, rampWeeks: 0, rationale: [], warnings: [], changeNote: 'Traída de un archivo' }
  await db().transaction('rw', [db().routines, db().routineVersions, db().customExercises, db().changelog], async () => {
    if (customs.length) await db().customExercises.bulkAdd(customs)
    await db().routines.add(routine)
    await db().routineVersions.add(version)
    await log('routine', id, `Rutina traída de un archivo: ${title}`)
  })
  if (customs.length) await loadCustomExercises()
  return routine
}
