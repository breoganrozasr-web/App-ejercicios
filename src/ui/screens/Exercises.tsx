import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Image as ImageIcon, Plus, Star, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { allExercises, getExercise, hasEquipment } from '../../domain/catalog'
import { MUSCLE_LABEL } from '../../domain/catalog/exercises'
import { checkScope } from '../../domain/engine/scope'
import { alternativesFor } from '../../domain/engine/substitution'
import { useFavoriteExercises, useRecentExercises } from '../favorites'
import { computeRecords, exerciseTrend } from '../../domain/records'
import type { MuscleId, Session } from '../../domain/types'
import { formatDateShort, formatNumber, newId, timeLabel } from '../../domain/util'
import { defaultIncrement, historyFor } from '../../domain/engine/progression'
import { DEFAULT_INCREMENTS } from '../../domain/profile'
import { LineChart } from '../components/Charts'
import { DemoPlayer, ownImage } from '../components/DemoPlayer'
import { Chip, DecimalInput, Segmented } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { HowTo, WhatItWorks } from '../components/ExerciseGuide'
import { NoResults, SearchBox, exerciseLine } from '../components/ExerciseSearch'
import { NewExerciseForm, PICK_MUSCLES } from '../components/NewExerciseForm'
import { Thumb } from '../components/RoutineParts'
import { searchExercises } from '../../domain/search'
import { getProgramState, updateProgramState } from '../../data/repo'
import { FAMILIARITY_LABEL, PHASE_RULES, exerciseFamiliarity } from '../../domain/program'
import { METHOD_LABEL, blockText, blocksOf, conventionalWork } from '../../domain/techniques'
import type { ProgramState, SetMethod } from '../../domain/types'
import { back, go, href } from '../router'


