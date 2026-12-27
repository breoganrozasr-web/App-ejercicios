import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Clock, Dumbbell, Repeat, Timer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { getExercise } from '../../domain/catalog'
import { doseGuide } from '../../domain/cardio'
import { hasStrength } from '../../domain/hybrid'
import { assetUrl, mediaForExercise, positionsFor } from '../../domain/catalog/media'
import { durationText, recoveryOverlaps, weeklyRegionVolume, type VersionLike } from '../../domain/engine/analysis'
import { holdReason, whySets } from '../../domain/explain'
import { useApp } from '../../App'
import { useProgram } from '../useProgram'
import { DEFAULT_TARGET_REGIONS, REGION_LABEL } from '../../domain/engine/contribution'
import type { FrequencyRow } from '../../domain/engine/generator'
import { shortDose } from '../../domain/engine/prescription'
import type { Profile, Region, RoutineDay, RoutineExercise, RoutineVersion } from '../../domain/types'
import { WEEKDAY_NAME, formatDuration, listText, upperFirst } from '../../domain/util'
import { techniqueBeforeAfter } from '../../domain/techniques'
import { ownImage } from './DemoPlayer'

/** Imagen pequeña: la del final del movimiento. Sin imagen (o si no está guardada y no hay conexión), siempre el mismo icono. */
export function Thumb({ exerciseId }: { exerciseId: string }) {
  const m = mediaForExercise(exerciseId)
  const own = useLiveQuery(async () => (mediaForExercise(exerciseId) ? undefined : (await ownImage(exerciseId))?.value), [exerciseId])
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    if (!broken) return
    const retry = () => setBroken(false)
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [broken])
  const last = positionsFor(exerciseId).at(-1)
  const src = last ? assetUrl(last) : own
  return (
    <div className="demo-thumb" aria-hidden>
      {src && !broken ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} data-line={m?.colored || own ? undefined : ''} style={m?.colored || own ? { filter: 'none', padding: 0 } : undefined} /> : <Dumbbell size={20} strokeWidth={1.6} />}
    </div>
  )
}

export interface DayViewProps {
  day: RoutineDay
  weekdays?: number[]
  onOpenExercise?: (id: string) => void
  /** Solo en la vista previa de una plantilla: cambiar este ejercicio antes de usarla. */
  onChange?: (uid: string) => void
  familiarization?: { sessions: number } | null
  version?: VersionLike
}

export function DayView({ day, weekdays, onOpenExercise, onChange, familiarization, version }: DayViewProps) {
  // Una nota igual en todos (p. ej. la supervisión de menores) se dice una vez, arriba.
  const notes = new Set(day.exercises.map((e) => e.prescription.note ?? ''))
  const common = day.exercises.length > 1 && notes.size === 1 ? [...notes][0] : ''
  const [why, setWhy] = useState(false)
  return (
    <section className="card stack-sm" aria-label={day.name}>
      <div className="row between">
        <h3>{day.name}</h3>
        <span className="badge"><Clock size={13} aria-hidden /> {durationText(day)}</span>
      </div>
      {weekdays && weekdays.length > 0 && <span className="small muted">{upperFirst(listText(weekdays.map((w) => WEEKDAY_NAME[w])))}</span>}
      {common && <span className="tiny muted">{common}</span>}
      {day.exercises.length === 0 && <p className="small muted">Sin ejercicios todavía.</p>}
      <div className="list">
        {day.exercises.map((re) => {
          const ex = getExercise(re.exerciseId)
          const t = re.technique ? techniqueBeforeAfter(re.prescription, re.technique) : null
          return (
            <div key={re.uid} className="row" style={{ gap: 0 }}>
              <button className="list-item grow" onClick={() => onOpenExercise?.(re.exerciseId)} disabled={!onOpenExercise}>
                <Thumb exerciseId={re.exerciseId} />
                <span className="grow stack-sm" style={{ gap: 2 }}>
                  <span style={{ fontWeight: 650 }}>
                    {ex?.name ?? re.exerciseId}
                    {re.superset && day.exercises.filter((x) => x.superset === re.superset).length === 2 && <span className="badge accent" style={{ marginLeft: 6 }}>Superserie</span>}
                    {re.technique && <span className="badge suggest" style={{ marginLeft: 6 }}>{re.technique.method === 'drop' ? 'Descendente' : 'Rest-pause'}</span>}
                  </span>
                  <span className="small muted">
                    {shortDose(re.prescription, ex, false)}{re.prescription.restSec > 0 && <> · <span style={{ whiteSpace: 'nowrap' }}><Timer size={13} aria-hidden /><span className="sr-only">descanso</span> {formatDuration(re.prescription.restSec)}</span></>}
                    {re.optional && ' · opcional'}
                  </span>
                  {re.prescription.cardio && <span className="tiny">{doseGuide(re.prescription.cardio)}</span>}
                  {t && <span className="tiny">{t.after}</span>}
                  {re.prescription.note && !common && <span className="tiny muted">{re.prescription.note}</span>}
                </span>
                {onOpenExercise && !onChange && <ChevronRight size={18} className="faint" aria-hidden />}
              </button>
              {onChange && <button className="icon-btn" aria-label={`Cambiar ${ex?.name ?? 'ejercicio'}`} onClick={() => onChange(re.uid)}><Repeat size={20} /></button>}
            </div>
          )
        })}
      </div>
      {version && hasStrength(day) && (
        <details className="more" onToggle={(ev) => setWhy(ev.currentTarget.open)}>
          <summary>Por qué estas series</summary>
          {why && <WhyDay items={day.exercises} dayId={day.id} version={version} today={(re) => (familiarization ? Math.max(1, Math.ceil(re.prescription.sets / 2)) : null)} />}
        </details>
      )}
    </section>
  )
}

