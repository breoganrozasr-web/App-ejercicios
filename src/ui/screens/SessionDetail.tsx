import { countText } from '../../domain/util'
import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Flame, Pencil, Repeat, Share2, Trash2, TrendingUp, Trophy, Award } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { milestones, milestonesOf } from '../../domain/milestones'
import { usePrefs } from '../prefs'
import { db } from '../../data/db'
import { deleteSession, restoreSession, resumeSession, retimeSession, sessionWorkSummary, setPartialAction, updateFinishedSession } from '../../data/repo'
import { getExercise, isCardio, isPower } from '../../domain/catalog'
import { cardioText, powerText } from '../../domain/cardio'
import { KG_MAX, loadField } from '../../domain/setEntry'
import { bodyweightOn, kcalRange, sessionMinutes } from '../../domain/energy'
import { plannedMinutes, realMinutes, usualPace, workSets } from '../../domain/pace'
import { readinessLevel, readinessText } from '../../domain/readiness'
import { previousComparable, sameStructure, sessionRecords, sessionTotals, setsText } from '../../domain/records'
import { METHOD_LABEL, blockText, countSides, isBlock, sideName, sideText } from '../../domain/techniques'
import type { BlockSegment, Session, SessionTolerance, SetEntry } from '../../domain/types'
import { describeChanges, diffCorrection, lastOpenCorrection, undoLastCorrection, withStatus } from '../../domain/corrections'
import { newId } from '../../domain/util'
import { formatDateLong, formatDateShort, formatNumber, formatTime, minutesText, timeLabel, toLocalDate } from '../../domain/util'
import { DecimalInput } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { Discs } from '../components/brasa'
import { RepeatSheet } from '../workout/RepeatSheet'
import { ShareSheet } from '../workout/ShareSheet'
import { sessionDiff } from '../../domain/sessionDiff'
import { trimmedWork } from '../../domain/sessions'
import { back, go, href, useRoute } from '../router'
import { oddDuration, timeParts, undoDuration, withDuration } from '../../domain/stale'
import { Sheet } from '../components/overlay'

const NO_SESSIONS: Session[] = []