export function ExercisesScreen() {
  const { profile } = useApp()
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState<MuscleId | null>(null)
  const [mine, setMine] = useState(false)
  const [onlyFav, setOnlyFav] = useState(false)
  const [fav] = useFavoriteExercises()
  const recent = useRecentExercises()
  const query = q.trim()
  const { list, hidden } = useMemo(() => {
    const found = searchExercises(allExercises(), query)
    const shown = found.filter((e) => (!muscle || e.primary.includes(muscle)) && (!mine || !profile || hasEquipment(profile.equipment, e)) && (!onlyFav || fav.includes(e.id)))
    if (!query) shown.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    return { list: shown, hidden: shown.length ? 0 : found.length }
  }, [query, muscle, mine, profile, onlyFav, fav])
  const createUrl = (name: string) => `ejercicios/nuevo?nombre=${encodeURIComponent(name)}`
  return (
    <>
      <header className="topbar">
        <h1 className="grow" style={{ fontSize: '1.6rem' }}>Ejercicios</h1>
        <a className="icon-btn soft" href={href('ejercicios/nuevo')} aria-label="Crear ejercicio propio"><Plus /></a>
      </header>
      <main className="page">
        <SearchBox value={q} onChange={setQ} />
        <div className="chips-scroll" role="group" aria-label="Filtrar por músculo">
          <Chip on={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Star aria-hidden /> Favoritos</Chip>
          <Chip on={mine} onClick={() => setMine(!mine)}>Mi material</Chip>
          {PICK_MUSCLES.map((m) => <Chip key={m} on={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{MUSCLE_LABEL[m]}</Chip>)}
        </div>
        {!q.trim() && !onlyFav && !muscle && recent.length > 0 && (
          <section className="stack-sm" aria-label="Usados recientemente">
            <span className="label">Usados recientemente</span>
            <div className="row wrap" style={{ gap: 6 }}>{recent.map((id) => <a key={id} className="chip" href={href(`ejercicios/${id}`)}>{getExercise(id)?.name ?? id}</a>)}</div>
          </section>
        )}
        {list.length > 0 && <span className="small muted">{list.length} {list.length === 1 ? 'ejercicio' : 'ejercicios'}</span>}
        {!list.length && <NoResults query={query} hidden={hidden} onClearFilters={() => { setMuscle(null); setMine(false); setOnlyFav(false) }} onPick={(e) => go(`ejercicios/${e.id}`)} onCreate={(name) => go(createUrl(name))} />}
        <div className="card flat list" style={{ padding: '0 12px' }} hidden={!list.length}>
          {list.map((e) => (
            <a key={e.id} className="list-item" href={href(`ejercicios/${e.id}`)}>
              <Thumb exerciseId={e.id} />
              <span className="grow stack-sm" style={{ gap: 2 }}>
                <span style={{ fontWeight: 650 }}>{e.name}</span>
                <span className="tiny muted">{exerciseLine(e)}</span>
                {e.custom && <span className="badge" style={{ alignSelf: 'flex-start' }}>Propio</span>}
              </span>
            </a>
          ))}
        </div>
        {list.length > 0 && query && <a className="btn ghost small" href={href(createUrl(query))}><Plus size={16} aria-hidden /> ¿No está? Crear «{query}»</a>}
      </main>
    </>
  )
}

export function ExerciseDetailScreen({ exerciseId }: { exerciseId: string }) {
  const { profile } = useApp()
  const ex = getExercise(exerciseId)
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const [tab, setTab] = useState<'como' | 'historial'>(() => (new URLSearchParams(location.hash.split('?')[1] ?? '').get('vista') === 'historial' ? 'historial' : 'como'))
  if (!ex) return <main className="page"><p>Ejercicio no encontrado.</p></main>
  const allowE1rm = !profile || checkScope(profile).kind === 'adult'
  const rec = computeRecords(sessions, ex.id, allowE1rm)
  const trend = exerciseTrend(sessions, ex.id, allowE1rm)
  const alts = alternativesFor(ex.id, profile?.equipment ?? null, profile?.level ?? 'beginner').slice(0, 4)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ejercicios')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Ejercicio</span>
        <FavButton id={ex.id} name={ex.name} />
      </header>
      <main className="page">
        <div className="stack-sm" style={{ gap: 2 }}>
          <h1 style={{ fontSize: '1.6rem' }}>{ex.name}</h1>
          {ex.synonyms.length > 0 && <span className="small muted">También: {ex.synonyms.join(', ')}</span>}
        </div>
        <Segmented label="Sección de la ficha" value={tab} onChange={setTab} options={[{ value: 'como', label: 'Cómo hacerlo' }, { value: 'historial', label: 'Mi historial' }]} />
        {tab === 'como' && (
          <>
            <DemoPlayer exerciseId={ex.id} onOpenReference={(id) => go(`ejercicios/${id}`)} />
            {ex.custom && <OwnImages exerciseId={ex.id} />}
            <HowTo ex={ex} />
            <WhatItWorks ex={ex} />
            {alts.length > 0 && (
              <section className="card stack-sm" aria-label="Alternativas">
                <h3>Alternativas</h3>
                <div className="list">
                  {alts.map((a) => (
                    <a key={a.exercise.id} className="list-item" href={href(`ejercicios/${a.exercise.id}`)}>
                      <Thumb exerciseId={a.exercise.id} />
                      <span className="grow stack-sm" style={{ gap: 2 }}>
                        <span style={{ fontWeight: 650 }}>{a.exercise.name}</span>
                        <span className="tiny muted">{a.short}</span>
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        {tab === 'historial' && (
          <>
            {rec ? (
              <section className="card stack">
                <h3>Tu historial</h3>
                {trend.length >= 2 && (
                  <LineChart
                    points={trend.map((t) => ({ x: t.date, y: ex.loadType === 'time' ? t.sec : ex.loadType === 'bodyweight' || ex.loadType === 'band' ? t.reps : t.topKg }))}
                    yLabel={ex.loadType === 'time' ? 's' : ex.loadType === 'bodyweight' || ex.loadType === 'band' ? 'rep.' : 'kg'}
                    second={allowE1rm && trend.some((t) => t.e1rm) ? trend.map((t) => ({ x: t.date, y: t.e1rm })) : undefined}
                    label={`Evolución de ${ex.name}`}
                  />
                )}
                {rec.bestLoadForReps.length > 0 && (
                  <div className="stack-sm">
                    <span className="small muted">Mejor carga para N repeticiones (solo series de trabajo de este mismo ejercicio):</span>
                    <div className="row wrap">
                      {rec.bestLoadForReps.map((r) => <span key={r.reps} className="badge ok num">{r.reps} rep: {formatNumber(r.kg)} kg</span>)}
                    </div>
                  </div>
                )}
                {rec.bestE1rm && (
                  <p className="small">
                    <strong>1RM estimado: {formatNumber(rec.bestE1rm.kg)} kg</strong> <span className="badge suggest">Estimación</span>
                    <br />
                    <span className="muted tiny">Fórmula de Epley a partir de {formatNumber(rec.bestE1rm.fromKg)} kg × {rec.bestE1rm.reps} ({formatDateShort(rec.bestE1rm.date)}). Solo con series de 1–10 repeticiones; puede desviarse varios kilos. No hace falta probar tu máximo real.</span>
                  </p>
                )}
                {rec.bestReps && <p className="small">Más repeticiones en una serie: <strong>{rec.bestReps.reps}</strong>{rec.bestReps.extraKg ? ` (con +${formatNumber(rec.bestReps.extraKg)} kg)` : ''} · {formatDateShort(rec.bestReps.date)}</p>}
                {rec.minAssist && <p className="small">Menor asistencia usada: <strong>{formatNumber(rec.minAssist.kg)} kg</strong> ({rec.minAssist.reps} rep.) · {formatDateShort(rec.minAssist.date)}. Menos asistencia = más difícil.</p>}
                {rec.bestTimeSec && <p className="small">Mayor tiempo: <strong>{timeLabel(rec.bestTimeSec.sec)}</strong> · {formatDateShort(rec.bestTimeSec.date)}</p>}
              </section>
            ) : <p className="small muted">Aún no hay registros de este ejercicio.</p>}
            <FamiliarityCard exerciseId={ex.id} sessions={sessions} />
            <ExerciseHistory exerciseId={ex.id} sessions={sessions} />
            {(ex.loadType !== 'time' && ex.loadType !== 'band') && <ExerciseSettingsCard exerciseId={ex.id} />}
          </>
        )}

      </main>
    </>
  )
}

/** Imagen de un ejercicio propio (se guarda en el móvil y va en las copias). Se ve la última; si antes había más, no se borran. */
function OwnImages({ exerciseId }: { exerciseId: string }) {
  const image = useLiveQuery(() => ownImage(exerciseId), [exerciseId])
  const toast = useToast()
  const confirm = useConfirm()
  return (
    <div className="row">
      <label className="btn soft small grow">
        <ImageIcon size={18} aria-hidden /> {image ? 'Cambiar imagen' : 'Añadir imagen'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            if (f.size > 2 * 1024 * 1024) return toast('La imagen supera 2 MB. Usa una más pequeña.')
            if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return toast('Ese archivo no es una imagen.')
            const dataUrl = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f) })
            await db().transaction('rw', db().userMedia, async () => {
              if (image) await db().userMedia.delete(image.id)
              await db().userMedia.put({ id: newId('um'), exerciseId, kind: 'image', value: dataUrl, mime: f.type, bytes: f.size, createdAt: Date.now() })
            })
            toast('Imagen guardada')
          }}
        />
      </label>
      {image && (
        <button
          className="icon-btn"
          aria-label="Quitar imagen"
          onClick={async () => {
            if (!(await confirm({ title: '¿Quitar la imagen?', confirm: 'Quitar', danger: true }))) return
            await db().userMedia.delete(image.id)
            toast('Imagen quitada')
          }}
        >
          <Trash2 />
        </button>
      )}
    </div>
  )
}

export function NewExerciseScreen() {
  const toast = useToast()
  const name = useMemo(() => new URLSearchParams(location.hash.split('?')[1] ?? '').get('nombre') ?? '', [])
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ejercicios')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Crear ejercicio</span>
      </header>
      <main className="page">
        <NewExerciseForm initialName={name} onCreated={(e) => { toast('Ejercicio creado'); go(`ejercicios/${e.id}`, true) }} />
      </main>
    </>
  )
}

/**
 * Familiaridad con el ejercicio (desconocido, en aprendizaje, conocido) según el historial y lo que declares.
 * Confirmar que lo manejas con control (con 4 sesiones completas) o declarar experiencia previa solo sirve para que, si
 * activas las técnicas opcionales, se puedan proponer en este ejercicio. No certifica la técnica.
 */
function FamiliarityCard({ exerciseId, sessions }: { exerciseId: string; sessions: Session[] }) {
  const state = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const toast = useToast()
  const f = exerciseFamiliarity(exerciseId, sessions, state)
  const set = async (basis: 'history' | 'prior' | null) => {
    await updateProgramState((st) => {
      const known = { ...(st.knownExercises ?? {}) }
      if (basis) known[exerciseId] = { at: Date.now(), basis }
      else delete known[exerciseId]
      return { ...st, knownExercises: known }
    }, basis ? `Ejercicio declarado conocido (${basis === 'prior' ? 'experiencia previa' : 'con historial'}): ${exerciseId}` : `Declaración retirada: ${exerciseId}`)
    toast(basis ? 'Guardado' : 'Declaración retirada')
  }
  return (
    <section className="card stack-sm" aria-label="Tu familiaridad con este ejercicio">
      <div className="row between"><h3>Tu familiaridad</h3><span className="badge">{FAMILIARITY_LABEL[f.level]}</span></div>
      <span className="small">{f.exposures} {f.exposures === 1 ? 'sesión completa' : 'sesiones completas'} con series normales{f.declared === 'prior' ? ' · declaraste que ya lo conocías' : f.declared === 'history' ? ' · confirmaste que lo manejas con control' : ''}.</span>
      {!f.declared && f.exposures >= PHASE_RULES.techniqueExposures && <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={() => void set('history')}>Confirmo que lo manejo con control</button>}
      {!f.declared && f.exposures < PHASE_RULES.techniqueExposures && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => void set('prior')}>Ya lo conocía antes de usar Forja</button>}
      {f.declared && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => void set(null)}>Retirar mi declaración</button>}
      <span className="tiny muted">Un ejercicio nuevo tiene su propio aprendizaje aunque tu fase sea Progresión. Esto es tu declaración, no una evaluación técnica de la app; solo influye en las técnicas opcionales.</span>
    </section>
  )
}

/** Últimas sesiones de ESTE ejercicio (misma variante), con series de trabajo y calentamiento separados. */
function ExerciseHistory({ exerciseId, sessions }: { exerciseId: string; sessions: Session[] }) {
  const items = historyFor(exerciseId, sessions).slice(0, 8)
  if (!items.length) return null
  return (
    <section className="card stack-sm">
      <h3>Últimas sesiones</h3>
      <div className="list">
        {items.map((h) => {
          const work = conventionalWork(h.ex.sets).filter((x) => x.completed)
          const lt = h.ex.loadTypeSnapshot
          const txt = [
            ...work.map((x) => lt === 'time' ? timeLabel(x.durationSec) : lt === 'assisted' ? `${x.reps ?? '?'} (asist. ${formatNumber(x.assistKg)})` : lt === 'bodyweight' || lt === 'band' ? `${x.reps ?? '?'}${x.addedKg ? ` +${formatNumber(x.addedKg)}` : ''}` : `${formatNumber(x.weightKg)}×${x.reps ?? '?'}`),
            ...blocksOf(h.ex.sets).filter((x) => x.block?.segments.length).map((x) => `${METHOD_LABEL[x.method as SetMethod].toLowerCase()}: ${blockText(x, lt, formatNumber)}`),
          ].join(' · ')
          return (
            <a key={h.session.id} className="list-item small" href={href(`progreso/sesion/${h.session.id}`)}>
              <span style={{ width: 64 }} className="muted">{formatDateShort(h.date)}</span>
              <span className="grow num">{txt}{h.ex.painFlag ? ' · molestia' : ''}</span>
            </a>
          )
        })}
      </div>
    </section>
  )
}

/** Ajustes propios de un ejercicio: incremento mínimo real (p. ej. mancuernas de 1 kg), descanso preferido y nota fija. */
function ExerciseSettingsCard({ exerciseId }: { exerciseId: string }) {
  const { profile } = useApp()
  const ex = getExercise(exerciseId)
  const setting = useLiveQuery(() => db().exerciseSettings.get(exerciseId), [exerciseId])
  const toast = useToast()
  if (!ex) return null
  const defInc = defaultIncrement(ex.loadType, profile?.increments ?? DEFAULT_INCREMENTS)
  const save = async (patch: { incrementKg?: number | undefined; restSec?: number | undefined; note?: string | undefined }) => {
    await db().exerciseSettings.put({ ...(setting ?? { exerciseId }), ...patch, exerciseId })
    toast('Ajuste del ejercicio guardado')
  }
  return (
    <details className="more card flat">
      <summary>Ajustes de este ejercicio</summary>
      <div className="row" style={{ paddingTop: 8 }}>
        <label className="stack-sm grow" style={{ gap: 2 }}>
          <span className="small">{ex.loadType === 'assisted' ? 'Paso de asistencia (kg)' : 'Incremento mínimo (kg)'}</span>
          <DecimalInput className="input" label="Incremento mínimo en kg" value={setting?.incrementKg ?? null} placeholder={formatNumber(defInc)} onChange={(v) => void save({ incrementKg: v ?? undefined })} max={50} />
        </label>
        <label className="stack-sm grow" style={{ gap: 2 }}>
          <span className="small">Descanso (s)</span>
          <DecimalInput className="input" integer label="Descanso en segundos" value={setting?.restSec ?? null} placeholder="según rutina" onChange={(v) => void save({ restSec: v ?? undefined })} max={900} />
        </label>
      </div>
      <p className="tiny muted">Vacío = valor general de Ajustes ({formatNumber(defInc)} kg) o el descanso de la rutina. La sugerencia de subida usará este incremento.</p>
      <label className="stack-sm" style={{ gap: 2, paddingTop: 8 }}>
        <span className="small">Nota fija (se ve en cada entrenamiento)</span>
        <textarea key={setting?.note ?? ''} className="input" aria-label="Nota fija del ejercicio" maxLength={300} defaultValue={setting?.note ?? ''} placeholder="Ej.: asiento en 4, agarre ancho" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== (setting?.note ?? '')) void save({ note: v || undefined }) }} />
      </label>
    </details>
  )
}

function FavButton({ id, name }: { id: string; name: string }) {
  const [fav, toggle] = useFavoriteExercises()
  const on = fav.includes(id)
  return <button className="icon-btn" aria-pressed={on} aria-label={on ? `Quitar ${name} de favoritos` : `Añadir ${name} a favoritos`} onClick={() => toggle(id)}><Star fill={on ? 'currentColor' : 'none'} /></button>
}
