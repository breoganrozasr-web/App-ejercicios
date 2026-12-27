import { ChevronRight, CirclePlus, Pause, Play, SkipForward, Square, Timer, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { INTENSITY, STEP_LABEL, addTime, cardioText, cleanPlan, distanceText, hrText, intensityOf, isRun, kmh, longJump, paceText, paceUnit, pauseRun, planSec, planText, powerText, resumeRun, secPerKm, skipStep, startRun, takeRun, viewRun, workCount, type CardioDone } from '../../domain/cardio'
import { getExercise } from '../../domain/catalog'
import type { CardioLog, IntervalPlan, Prescription, Session, SetEntry } from '../../domain/types'
import { formatClock, formatNumber, minutesText } from '../../domain/util'
import { DecimalInput } from '../components/inputs'
import { Sheet } from '../components/overlay'
import { useApp } from '../../App'
import { useNow } from '../hooks'
import { restDoneAlert, unlockAudio } from '../sound'
import type { Upd } from './shared'

/** Cardio, intervalos y potencia dentro del entrenamiento (1.17). Todo lo que no se escribe se queda sin escribir. */

/** Número con su nombre encima y su unidad al lado. */
function Field({ label, unit, value, onChange, max, integer }: { label: string; unit: string; value: number | null | undefined; onChange: (v: number | null) => void; max: number; integer?: boolean }) {
  return (
    <label className="sport-field">
      <span className="small">{label}</span>
      <span className="with-unit"><DecimalInput className="input num" label={`${label} (${unit})`} value={value ?? null} onChange={onChange} max={max} integer={integer} /><span className="tiny muted" aria-hidden>{unit}</span></span>
    </label>
  )
}

export function EffortScale({ value, onChange }: { value: number | null | undefined; onChange: (v: number | null) => void }) {
  const now = intensityOf(value)
  return (
    <div className="stack-sm">
      <div className="rpe" role="group" aria-label="Esfuerzo de 1 a 10">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} type="button" aria-pressed={value === n} data-zone={intensityOf(n)} onClick={() => onChange(value === n ? null : n)}>{n}</button>)}
      </div>
      <p className="small muted" aria-live="polite">{now ? <><strong>{INTENSITY[now].name}</strong> · {INTENSITY[now].talk.toLowerCase()}</> : 'Si no lo tienes claro: ¿podías hablar?'}</p>
    </div>
  )
}

