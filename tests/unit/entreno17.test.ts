import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportBackup, parseBackupText, restoreBackup } from '../../src/data/backup'
import { db, useDatabase } from '../../src/data/db'
import { backToVersion, createRoutine, getRoutineBundle, makeSessionExercise, replaceInSession, saveRoutineVersion, saveSession, startSessionFromDay, swapAlways } from '../../src/data/repo'
import { generateRoutine } from '../../src/domain/engine/generator'
import { defaultProfile } from '../../src/domain/profile'
import { undoEdit, unmarkSet } from '../../src/domain/sessionEdits'
import { looksWrong } from '../../src/domain/setEntry'
import type { Session } from '../../src/domain/types'

let n = 0
beforeEach(() => useDatabase(`w17-${Date.now()}-${n++}`))

async function open() {
  const p = { ...defaultProfile(0), level: 'intermediate' as const, days: [0, 2, 4] }
  await db().profile.put(p)
  const g = generateRoutine(p)
  if (g.status !== 'ok') throw new Error(g.status)
  const r = await createRoutine(g.draft)
  const b = (await getRoutineBundle(r.id))!
  const s = await startSessionFromDay(r.id, b.version.days[0].id)
  return { p, r, b, s }
}
const tick = (s: Session, ex: number, set: number): Session => {
  const c = structuredClone(s)
  Object.assign(c.exercises[ex].sets[set], { completed: true, completedAt: 1, weightKg: 40, reps: 8 })
  return c
}

describe('Deshacer solo lo que toca', () => {
  it('quitar un ejercicio y deshacerlo conserva la serie marcada después en otro', async () => {
    const { s } = await open()
    const without = { ...s, exercises: s.exercises.slice(1) }
    const later = tick(without, 0, 0)
    const back = undoEdit(s, without, later)!
    expect(back.exercises.map((e) => e.uid)).toEqual(s.exercises.map((e) => e.uid))
    expect(back.exercises[1].sets[0].completed).toBe(true)
    expect(back.exercises[0]).toEqual(s.exercises[0])
  })
  it('no borra series: si el ejercicio cambiado ya tiene algo apuntado, no se deshace', async () => {
    const { p, s } = await open()
    const swapped = replaceInSession(s, s.exercises[0].uid, 'prensa', p)
    expect(undoEdit(s, swapped, tick(swapped, 0, 0))).toBeNull()
    expect(undoEdit(s, swapped, swapped)!.exercises).toEqual(s.exercises)
  })
  it('conserva un ejercicio añadido después y un descanso empezado después', async () => {
    const { s } = await open()
    const note = { ...s, notes: 'prueba' }
    const extra = makeSessionExercise('prensa', null)
    const rest = { startedAt: 5, durationSec: 90, setId: 'x' }
    const back = undoEdit(s, note, { ...note, exercises: [...note.exercises, extra], rest })!
    expect(back.notes).toBe(s.notes)
    expect(back.rest).toEqual(rest)
    expect(back.exercises.at(-1)?.uid).toBe(extra.uid)
  })
  it('desmarcar una serie anterior no para el descanso de la última', async () => {
    const { s } = await open()
    const [a, b] = [s.exercises[0].sets[0].id, s.exercises[0].sets[1].id]
    const two = { ...tick(tick(s, 0, 0), 0, 1), rest: { startedAt: 5, durationSec: 90, setId: b } }
    const uid = s.exercises[0].uid
    const first = unmarkSet(two, uid, a)
    expect(first.exercises[0].sets.map((x) => x.completed).slice(0, 2)).toEqual([false, true])
    expect(first.rest?.setId).toBe(b)
    expect(unmarkSet(two, uid, b).rest).toBeNull()
    expect(first.exercises[0].sets[0]).toMatchObject({ weightKg: 40, reps: 8 })
  })
})

describe('Peso que parece una errata', () => {
  it('desde 500 kg pregunta, salvo que ya lo hayas movido', () => {
    expect(looksWrong(5000, null)).toBe(true)
    expect(looksWrong(5000, 320)).toBe(true)
    expect(looksWrong(500, 480)).toBe(true)
    expect(looksWrong(500, 500)).toBe(false)
    expect(looksWrong(520, 540)).toBe(false)
    expect(looksWrong(52.5, 50)).toBe(false)
  })
})

