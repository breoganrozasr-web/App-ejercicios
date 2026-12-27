import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, ArchiveRestore, ArrowLeft, Check, ChevronRight, MapPin, Plus } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { archiveGym, currentGym, listGyms, platesAt, saveGym, setCurrentGym } from '../../data/places'
import { saveProfile, setMeta } from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { BASE_GYM } from '../../domain/places'
import { DEFAULT_PLATES, PLATE_CHOICES } from '../../domain/plates'
import { DEFAULT_INCREMENTS } from '../../domain/profile'
import type { EquipmentId, Gym, Increments, Machine } from '../../domain/types'
import { formatNumber, newId } from '../../domain/util'
import { Chip, DecimalInput } from '../components/inputs'
import { MaterialPicker } from '../components/MaterialPicker'
import { materialState } from '../../domain/material'
import { useConfirm, useToast } from '../components/overlay'
import { back, go, href } from '../router'
import { MachineSheet } from '../workout/MachineSheet'

const STEPS: [keyof Increments, string][] = [['barbellKg', 'Barra (en total)'], ['barKg', 'Peso de la barra'], ['dumbbellKg', 'Entre mancuernas'], ['machineKg', 'Máquinas'], ['cableKg', 'Poleas']]

/** Saltos de peso y discos de un lugar. */
export function LoadsForm({ inc, onInc, plates, onPlates }: { inc: Increments; onInc: (k: keyof Increments, v: number) => void; plates: number[]; onPlates: (p: number[]) => void }) {
  return (
    <>
      <p className="small muted">El salto más pequeño que puedes hacer con cada cosa.</p>
      <div className="fit-grid">
        {STEPS.map(([k, l]) => (
          <label key={k} className="stack-sm" style={{ gap: 4 }}>
            <span className="small">{l} (kg)</span>
            <DecimalInput className="input" label={l} value={inc[k]} onChange={(v) => { if (v !== null && v >= 0) onInc(k, v) }} max={100} />
          </label>
        ))}
      </div>
      <span className="label">Discos que tienes (por lado)</span>
      <div className="row wrap" role="group" aria-label="Discos disponibles">
        {PLATE_CHOICES.map((p) => <Chip key={p} on={plates.includes(p)} label={`Disco de ${formatNumber(p)} kg`} onClick={() => onPlates(plates.includes(p) ? plates.filter((x) => x !== p) : [...plates, p].sort((a, b) => b - a))}>{formatNumber(p)}</Chip>)}
      </div>
    </>
  )
}

/** Mis gimnasios (M01): dónde se entrena y qué hay en cada sitio. */
export function PlacesScreen({ id }: { id?: string }) {
  const { profile } = useApp()
  const matText = (g: Gym) => { const x = g.equipment ? g : profile; const st = x ? materialState(x) : 'unset'; return st === 'unset' ? 'Falta elegir el material' : st === 'none' ? 'Sin material' : `${x?.equipment?.length} tipos de material` }
  const all = useLiveQuery(() => listGyms(true), [], null)
  const cur = useLiveQuery(async () => (await currentGym()).id, [], null)
  if (!all || !cur) return null
  if (id) {
    const g = id === 'nuevo' ? null : all.find((x) => x.id === id)
    return g === undefined ? <main className="page"><p>Ese lugar ya no existe.</p></main> : <Editor key={id} gym={g} active={all.filter((x) => !x.archivedAt).length} />
  }
  const open = all.filter((g) => !g.archivedAt)
  const old = all.filter((g) => g.archivedAt)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ajustes')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Gimnasios</h1>
        <a className="icon-btn round soft" href={href('ajustes/gimnasios/nuevo')} aria-label="Añadir un lugar"><Plus /></a>
      </header>
      <main className="page">
        <p className="small muted">Si entrenas en más de un sitio, cada uno guarda su material y sus máquinas. Los kilos de dos máquinas distintas no se mezclan.</p>
        <div className="list">
          {open.map((g) => (
            <a key={g.id} className="list-item" href={href(`ajustes/gimnasios/${g.id}`)}>
              <span className="tile" aria-hidden><MapPin /></span>
              <span className="grow stack-sm" style={{ gap: 2 }}><strong>{g.name}</strong><span className="small muted">{g.id === cur ? 'Donde entrenas ahora · ' : ''}{matText(g)}</span></span>
              {g.id === cur && <Check className="accent-ic" size={20} aria-hidden />}
              <ChevronRight size={18} className="faint" aria-hidden />
            </a>
          ))}
        </div>
        <a className="btn soft block" href={href('ajustes/gimnasios/nuevo')}><Plus size={18} aria-hidden /> Añadir otro lugar</a>
        {old.length > 0 && (
          <details className="more"><summary>Archivados ({old.length})</summary>
            <div className="list">{old.map((g) => <a key={g.id} className="list-item" href={href(`ajustes/gimnasios/${g.id}`)}><span className="grow">{g.name}</span><ChevronRight size={18} className="faint" aria-hidden /></a>)}</div>
          </details>
        )}
      </main>
    </>
  )
}