export function CardioSheet({ open, onClose, exerciseId, set, setName, onSet, done, today }: { open: boolean; onClose: () => void; exerciseId: string; set: SetEntry | null; setName: string; onSet: (p: Partial<SetEntry>) => void; done: CardioDone[]; today: string }) {
  const ex = getExercise(exerciseId)
  const { profile } = useApp()
  if (!set) return null
  const c = set.cardio ?? {}
  const log = (p: Partial<CardioLog>) => onSet({ cardio: { ...c, ...p } })
  const unit = paceUnit(exerciseId)
  const pace = paceText(set.durationSec, set.distanceM, unit)
  const speed = kmh(set.durationSec, set.distanceM)
  const warn = isRun(exerciseId) ? longJump(done, today, set.distanceM, set.durationSec) : null
  const iv = c.intervals
  const zone = hrText(profile?.sport?.hr, c.hrAvg)
  const inGym = exerciseId === 'cinta' || exerciseId === 'caminata_inclinada'
  const odd = secPerKm(set.durationSec, set.distanceM)
  // Más rápido que cualquier marca posible para esa actividad: casi seguro, un cero de más o de menos.
  const fast = odd !== null && odd < (exerciseId.startsWith('bici') ? 45 : isRun(exerciseId) || exerciseId.startsWith('caminata') ? 140 : exerciseId === 'natacion' ? 450 : 80)
  return (
    <Sheet open={open} onClose={onClose} title={`${ex?.name ?? 'Cardio'}`}>
      <div className="stack">
        <div className="sport-grid">
          <Field label="Tiempo" unit="min" value={set.durationSec === null ? null : Math.round(set.durationSec / 6) / 10} onChange={(v) => onSet({ durationSec: v === null ? null : Math.round(v * 60) })} max={600} />
          {exerciseId === 'natacion' || exerciseId === 'remo_ergometro'
            ? <Field label="Distancia" unit="m" value={set.distanceM} onChange={(v) => onSet({ distanceM: v })} max={100000} integer />
            : <Field label="Distancia" unit="km" value={set.distanceM === null ? null : Math.round(set.distanceM / 10) / 100} onChange={(v) => onSet({ distanceM: v === null ? null : Math.round(v * 1000) })} max={500} />}
        </div>
        <div className="pace-line" role="status">
          {pace ? <><strong className="num">{pace}</strong>{speed !== null && unit === 'min/km' && <span className="muted num">{formatNumber(Math.round(speed * 10) / 10)} km/h</span>}</> : <span className="small muted">Con el tiempo y la distancia sale el ritmo.</span>}
        </div>
        {fast && <p className="note warn small"><TriangleAlert aria-hidden /><span>Ese ritmo es demasiado rápido. Mira si el tiempo y la distancia están bien.</span></p>}
        {warn && !fast && <p className="note info small"><TriangleAlert aria-hidden /><span>Es un {warn.pct} % más que tu carrera más larga del último mes ({warn.best}). Si es a propósito, bien; para subir, mejor poco a poco.</span></p>}
        <span className="label">¿Cómo de duro ha sido?</span>
        <EffortScale value={set.effort} onChange={(v) => onSet({ effort: v })} />
        {iv && <p className="small">Intervalos: <strong>{iv.done} de {workCount(iv.plan)}</strong> · {planText(iv.plan)}</p>}
        {iv && iv.done > 0 && paceUnit(exerciseId) && (
          <details className="more" open={!!iv.meters?.some(Boolean)}>
            <summary>Metros de cada intervalo</summary>
            <div className="sport-grid" style={{ paddingTop: 8 }}>
              {Array.from({ length: iv.done }, (_, i) => {
                const m = iv.meters?.[i] ?? null
                return (
                  <div key={i} className="stack-sm">
                    <Field label={`Intervalo ${i + 1}`} unit="m" value={m} onChange={(v) => log({ intervals: { ...iv, meters: Array.from({ length: iv.done }, (_, k) => (k === i ? v : iv.meters?.[k] ?? null)) } })} max={20000} integer />
                    <span className="small muted num" role="status">{paceText(iv.plan.workSec, m, unit) ?? ''}</span>
                  </div>
                )
              })}
            </div>
          </details>
        )}
        <details className="more" open={!!(c.inclinePct || c.elevationM || c.watts || c.hrAvg || c.hrMax || c.notes)}>
          <summary>Más datos (pulso, desnivel, vatios, notas)</summary>
          <div className="stack" style={{ paddingTop: 8 }}>
            <div className="sport-grid">
              {inGym && <Field label="Inclinación" unit="%" value={c.inclinePct} onChange={(v) => log({ inclinePct: v })} max={40} />}
              {!inGym && <Field label="Desnivel subido" unit="m" value={c.elevationM} onChange={(v) => log({ elevationM: v })} max={9000} integer />}
              <Field label="Potencia media" unit="W" value={c.watts} onChange={(v) => log({ watts: v })} max={2000} integer />
              <Field label="Pulso medio" unit="ppm" value={c.hrAvg} onChange={(v) => log({ hrAvg: v })} max={240} integer />
              <Field label="Pulso máximo" unit="ppm" value={c.hrMax} onChange={(v) => log({ hrMax: v })} max={240} integer />
            </div>
            {zone && <p className="small" role="status">Pulso medio: <strong>{zone}</strong></p>}
            <textarea className="input" aria-label="Notas del cardio" maxLength={500} value={c.notes ?? ''} onChange={(e) => log({ notes: e.target.value })} placeholder="Recorrido, tiempo que hacía, sensaciones…" />
          </div>
        </details>
        <button className="btn primary big block" onClick={onClose}>Listo</button>
        <p className="tiny muted center-text">{setName === 'serie 1' ? '' : `${setName}. `}Solo hace falta el tiempo. La app no mide distancias ni calcula calorías.</p>
      </div>
    </Sheet>
  )
}

