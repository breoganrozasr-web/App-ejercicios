import { ArrowLeft, Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { backToVersion, saveRoutineVersion } from '../../data/repo'
import { REGION_LABEL, contributionOf, muscleMapFor } from '../../domain/engine/contribution'
import { counted, plannedWeek } from '../../domain/periods'
import { lastTrainedByRegion, regionSets } from '../../domain/records'
import { holdReason, noteDoseEdits } from '../../domain/explain'
import { firstTarget, reviewMuscle, setTargets, type MuscleFacts } from '../../domain/muscleReview'
import { repGate } from '../../domain/repPreference'
import type { Region } from '../../domain/types'
import { addDays, formatDateShort, formatNumber, listText, toLocalDate, weekStart } from '../../domain/util'
import { changeSets, weekChange, weekChangeLines, weekChangeNotes } from '../../domain/volume'
import { useSave, useToast } from '../components/overlay'
import { back, href } from '../router'
import { useProgram } from '../useProgram'

const span = (monday: string) => {
  const [a, b] = [formatDateShort(monday), formatDateShort(addDays(monday, 6))]
  const [day, ...month] = a.split(' ')
  return b.endsWith(month.join(' ')) ? `${day}–${b}` : `${a} – ${b}`
}

/** Un músculo con lo apuntado estas semanas y, si se quiere, una serie más o menos con vista previa. Solo guarda al aceptar. */
export function MuscleScreen({ region }: { region: Region }) {
  const { profile, activeSession } = useApp()
  const { ready, view, bundle, sessions } = useProgram()
  const toast = useToast()
  const today = toLocalDate()
  const [delta, setDelta] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const store = useSave()
  const version = bundle?.version ?? null
  const review = useMemo(() => (ready ? reviewMuscle({ region, sessions, today, version, routineId: bundle?.routine.id }) : null), [ready, region, sessions, today, version, bundle?.routine.id])
  // Previsto y hecho, solo si se cuentan igual y la rutina no cambió a mitad de semana.
  const monday = weekStart(today)
  const plan = version && bundle && region !== 'core_iso' ? plannedWeek(sessions, bundle.versions, monday, { routineId: bundle.routine.id, today })?.direct[region] : undefined
  const madeNow = regionSets(sessions.filter((s) => counted(s) && s.date >= monday)).direct[region] ?? 0
  const lastDate = lastTrainedByRegion(sessions.filter(counted), [region])[region]
  const lastDay = sessions.find((s) => counted(s) && s.date === lastDate && s.exercises.some((e) => e.sets.some((x) => x.kind === 'work' && x.completed) && contributionOf(e.exerciseId, muscleMapFor(s)).items.some((c) => c.region === region && c.weight === 1)))
  if (!ready || !review || !profile || !view) return null
  const label = REGION_LABEL[region]
  const { facts } = review
  const gate = repGate(view, !!activeSession)
  const why = gate.hide ? (view.youth ? 'Los cambios se deciden con quien te supervisa.' : 'Con un aviso de salud en tu perfil, la app no te propone cambiar las series.') : gate.why
  const targets = version && delta ? setTargets(version, region, delta) : []
  const target = targets.find((t) => t.uid === pick) ?? (version && delta ? firstTarget(version, region, delta, facts.pain) : null)
  const days = version && target ? changeSets(version.days, target.uid, delta) : null
  const change = version && days ? weekChange(version, { ...version, days }, profile) : null
  const hold = delta > 0 && target ? holdReason(target.exerciseId, view, sessions) : null
  const choose = (d: number) => { setDelta(d); setPick(null) }
  const save = async () => {
    if (!bundle || !version || !days || !target) return
    if (await store(() => saveRoutineVersion(bundle.routine.id, { days: noteDoseEdits(version.days, days, Date.now()) }, `Una serie ${delta > 0 ? 'más' : 'menos'} de ${target.name}`))) {
      toast(`${target.name}: ${target.sets + delta} ${target.sets + delta === 1 ? 'serie' : 'series'} desde la próxima vez`, { label: 'Deshacer', run: () => void backToVersion(bundle.routine.id, version.id) })
      choose(0)
    }
  }
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">{label}</h1>
      </header>
      <main className="page">
        <section className="card stack-sm" aria-label="Series por semana">
          <h3>Series por semana</h3>
          {plan ? <p><strong className="num">{madeNow} de {plan}</strong> series directas previstas esta semana.</p> : null}
          {lastDay && <p className="small muted">La última vez: <a href={href(`progreso/sesion/${lastDay.id}`)}>{formatDateShort(lastDay.date)}, {lastDay.title}</a>.</p>}
          <Weeks facts={facts} time={region === 'core_iso'} />
          {facts.weeks.some((w) => w.oneSide) && <p className="tiny muted">«+1 lado»: una serie de un solo lado que se quedó sin pareja.</p>}
          {region !== 'core_iso' && <p className="tiny muted">Ayuda: series de otros ejercicios en los que colabora. Cada una cuenta la mitad; es una estimación.</p>}
        </section>
        <section className="card stack-sm" aria-label="Cómo te va">
          <h3>Cómo te va</h3>
          <Facts facts={facts} available={profile.minutesPerSession} />
        </section>
        <section className="card stack-sm" aria-label="Cambiar las series">
          <h3>¿Cambiar las series?</h3>
          {why ? <p className="small">{why}</p> : !version ? <p className="small">No tienes rutina.</p> : (
            <>
              <p className="small" role="status">{review.why}</p>
              {review.advice === 'less' && facts.pain.some((p) => p.dates.length > 1) && <a className="small tap" style={{ alignSelf: 'flex-start' }} href={href(`rutinas/${bundle?.routine.id}/editar`)}>Cambiar ese ejercicio en la rutina</a>}
              {setTargets(version, region, 0).length === 0 ? (
                <p className="small muted">Tu rutina no lleva series normales de este músculo. <a href={href(`rutinas/${bundle?.routine.id}/editar`)}>Editarla</a></p>
              ) : (
                <>
                  <div className="seg" role="group" aria-label={`Series de ${label.toLowerCase()}`}>
                    <button aria-pressed={delta === 0} onClick={() => choose(0)}>Igual</button>
                    <button aria-pressed={delta === 1} onClick={() => choose(1)}>Una más</button>
                    <button aria-pressed={delta === -1} onClick={() => choose(-1)}>Una menos</button>
                  </div>
                  {delta !== 0 && !target && <p className="small">Todos van con una sola serie. Para quitar un ejercicio, <a href={href(`rutinas/${bundle?.routine.id}/editar`)}>edita la rutina</a>.</p>}
                  {target && change && (
                    <>
                      <label className="stack-sm" style={{ gap: 4 }}>
                        <span className="small">{delta > 0 ? 'Añadirla en' : 'Quitarla de'}</span>
                        <select className="input" value={target.uid} onChange={(e) => setPick(e.target.value)}>
                          {targets.map((t) => <option key={t.uid} value={t.uid}>{t.name} · {t.dayName}</option>)}
                        </select>
                      </label>
                      <ul className="small" aria-label="Cómo quedaría" style={{ margin: 0, paddingLeft: 18 }}><li>{target.name}: de {target.sets} a {target.sets + delta} {target.sets + delta === 1 ? 'serie' : 'series'} cada vez.</li>{weekChangeLines(change).map((l) => <li key={l}>{l}</li>)}</ul>
                      {hold && <p className="small">Ahora mejor no: {hold}.</p>}
                      {weekChangeNotes(change).map((x) => <p key={x} className="small muted">{x}</p>)}
                      <button className="btn primary" onClick={() => void save()}><Check size={18} /> Guardar el cambio</button>
                    </>
                  )}
                </>
              )}
              <p className="tiny muted">Es una regla de la app con lo que has apuntado. No mide lo que te recuperas ni lo que crece el músculo.</p>
            </>
          )}
        </section>
      </main>
    </>
  )
}