export function RoutineDaysView({ version, onOpenExercise, onChange }: { version: VersionLike & { familiarization?: RoutineVersion['familiarization'] }; onOpenExercise?: (id: string) => void; onChange?: (uid: string) => void }) {
  return (
    <div className="stack">
      {version.familiarization && <p className="small muted">Los primeros {version.familiarization.sessions} días válidos llevan la mitad de las series.</p>}
      {version.days.map((d) => (
        <DayView key={d.id} day={d} weekdays={version.schedule.filter((s) => s.dayId === d.id).map((s) => s.weekday)} onOpenExercise={onOpenExercise} onChange={onChange} familiarization={version.familiarization} version={version} />
      ))}
    </div>
  )
}

/**
 * Series por músculo y semana, calculadas de la rutina. Una sola sección: la barra y la cifra siempre a la vista; al tocar un
 * músculo salen los ejercicios que suman. El tronco por tiempo va aparte y los días seguidos se avisan una vez.
 */
export function VolumePanel({ version, targets, wanted = null, linkTo }: { version: Pick<RoutineVersion, 'days' | 'schedule'>; targets?: Region[]; wanted?: number | null; /** Pantalla de cada músculo (solo en la rutina que sigues). */ linkTo?: (r: Region) => string }) {
  const tgt = targets ?? DEFAULT_TARGET_REGIONS
  const vol = useMemo(() => weeklyRegionVolume(version), [version])
  const rec = useMemo(() => recoveryOverlaps(version, targets ?? DEFAULT_TARGET_REGIONS), [version, targets])
  const [open, setOpen] = useState<Region | null>(null)
  const rows = vol.filter((v) => v.direct + v.secondary + v.blocks > 0 || tgt.includes(v.region))
  if (!version.days.some(hasStrength)) return null
  const maxScale = Math.max(8, ...rows.filter((v) => v.region !== 'core_iso').map((v) => v.estimated))
  return (
    <section className="card stack" aria-label="Series por músculo y semana">
      <h3>Series por músculo y semana</h3>
      <div className="stack-sm">
        {rows.map((v) => {
          const time = v.region === 'core_iso'
          const short = wanted !== null && tgt.includes(v.region) && v.directDays < wanted
          return (
            <div key={v.region} className="stack-sm" style={{ gap: 4 }}>
              <button className="vol-row" style={{ minHeight: 44, background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'inherit', cursor: 'pointer' }} aria-expanded={open === v.region} onClick={() => setOpen(open === v.region ? null : v.region)}>
                <span>{REGION_LABEL[v.region]}</span>
                {time ? (
                  <span className="small muted">{v.direct} {v.direct === 1 ? 'serie' : 'series'} por tiempo</span>
                ) : (
                  <span className="vol-track" role="img" aria-label={`${REGION_LABEL[v.region]}: ${fmt(v.direct)} directas y ${fmt(v.secondary * 0.5)} indirectas`}>
                    <span className="vol-fill ind" style={{ width: `${(v.estimated / maxScale) * 100}%` }} />
                    <span className="vol-fill" style={{ width: `${(v.direct / maxScale) * 100}%` }} />
                  </span>
                )}
                <span className="small num" style={{ textAlign: 'right' }}>{time ? '' : `${fmt(v.direct)}${v.secondary ? ` + ${fmt(v.secondary * 0.5)}` : ''}`}<br /><span className="tiny muted">{short ? `${v.directDays} de ${wanted} días` : v.directDays ? `${v.directDays} ${v.directDays === 1 ? 'día' : 'días'}` : v.secondary ? 'solo ayuda' : '0 días'}</span></span>
              </button>
              {v.blocks > 0 && <span className="tiny">Y {v.blocks} {v.blocks === 1 ? 'bloque especial' : 'bloques especiales'}, aparte.</span>}
              {open === v.region && (
                <ul className="tiny" style={{ margin: 0, paddingLeft: 18 }}>
                  {v.sources.filter((s) => s.weight > 0 && s.sets + s.blocks > 0).length === 0 && <li className="muted">Ningún ejercicio lo trabaja de forma directa.</li>}
                  {v.sources.filter((s) => s.weight > 0 && s.sets + s.blocks > 0).map((s, i) => (
                    <li key={i}>
                      {getExercise(s.exerciseId)?.name ?? s.exerciseId}, {s.weekday !== null ? WEEKDAY_NAME[s.weekday] : s.dayName}: {s.sets} {s.sets === 1 ? 'serie' : 'series'}{s.blocks ? ` y ${s.blocks} bloque ${s.blockMethod === 'drop' ? 'descendente' : 'rest-pause'}` : ''}{s.weight === 1 ? '' : ' (cuentan la mitad)'}
                    </li>
                  ))}
                </ul>
              )}
              {open === v.region && linkTo && <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={linkTo(v.region)}>Cómo te va y cambiar sus series</a>}
            </div>
          )
        })}
      </div>
      {rec.length > 0 && (
        <p className="small muted">{upperFirst(listText(rec.map((o) => `${WEEKDAY_NAME[o.a]} y ${WEEKDAY_NAME[o.b]} repiten ${listText(o.regions.map((r) => REGION_LABEL[r].toLowerCase()))}`)))} en días seguidos. Si llegas cargado, deja un día entre medias.</p>
      )}
      <details className="more">
        <summary>Cómo se cuenta</summary>
        <p className="small muted">La barra oscura son series directas. La clara, los ejercicios en los que ese músculo ayuda: cuentan la mitad. Las series por lado no cuentan doble.</p>
      </details>
    </section>
  )
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10).replace('.', ',')
}