export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  const s = useLiveQuery(() => db().sessions.get(sessionId), [sessionId], null)
  const logs = useLiveQuery(() => db().changelog.where('entityId').equals(sessionId).toArray(), [sessionId], [])
  const all = useAllSessions() ?? NO_SESSIONS
  const bw = useLiveQuery(() => db().bodyweight.toArray(), [], [])
  const [edit, setEdit] = useState<Session | null>(null)
  const [share, setShare] = useState(false)
  const [repeat, setRepeat] = useState<string | null>(null)
  const { query } = useRoute()
  const fresh = query.get('fin') === '1'
  /** Una marca o un ejercicio tocado en otra pantalla: se abre en su sitio, señalado. */
  const wantSet = query.get('serie')
  const wantEx = query.get('ej')
  const ready = !!s
  useEffect(() => {
    if (!ready || (!wantSet && !wantEx)) return
    const t = window.setTimeout(() => {
      const el = (wantSet && document.querySelector(`[data-row="${CSS.escape(wantSet)}"]`)) || (wantEx && document.querySelector(`[data-exid="${CSS.escape(wantEx)}"]`))
      if (el) el.scrollIntoView({ block: wantSet ? 'center' : 'start', behavior: 'auto' })
    }, 80)
    return () => window.clearTimeout(t)
  }, [ready, wantSet, wantEx])
  const [when, setWhen] = useState<{ date: string; hhmm: string; dur: number | null } | null>(null)
  const confirm = useConfirm()
  const toast = useToast()
  if (s === null) return null
  if (!s) return <main className="page"><div className="empty"><p>Esta sesión ya no está.</p><a className="btn soft" href={href('progreso')}>Volver a Progreso</a></div></main>
  if (s.status === 'active') {
    go(`entreno/${s.id}`, true)
    return null
  }
  const view = edit ?? s
  const sum = sessionWorkSummary(view)
  const durMin = Math.max(1, Math.round(sessionMinutes(s)))
  const startEdit = () => {
    setEdit(structuredClone(s))
    const d = new Date(s.startedAt)
    setWhen({ date: s.date, hhmm: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, dur: durMin })
  }
  const saveEdit = async () => {
    if (!edit) return
    let next: Session = withStatus(edit)
    // Corrección de valores (carga, repeticiones, RIR, tramos): vista previa y posibilidad de deshacer la última.
    const corr = diffCorrection(s, next)
    if (corr.length) {
      const lines = describeChanges(s, corr, formatNumber)
      if (!(await confirm({ title: 'Revisar la corrección', body: <ul style={{ margin: 0, paddingLeft: 18 }}>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>, confirm: 'Guardar corrección' }))) return
      next = { ...next, corrections: [...(s.corrections ?? []), { id: newId('cor'), at: Date.now(), changes: corr }] }
    }
    const changes: string[] = [corr.length ? `Corrección: ${corr.length} ${corr.length === 1 ? 'valor' : 'valores'}` : 'Sesión editada a mano']
    if (when && /^\d{4}-\d{2}-\d{2}$/.test(when.date)) {
      const d0 = new Date(s.startedAt)
      const hh0 = `${String(d0.getHours()).padStart(2, '0')}:${String(d0.getMinutes()).padStart(2, '0')}`
      const durChanged = when.dur !== null && when.dur !== durMin && when.dur > 0
      if (when.date !== s.date || when.hhmm !== hh0 || durChanged) {
        next = retimeSession(next, when.date, { hhmm: when.hhmm, durationMin: durChanged ? (when.dur as number) : undefined })
        if (when.date !== s.date) changes.push(`fecha cambiada de ${formatDateShort(s.date)} a ${formatDateShort(when.date)}`)
        if (when.hhmm !== hh0) changes.push(`hora de inicio ${when.hhmm}`)
        if (durChanged) changes.push(`duración ${when.dur} min`)
      }
    }
    await updateFinishedSession(next, changes.join('; '))
    setEdit(null)
    setWhen(null)
    toast('Cambios guardados')
  }
  const setVal = (ei: number, si: number, patch: Partial<SetEntry>) => setEdit((x) => { if (!x) return x; const c = structuredClone(x); c.exercises[ei].sets[si] = { ...c.exercises[ei].sets[si], ...patch }; return c })
  const setSeg = (ei: number, si: number, gi: number, patch: Partial<BlockSegment>) => setEdit((x) => { if (!x) return x; const c = structuredClone(x); const b = c.exercises[ei].sets[si].block; if (b) b.segments[gi] = { ...b.segments[gi], ...patch }; return c })
  const openCorr = lastOpenCorrection(s)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">{fresh ? 'Resumen' : 'Sesión'}</span>
        {!edit && (
          <button className="icon-btn" aria-label="Editar sesión" onClick={async () => { if (await confirm({ title: 'Editar sesión ya guardada', body: 'Puedes cambiar series, notas, fecha, hora y duración.', confirm: 'Editar' })) startEdit() }}><Pencil /></button>
        )}
      </header>
      <main className="page">
        {!edit && <SummaryHero s={s} minutes={durMin} fresh={fresh} />}
        {edit && <div className="stack-sm"><h1 style={{ fontSize: '1.8rem' }}>{s.title}</h1><span className="small muted">{formatDateLong(s.date)}, {formatTime(s.startedAt)}{sum.done < sum.planned ? ` · ${setsText({ ...view, status: 'partial' })}` : ''}</span></div>}
        {edit && when && (
          <section className="card stack-sm">
            <h3>Fecha, hora y duración</h3>
            <div className="row wrap">
              <label className="stack-sm grow" style={{ gap: 2 }}><span className="small">Fecha</span><input type="date" className="input" value={when.date} max={toLocalDate()} onChange={(ev) => setWhen({ ...when, date: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 140 }}><span className="small">Hora de inicio</span><input type="time" className="input" value={when.hhmm} onChange={(ev) => setWhen({ ...when, hhmm: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 110 }}><span className="small">Duración (min)</span><DecimalInput className="input" integer label="Duración en minutos" value={when.dur} onChange={(v) => setWhen({ ...when, dur: v })} max={600} /></label>
            </div>
          </section>
        )}
        {!edit && <DurationNote s={s} />}
        {!edit && s.status === 'partial' && !s.partialAction && !s.isDemo && <PartialChoices s={s} />}
        {!edit && !s.isDemo && (
          <div className="row wrap">
            <button className="btn soft grow" onClick={() => setShare(true)}><Share2 size={18} aria-hidden /> Compartir</button>
            <button className="btn soft grow" onClick={() => setRepeat(s.id)}><Repeat size={18} aria-hidden /> Repetir</button>
          </div>
        )}
        {!edit && <SessionSummary s={s} all={all} bodyKg={bodyweightOn(bw, s.date)} minutes={durMin} />}
        {view.exercises.map((e, ei) => {
          let n = 0
          return (
            <section key={e.uid} data-exid={e.exerciseId} className={`card stack-sm row-anchor${wantEx === e.exerciseId && !wantSet ? ' row-mark' : ''}`}>
              <div className="row between">
                <a className="tap" href={href(`ejercicios/${e.exerciseId}`)} style={{ fontWeight: 700, color: 'inherit' }}>{e.nameSnapshot}</a>
                {e.form === 'better' && <span className="badge ok">Mejor técnica</span>}
                {e.painFlag && <span className="badge danger">Molestia</span>}
              </div>
              <div className="stack-sm">
                {e.sets.map((x, si) => {
                  if (x.kind === 'work') n++
                  // Lo que no se hizo se cuenta al final en una línea: fila a fila solo se ve al corregir.
                  if (!x.completed && !edit && !x.block?.segments.length) return null
                  if (isBlock(x) && x.method && edit && x.block?.segments.length) {
                    return (
                      <div key={x.id} className="stack-sm" style={{ gap: 4 }}>
                        <span className="small">Bloque {n} · {METHOD_LABEL[x.method]} </span>
                        {x.block.segments.map((g, gi) => {
                          const t = gi === 0 ? 'tramo inicial' : `tramo ${gi + 1}`
                          return (
                            <div key={g.id} className="row" style={{ gap: 6 }}>
                              <span className="tiny" style={{ width: 92 }}>{gi === 0 ? 'Inicial' : `Tramo ${gi + 1}`}</span>
                              <DecimalInput label={`Peso ${t} del bloque ${n}`} className="num-input" value={g.weightKg} onChange={(v) => setSeg(ei, si, gi, { weightKg: v })} placeholder="kg" max={KG_MAX} />
                              <DecimalInput label={`Repeticiones ${t} del bloque ${n}`} className="num-input" integer value={g.reps} onChange={(v) => setSeg(ei, si, gi, { reps: v })} placeholder="rep" />
                              <DecimalInput label={`RIR ${t} del bloque ${n}`} className="num-input" integer value={g.rir} onChange={(v) => setSeg(ei, si, gi, { rir: v })} placeholder="RIR" max={10} />
                            </div>
                          )
                        })}
                      </div>
                    )
                  }
                  if (isBlock(x) && x.method) {
                    return (
                      <div key={x.id} data-row={x.id} className={`row small${wantSet === x.id ? ' row-mark' : ''}`} style={{ alignItems: 'flex-start' }}>
                        <span style={{ width: 110 }}>Bloque {n}<br /><span className="tiny muted">{METHOD_LABEL[x.method]}</span></span>
                        <span className="grow num">{blockText(x, e.loadTypeSnapshot, formatNumber)}</span>
                      </div>
                    )
                  }
                  // Al corregir hay que saber de qué lado es cada una; al leer, va detrás de las repeticiones.
                  const tag = x.kind === 'warmup' ? 'Calentamiento' : `Serie ${n}${edit ? sideName(x) : ''}`
                  if (edit) {
                    // Cada tipo guarda sus kilos en su sitio: la ayuda y el lastre no son «peso».
                    const f = loadField(e.loadTypeSnapshot, e.bwMode === 'assist' || x.assistKg !== null)
                    const what = f === 'assistKg' ? 'Ayuda' : f === 'addedKg' ? 'Lastre' : 'Peso'
                    const load = f === 'assistKg' && e.loadTypeSnapshot === 'assisted' ? x.assistKg ?? x.weightKg : f ? x[f] : null
                    return (
                      <div key={x.id} className="row" style={{ gap: 6 }}>
                        <span className="small" style={x.side === 'both' ? { width: 92 } : { width: 54, flex: 'none' }}>{x.side === 'both' ? tag : <><span style={{ whiteSpace: 'nowrap' }}>Serie {n}</span><span className="tiny muted" style={{ display: 'block' }}>{x.side === 'left' ? 'izq.' : 'dcho.'}</span></>}</span>
                        {e.loadTypeSnapshot === 'time' ? (
                          isCardio(e.exerciseId)
                            ? <><DecimalInput label={`Minutos ${tag}`} className="num-input" value={x.durationSec === null ? null : Math.round(x.durationSec / 6) / 10} onChange={(v) => setVal(ei, si, { durationSec: v === null ? null : Math.round(v * 60) })} placeholder="min" /><DecimalInput label={`Kilómetros ${tag}`} className="num-input" value={x.distanceM === null ? null : Math.round(x.distanceM / 10) / 100} onChange={(v) => setVal(ei, si, { distanceM: v === null ? null : Math.round(v * 1000) })} placeholder="km" max={500} /><DecimalInput label={`Esfuerzo ${tag}`} className="num-input" integer value={x.effort ?? null} onChange={(v) => setVal(ei, si, { effort: v })} placeholder="1–10" max={10} /></>
                            : <DecimalInput label={`Segundos ${tag}`} className="num-input" integer value={x.durationSec} onChange={(v) => setVal(ei, si, { durationSec: v })} placeholder="s" />
                        ) : (
                          <>
                            {f && <DecimalInput label={`${what} ${tag}`} className="num-input" value={load} onChange={(v) => setVal(ei, si, { [f]: v })} placeholder={f === 'weightKg' ? 'kg' : what.toLowerCase()} max={KG_MAX} />}
                            <DecimalInput label={`Repeticiones ${tag}`} className="num-input" integer value={x.reps} onChange={(v) => setVal(ei, si, { reps: v })} placeholder="rep" />
                          </>
                        )}
                        {x.kind === 'work' && e.loadTypeSnapshot !== 'time' && <DecimalInput label={`RIR ${tag}`} className="num-input" integer value={x.rir} onChange={(v) => setVal(ei, si, { rir: v })} placeholder="RIR" max={10} />}
                        <input type="checkbox" className="check" aria-label={`${tag} hecha`} checked={x.completed} onChange={(ev) => setVal(ei, si, { completed: ev.target.checked, completedAt: ev.target.checked ? x.completedAt ?? s.endedAt ?? s.startedAt : null })} />
                      </div>
                    )
                  }
                  return (
                    <div key={x.id} data-row={x.id} className={`row small${wantSet === x.id ? ' row-mark' : ''}`}>
                      <span style={{ width: 110 }} className={x.kind === 'warmup' ? 'muted' : ''}>{tag}</span>
                      <span className="grow num">{setText(x, e.loadTypeSnapshot, e.exerciseId)}{x.rir !== null ? ` · RIR ${x.rir}` : ''}</span>
                    </div>
                  )
                })}
                {!edit && (() => { const c = countSides(e.sets.filter((x) => x.kind === 'work' && x.completed)); return c.extra > 0 && <span className="small">{c.full} {c.full === 1 ? 'serie completa' : 'series completas'} y {sideText(c)}.</span> })()}
                {!edit && (() => { const k = e.sets.filter((x) => x.kind === 'work' && !x.completed && !x.block?.segments.length).length; return k > 0 && <span className="small muted">{k === e.sets.filter((x) => x.kind === 'work').length ? 'Sin hacer' : `${k} ${k === 1 ? 'serie' : 'series'} sin hacer`}</span> })()}
              </div>
              {e.notes && <p className="small muted">“{e.notes}”</p>}
              {e.replacedFrom && <p className="tiny muted">Sustituyó a {getExercise(e.replacedFrom)?.name ?? e.replacedFrom}.</p>}
            </section>
          )
        })}
        <ShareSheet s={s} all={all} open={share} onClose={() => setShare(false)} />
        <RepeatSheet id={repeat} sessions={all} onClose={() => setRepeat(null)} onPick={setRepeat} />
        {edit ? (
          <div className="stack-sm">
            <textarea className="input" aria-label="Notas de la sesión" value={edit.notes} onChange={(ev) => setEdit({ ...edit, notes: ev.target.value })} />
            <button className="btn primary big block" onClick={() => void saveEdit()}>Guardar cambios</button>
            <button className="btn ghost block" onClick={() => { setEdit(null); setWhen(null) }}>Cancelar</button>
          </div>
        ) : (
          <>
            {s.notes && <section className="card"><p className="small">{s.notes}</p></section>}
            {!s.isDemo && <ToleranceCard s={s} />}
            {openCorr && (
              <section className="card flat stack-sm" aria-label="Corrección guardada">
                <span className="small">Última corrección ({new Date(openCorr.at).toLocaleString('es-ES')}): {describeChanges(s, openCorr.changes, formatNumber).join(' · ')}</span>
                <button className="btn soft small" onClick={async () => { const r = undoLastCorrection(s, Date.now()); if (r) { await updateFinishedSession(r, 'Corrección deshecha: valores originales restaurados'); toast('Corrección deshecha') } }}>Deshacer la última corrección</button>
              </section>
            )}
            {logs.length > 0 && (
              <details className="more card flat">
                <summary>Registro de cambios ({logs.length})</summary>
                <ul className="small" style={{ paddingLeft: 18 }}>{logs.sort((a, b) => b.at - a.at).map((l) => <li key={l.id}>{new Date(l.at).toLocaleString('es-ES')}: {l.summary}</li>)}</ul>
              </details>
            )}
            <button className="btn ghost danger block" onClick={async () => { if (!(await confirm({ title: '¿Borrar esta sesión?', body: 'Se eliminará del historial.', confirm: 'Borrar', danger: true }))) return; const removed = await deleteSession(s.id); go('progreso', true); if (removed) toast('Sesión borrada', { label: 'Deshacer', run: () => void restoreSession(removed) }, 8000) }}><Trash2 size={18} /> Borrar sesión</button>
          </>
        )}
      </main>
    </>
  )
}