function Editor({ gym, active }: { gym: Gym | null; active: number }) {
  const { profile } = useApp()
  const base = gym?.id === BASE_GYM
  const toast = useToast()
  const confirm = useConfirm()
  const cur = useLiveQuery(async () => (await currentGym()).id, [], null)
  const saved = useLiveQuery(() => platesAt(gym), [gym?.id], null)
  const machines = useLiveQuery(() => (gym ? db().machines.where('gymId').equals(gym.id).toArray() : Promise.resolve([] as Machine[])), [gym?.id], [] as Machine[])
  const [name, setName] = useState(gym?.name ?? '')
  const [eq, setEq] = useState<EquipmentId[]>(gym ? gym.equipment ?? profile?.equipment ?? [] : [])
  const [none, setNone] = useState(!!(gym?.equipment ? gym.noEquipment : profile?.noEquipment))
  const was = gym?.equipment ?? profile?.equipment ?? []
  const [inc, setInc] = useState<Increments>(gym?.increments ?? profile?.increments ?? DEFAULT_INCREMENTS)
  const [plates, setPlates] = useState<number[] | null>(gym?.plates ?? null)
  const [mach, setMach] = useState<Machine | null>(null)
  const [busy, setBusy] = useState(false)
  if (saved === null) return null
  const discs = plates ?? saved ?? DEFAULT_PLATES
  const save = async () => {
    setBusy(true)
    try {
      if (base) {
        // El de siempre usa el material del perfil: así una rutina propuesta y el entrenamiento miran lo mismo.
        await saveGym({ id: BASE_GYM, name, createdAt: gym.createdAt, archivedAt: gym.archivedAt })
        if (profile) await saveProfile({ ...profile, equipment: eq, noEquipment: !eq.length && none, increments: inc }, 'Material y saltos de peso actualizados')
        await setMeta('plates', discs)
      } else {
        const g = await saveGym({ id: gym?.id ?? newId('gym'), name, equipment: eq, noEquipment: !eq.length && none, increments: inc, plates: discs, createdAt: gym?.createdAt, archivedAt: gym?.archivedAt })
        if (!gym) await setCurrentGym(g.id)
      }
      toast(gym ? 'Guardado' : `Ahora entrenas en ${name.trim()}`)
      back('ajustes/gimnasios')
    } catch { toast('No se pudo guardar. Prueba otra vez.') } finally { setBusy(false) }
  }
  const named = machines.filter((m) => m.name && !m.archivedAt)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ajustes/gimnasios')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow cut">{gym ? gym.name : 'Nuevo lugar'}</h1>
      </header>
      <main className="page full">
        <label className="field"><span>Nombre</span><input className="input" value={name} maxLength={40} placeholder="Gimnasio del trabajo, casa…" onChange={(e) => setName(e.target.value)} /></label>
        {gym && !gym.archivedAt && cur !== gym.id && <button className="btn soft block" onClick={async () => { await setCurrentGym(gym.id); toast(`Ahora entrenas en ${gym.name}`) }}><MapPin size={18} aria-hidden /> Entreno aquí ahora</button>}
        <section className="stack-sm" aria-label="Material">
          <h2 className="section-title">Material</h2>
          {base && !profile ? <p className="small muted">El material de este sitio se elige al crear tu perfil. <a href={href('hoy')}>Crear el perfil</a></p>
            : <MaterialPicker value={eq} none={none} before={gym ? was : undefined} onChange={(e, n) => { setEq(e); setNone(n) }} />}
        </section>
        <section className="card stack" aria-label="Pesos">
          <h3>Pesos</h3>
          <LoadsForm inc={inc} onInc={(k, v) => setInc((x) => ({ ...x, [k]: v }))} plates={discs} onPlates={setPlates} />
        </section>
        {gym && (
          <section className="stack-sm" aria-label="Máquinas">
            <h2 className="section-title">Máquinas</h2>
            {!named.length ? <p className="small muted">Se añaden desde un ejercicio, en «Máquina y ajustes».</p> : (
              <div className="list">{named.map((m) => <button key={m.id} className="list-item" onClick={() => setMach(m)}><span className="grow stack-sm" style={{ gap: 2 }}><strong>{m.favorite ? '★ ' : ''}{m.name}</strong><span className="small muted">{m.exerciseIds.map((x) => getExercise(x)?.name).filter(Boolean).join(', ')}</span></span><ChevronRight size={18} className="faint" aria-hidden /></button>)}</div>
            )}
          </section>
        )}
        {gym && (gym.archivedAt
          ? <button className="btn soft block" onClick={async () => { await archiveGym(gym.id, false); toast('Recuperado') }}><ArchiveRestore size={18} aria-hidden /> Recuperar este lugar</button>
          : active > 1 && <button className="btn ghost block" onClick={async () => {
            if (!(await confirm({ title: `¿Archivar «${gym.name}»?`, body: 'Deja de salir al elegir. Su material, sus máquinas y lo que entrenaste allí se quedan.', confirm: 'Archivar' }))) return
            if (await archiveGym(gym.id, true)) { toast('Archivado'); go('ajustes/gimnasios', true) }
          }}><Archive size={18} aria-hidden /> Archivar este lugar</button>)}
      </main>
      <div className="wk-foot"><div className="inner"><button className="btn primary big block" disabled={busy || !name.trim() || (!eq.length && !none)} onClick={() => void save()}>Guardar</button></div></div>
      {gym && <MachineSheet open={!!mach} exerciseId={mach?.exerciseIds[0] ?? null} gym={gym} current={mach?.id} onClose={() => setMach(null)} />}
    </>
  )
}
