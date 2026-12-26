import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { db } from '../../data/db'
import { deleteMachine, fitId, putMachinePhoto, saveMachine } from '../../data/places'
import { getExercise } from '../../domain/catalog'
import type { Gym, Machine } from '../../domain/types'
import { DecimalInput, Toggle } from '../components/inputs'
import { Sheet, useConfirm, useToast } from '../components/overlay'
import { compressImage } from '../photos'

const FIELDS = [['seat', 'Asiento', '4'], ['back', 'Respaldo', '2'], ['pulley', 'Altura de la polea', '7'], ['grip', 'Agarre', 'ancho']] as const

/** Nombres que ya se usaban en este ejercicio y todavía no tienen ficha. */
const legacy = (contexts: string[], machines: Machine[], gyms: string[]) => contexts.filter((c) => !machines.some((m) => m.context === c) && !gyms.includes(c))

/**
 * Qué máquina se usa y cómo se coloca uno en ella (M02 y M03). Vale para el entrenamiento abierto y para la ficha del
 * ejercicio; `onPick` solo existe cuando hay una sesión a la que ponérsela.
 */
export function MachineSheet({ open, exerciseId, gym, current, context, onPick, onClose }: {
  open: boolean; exerciseId: string | null; gym: Gym; current?: string; context?: string; onPick?: (m: Machine | null) => void; onClose: () => void
}) {
  return (
    <Sheet open={open && !!exerciseId} onClose={onClose} title="Máquina y ajustes">
      {exerciseId && <Body exerciseId={exerciseId} gym={gym} current={current} context={context} onPick={onPick} />}
    </Sheet>
  )
}

function Body({ exerciseId, gym, current, context, onPick }: { exerciseId: string; gym: Gym; current?: string; context?: string; onPick?: (m: Machine | null) => void }) {
  const toast = useToast()
  const machines = useLiveQuery(() => db().machines.where('gymId').equals(gym.id).toArray(), [gym.id])
  const contexts = useLiveQuery(async () => (await db().exerciseSettings.get(exerciseId))?.contexts ?? [], [exerciseId], [] as string[])
  const gyms = useLiveQuery(async () => (await db().gyms.toArray()).map((g) => g.name), [], [] as string[])
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string | null>(current ?? null)
  if (!machines) return null
  const mine = machines.filter((m) => m.name && !m.archivedAt && m.exerciseIds.includes(exerciseId))
  const others = machines.filter((m) => m.name && !m.archivedAt && !m.exerciseIds.includes(exerciseId) && sameKind(m, exerciseId))
  const old = legacy(contexts, machines, gyms)
  const sel = picked ? mine.find((m) => m.id === picked) : undefined
  const choose = (m: Machine | null) => { setPicked(m?.id ?? null); onPick?.(m) }
  const create = async (n: string, asContext = false) => {
    const m = await saveMachine({ gymId: gym.id, name: n, exerciseIds: [exerciseId], ...(asContext ? { context: n } : {}) })
    setName('')
    choose(m)
  }
  return (
    <div className="stack">
      <p className="small muted" style={{ marginTop: -8 }}>{getExercise(exerciseId)?.name} · {gym.name}</p>
      <div className="stack-sm">
        <span className="label">Qué máquina es</span>
        <div className="row wrap" role="group" aria-label="Qué máquina es">
          <button className="chip" aria-pressed={!sel && !(context && old.includes(context))} onClick={() => choose(null)}>Ninguna en concreto</button>
          {mine.map((m) => <button key={m.id} className="chip" aria-pressed={sel?.id === m.id} onClick={() => choose(m)}>{m.favorite ? '★ ' : ''}{m.name}</button>)}
          {old.map((c) => <button key={c} className="chip" aria-pressed={context === c && !sel} onClick={() => void create(c, true)}>{c}</button>)}
          {others.map((m) => <button key={m.id} className="chip" aria-pressed={false} onClick={() => void saveMachine({ ...m, exerciseIds: [...m.exerciseIds, exerciseId] }).then(choose)}>{m.name}</button>)}
        </div>
        <div className="row">
          <input className="input grow" maxLength={30} aria-label="Nombre del material" placeholder="Otra: polea 2, prensa del fondo…" value={name} onChange={(ev) => setName(ev.target.value)} />
          <button className="btn soft" disabled={!name.trim()} onClick={() => void create(name.trim()).catch(() => toast('No se pudo guardar. Prueba otra vez.'))}><Plus size={18} aria-hidden /> Usar</button>
        </div>
        <p className="tiny muted">Los kilos y los récords de dos máquinas no se mezclan.</p>
      </div>
      <Fit key={sel?.id ?? 'fit'} id={sel?.id ?? fitId(gym.id, exerciseId)} gymId={gym.id} exerciseId={exerciseId} machine={sel} onGone={() => choose(null)} />
    </div>
  )
}
const sameKind = (m: Machine, exerciseId: string): boolean => m.exerciseIds.some((id) => getExercise(id)?.loadType === getExercise(exerciseId)?.loadType && getExercise(id)?.equipment.some((q) => getExercise(exerciseId)?.equipment.includes(q)))

