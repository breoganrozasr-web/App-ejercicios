import { ArrowLeft, ArrowLeftRight, ChevronDown, Info, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { createRoutine, saveProfile, setCurrentRoutine } from '../../data/repo'
import { ACTIVITIES, zonesOk } from '../../domain/cardio'
import { getExercise } from '../../domain/catalog'
import { shortDose } from '../../domain/engine/prescription'
import { AIM, AIMS, DAY_KIND_LABEL, FOCUS, FOCUSES, MODALITIES, MODALITY, dayKind, generateHybrid, moveDay, shownConflicts } from '../../domain/hybrid'
import { planProfile } from '../../domain/personal'
import { migrateProfile } from '../../domain/profile'
import type { Level, Modality, Profile, RoutineVersion, SecondaryAim, SinceTraining, SportPrefs } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, minutesText, toLocalDate, upperFirst } from '../../domain/util'
import { Chip, Choice, DecimalInput, Segmented, Toggle } from '../components/inputs'
import { Sheet, useSave, useToast } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'
import { WeekFixes } from '../components/WeekFixes'
import { back, go } from '../router'
import { useKept } from '../kept'
import { useExercisePrefs } from '../personal'
import { useProgram } from '../useProgram'

/**
 * Plan combinado (1.17): se eligen la modalidad y las preferencias, se ve la semana y se puede reorganizar antes de usarla. Hasta
 * pulsar «Usar este plan» no cambia nada: ni el perfil ni la rutina activa.
 */

const LEVELS: { v: Level; t: string }[] = [{ v: 'beginner', t: 'Empiezo' }, { v: 'returning', t: 'Vuelvo' }, { v: 'intermediate', t: 'Tengo base' }]
const SINCE: { v: SinceTraining; t: string }[] = [{ v: 'now', t: 'Lo hago ahora' }, { v: 'weeks', t: 'Hace semanas' }, { v: 'months', t: 'Hace meses' }, { v: 'year', t: 'Más de un año' }, { v: 'never', t: 'Nunca' }]
/** Lo que tiene sentido sumar a cada modalidad: la calistenia no se suma a la calistenia. */
const ADD: Record<Modality, SecondaryAim[]> = { hybrid: ['mobility', 'aesthetic'], calisthenics: ['endurance', 'mobility'], endurance: ['strength', 'mobility'], custom: ['endurance', 'calisthenics', 'mobility', 'aesthetic'] }

export function DayChips({ value, only, onChange, label }: { value: number[]; only?: number[]; onChange: (v: number[]) => void; label: string }) {
  return (
    <div className="weekdays" role="group" aria-label={label}>
      {WEEKDAY_SHORT.map((d, i) => <button key={d} type="button" className="chip" aria-pressed={value.includes(i)} disabled={only && !only.includes(i)} aria-label={WEEKDAY_NAME[i]} onClick={() => onChange(value.includes(i) ? value.filter((x) => x !== i) : [...value, i].sort((a, b) => a - b))}>{d}</button>)}
    </div>
  )
}