/** Días con trabajo directo por grupo, para comparar alternativas cuando la frecuencia pedida no sale. */
export function FrequencyTable({ rows }: { rows: FrequencyRow[] }) {
  return (
    <table className="freq-table small">
      <thead><tr><th scope="col">Grupo</th><th scope="col">Pides</th><th scope="col">Sale</th></tr></thead>
      <tbody>
        {rows.filter((r) => r.target).map((r) => (
          <tr key={r.region} className={r.desired !== null && r.directDays < r.desired ? 'short' : ''}>
            <th scope="row">{REGION_LABEL[r.region]}</th>
            <td className="num">{r.desired ?? '—'}</td>
            <td className="num">{r.directDays} {r.directDays === 1 ? 'día' : 'días'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Asigna días de la semana a cada día de la rutina (se puede empezar cualquier día). */
export function ScheduleEditor({ days, schedule, onChange }: { days: RoutineDay[]; schedule: { weekday: number; dayId: string }[]; onChange: (s: { weekday: number; dayId: string }[]) => void }) {
  return (
    <section className="card stack-sm">
      <h3>Días de la semana</h3>
      {days.map((d) => (
        <label key={d.id} className="row between" style={{ minHeight: 48 }}>
          <span className="grow">{d.name}</span>
          <select
            className="input"
            style={{ width: 150 }}
            value={schedule.find((s) => s.dayId === d.id)?.weekday ?? ''}
            onChange={(e) => {
              const v = e.target.value
              const rest = schedule.filter((s) => s.dayId !== d.id)
              onChange(v === '' ? rest : [...rest.filter((s) => s.weekday !== Number(v)), { weekday: Number(v), dayId: d.id }].sort((a, b) => a.weekday - b.weekday))
            }}
          >
            <option value="">Sin día fijo</option>
            {WEEKDAY_NAME.map((n, i) => <option key={n} value={i}>{n}</option>)}
          </select>
        </label>
      ))}
    </section>
  )
}


/** De dónde sale cada cifra de series de un día. Solo se calcula al abrirlo. */
export function WhyDay({ items, dayId, version, today, training }: { items: RoutineExercise[]; dayId: string; version: VersionLike; today: (re: RoutineExercise) => number | null; training?: boolean }) {
  const { profile } = useApp()
  const { view, sessions } = useProgram()
  return (
    <div className="stack" style={{ paddingTop: 8 }}>
      {items.map((re) => <WhySetsDetails key={re.uid} re={re} dayId={dayId} version={version} adaptationToday={today(re)} training={training} profile={profile} hold={holdReason(re.exerciseId, view, sessions)} />)}
    </div>
  )
}

/** Por qué lleva esas series y, si se pregunta, qué cambiaría con una más. Solo se compara: no guarda nada. */
function WhySetsDetails({ re, dayId, version, adaptationToday, training, profile, hold }: { re: RoutineExercise; dayId: string; version: VersionLike; adaptationToday: number | null; training?: boolean; profile: Profile | null | undefined; hold: string | null }) {
  const [cmp, setCmp] = useState(false)
  const w = useMemo(() => whySets(re, dayId, version, { adaptationToday, training, profile, hold }), [re, dayId, version, adaptationToday, training, profile, hold])
  return (
    <div className="stack-sm small" style={{ gap: 4 }}>
      <strong>{getExercise(re.exerciseId)?.name ?? re.exerciseId}</strong>
      <span className="muted">{w.text}</span>
      {w.plusOne && (cmp ? (
        <>
          <span>{w.plusOne.text} <span className="muted">{w.plusOne.note}</span></span>
          <button className="btn ghost small" style={{ alignSelf: 'flex-start', padding: '0 6px' }} onClick={() => setCmp(false)}>Dejarlo como está</button>
        </>
      ) : <button className="btn ghost small" style={{ alignSelf: 'flex-start', minHeight: 44, padding: '0 6px' }} onClick={() => setCmp(true)}>¿Y con una serie más?</button>)}
    </div>
  )
}