/** Duración que no cuadra (se quedó abierta) o que ya se corrigió, con vuelta atrás. No cambia nada sin un toque. */
function DurationNote({ s }: { s: Session }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [min, setMin] = useState<number | null>(null)
  const odd = oddDuration(s)
  const f = s.durationFix
  const save = async (next: Session, text: string, log: string) => {
    try { await updateFinishedSession(next, log); setOpen(false); toast(text) } catch { toast('No se pudo guardar. Prueba otra vez.') }
  }
  if (f && f.how !== 'ok' && f.fromMs !== null) {
    const was = Math.round((f.fromMs - f.fromPaused) / 60000)
    return (
      <div className="card tight row" aria-label="Duración corregida">
        <span className="small grow">Duración corregida{f.how === 'last_set' ? ', hasta la última serie' : ' a mano'}. Antes: {minutesText(was)}.</span>
        <button className="btn soft small" onClick={() => void save(undoDuration(s), 'Duración de antes, recuperada', `Duración: vuelta a ${minutesText(was)}`)}>Deshacer</button>
      </div>
    )
  }
  if (!odd) return null
  return (
    <div className="note warn" role="note">
      <div className="stack-sm grow">
        <span className="small"><strong>{minutesText(odd.minutes)}: parece que se quedó abierta.</strong> Hasta que lo revises, no cuenta para calcular lo que sueles tardar.</span>
        <div className="row wrap">
          <button className="btn small primary" onClick={() => { setMin(odd.proposedMin); setOpen(true) }}>Corregir la duración</button>
          <button className="btn small ghost" onClick={() => void save({ ...s, durationFix: { at: Date.now(), how: 'ok', fromMs: s.endedAt ? s.endedAt - s.startedAt : null, fromPaused: s.pausedTotalMs } }, 'Duración dada por buena', 'Duración revisada')}>Está bien así</button>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Corregir la duración">
        <div className="stack">
          {odd.proposedMin !== null && <button className="btn primary big block" onClick={() => void save(withDuration(s, odd.proposedMin as number, 'last_set', Date.now()), 'Duración corregida', `Duración: de ${minutesText(odd.minutes)} a ${minutesText(odd.proposedMin as number)}, hasta la última serie`)}>Usar {minutesText(odd.proposedMin)}, hasta la última serie</button>}
          <label className="row between"><span>Otra duración</span><span className="row" style={{ gap: 6 }}><DecimalInput className="input short num" integer label="Duración en minutos" value={min} onChange={setMin} max={600} /> min</span></label>
          <button className="btn soft block" disabled={!min} onClick={() => min && void save(withDuration(s, min, 'typed', Date.now()), 'Duración corregida', `Duración: de ${minutesText(odd.minutes)} a ${minutesText(min)}`)}>Guardar {min ? minutesText(min) : ''}</button>
          <p className="small muted">Las series y sus horas se quedan como están.</p>
        </div>
      </Sheet>
    </div>
  )
}