/** Las preguntas, cortas y en orden. Se usan aquí y en Ajustes. */
export function SportFields({ p, setP }: { p: Profile; setP: (f: (x: Profile) => Profile) => void }) {
  const s = p.sport ?? {}
  const sport = (x: Partial<SportPrefs>) => setP((q) => ({ ...q, sport: { ...q.sport, ...x } }))
  const m = p.modality ?? 'hybrid'
  const second = s.secondary ?? []
  const wantsCardio = m === 'hybrid' || m === 'endurance' || second.includes('endurance')
  const wantsCali = m === 'calisthenics' || second.includes('calisthenics') || (m === 'hybrid' && s.focus === 'calisthenics')
  const acts = s.activities ?? []
  return (
    <>
      <section className="card stack" aria-label="Qué buscas">
        <h2 className="up">Qué buscas</h2>
        <div className="choice-grid">
          {MODALITIES.map((k) => <Choice key={k} selected={m === k} onClick={() => setP((q) => ({ ...q, modality: k, sport: { ...q.sport, secondary: (q.sport?.secondary ?? []).filter((a) => ADD[k].includes(a)) } }))} title={MODALITY[k].name} desc={MODALITY[k].desc} />)}
        </div>
        {m === 'hybrid' && (
          <>
            <span className="label" id="focus-lbl">Con prioridad en</span>
            <div className="row wrap" role="group" aria-labelledby="focus-lbl">{FOCUSES.map((f) => <Chip key={f} on={(s.focus ?? 'balanced') === f} onClick={() => sport({ focus: f })}>{FOCUS[f].name}</Chip>)}</div>
            <p className="small muted">{FOCUS[s.focus ?? 'balanced'].desc}.</p>
          </>
        )}
        <span className="label" id="add-lbl">Y también</span>
        <div className="row wrap" role="group" aria-labelledby="add-lbl">
          {AIMS.filter((a) => ADD[m].includes(a)).map((a) => <Chip key={a} on={second.includes(a)} onClick={() => sport({ secondary: second.includes(a) ? second.filter((x) => x !== a) : [...second, a] })}>{AIM[a]}</Chip>)}
        </div>
      </section>

      <section className="card stack" aria-label="Tu semana">
        <h2 className="up">Tu semana</h2>
        <span className="label">Días que puedes entrenar, con el cardio incluido</span>
        <DayChips label="Días para entrenar" value={p.days} onChange={(days) => setP((q) => ({ ...q, days, sport: { ...q.sport, ...(q.sport?.gymDays ? { gymDays: q.sport.gymDays.filter((d) => days.includes(d)) } : {}), ...(q.sport?.cardioDays ? { cardioDays: q.sport.cardioDays.filter((d) => days.includes(d)) } : {}) } }))} />
        <span className="label">Tiempo cada día</span>
        <Segmented label="Minutos por sesión" value={p.minutesPerSession} onChange={(v) => setP((q) => ({ ...q, minutesPerSession: v }))} options={[30, 45, 60, 75, 90].map((x) => ({ value: x, label: `${x}′` }))} />
        <details className="more" open={!!(s.gymDays || s.cardioDays || s.twoADay)}>
          <summary>Días de gimnasio y de cardio distintos</summary>
          <div className="stack" style={{ paddingTop: 8 }}>
            <span className="label">Puedo hacer pesas</span>
            <DayChips label="Días para pesas" value={s.gymDays ?? p.days} only={p.days} onChange={(gymDays) => sport({ gymDays })} />
            {wantsCardio && <><span className="label">Puedo hacer cardio</span><DayChips label="Días para cardio" value={s.cardioDays ?? p.days} only={p.days} onChange={(cardioDays) => sport({ cardioDays })} /></>}
            {wantsCardio && <Toggle checked={!!s.twoADay} onChange={(v) => sport({ twoADay: v })} label="Puedo entrenar dos veces algún día" desc="El tiempo de arriba vale para cada rato" />}
          </div>
        </details>
      </section>

      {(wantsCardio || wantsCali) && (
        <section className="card stack" aria-label="Tu punto de partida">
          <h2 className="up">De dónde partes</h2>
          <p className="small muted">En pesas vale lo de tu perfil. Cada disciplina va por su lado.</p>
          {wantsCardio && (
            <>
              <span className="label">Corriendo, en bici o remando</span>
              <Segmented label="Nivel de cardio" value={s.cardioLevel ?? 'beginner'} onChange={(v) => sport({ cardioLevel: v })} options={LEVELS.map((l) => ({ value: l.v, label: l.t }))} />
              <span className="label" id="since-lbl">¿Cuándo lo hacías a menudo?</span>
              <div className="row wrap" role="group" aria-labelledby="since-lbl">{SINCE.map((x) => <Chip key={x.v} on={s.cardioSince === x.v} onClick={() => sport({ cardioSince: s.cardioSince === x.v ? undefined : x.v })}>{x.t}</Chip>)}</div>
              <span className="label" id="act-lbl">Qué te gusta hacer (la primera, la principal)</span>
              <div className="row wrap" role="group" aria-labelledby="act-lbl">
                {ACTIVITIES.map((a) => { const n = acts.indexOf(a.id); return <Chip key={a.id} on={n >= 0} onClick={() => sport({ activities: n >= 0 ? acts.filter((x) => x !== a.id) : [...acts, a.id] })}>{n >= 0 && acts.length > 1 ? `${n + 1}. ` : ''}{a.short}</Chip> })}
              </div>
            </>
          )}
          {wantsCardio && <HeartRate p={p} sport={sport} />}
          {wantsCali && (
            <>
              <span className="label">Con tu propio peso</span>
              <Segmented label="Nivel de calistenia" value={s.calisthenicsLevel ?? 'beginner'} onChange={(v) => sport({ calisthenicsLevel: v })} options={[{ value: 'beginner', label: 'Sin dominadas' }, { value: 'returning', label: 'Alguna' }, { value: 'intermediate', label: 'Cinco o más' }]} />
            </>
          )}
          <Toggle checked={!!s.power} onChange={(v) => sport({ power: v })} label="Añadir algún salto" desc="Pocos y descansados. Solo con experiencia en pesas" />
        </section>
      )}
    </>
  )
}

