import { Play, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { ACTIVITIES, INTENSITY, cardioPrescription, isRun, planSec } from '../../domain/cardio'
import { getExercise, hasEquipment } from '../../domain/catalog'
import { shortDose } from '../../domain/engine/prescription'
import { boutFor, cardioName, usableActivities } from '../../domain/hybrid'
import { MOBILITY_MINUTES, MOVES, ZONES, mobilityPlan, type MobilityMinutes, type MobilityZone } from '../../domain/mobility'
import type { CardioKind, IntervalPlan, Prescription } from '../../domain/types'
import { minutesText } from '../../domain/util'
import { PlanEditor } from '../workout/Sport'
import { Chip, DecimalInput, Segmented } from './inputs'
import { Sheet } from './overlay'
import { Thumb } from './RoutineParts'

export interface SportPick { title: string; items: { exerciseId: string; prescription: Prescription }[]; hard: boolean }

const KINDS: { v: CardioKind; t: string }[] = [{ v: 'easy', t: 'Suave' }, { v: 'long', t: 'Larga' }, { v: 'steady', t: 'Moderado' }, { v: 'intervals', t: 'Intervalos' }, { v: 'run_walk', t: 'Correr y andar' }]

/** Elegir una sesión de cardio o de movilidad: para hacerla ahora o para añadirla a una rutina. Vale con cualquier objetivo. */
export function SportSheet({ what, onClose, action, onPick, busy, children }: { what: 'cardio' | 'mobility' | null; onClose: () => void; action: string; onPick: (p: SportPick) => void; busy?: boolean; children?: (p: SportPick) => React.ReactNode }) {
  const { profile } = useApp()
  const mine = useMemo(() => (profile ? usableActivities(profile) : []), [profile])
  const level = profile?.sport?.cardioLevel ?? 'beginner'
  const [act, setAct] = useState<string | null>(null)
  const id = act ?? mine[0] ?? 'caminata'
  const [kind, setKind] = useState<CardioKind>('easy')
  const [min, setMin] = useState<number | null>(30)
  const [plan, setPlan] = useState<IntervalPlan | null>(null)
  const [zone, setZone] = useState<MobilityZone>('general')
  const [mm, setMm] = useState<MobilityMinutes>(5)
  if (!profile) return null
  const can = (x: string) => { const e = getExercise(x); return !!e && hasEquipment(profile.equipment, e) && !profile.excludedExercises.includes(x) }
  const k: CardioKind = kind === 'run_walk' && !isRun(id) ? 'easy' : kind
  const timed = k === 'intervals' || k === 'run_walk'
  const base = boutFor(k, id, level, 45, k === 'run_walk').prescription
  const iv = timed ? plan ?? base.cardio!.intervals! : undefined
  const m = min ?? 30
  const dose = cardioPrescription(k, [Math.max(5, m), Math.max(5, m)], iv)
  const list = what === 'mobility' ? mobilityPlan(zone, mm, can) : []
  const pick: SportPick = what === 'mobility'
    ? { title: zone === 'general' ? 'Movilidad' : `Movilidad de ${ZONES.find((z) => z.id === zone)!.name.toLowerCase()}`, items: list.map((x) => ({ exerciseId: x.id, prescription: x.prescription })), hard: false }
    : { title: cardioName({ kind: k, exerciseId: id }), items: [{ exerciseId: id, prescription: dose }], hard: k === 'intervals' }
  // Las que tienes y te gustan, delante; el resto sigue a mano.
  const acts = [...ACTIVITIES].sort((a, b) => Number(can(b.id)) - Number(can(a.id)) || Number(mine.includes(b.id)) - Number(mine.includes(a.id)))
  return (
    <Sheet open={!!what} onClose={onClose} title={what === 'mobility' ? 'Movilidad' : 'Cardio'}>
      {what === 'cardio' && (
        <div className="stack">
          <div className="row wrap" role="group" aria-label="Actividad">{acts.map((a) => <Chip key={a.id} on={id === a.id} onClick={() => { setAct(a.id); setPlan(null) }}>{a.short}</Chip>)}</div>
          <span className="label">Cómo</span>
          <div className="row wrap" role="group" aria-label="Tipo de sesión">{KINDS.filter((x) => x.v !== 'run_walk' || isRun(id)).map((x) => <Chip key={x.v} on={k === x.v} onClick={() => { setKind(x.v); setPlan(null); if (x.v === 'long') setMin(45); if (x.v === 'steady') setMin(20) }}>{x.t}</Chip>)}</div>
          {timed && iv ? <PlanEditor plan={iv} onChange={setPlan} /> : <label className="field"><span>Minutos</span><DecimalInput className="input" integer label="Minutos de cardio" value={min} onChange={setMin} min={5} max={600} /></label>}
          <p className="small muted">{INTENSITY[dose.cardio!.intensity].name}: {INTENSITY[dose.cardio!.intensity].talk.toLowerCase()}. Esfuerzo {dose.cardio!.rpe[0]}–{dose.cardio!.rpe[1]} de 10{iv ? `, ${minutesText(planSec(iv) / 60)} en total` : ''}.</p>
          {children?.(pick)}
          <button className="btn primary big block" disabled={busy} onClick={() => onPick(pick)}>{action === 'Empezar' ? <Play size={20} aria-hidden /> : <Plus size={20} aria-hidden />} {action}</button>
        </div>
      )}
      {what === 'mobility' && (
        <div className="stack">
          <div className="row wrap" role="group" aria-label="Zona">{ZONES.map((z) => <Chip key={z.id} on={zone === z.id} onClick={() => setZone(z.id)}>{z.name}</Chip>)}</div>
          <Segmented label="Minutos de movilidad" value={mm} onChange={setMm} options={MOBILITY_MINUTES.map((x) => ({ value: x, label: `${x} min` }))} />
          <ul className="wp-list">
            {list.map((x) => { const e = getExercise(x.id); return <li key={x.id}><Thumb exerciseId={x.id} /><span className="grow stack-sm" style={{ gap: 0 }}><strong>{e?.name}</strong><span className="small muted">{shortDose(x.prescription, e, false)} · {MOVES[x.id] ? 'moviéndote' : 'manteniendo'}</span></span></li> })}
          </ul>
          <p className="small muted">Para moverte con más recorrido. Antes de entrenar, mejor lo de moverte; lo de mantener, después. No está demostrado que evite lesiones.</p>
          {children?.(pick)}
          <button className="btn primary big block" disabled={busy || !list.length} onClick={() => onPick(pick)}>{action === 'Empezar' ? <Play size={20} aria-hidden /> : <Plus size={20} aria-hidden />} {action}</button>
        </div>
      )}
    </Sheet>
  )
}