/** Lo primero al terminar (E04): qué se ha hecho de verdad. Sin interpretar el tonelaje. */
function SummaryHero({ s, minutes, fresh }: { s: Session; minutes: number; fresh: boolean }) {
  const t = sessionTotals(s)
  const kick = s.isDemo ? 'Ejemplo' : s.status === 'partial' ? 'Guardado a medias' : fresh ? 'Entrenamiento terminado' : 'Hecho'
  const short = s.title.replace(/^Día [A-Z0-9]+ · /, '')
  return (
    <section className={`brasa-hero on-dark summary${short.length > 24 ? ' long' : ''}`} aria-label="Resumen de la sesión">
      <Discs />
      <span className="kicker">{kick}</span>
      <h1 className="hero-title">{s.title}</h1>
      <span className="small muted">{formatDateLong(s.date)}, {formatTime(s.startedAt)}{s.gymName && s.gymId && s.gymId !== 'base' ? ` · ${s.gymName}` : ''}</span>
      <div className="summary-grid">
        <div><span className="tiny muted">Duración</span><strong className="num">{minutesText(minutes)}</strong></div>
        <div><span className="tiny muted">Ejercicios</span><strong className="num">{t.exercises}</strong></div>
        <div><span className="tiny muted">Series</span><strong className="num">{t.sets}</strong></div>
        {t.blocks > 0 && <div><span className="tiny muted">Bloques</span><strong className="num">{t.blocks}</strong></div>}
      </div>
      {s.status === 'partial' && <span className="small">Hiciste {setsText(s)}.</span>}
      {(s.trimmed || s.rampApplied || s.backdated || s.corrections?.some((c) => !c.undoneAt)) && (
        <div className="row wrap" style={{ gap: 6 }}>
          {s.trimmed && <span className="badge">Versión corta: {trimmedWork(s)} series del plan sin hacer</span>}
          {s.rampApplied && <span className="badge">{s.familiarization?.reason === 'readaptation' ? 'Vuelta poco a poco' : 'Con menos series'}</span>}
          {s.backdated && <span className="badge">Registrada después</span>}
          {s.corrections?.some((c) => !c.undoneAt) && <span className="badge">Corregida</span>}
        </div>
      )}
    </section>
  )
}