function Weeks({ facts, time }: { facts: MuscleFacts; time: boolean }) {
  const rows = [...facts.weeks].reverse()
  return (
    <table className="freq-table">
      <thead><tr><th scope="col">Semana</th><th scope="col">Series</th>{!time && <th scope="col">Ayuda</th>}<th scope="col">Días</th></tr></thead>
      <tbody>
        {rows.map((w) => (
          <tr key={w.monday}>
            <th scope="row">{w.current ? 'Esta semana' : span(w.monday)}</th>
            <td className="num">{w.direct}{w.oneSide ? ` +${w.oneSide} lado` : ''}{w.blocks ? ` +${w.blocks} bl.` : ''}</td>
            {!time && <td className="num">{formatNumber(w.help * 0.5)}</td>}
            <td className="num">{w.days}</td>
          </tr>
        ))}
        {facts.planned && (
          <tr>
            <th scope="row">Tu rutina</th>
            <td className="num">{facts.planned.direct}</td>
            {!time && <td className="num">{formatNumber(facts.planned.help * 0.5)}</td>}
            <td className="num">{facts.planned.days}</td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

const MARK: Record<string, string> = { up: 'A más', same: 'Igual', down: 'A menos', mixed: 'Otro peso', few: 'Faltan días' }
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Facts({ facts: f, available }: { facts: MuscleFacts; available: number }) {
  if (!f.sessions) return <p className="small muted">En estas semanas no hay series directas apuntadas.</p>
  const felt = [f.feel.hard && count(f.feel.hard, 'duro', 'duros'), f.feel.veryHard && count(f.feel.veryHard, 'muy duro', 'muy duros'), f.feel.noTime && `${f.feel.noTime} sin tiempo suficiente`].filter((x): x is string => !!x)
  return (
    <>
      <div className="list" role="list" aria-label="Evolución por ejercicio">
        {f.trends.map((t) => (
          <div key={`${t.exerciseId}${t.range}`} role="listitem" className="list-item small" style={{ alignItems: 'flex-start' }}>
            <span className="grow stack-sm" style={{ gap: 0 }}><span>{t.name} · {t.range}</span><span className="muted">{t.text}</span></span>
            <span className="badge">{MARK[t.way]}</span>
          </div>
        ))}
      </div>
      <dl className="muscle-facts small">
        <dt>Series hechas</dt><dd>{f.done.done} de las {f.done.planned} que tocaban, en {count(f.sessions, 'entrenamiento', 'entrenamientos')}</dd>
        <dt>Cómo fue</dt><dd>{f.feel.answered ? `${felt.length ? upper(listText(felt)) : 'Sin días duros'} (lo apuntaste ${count(f.feel.answered, 'día', 'días')})` : 'No lo has apuntado'}</dd>
        <dt>Molestias</dt><dd>{f.pain.length || f.feel.discomfort ? [...f.pain.map((p) => `${p.name}, ${listText(p.dates.map(formatDateShort))}`), ...(f.feel.discomfort ? [`${count(f.feel.discomfort, 'día', 'días')} con una que te limitó`] : [])].join('. ') : 'Ninguna apuntada'}</dd>
        {f.time.length > 0 && <><dt>Tiempo</dt><dd>{f.time.map((t) => `${t.name}, unos ${t.minutes} min${t.usual && Math.abs(t.usual - t.minutes) >= 5 ? ` (te suele llevar ${t.usual})` : ''}`).join('. ')}. En tu perfil pusiste {available} min.</dd></>}
      </dl>
    </>
  )
}
const upper = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