/** Pulso propio, para quien lo tenga medido. Nada de esto hace falta: sin ello la guía es el esfuerzo y si se puede hablar. */
function HeartRate({ p, sport }: { p: Profile; sport: (x: Partial<SportPrefs>) => void }) {
  const hr = p.sport?.hr ?? {}
  const [z, setZ] = useState<{ easy: number | null; moderate: number | null; hard: number | null }>(hr.zones ?? { easy: null, moderate: null, hard: null })
  const some = !!(z.easy || z.moderate || z.hard)
  const zone = (k: keyof typeof z, v: number | null) => { const n = { ...z, [k]: v }; setZ(n); sport({ hr: { ...hr, zones: zonesOk(n) ? n : null } }) }
  return (
    <details className="more" open={!!(hr.max || hr.zones)}>
      <summary>Mi pulso, si lo tengo medido</summary>
      <div className="stack" style={{ paddingTop: 8 }}>
        <p className="small muted">No hace falta. Sin esto, la guía es si puedes hablar mientras te mueves.</p>
        <label className="stack-sm"><span className="label">Pulso máximo medido</span><DecimalInput className="input" label="Pulso máximo medido en latidos por minuto" value={hr.max ?? null} onChange={(v) => sport({ hr: { ...hr, max: v } })} placeholder="ppm" min={0} max={240} integer /></label>
        {!hr.max && <p className="small muted">Las fórmulas por edad son una estimación: pueden fallar en 20 latidos, arriba o abajo. Por eso la app no lo calcula por ti.</p>}
        <span className="label">Mis zonas: hasta qué pulso llega cada una</span>
        <div className="sport-grid">
          {([['easy', 'Suave'], ['moderate', 'Moderado'], ['hard', 'Exigente']] as const).map(([k, t]) => <label key={k} className="sport-field"><span className="small">{t}</span><DecimalInput className="input num" label={`${t}, hasta (ppm)`} value={z[k]} onChange={(v) => zone(k, v)} placeholder="ppm" min={0} max={240} integer /></label>)}
        </div>
        {some && !zonesOk(z) && <p className="small" role="status">Rellena las tres, de menos a más, para que cuenten.</p>}
      </div>
    </details>
  )
}

/** Qué movimiento lleva de una semana a otra. */
function findMove(a: Pick<RoutineVersion, 'days' | 'schedule'>, b: Pick<RoutineVersion, 'days' | 'schedule'>): [number, number] | null {
  const want = JSON.stringify(b.schedule)
  for (const { weekday } of a.schedule) for (let to = 0; to < 7; to++) if (to !== weekday && JSON.stringify(moveDay(a, weekday, to).schedule) === want) return [weekday, to]
  return null
}