/** Marcas, la diferencia que importa y los detalles: todo sale de lo apuntado. */
function SessionSummary({ s, all, bodyKg, minutes }: { s: Session; all: Session[]; bodyKg: number | null; minutes: number }) {
  const t = sessionTotals(s)
  const showKcal = (() => { try { return localStorage.getItem('forja-show-kcal') !== 'off' } catch { return true } })()
  const odd = oddDuration(s)
  const parts = odd ? null : timeParts(s)
  const kcal = bodyKg && minutes >= 5 && !odd ? kcalRange(minutes, bodyKg) : null
  const recs = sessionRecords(s, all, formatNumber)
  const prev = previousComparable(s, all)
  const pt = prev ? sessionTotals(prev) : null
  const comparable = prev ? sameStructure(s, prev) : false
  const delta = (a: number, b: number) => (a === b ? 'igual' : `${a > b ? '+' : '−'}${Math.abs(a - b)}`)
  const lvl = readinessLevel(s.readiness)
  const showMarks = usePrefs().milestones && !s.isDemo
  const marks = useMemo(() => (showMarks ? milestonesOf(milestones(all, toLocalDate()), s.id) : []), [showMarks, all, s.id])
  // Previsto y real, solo si las marcas de tiempo se pueden creer. No cambia ninguna serie.
  const planned = realMinutes(s) !== null ? plannedMinutes(s) : null
  const pace = s.routineId && s.dayId ? usualPace(all, s.routineId, s.dayId, workSets(s)) : null
  const diff = sessionDiff(s, all.filter((x) => x.status === 'completed' || x.status === 'partial'))
  return (
    <section className="card stack" aria-label="Detalles de la sesión">
      {recs.length > 0 && (
        <div className="stack-sm">
          <span className="label"><Trophy size={17} className="accent-ic" aria-hidden /> Récords de hoy</span>
          <ul className="plain-list">
            {recs.map((r, i) => <li key={`${r.exerciseId}${i}`}><span>{r.name}<br /><span className="small muted">{r.rec.detail}</span></span><strong className="num">{r.rec.value}</strong></li>)}
          </ul>
        </div>
      )}
      {marks.length > 0 && <div className="stack-sm" data-testid="session-milestones"><span className="label"><Award size={17} className="accent-ic" aria-hidden /> {marks.length === 1 ? 'Hito' : 'Hitos'}</span><span className="small">{marks.map((m) => m.name).join(' · ')}</span></div>}
      {diff && (
        <div className="stack-sm" data-testid="session-diff">
          <span className="label">{diff.way === 'up' ? <TrendingUp size={17} className="ok-ic" aria-hidden /> : null} {diff.name}</span>
          <span className="num">{diff.before} <span aria-label="pasó a">→</span> <strong>{diff.after}</strong></span>
          <span className="small muted">Frente al {formatDateShort(diff.date)}, con las mismas series.</span>
        </div>
      )}
      <p className="small muted">{countText(t.reps, 'repetición', 'repeticiones')}{t.tonnage > 0 ? ` · ${formatNumber(t.tonnage)} kg movidos (peso × repeticiones; con mancuernas cuenta una). No mide el músculo que ganas.` : '.'}</p>
      {t.oneSide > 0 && <p className="small muted">Y {t.oneSide} {t.oneSide === 1 ? 'serie' : 'series'} de un solo lado, sin pareja.</p>}
      {t.blocks > 0 && (
        <p className="small muted">Y {t.blocks} {t.blocks === 1 ? 'bloque especial' : 'bloques especiales'}: {t.segments} tramos, {t.segmentReps} repeticiones.</p>
      )}
      {/* Media sesión frente a una entera no dice nada: «series −17» parece un fallo y no lo es. */}
      {prev && pt && !(s.status === 'partial' && t.sets * 2 < pt.sets) && (comparable ? (
        <p className="small muted">Comparado con el {formatDateShort(prev.date)}: series {delta(t.sets, pt.sets)}, repeticiones {delta(t.reps, pt.reps)}.</p>
      ) : (
        <p className="small muted">El {formatDateShort(prev.date)} lo hiciste de otra forma: no se puede comparar.</p>
      ))}
      {pace?.differs && pace.minutes > pace.planned ? (
        <p className="small">Este día te suele llevar unos {pace.minutes} min, no {pace.planned}. <a href={href(`rutinas/${s.routineId}/editar`)}>Acortarlo</a></p>
      ) : planned !== null && Math.abs(minutes - planned) >= 5 && (
        <p className="small muted">Duró {minutesText(minutes)}; calculaba unos {minutesText(Math.max(5, Math.round(planned / 5) * 5))}.</p>
      )}
      {parts && (parts.paused > 0 || parts.between) && (
        <p className="small muted" data-testid="time-parts">{parts.paused > 0 ? `En total, ${minutesText(parts.total)}: ${minutesText(parts.active)} entrenando y ${minutesText(parts.paused)} en pausa. ` : ''}{parts.between ? `Entre serie y serie, ${parts.between >= 60 ? `${Math.floor(parts.between / 60)} min${parts.between % 60 ? ` ${parts.between % 60} s` : ''}` : `${parts.between} s`} (lo más habitual, contando hacerla).` : ''}</p>
      )}
      {showKcal && (
        <div className="row tiny muted" style={{ alignItems: 'flex-start' }}>
          <Flame size={14} aria-hidden />
          {kcal ? (
            <span className="grow">Entre {formatNumber(kcal.lo)} y {formatNumber(kcal.hi)} kcal, muy aproximado.</span>
          ) : (
            <span className="grow">{odd ? 'Sin estimar las calorías hasta que revises la duración.' : bodyKg ? 'Muy corto para estimar las calorías.' : <>Para ver las calorías, anota tu peso en <a href={href('progreso?vista=cuerpo')}>Cuerpo</a>.</>}</span>
          )}
        </div>
      )}
      {s.readiness && (
        <p className="small muted">Cómo llegabas: {readinessText(s.readiness).replace(/^llegabas /, '')}{lvl === 'low' ? ' (con menos margen)' : ''}.</p>
      )}
    </section>
  )
}