export function PowerSheet({ open, onClose, exerciseId, set, setName, onSet }: { open: boolean; onClose: () => void; exerciseId: string; set: SetEntry | null; setName: string; onSet: (p: Partial<SetEntry>) => void }) {
  if (!set) return null
  const p = set.power ?? {}
  const put = (x: Partial<NonNullable<SetEntry['power']>>) => onSet({ power: { ...p, ...x } })
  const has = (l: string[]) => l.includes(exerciseId)
  return (
    <Sheet open={open} onClose={onClose} title={getExercise(exerciseId)?.name ?? 'Datos'}>
      <div className="stack">
        <p className="small muted">{upper(setName)}. Todo es opcional: apunta la mejor repetición, siempre medida igual.</p>
        <div className="sport-grid">
          {has(['salto_vertical', 'salto_cajon']) && <Field label={exerciseId === 'salto_cajon' ? 'Altura del cajón' : 'Altura'} unit="cm" value={p.heightCm} onChange={(v) => put({ heightCm: v })} max={250} />}
          {has(['salto_horizontal']) && <Field label="Distancia" unit="cm" value={p.distanceM === null || p.distanceM === undefined ? null : Math.round(p.distanceM * 100)} onChange={(v) => put({ distanceM: v === null ? null : v / 100 })} max={500} />}
          {!has(['salto_vertical', 'salto_cajon', 'salto_horizontal', 'balon_suelo']) && <Field label="Distancia" unit="m" value={p.distanceM} onChange={(v) => put({ distanceM: v })} max={1000} />}
          {has(['aceleraciones', 'trineo_empuje', 'trineo_arrastre']) && <Field label="Tiempo" unit="s" value={p.timeSec} onChange={(v) => put({ timeSec: v })} max={600} />}
          {!has(['salto_vertical', 'salto_cajon', 'salto_horizontal', 'aceleraciones']) && <Field label={exerciseId === 'paseo_granjero' ? 'Peso por mano' : 'Peso'} unit="kg" value={p.loadKg} onChange={(v) => put({ loadKg: v })} max={1000} />}
        </div>
        <span className="label">¿Cómo ha salido?</span>
        <div className="seg" role="group" aria-label="Calidad percibida">
          {([[1, 'Floja'], [2, 'Normal'], [3, 'Buena']] as const).map(([v, t]) => <button key={v} type="button" aria-pressed={p.quality === v} onClick={() => put({ quality: p.quality === v ? null : v })}>{t}</button>)}
        </div>
        <button className="btn primary big block" onClick={onClose}>Listo</button>
      </div>
    </Sheet>
  )
}
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Debajo de la tabla: lo apuntado de la sesión de cardio o del salto, y la puerta a sus datos. */
export function SportBar({ set, setName, exerciseId, kind, onOpen }: { set: SetEntry | null; setName: string; exerciseId: string; kind: 'cardio' | 'power'; onOpen: () => void }) {
  if (!set) return null
  const text = kind === 'cardio' ? cardioText({ ...set, durationSec: set.distanceM ? set.durationSec : null }, exerciseId) : powerText(set.power)
  return (
    <button className="sport-bar" onClick={onOpen} aria-label={`${kind === 'cardio' ? 'Distancia, ritmo y esfuerzo' : 'Datos'} de ${setName}${text ? `: ${text}` : ''}`}>
      <span className="grow stack-sm" style={{ gap: 0 }}><strong>{text || (kind === 'cardio' ? 'Distancia, ritmo y esfuerzo' : exerciseId === 'paseo_granjero' ? 'Kilos y metros' : 'Altura, distancia o peso')}</strong>{!text && <span className="tiny muted">Opcional</span>}</span>
      <ChevronRight size={18} aria-hidden />
    </button>
  )
}