/** Asiento, respaldo, polea, agarre, nota y foto. Se guarda al salir de cada casilla. */
function Fit({ id, gymId, exerciseId, machine, onGone }: { id: string; gymId: string; exerciseId: string; machine?: Machine; onGone: () => void }) {
  const toast = useToast()
  const confirm = useConfirm()
  const row = useLiveQuery(async () => (await db().machines.get(id)) ?? null, [id])
  const photo = useLiveQuery(async () => (await db().machinePhotos.get(id)) ?? null, [id])
  const [big, setBig] = useState(false)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const draft = useRef<Partial<Machine>>({})
  if (row === undefined) return null
  const save = async (patch: Partial<Machine>) => {
    draft.current = { ...draft.current, ...patch }
    const cur = (await db().machines.get(id)) ?? null
    try { await saveMachine({ gymId, name: '', exerciseIds: [exerciseId], ...cur, ...draft.current, id }) } catch { toast('No se pudo guardar. Prueba otra vez.') }
  }
  const addPhoto = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    try {
      if (!row) await save({})
      const [full, thumb] = [await compressImage(f, 1000, 0.72), await compressImage(f, 160, 0.7)]
      await putMachinePhoto({ id, dataUrl: full.dataUrl, thumb: thumb.dataUrl, bytes: full.bytes + thumb.bytes, width: full.width, height: full.height, createdAt: Date.now() })
    } catch (e) {
      // Lo escrito y la foto de antes siguen: solo falla la nueva.
      const full = /quota/i.test(`${(e as Error).name} ${(e as Error).message}`)
      toast(full ? 'No queda sitio en el móvil para la foto. Tus ajustes sí están guardados.' : `La foto no se ha guardado: ${(e as Error).message || 'prueba con otra'}. Tus ajustes siguen igual.`, undefined, 6000)
    } finally { setBusy(false) }
  }
  return (
    <div className="stack">
      <span className="label">Cómo te colocas</span>
      <div className="fit-grid">
        {FIELDS.map(([k, l, eg]) => (
          <label key={k} className="stack-sm" style={{ gap: 4 }}><span className="small">{l}</span><input className="input" maxLength={20} defaultValue={row?.[k] ?? ''} placeholder={eg} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== (row?.[k] ?? '')) void save({ [k]: v || undefined }) }} /></label>
        ))}
      </div>
      <label className="stack-sm" style={{ gap: 4 }}><span className="small">Nota</span><input className="input" maxLength={200} defaultValue={row?.note ?? ''} placeholder="Quitar el cojín, usar la barra corta…" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== (row?.note ?? '')) void save({ note: v || undefined }) }} /></label>
      {machine && (
        <>
          <label className="stack-sm" style={{ gap: 4 }}><span className="small">Salto entre placas (kg)</span><DecimalInput className="input" label="Salto entre placas en kg" value={row?.incrementKg ?? null} onChange={(v) => void save({ incrementKg: v && v > 0 ? v : undefined })} max={50} placeholder="el de siempre" /></label>
          <Toggle checked={!!row?.favorite} onChange={(v) => void save({ favorite: v })} label="Favorita" desc="Sale antes al buscar un sustituto." />
        </>
      )}
      <div className="stack-sm">
        {photo ? (
          <>
            <button className="fit-photo" onClick={() => setBig(true)} aria-label="Ver la foto entera"><img src={photo.dataUrl} alt="Foto de la máquina" /></button>
            <div className="row">
              <button className="btn soft small grow" disabled={busy} onClick={() => file.current?.click()}><Camera size={16} aria-hidden /> Cambiar foto</button>
              <button className="btn soft danger small grow" onClick={async () => { if (await confirm({ title: '¿Borrar la foto?', confirm: 'Borrar', danger: true })) await db().machinePhotos.delete(id) }}><Trash2 size={16} aria-hidden /> Borrar foto</button>
            </div>
          </>
        ) : <button className="btn soft" disabled={busy} onClick={() => file.current?.click()}><Camera size={18} aria-hidden /> {busy ? 'Guardando…' : 'Foto de la máquina'}</button>}
        <input ref={file} type="file" accept="image/*" className="sr-only" aria-label="Elegir foto de la máquina" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void addPhoto(f) }} />
      </div>
      {machine && <button className="btn ghost danger small" style={{ alignSelf: 'flex-start' }} onClick={async () => { if (await confirm({ title: `¿Quitar «${machine.name}»?`, body: 'Se borran su ficha y su foto. Lo que entrenaste con ella se queda en tu historial.', confirm: 'Quitar', danger: true })) { onGone(); await deleteMachine(machine.id) } }}><Trash2 size={16} aria-hidden /> Quitar esta máquina</button>}
      <Sheet open={big && !!photo} onClose={() => setBig(false)} title="Foto de la máquina">{photo && <img src={photo.dataUrl} alt="Foto de la máquina" style={{ width: '100%', borderRadius: 12 }} />}</Sheet>
    </div>
  )
}
