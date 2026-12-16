import { beforeEach, describe, expect, it } from 'vitest'
import { BackupError, exportBackup, parseBackupText, restoreBackup, type BackupFile } from '../../src/data/backup'
import { db, useDatabase } from '../../src/data/db'
import { createRoutine, getRoutineBundle, saveSession, startSessionFromDay } from '../../src/data/repo'
import { generateRoutine } from '../../src/domain/engine/generator'
import { defaultProfile } from '../../src/domain/profile'
import type { Profile, RoutineVersion, Session } from '../../src/domain/types'

let n = 0
beforeEach(() => useDatabase(`w19-${Date.now()}-${n++}`))

async function copy(): Promise<BackupFile> {
  const p = { ...defaultProfile(0), level: 'intermediate' as const, days: [0, 2, 4] }
  await db().profile.put(p)
  const g = generateRoutine(p)
  if (g.status !== 'ok') throw new Error(g.status)
  const r = await createRoutine(g.draft)
  const s = await startSessionFromDay(r.id, (await getRoutineBundle(r.id))!.version.days[0].id)
  Object.assign(s.exercises[0].sets[0], { completed: true, completedAt: 1, weightKg: 52.5, reps: 9 })
  await saveSession(s)
  return exportBackup()
}
const version = (f: BackupFile) => f.tables.routineVersions![0] as RoutineVersion
const session = (f: BackupFile) => f.tables.sessions![0] as Session
const loose = (o: unknown) => o as Record<string, unknown>

describe('Una copia dañada por dentro se rechaza entera', () => {
  const broken: [string, (f: BackupFile) => void][] = [
    ['rutina con series negativas', (f) => { version(f).days[0].exercises[0].prescription.sets = -3 }],
    ['rutina sin la dosis de un ejercicio', (f) => { delete loose(version(f).days[0].exercises[0]).prescription }],
    ['descanso que no es un número', (f) => { loose(version(f).days[0].exercises[0].prescription).restSec = 'dos minutos' }],
    ['día sin lista de ejercicios', (f) => { loose(version(f).days[1]).exercises = null }],
    ['día del calendario roto', (f) => { loose(version(f)).schedule = [{ weekday: 'lunes' }] }],
    ['serie que no es una serie', (f) => { loose(session(f).exercises[0]).sets = [null] }],
    ['kilos que son texto', (f) => { loose(session(f).exercises[0].sets[0]).weightKg = '52,5' }],
    ['bloque sin tramos', (f) => { loose(session(f).exercises[0].sets[0]).block = { plannedSegments: 2 } }],
    ['perfil sin días', (f) => { delete loose(f.tables.profile![0]).days }],
    ['ejercicio propio sin músculos', (f) => { f.tables.customExercises = [{ id: 'propio_x', name: 'Mío' }] }],
  ]
  it.each(broken)('%s: no se escribe nada', async (_name, damage) => {
    const f = structuredClone(await copy())
    const before = [await db().routineVersions.toArray(), await db().sessions.toArray(), await db().profile.toArray()]
    damage(f)
    expect(() => parseBackupText(JSON.stringify(f))).toThrow(BackupError)
    expect([await db().routineVersions.toArray(), await db().sessions.toArray(), await db().profile.toArray()]).toEqual(before)
  })

  it('una copia buena pasa y vuelve igual, también sin los campos que no existían en la 1.0', async () => {
    const f = structuredClone(await copy())
    const old = structuredClone(f)
    Object.assign(old, { formatVersion: 1, schemaVersion: 1, appVersion: '1.0.0' })
    for (const v of old.tables.routineVersions as RoutineVersion[]) {
      for (const k of ['plan', 'familiarization']) delete loose(v)[k]
      for (const e of v.days.flatMap((d) => d.exercises)) { delete e.origin; delete e.optional; for (const k of ['unit', 'reference', 'setGroups']) delete loose(e.prescription)[k] }
    }
    for (const s of old.tables.sessions as Session[]) for (const e of s.exercises) { for (const k of ['plannedIndex', 'movedLater', 'equipmentContext']) delete loose(e)[k]; e.sets.forEach((x) => { for (const k of ['effort', 'method', 'block', 'groupId']) delete loose(x)[k] }) }
    for (const p of old.tables.profile as Profile[]) for (const k of ['experience', 'continuity', 'priorityRegions', 'frequencyExtraRegions', 'strengthRefs', 'returningAdaptation', 'splitPref']) delete loose(p)[k]
    for (const file of [f, old]) {
      useDatabase(`w19b-${Date.now()}-${n++}`)
      await restoreBackup(parseBackupText(JSON.stringify(file)), 'replace')
      const s = (await db().sessions.toArray())[0]
      expect([s.exercises[0].sets[0].weightKg, s.exercises[0].sets[0].reps]).toEqual([52.5, 9])
      expect((await db().routineVersions.toArray())[0].days).toEqual((file.tables.routineVersions![0] as RoutineVersion).days)
    }
  })
})