/** Sesión parcial: retomar lo pendiente (misma sesión), cerrar y pasar a la siguiente, o repetir el día otro día. */
function PartialChoices({ s }: { s: Session }) {
  const toast = useToast()
  return (
    <section className="card stack-sm" aria-label="Entrenamiento a medias">
      <strong>Quedó a medias. ¿Qué hacemos?</strong>
      <button className="btn primary" onClick={async () => { try { const r = await resumeSession(s.id); go(`entreno/${r.id}`) } catch (e) { toast((e as Error).message) } }}>Seguir donde lo dejé</button>
      <div className="row">
        <button className="btn soft small grow" onClick={async () => { await setPartialAction(s.id, 'next'); toast('Pasamos al siguiente día') }}>Pasar a la siguiente</button>
        <button className="btn soft small grow" onClick={async () => { await setPartialAction(s.id, 'repeat'); toast('La próxima vez toca este mismo día') }}>Repetirla otro día</button>
      </div>
    </section>
  )
}

function setText(x: SetEntry, lt: Session['exercises'][number]['loadTypeSnapshot'], exerciseId: string): string {
  if (isCardio(exerciseId)) return cardioText(x, exerciseId) || '—'
  if (x.power || isPower(exerciseId)) return [lt === 'time' ? timeLabel(x.durationSec) : `${x.reps ?? '—'} rep`, powerText(x.power)].filter(Boolean).join(' · ') + sideName(x)
  const reps = x.reps ?? '—'
  const what = lt === 'time' ? timeLabel(x.durationSec)
    : lt === 'assisted' ? `${reps} rep · asistencia ${formatNumber(x.assistKg ?? x.weightKg)} kg`
    : lt === 'bodyweight' ? `${reps} rep${x.addedKg ? ` · +${formatNumber(x.addedKg)} kg lastre` : ''}${x.assistKg ? ` · asistencia ${formatNumber(x.assistKg)} kg` : ''}`
    : lt === 'band' ? `${reps} rep${x.bandLabel ? ` · banda ${x.bandLabel}` : ''}`
    : `${x.weightKg === null ? '—' : formatNumber(x.weightKg)}${lt === 'dumbbell_each' ? '\u00a0kg\u00a0c/u' : ' kg'} × ${reps}`
  return `${what}${sideName(x)}${lt === 'time' && x.effort !== null && x.effort !== undefined ? ` · esfuerzo ${x.effort}/10` : ''}`
}