// ───────────────────────── Intervalos ─────────────────────────

const PRESETS: { name: string; plan: IntervalPlan }[] = [
  { name: 'Empezar: 6 × 1 min', plan: { warmupSec: 600, workSec: 60, recoverSec: 120, reps: 6, blocks: 1, blockRestSec: 0, cooldownSec: 300 } },
  { name: 'Correr y andar: 8 × 1 min', plan: { warmupSec: 300, workSec: 60, recoverSec: 120, reps: 8, blocks: 1, blockRestSec: 0, cooldownSec: 300 } },
  { name: 'Medios: 5 × 3 min', plan: { warmupSec: 600, workSec: 180, recoverSec: 120, reps: 5, blocks: 1, blockRestSec: 0, cooldownSec: 300 } },
]

export function PlanEditor({ plan, onChange }: { plan: IntervalPlan; onChange: (p: IntervalPlan) => void }) {
  const set = (p: Partial<IntervalPlan>) => onChange(cleanPlan({ ...plan, ...p }))
  const min = (label: string, k: 'warmupSec' | 'blockRestSec' | 'cooldownSec') => <Field label={label} unit="min" value={Math.round(plan[k] / 6) / 10} onChange={(v) => set({ [k]: (v ?? 0) * 60 })} max={60} />
  return (
    <div className="stack">
      <div className="row wrap">{PRESETS.map((x) => <button key={x.name} type="button" className="chip" aria-pressed={JSON.stringify(x.plan) === JSON.stringify(plan)} onClick={() => onChange(x.plan)}>{x.name}</button>)}</div>
      <div className="sport-grid">
        {min('Calentamiento', 'warmupSec')}
        <Field label="Repeticiones" unit="veces" value={plan.reps} onChange={(v) => set({ reps: v ?? 1 })} max={40} integer />
        <Field label="Trabajo" unit="s" value={plan.workSec} onChange={(v) => set({ workSec: v ?? 60 })} max={3600} integer />
        <Field label="Recuperar" unit="s" value={plan.recoverSec} onChange={(v) => set({ recoverSec: v ?? 0 })} max={3600} integer />
        <Field label="Bloques" unit="veces" value={plan.blocks} onChange={(v) => set({ blocks: v ?? 1 })} max={5} integer />
        {plan.blocks > 1 && min('Entre bloques', 'blockRestSec')}
        {min('Vuelta a la calma', 'cooldownSec')}
      </div>
      <p className="small" role="status">{planText(plan)} · en total, <strong>{minutesText(planSec(plan) / 60)}</strong></p>
    </div>
  )
}