describe('Cambiar siempre: rutina y entrenamiento a la vez', () => {
  it('guarda los dos y conserva las series hechas', async () => {
    const { p, r, b, s } = await open()
    const done = tick(s, 1, 0)
    await saveSession(done)
    const uid = done.exercises[1].uid
    const res = (await swapAlways(done, uid, 'press_banca_mancuernas', p))!
    const after = (await getRoutineBundle(r.id))!
    expect(after.version.days[0].exercises[1].exerciseId).toBe('press_banca_mancuernas')
    expect([res.before, res.after]).toEqual([b.version.id, after.version.id])
    const saved = (await db().sessions.get(s.id))!
    expect(saved.exercises[1].sets.every((x) => x.completed)).toBe(true)
    expect(saved.exercises[2]).toMatchObject({ exerciseId: 'press_banca_mancuernas', replacedFrom: done.exercises[1].exerciseId })
    expect(saved.exercises[2].sets.every((x) => x.weightKg === null && !x.completed)).toBe(true)
    expect(saved.routineVersionId).toBe(b.version.id)
  })
  it('si falla la escritura del entrenamiento, la rutina tampoco cambia', async () => {
    const { p, r, b, s } = await open()
    const put = vi.spyOn(db().sessions, 'put').mockRejectedValue(new Error('sin espacio'))
    await expect(swapAlways(s, s.exercises[1].uid, 'press_banca_mancuernas', p)).rejects.toThrow()
    put.mockRestore()
    const after = (await getRoutineBundle(r.id))!
    expect(after.version.id).toBe(b.version.id)
    expect(after.versions).toHaveLength(1)
    expect((await db().sessions.get(s.id))!.exercises[1].exerciseId).toBe(s.exercises[1].exerciseId)
  })
  it('con el mismo ejercicio dos veces cambia solo el elegido; si la rutina ya no lo lleva, no toca nada', async () => {
    const { p, r, b, s } = await open()
    const days = structuredClone(b.version.days)
    days[0].exercises.push({ ...structuredClone(days[0].exercises[0]), uid: 'repetido' })
    await saveRoutineVersion(r.id, { days }, 'repetido')
    const s2 = { ...structuredClone(s) }
    s2.exercises.push({ ...structuredClone(s2.exercises[0]), uid: 'ses-repetido', plannedIndex: days[0].exercises.length - 1 })
    await swapAlways(s2, 'ses-repetido', 'prensa', p)
    const d = (await getRoutineBundle(r.id))!.version.days[0].exercises
    expect(d[0].exerciseId).toBe(days[0].exercises[0].exerciseId)
    expect(d.at(-1)?.exerciseId).toBe('prensa')
    await saveRoutineVersion(r.id, { days: [{ ...days[0], exercises: [] }] }, 'vacía')
    expect(await swapAlways(s, s.exercises[1].uid, 'prensa', p)).toBeNull()
  })
  it('«siempre», luego «solo hoy» y otra vez «siempre»: sigue siendo el mismo hueco de la rutina', async () => {
    const { p, r, b, s } = await open()
    const at = s.exercises.length - 1
    const original = b.version.days[0].exercises[at].exerciseId
    const ids = async () => (await getRoutineBundle(r.id))!.version.days[0].exercises.map((e) => e.exerciseId)
    const before = await ids()
    const [first, second] = ['curl_martillo', 'curl_polea', 'curl_mancuernas'].filter((x) => !before.includes(x))
    const one = (await swapAlways(s, s.exercises[at].uid, first, p))!.session
    const two = replaceInSession(one, one.exercises[at].uid, second, p)
    expect(two.exercises[at]).toMatchObject({ exerciseId: second, replacedFrom: original, plannedId: first })
    const back = await swapAlways(two, two.exercises[at].uid, original, p)
    expect(back).not.toBeNull()
    expect(await ids()).toEqual(before)
  })
  it('deshacerlo no pisa una edición posterior de la rutina', async () => {
    const { p, r, b, s } = await open()
    const res = (await swapAlways(s, s.exercises[1].uid, 'press_banca_mancuernas', p))!
    const edited = await saveRoutineVersion(r.id, { schedule: b.version.schedule.slice(0, 2) }, 'otra cosa')
    expect(await backToVersion(r.id, res.before, res.after)).toBe(false)
    expect((await getRoutineBundle(r.id))!.version.id).toBe(edited.id)
  })
})

describe('Mi vídeo y mi imagen van en la copia', () => {
  const video = (value: string) => ({ id: 'video-curl_barra', exerciseId: 'curl_barra', kind: 'link' as const, value, createdAt: 1 })
  it('reemplazar los recupera; fusionar dos veces no los duplica ni pisa el de este móvil', async () => {
    await db().userMedia.bulkPut([video('https://www.youtube.com/watch?v=aaaaaaaaaaa'), { id: 'um1', exerciseId: 'propio_x', kind: 'image', value: 'data:image/png;base64,AAAA', createdAt: 2 }])
    const file = parseBackupText(JSON.stringify(await exportBackup()))
    useDatabase(`w17b-${Date.now()}`)
    await restoreBackup(file, 'replace')
    expect((await db().userMedia.toArray()).map((m) => m.value).sort()).toEqual(['data:image/png;base64,AAAA', 'https://www.youtube.com/watch?v=aaaaaaaaaaa'])
    await db().userMedia.put(video('https://www.youtube.com/watch?v=bbbbbbbbbbb'))
    await restoreBackup(file, 'merge')
    await restoreBackup(file, 'merge')
    expect(await db().userMedia.count()).toBe(2)
    expect((await db().userMedia.get('video-curl_barra'))?.value).toContain('bbbbbbbbbbb')
  })
  it('una copia con un enlace peligroso no escribe nada', async () => {
    const file = await exportBackup()
    file.tables.userMedia = [video('javascript:alert(1)')]
    expect(() => parseBackupText(JSON.stringify(file))).toThrow()
    expect(await db().userMedia.count()).toBe(0)
  })
})