const DIFF_OPTS: { v: NonNullable<SessionTolerance['difficulty']>; label: string }[] = [
  { v: 'easy', label: 'Fácil' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Dura' }, { v: 'very_hard', label: 'Muy dura' },
]

/**
 * Seguimiento de tolerancia (6.6): tres datos opcionales. No se convierten en una puntuación de recuperación ni en un
 * diagnóstico; solo sirven para ofrecer revisar descanso, carga o dosis si varias sesiones seguidas son muy duras.
 */
function ToleranceCard({ s }: { s: Session }) {
  const t = s.tolerance ?? {}
  const set = (patch: Partial<SessionTolerance>) => void db().sessions.update(s.id, { tolerance: { ...t, ...patch } })
  const yesNo = (label: string, value: boolean | null | undefined, key: 'limitingDiscomfort' | 'enoughTime') => (
    <div className="stack-sm" role="group" aria-label={label} style={{ gap: 4 }}>
      <span className="small">{label}</span>
      <div className="row" style={{ gap: 6 }}>
        <button className="chip" aria-pressed={value === true} onClick={() => set({ [key]: value === true ? null : true })}>Sí</button>
        <button className="chip" aria-pressed={value === false} onClick={() => set({ [key]: value === false ? null : false })}>No</button>
      </div>
    </div>
  )
  return (
    <section className="card flat stack-sm" aria-label="Cómo fue (opcional)">
      <h3>Cómo fue <span className="tiny muted">(opcional)</span></h3>
      <div className="stack-sm" role="group" aria-label="Dificultad" style={{ gap: 4 }}>
        <span className="small">Dificultad</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {DIFF_OPTS.map((o) => <button key={o.v} className="chip" aria-pressed={t.difficulty === o.v} onClick={() => set({ difficulty: t.difficulty === o.v ? null : o.v })}>{o.label}</button>)}
        </div>
      </div>
      {yesNo('¿Alguna molestia te limitó?', t.limitingDiscomfort, 'limitingDiscomfort')}
      {yesNo('¿Tuviste tiempo suficiente?', t.enoughTime, 'enoughTime')}
      {t.limitingDiscomfort === true && <span className="small muted">Si sigue o va a peor, consulta a un profesional sanitario.</span>}
    </section>
  )
}