export function HybridScreen({ settings = false }: { settings?: boolean }) {
  const { profile, currentRoutineId, activeSession } = useApp()
  const [p0, setP] = useKept<Profile | null>('hibrido.perfil', null)
  const p = p0 ?? (profile ? { ...profile, modality: profile.modality ?? 'hybrid' as const } : null)
  const [moves, setMoves] = useState<{ key: string; list: [number, number][] }>({ key: '', list: [] })
  const [moving, setMoving] = useState<number | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const prefs = useExercisePrefs()
  const toast = useToast()
  const save = useSave()
  const { view: program } = useProgram()
  const learningDone = !!program && program.phase !== 'learning' && (program.validDays > 0 || program.phase === 'progression')
  const key = p ? JSON.stringify([p.modality, p.sport, p.days, p.minutesPerSession]) : ''
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => (p ? generateHybrid(planProfile(p, prefs, toLocalDate()), { learningDone }) : null), [key, learningDone, profile?.updatedAt, prefs])
  if (!profile || !p || !result) return null
  const list = moves.key === key ? moves.list : []
  const plan = result.status === 'ok' ? result.plan : null
  const week: Pick<RoutineVersion, 'days' | 'schedule'> | null = plan ? list.reduce((v, [a, b]) => moveDay(v, a, b), { days: plan.draft.days, schedule: plan.draft.schedule }) : null
  const conflicts = week ? shownConflicts(week) : []
  const change = (f: (x: Profile) => Profile) => setP((q) => f(q ?? p))
  const store = () => migrateProfile({ ...profile, modality: p.modality, sport: p.sport, days: p.days, minutesPerSession: p.minutesPerSession, updatedAt: Date.now() })

  const keepOnly = async () => {
    if (!(await save(() => saveProfile(store(), 'Modalidad y deportes')))) return
    setP(null)
    toast('Preferencias guardadas. Tu rutina no cambia')
    back('ajustes')
  }
  const drop = async () => {
    const { modality: _m, ...rest } = profile
    void _m
    if (!(await save(() => saveProfile({ ...rest, updatedAt: Date.now() }, 'Modalidad quitada')))) return
    setP(null)
    toast('Vuelves a tu objetivo de siempre. Tu rutina no cambia')
    back('ajustes')
  }
  const accept = async () => {
    if (!plan || !week) return
    const before = currentRoutineId
    const days = week.schedule.map((s) => week.days.find((d) => d.id === s.dayId)!)
    const ok = await save(async () => {
      await saveProfile(store(), 'Modalidad y deportes')
      await createRoutine({ ...plan.draft, days, schedule: week.schedule, warnings: [...plan.draft.warnings, ...conflicts.map((c) => c.text)] }, { makeCurrent: true, changeNote: 'Plan combinado de la app' })
    })
    if (!ok) return
    setP(null)
    toast(`Tu rutina ahora es «${plan.draft.name}»`, before ? { label: 'Deshacer', run: () => void setCurrentRoutine(before) } : undefined)
    go('hoy')
  }

  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => { setP(null); back(settings ? 'ajustes' : 'rutinas') }} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">{settings ? 'Modalidad y deportes' : 'Plan combinado'}</span>
      </header>
      <main className="page full hybrid">
        {!settings && <p className="muted">Pesas, cardio y lo que quieras sumar, en una semana que encaje. Tu rutina de ahora no cambia hasta que lo aceptes.</p>}
        <SportFields p={p} setP={change} />

        {settings ? (
          <div className="stack-sm">
            {profile.modality && <button className="btn ghost block" onClick={() => void drop()}>Volver a mi objetivo de siempre</button>}
          </div>
        ) : result.status !== 'ok' ? (
          <section className="note warn"><TriangleAlert aria-hidden /><span>{result.message}</span></section>
        ) : week && plan && (
          <section className="stack" aria-label="Tu plan">
            <div className="stack-sm">
              <h2>{plan.draft.name}</h2>
              {plan.notes.map((n) => <p key={n} className="small">{n}</p>)}
            </div>
            {conflicts.length > 0 && (
              <WeekFixes version={week} onApply={(v) => { const m = findMove(week, v); if (m) setMoves({ key, list: [...list, m] }) }} only="move" />
            )}
            {plan.draft.warnings.map((w) => <p key={w} className="note info small"><Info aria-hidden /><span>{w}</span></p>)}
            <div className="week-plan">
              {WEEKDAY_SHORT.map((l, w) => {
                const s = week.schedule.find((x) => x.weekday === w)
                const d = s && week.days.find((x) => x.id === s.dayId)
                if (!d) return <div key={l} className="wp off"><span className="l" aria-hidden>{l}</span><span className="muted small">{upperFirst(WEEKDAY_NAME[w])}, descanso</span></div>
                const t = plan.minutes[d.id]
                const on = open === d.id
                return (
                  <div key={l} className={`wp ${dayKind(d)}`}>
                    <span className="l" aria-hidden>{l}</span>
                    <div className="grow stack-sm" style={{ gap: 2, minWidth: 0 }}>
                      <button className="wp-head" aria-expanded={on} onClick={() => setOpen(on ? null : d.id)}>
                        <span className="grow"><span className="sr-only">{upperFirst(WEEKDAY_NAME[w])}: </span><strong>{d.name}</strong><br /><span className="small muted">{DAY_KIND_LABEL[dayKind(d)]} · {t.strength && t.cardio && p.sport?.twoADay ? `${minutesText(t.strength)} y ${minutesText(t.cardio)}` : minutesText(t.total)}</span></span>
                        <ChevronDown size={18} aria-hidden />
                      </button>
                      {on && (
                        <ul className="wp-list">
                          {d.exercises.map((e) => { const x = getExercise(e.exerciseId); return <li key={e.uid}><Thumb exerciseId={e.exerciseId} /><span className="grow stack-sm" style={{ gap: 0 }}><strong>{x?.name}</strong><span className="small muted">{shortDose(e.prescription, x, false)}</span></span></li> })}
                        </ul>
                      )}
                    </div>
                    <button className="icon-btn" aria-label={`Cambiar de día: ${d.name}, ${WEEKDAY_NAME[w]}`} onClick={() => setMoving(w)}><ArrowLeftRight size={18} /></button>
                  </div>
                )
              })}
            </div>
            <details className="more card flat">
              <summary><Info size={18} aria-hidden /> Por qué este plan</summary>
              <ul className="small stack-sm" style={{ paddingLeft: 18 }}>{plan.draft.rationale.filter((r) => !plan.notes.includes(r)).map((r) => <li key={r}>{r}</li>)}<li>Las reglas y sus dudas están en Aprender, en «Pesas y cardio».</li></ul>
            </details>
            {activeSession && <p className="small muted">Termina o descarta el entrenamiento que tienes abierto para cambiar de rutina.</p>}
          </section>
        )}
      </main>
      <div className="wk-foot"><div className="inner">
        {settings
          ? <button className="btn primary big block" onClick={() => void keepOnly()}>Guardar</button>
          : <button className="btn primary big block" disabled={!plan || !!activeSession} onClick={() => void accept()}>Usar este plan</button>}
      </div></div>
      <Sheet open={moving !== null} onClose={() => setMoving(null)} title="Pasarlo al…">
        {week && moving !== null && (
          <div className="list">
            {WEEKDAY_NAME.map((name, w) => {
              if (w === moving) return null
              const there = week.schedule.find((s) => s.weekday === w)
              const bad = shownConflicts(moveDay(week, moving, w))
              const extra = !p.days.includes(w) ? 'No lo has marcado como día para entrenar. ' : ''
              return (
                <button key={name} className="list-item" onClick={() => { setMoves({ key, list: [...list, [moving, w]] }); setMoving(null) }}>
                  <span className="grow stack-sm" style={{ gap: 2 }}><strong>{upperFirst(name)}</strong><span className="small muted">{there ? `Se cambia por «${week.days.find((d) => d.id === there.dayId)?.name}»` : 'Libre'}</span>{(extra || bad.length > 0) && <span className="small warn-text"><TriangleAlert size={14} aria-hidden /> {extra}{bad.map((c) => c.text).join(' ')}</span>}</span>
                </button>
              )
            })}
          </div>
        )}
      </Sheet>
    </>
  )
}