/** El cronómetro de intervalos dentro del ejercicio. Funciona con marcas de tiempo: bloquear el móvil o recargar no lo para. */
export function IntervalPanel({ s, exUid, setId, prescription, update }: { s: Session; exUid: string; setId: string; prescription: Prescription | null; update: Upd }) {
  const r = s.intervalRun && s.intervalRun.exUid === exUid ? s.intervalRun : null
  const now = useNow(250, !!r && !r.pausedAt)
  const v = r ? viewRun(r, now) : null
  const [edit, setEdit] = useState(false)
  const [plan, setPlan] = useState<IntervalPlan>(() => prescription?.cardio?.intervals ?? PRESETS[0].plan)
  const last = useRef<number | null>(null)
  // Un aviso al cambiar de tramo, si la app está a la vista. Al volver tras un rato no pita lo atrasado.
  useEffect(() => {
    if (!v) { last.current = null; return }
    if (last.current !== null && v.index === last.current + 1 && document.visibilityState === 'visible' && !r?.pausedAt) restDoneAlert()
    last.current = v.index
  }, [v?.index, r?.pausedAt, v, r])
  const act = (f: (x: NonNullable<Session['intervalRun']>, at: number) => Session['intervalRun']) => update((x) => (x.intervalRun ? { ...x, intervalRun: f(x.intervalRun, Date.now()) } : x))
  const planned = !!prescription?.cardio?.intervals

  if (!r || !v) {
    return (
      <>
        <div className="effort idle" role="group" aria-label="Intervalos">
          <button className={`btn grow ${planned ? 'primary' : 'soft'}`} onClick={() => { if (!planned) { setEdit(true); return } unlockAudio(); update((x) => ({ ...x, rest: null, effort: null, intervalRun: startRun(exUid, setId, plan, Date.now()) })) }}><Timer size={18} aria-hidden /> {planned ? `Empezar: ${planText(plan)}` : 'Con intervalos'}</button>
          {planned && <button className="btn ghost small" onClick={() => setEdit(true)}>Cambiar intervalos</button>}
        </div>
        <Sheet open={edit} onClose={() => setEdit(false)} title="Intervalos">
          <div className="stack">
            <PlanEditor plan={plan} onChange={setPlan} />
            <button className="btn primary big block" onClick={() => { unlockAudio(); setEdit(false); update((x) => ({ ...x, rest: null, effort: null, intervalRun: startRun(exUid, setId, plan, Date.now()) })) }}><Play size={20} aria-hidden /> Empezar</button>
            <p className="tiny muted center-text">El aviso de cada cambio suena con la app a la vista. Con el móvil bloqueado el tiempo sigue, pero puede que no suene.</p>
          </div>
        </Sheet>
      </>
    )
  }
  const total = workCount(r.plan)
  const paused = r.pausedAt !== null
  return (
    <div className={`interval ${v.done ? 'done' : v.step?.kind}`} role="timer" aria-label="Intervalos">
      <div className="row between"><span className="kind">{v.done ? 'Terminado' : paused ? 'En pausa' : STEP_LABEL[v.step!.kind]}</span><span className="small num">{v.step?.kind === 'work' ? `${v.step.n} de ${total}` : `${v.workDone} de ${total} hechos`}</span></div>
      <span className="big-time num" aria-live="off">{formatClock(v.left)}</span>
      <span className="small">{v.done ? `Has hecho ${v.workDone} de ${total} intervalos.` : v.next ? `Después, ${STEP_LABEL[v.next.kind].toLowerCase()} ${formatClock(v.next.sec)}` : 'Es lo último'}</span>
      <div className="seg-line" aria-hidden>{v.steps.map((x, i) => <i key={i} className={`${x.kind}${i < v.index ? ' past' : i === v.index ? ' now' : ''}${r.skipped.includes(i) ? ' skip' : ''}`} style={{ flexGrow: x.sec }} />)}</div>
      <span className="tiny num">{formatClock(v.activeSec)} de {formatClock(v.totalSec)}</span>
      {v.done ? (
        <button className="btn go big block" onClick={() => update((x) => takeRun(x, Date.now(), true), 'Cardio guardado')}>Guardar</button>
      ) : (
        <>
          <div className="row">
            <button className="btn go grow" onClick={() => act((x, at) => (x.pausedAt ? resumeRun(x, at) : pauseRun(x, at)))}>{paused ? <><Play size={18} aria-hidden /> Seguir</> : <><Pause size={18} aria-hidden /> Pausa</>}</button>
            <button className="btn soft grow" onClick={() => act(skipStep)}><SkipForward size={18} aria-hidden /> Saltar</button>
          </div>
          <div className="row wrap">
            <button className="btn soft small" onClick={() => act((x, at) => addTime(x, 30, at))}><CirclePlus size={16} aria-hidden /> 30 s</button>
            <button className="btn soft small grow" onClick={() => update((x) => takeRun(x, Date.now(), true), 'Guardado hasta aquí')}><Square size={14} aria-hidden /> Terminar aquí</button>
            <button className="icon-btn soft" aria-label="Cancelar los intervalos" onClick={() => update((x) => ({ ...x, intervalRun: null }), 'Intervalos cancelados')}><X /></button>
          </div>
        </>
      )}
    </div>
  )
}

export { distanceText }
