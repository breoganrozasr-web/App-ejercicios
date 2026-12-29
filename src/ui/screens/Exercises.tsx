import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ChevronDown, Image as ImageIcon, PersonStanding, Plus, SlidersHorizontal, Star, Target, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { TERMS } from '../../domain/content/learn'
import { DISCIPLINE_LABEL, allExercises, disciplineOf, getExercise, hasEquipment, isCardio, type Discipline } from '../../domain/catalog'
import { EQUIPMENT_LABEL, LOAD_LABEL, MUSCLE_LABEL } from '../../domain/catalog/exercises'
import { currentGym, fitId } from '../../data/places'
import { nextRoutineDay } from '../../data/repo'
import { fitText } from '../../domain/places'
import { materialsOf } from '../../domain/repRecords'
import { RowLink, Sec } from '../components/brasa'
import { EvolutionCard } from '../progress/ExerciseProgress'
import { RepTable } from '../progress/RepTable'
import { useProgram } from '../useProgram'
import { MachineSheet } from '../workout/MachineSheet'
import { compareTwo } from '../../domain/content/technique'
import { checkScope } from '../../domain/engine/scope'
import { alternativesFor } from '../../domain/engine/substitution'
import { forYou } from '../../domain/forYou'
import { useFavoriteExercises, useRecentExercises } from '../favorites'
import { computeRecords, exerciseTrend } from '../../domain/records'
import type { EquipmentId, Exercise, MuscleId, Session } from '../../domain/types'
import { formatDateShort, formatNumber, listText, newId, timeLabel, upperFirst } from '../../domain/util'
import { defaultIncrement, historyFor } from '../../domain/engine/progression'
import { DEFAULT_INCREMENTS } from '../../domain/profile'
import { LineChart } from '../components/Charts'
import { DemoPlayer } from '../components/DemoPlayer'
import { ownImage } from '../ownImage'
import { Chip, DecimalInput, Segmented } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { HowTo, Mistakes, WhatItWorks } from '../components/ExerciseGuide'
import { LadderCard } from '../components/LadderCard'
import { NoResults, SearchBox, exerciseLine } from '../components/ExerciseSearch'
import { NewExerciseForm, PICK_MUSCLES } from '../components/NewExerciseForm'
import { Thumb } from '../components/Thumb'
import { cardioText, powerText } from '../../domain/cardio'
import { searchExercises } from '../../domain/search'
import { getProgramState, updateProgramState } from '../../data/repo'
import { PHASE_RULES, exerciseFamiliarity } from '../../domain/program'
import { METHOD_LABEL, blockText, blocksOf, conventionalWork, sideMark } from '../../domain/techniques'
import type { ProgramState, SetMethod } from '../../domain/types'
import { OpinionRow } from '../components/Opinion'
import { useHere } from '../here'
import { useForYou } from '../personal'
import { useKept } from '../kept'
import { back, go, href } from '../router'


const MATERIALS: EquipmentId[] = ['machine', 'cable', 'barbell', 'dumbbell', 'smith', 'ez_bar', 'bench', 'pullup_bar', 'bands']

function ExerciseRow({ e, fav, onFav }: { e: Exercise; fav: boolean; onFav: () => void }) {
  return (
    <div className="ex-row">
      <a className="list-item" href={href(`ejercicios/${e.id}`)}>
        <Thumb exerciseId={e.id} />
        <span className="grow stack-sm" style={{ gap: 2 }}>
          <strong>{e.name}</strong>
          <span className="small muted">{exerciseLine(e)}{e.custom ? ' · propio' : ''}</span>
        </span>
      </a>
      <button className="icon-btn" aria-pressed={fav} aria-label={fav ? `Quitar ${e.name} de favoritos` : `Añadir ${e.name} a favoritos`} onClick={onFav}><Star fill={fav ? 'currentColor' : 'none'} className={fav ? 'accent-ic' : 'faint'} /></button>
    </div>
  )
}

const NO_SESSIONS: Session[] = []

export function ExercisesScreen() {
  const { activeSession } = useApp()
  const [q, setQ] = useKept('ej.q', '')
  const [muscle, setMuscle] = useKept<MuscleId | null>('ej.musculo', null)
  const [equip, setEquip] = useKept<EquipmentId | 'mine' | null>('ej.material', null)
  const [kind, setKind] = useKept<Discipline | null>('ej.tipo', null)
  const [onlyFav, setOnlyFav] = useKept('ej.fav', false)
  const [open, setOpen] = useState<'muscle' | 'equip' | 'kind' | null>(null)
  const [fav, toggleFav] = useFavoriteExercises()
  const recent = useRecentExercises()
  const { bundle, sessions } = useProgram()
  const here = useHere()
  const query = q.trim()
  const { list, hidden } = useMemo(() => {
    const found = searchExercises(allExercises(), query)
    const shown = found.filter((e) => (!kind || disciplineOf(e) === kind) && (!muscle || e.primary.includes(muscle)) && (!equip || (equip === 'mine' ? !here || hasEquipment(here.equipment, e) : e.equipment.includes(equip))) && (!onlyFav || fav.includes(e.id)))
    if (!query) shown.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    return { list: shown, hidden: shown.length ? 0 : found.length }
  }, [query, muscle, equip, kind, here, onlyFav, fav])
  const next = bundle ? nextRoutineDay(bundle.version, sessions, bundle.routine.id) : null
  const today = (activeSession ? activeSession.exercises.map((e) => e.exerciseId) : next?.exercises.map((e) => e.exerciseId) ?? []).map((id) => getExercise(id)).filter((e): e is Exercise => !!e)
  const createUrl = (name: string) => `ejercicios/nuevo?nombre=${encodeURIComponent(name)}`
  const reset = () => { setQ(''); setMuscle(null); setEquip(null); setKind(null); setOnlyFav(false); setOpen(null); window.scrollTo(0, 0) }
  const plain = !query && !onlyFav && !muscle && !equip && !kind
  const row = (e: Exercise) => <ExerciseRow key={e.id} e={e} fav={fav.includes(e.id)} onFav={() => toggleFav(e.id)} />
  return (
    <>
      <header className="topbar home">
        <h1 className="grow">Ejercicios</h1>
        <a className="icon-btn round" href={href('ejercicios/nuevo')} aria-label="Crear ejercicio propio"><Plus /></a>
      </header>
      <main className="page">
        <SearchBox value={q} onChange={setQ} />
        <a className="btn soft block" href={href('ejercicios/cuerpo')}><PersonStanding size={20} aria-hidden /> Buscar tocando el cuerpo</a>
        <div className="filter-row" role="group" aria-label="Filtros">
          <Chip on={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Star size={17} aria-hidden /> Favoritos</Chip>
          <button className="chip" aria-pressed={!!kind} aria-expanded={open === 'kind'} onClick={() => setOpen(open === 'kind' ? null : 'kind')}><span className="cut">{kind ? DISCIPLINE_LABEL[kind] : 'Tipo'}</span><ChevronDown size={16} aria-hidden /></button>
          <button className="chip" aria-pressed={!!muscle} aria-expanded={open === 'muscle'} onClick={() => setOpen(open === 'muscle' ? null : 'muscle')}><span className="cut">{muscle ? MUSCLE_LABEL[muscle] : 'Músculo'}</span> <ChevronDown size={16} aria-hidden /></button>
          <button className="chip" aria-pressed={!!equip} aria-expanded={open === 'equip'} onClick={() => setOpen(open === 'equip' ? null : 'equip')}><span className="cut">{equip === 'mine' ? 'El mío' : equip ? EQUIPMENT_LABEL[equip] : 'Material'}</span> <ChevronDown size={16} aria-hidden /></button>
        </div>
        {open === 'kind' && <div className="row wrap" role="group" aria-label="Filtrar por tipo">{(Object.keys(DISCIPLINE_LABEL) as Discipline[]).map((d) => <Chip key={d} on={kind === d} onClick={() => setKind(kind === d ? null : d)}>{DISCIPLINE_LABEL[d]}</Chip>)}</div>}
        {open === 'muscle' && <div className="row wrap" role="group" aria-label="Filtrar por músculo">{PICK_MUSCLES.map((m) => <Chip key={m} on={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{MUSCLE_LABEL[m]}</Chip>)}</div>}
        {open === 'equip' && <div className="row wrap" role="group" aria-label="Filtrar por material"><Chip on={equip === 'mine'} onClick={() => setEquip(equip === 'mine' ? null : 'mine')}>Lo que tengo</Chip>{MATERIALS.map((m) => <Chip key={m} on={equip === m} onClick={() => setEquip(equip === m ? null : m)}>{EQUIPMENT_LABEL[m]}</Chip>)}</div>}
        {plain && today.length > 0 && (
          <section aria-label={activeSession ? 'En tu sesión de ahora' : 'En tu próxima sesión'}>
            <Sec title={activeSession ? 'En tu sesión de ahora' : 'En tu próxima sesión'} link={`${today.length}`} />
            <div className="list">{today.map(row)}</div>
          </section>
        )}
        {plain && recent.length > 0 && (
          <section className="stack-sm" aria-label="Usados recientemente">
            <div className="sec"><h2>Recientes</h2></div>
            <div className="chips-scroll">{recent.map((id) => <a key={id} className="chip" href={href(`ejercicios/${id}`)}>{getExercise(id)?.name ?? id}</a>)}</div>
          </section>
        )}
        {!list.length && <NoResults query={query} hidden={hidden} onClearFilters={() => { setKind(null); setMuscle(null); setEquip(null); setOnlyFav(false) }} onPick={(e) => go(`ejercicios/${e.id}`)} onCreate={(name) => go(createUrl(name))} />}
        {list.length > 0 && (
          <section aria-label="Lista de ejercicios">
            {plain ? <Sec title="Todos" link={`${list.length} ejercicios`} /> : <div className="row between"><span className="small muted">{list.length} {list.length === 1 ? 'ejercicio' : 'ejercicios'}</span><button className="btn ghost small" onClick={reset}>Ver todos</button></div>}
            <div className="list">{list.map(row)}</div>
          </section>
        )}
        {list.length > 0 && query && <a className="btn ghost small" href={href(createUrl(query))}><Plus size={16} aria-hidden /> ¿No está? Crear «{query}»</a>}
      </main>
    </>
  )
}

export function ExerciseDetailScreen({ exerciseId }: { exerciseId: string }) {
  const { profile } = useApp()
  const here = useHere()
  const ex = getExercise(exerciseId)
  const sessions = useAllSessions() ?? NO_SESSIONS
  const [tab, setTab] = useState<'como' | 'historial'>(() => (new URLSearchParams(location.hash.split('?')[1] ?? '').get('vista') === 'historial' ? 'historial' : 'como'))
  const [pickCtx, setPickCtx] = useState<string | null | undefined>(undefined)
  const [fitOpen, setFitOpen] = useState(false)
  const mine = useForYou(sessions)
  const gym = useLiveQuery(() => currentGym(), [])
  const fit = useLiveQuery(async () => { const g = await currentGym(); return (await db().machines.get(fitId(g.id, exerciseId))) ?? null }, [exerciseId], null)
  const alts = useMemo(() => (ex ? forYou(alternativesFor(ex.id, here?.equipment ?? null, profile?.level ?? 'beginner'), mine).slice(0, 4) : []), [ex, here, profile, mine])
  if (!ex) return <><header className="topbar"><button className="icon-btn" onClick={() => back('ejercicios')} aria-label="Volver"><ArrowLeft /></button><span className="title grow">Ejercicio</span></header><main className="page"><div className="empty"><p>Este ejercicio no está en la app.</p><a className="btn soft" href={href('ejercicios')}>Ver todos</a></div></main></>
  const allowE1rm = !profile || checkScope(profile).kind === 'adult'
  const mats = materialsOf(sessions, ex.id)
  const context = pickCtx === undefined ? mats[0]?.context ?? null : pickCtx
  const rec = computeRecords(sessions, ex.id, allowE1rm, context)
  const trend = exerciseTrend(sessions, ex.id, allowE1rm, context)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ejercicios')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Ejercicio</span>
        <FavButton id={ex.id} name={ex.name} />
      </header>
      <main className="page ficha">
        <div className="stack-sm" style={{ gap: 4 }}>
          <h1 className="ficha-title">{ex.name}</h1>
          <span className="muted">{[ex.equipment.length ? EQUIPMENT_LABEL[ex.equipment[0]] : 'Sin material', isCardio(ex.id) ? 'en minutos' : ex.pattern === 'power' ? 'potencia' : LOAD_LABEL[ex.loadType].field].filter(Boolean).join(' · ')}</span>
          {ex.synonyms.length > 0 && <span className="small muted">También: {ex.synonyms.join(', ')}</span>}
        </div>
        <Segmented label="Sección de la ficha" value={tab} onChange={setTab} options={[{ value: 'como', label: 'Cómo hacerlo' }, { value: 'historial', label: 'Mi historial' }]} />
        {tab === 'como' && (
          <>
            <DemoPlayer exerciseId={ex.id} />
            {ex.custom && <OwnImages exerciseId={ex.id} />}
            <HowTo ex={ex} />
            <WhatItWorks ex={ex} />
            <Mistakes ex={ex} />
            <LadderCard exerciseId={ex.id} sessions={sessions} />
            <div className="card flat list set-list">
              {gym && ex.loadType !== 'time' && <RowLink icon={<SlidersHorizontal />} title="Mi máquina y mis ajustes" desc={fitText(fit) || 'Asiento, agarre, nota y foto'} onClick={() => setFitOpen(true)} />}
              <OpinionRow ex={ex} />
            </div>
            {alts.length > 0 && (
              <details className="more ficha-fold" aria-label="Alternativas">
                <summary>Variantes y alternativas</summary>
                <div className="list">
                  {alts.map((a) => {
                    const c = compareTwo(ex, a.exercise)
                    return (
                      <a key={a.exercise.id} className="list-item" href={href(`ejercicios/${a.exercise.id}`)}>
                        <Thumb exerciseId={a.exercise.id} />
                        <span className="grow stack-sm" style={{ gap: 2 }}>
                          <span style={{ fontWeight: 650 }}>{a.exercise.name}</span>
                          <span className="tiny muted">{c.same}{c.differs.length ? ` Cambia: ${listText(c.differs)}.` : ''}{a.available ? '' : ' No está en tu material.'}{a.reasons.length ? ` ${upperFirst(a.reasons[0])}.` : ''}</span>
                        </span>
                      </a>
                    )
                  })}
                </div>
              </details>
            )}
          </>
        )}
        {tab === 'historial' && (
          <>
            {mats.length > 1 && <label className="field"><span className="small muted">Con qué material</span><select className="input" value={context ?? ''} onChange={(e) => setPickCtx(e.target.value || null)}>{mats.map((m) => <option key={m.context ?? ''} value={m.context ?? ''}>{m.context ?? 'Sin máquina apuntada'} ({m.days})</option>)}</select></label>}
            {rec ? (
              <section className="card stack">
                <h3>Tu historial</h3>
                {trend.length >= 2 && (
                  <LineChart
                    points={trend.map((t) => ({ x: t.date, y: ex.loadType === 'time' ? (isCardio(ex.id) && t.sec !== null ? Math.round(t.sec / 6) / 10 : t.sec) : ex.loadType === 'bodyweight' || ex.loadType === 'band' ? t.reps : t.topKg }))}
                    yLabel={isCardio(ex.id) ? 'min' : ex.loadType === 'time' ? 's' : ex.loadType === 'bodyweight' || ex.loadType === 'band' ? 'rep.' : 'kg'}
                    second={allowE1rm && trend.some((t) => t.e1rm) ? trend.map((t) => ({ x: t.date, y: t.e1rm })) : undefined}
                    label={`Evolución de ${ex.name}`}
                  />
                )}
                {rec.bestE1rm && (
                  <details className="more">
                    <summary><span className="small">Máximo calculado (1RM): <strong>{formatNumber(rec.bestE1rm.kg)} kg</strong></span></summary>
                    <p className="small muted" style={{ paddingBottom: 8 }}>Sale de {formatNumber(rec.bestE1rm.fromKg)} × {rec.bestE1rm.reps} ({formatDateShort(rec.bestE1rm.date)}). {TERMS.rm}</p>
                  </details>
                )}
                {rec.bestReps && <p className="small">Más repeticiones en una serie: <strong>{rec.bestReps.reps}</strong>{rec.bestReps.extraKg ? ` (con +${formatNumber(rec.bestReps.extraKg)} kg)` : ''} · {formatDateShort(rec.bestReps.date)}</p>}
                {rec.minAssist && <p className="small">Con menos ayuda: <strong>{formatNumber(rec.minAssist.kg)} kg</strong> ({rec.minAssist.reps} rep.) · {formatDateShort(rec.minAssist.date)}</p>}
                {rec.bestTimeSec && <p className="small">Mayor tiempo: <strong>{timeLabel(rec.bestTimeSec.sec)}</strong> · {formatDateShort(rec.bestTimeSec.date)}</p>}
              </section>
            ) : <p className="small muted">Aún no lo has hecho.</p>}
            <RepTable exerciseId={ex.id} sessions={sessions} context={context} />
            <EvolutionCard exerciseId={ex.id} sessions={sessions} />
            {ex.pattern !== 'mobility' && <a className="btn soft block" href={href(`progreso/objetivos?ejercicio=${ex.id}`)}><Target size={18} aria-hidden /> Ponerme un objetivo</a>}
            <FamiliarityCard exerciseId={ex.id} sessions={sessions} />
            <ExerciseHistory exerciseId={ex.id} sessions={sessions} context={mats.length > 1 ? context : undefined} />
            {(ex.loadType !== 'time' && ex.loadType !== 'band') && <ExerciseSettingsCard exerciseId={ex.id} />}
          </>
        )}
      </main>
      {gym && <MachineSheet open={fitOpen} exerciseId={ex.id} gym={gym} onClose={() => setFitOpen(false)} />}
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
 * Lo que consta (los días que se ha hecho aquí) y, aparte, lo que confirma la persona. Confirmarlo solo sirve para que, si se
 * activan las técnicas opcionales, se puedan proponer en este ejercicio. La app no da por buena la técnica de nadie.
 */
function FamiliarityCard({ exerciseId, sessions }: { exerciseId: string; sessions: Session[] }) {
  const state = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const toast = useToast()
  // Solo cuenta para las técnicas de ahorrar tiempo: si no las usas, no se enseña.
  const f = exerciseFamiliarity(exerciseId, sessions, state)
  const set = async (basis: 'history' | 'prior' | null) => {
    await updateProgramState((st) => {
      const known = { ...(st.knownExercises ?? {}) }
      if (basis) known[exerciseId] = { at: Date.now(), basis }
      else delete known[exerciseId]
      return { ...st, knownExercises: known }
    }, basis ? `Ejercicio declarado conocido (${basis === 'prior' ? 'experiencia previa' : 'con historial'}): ${exerciseId}` : `Declaración retirada: ${exerciseId}`)
    toast(basis ? 'Guardado' : 'Quitado')
  }
  if (!state.techniquesConsent) return null
  return (
    <section className="card stack-sm" aria-label="Tu familiaridad con este ejercicio">
      <div className="row between"><h3>¿Conoces este ejercicio?</h3><span className="badge">{f.exposures} {f.exposures === 1 ? 'día' : 'días'} aquí</span></div>
      <span className="small muted">{f.declared === 'prior' ? 'Dijiste que ya lo conocías de antes.' : f.declared === 'history' ? 'Dijiste que lo haces con control.' : 'Hacerlo muchos días no dice si lo controlas: eso lo dices tú.'}</span>
      {!f.declared && f.exposures >= PHASE_RULES.techniqueExposures && <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={() => void set('history')}>Lo hago con control</button>}
      {!f.declared && f.exposures < PHASE_RULES.techniqueExposures && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => void set('prior')}>Ya lo conocía de antes</button>}
      {f.declared && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => void set(null)}>Quitar</button>}
    </section>
  )
}

/** Últimas sesiones de ESTE ejercicio (misma variante), con series de trabajo y calentamiento separados. */
function ExerciseHistory({ exerciseId, sessions, context }: { exerciseId: string; sessions: Session[]; context?: string | null }) {
  const [n, setN] = useState(8)
  const every = historyFor(exerciseId, sessions).filter((h) => context === undefined || (h.ex.equipmentContext ?? null) === context)
  const items = every.slice(0, n)
  if (!items.length) return null
  return (
    <section className="card stack-sm">
      <h3>Últimas sesiones</h3>
      <div className="list">
        {items.map((h) => {
          const work = conventionalWork(h.ex.sets).filter((x) => x.completed)
          const lt = h.ex.loadTypeSnapshot
          const txt = [
            ...work.map((x) => isCardio(exerciseId) ? cardioText(x, exerciseId) : x.power ? [lt === 'time' ? timeLabel(x.durationSec) : `${x.reps ?? '?'} rep`, powerText(x.power)].join(' · ') : lt === 'time' ? timeLabel(x.durationSec) : lt === 'assisted' ? `${x.reps ?? '?'} (asist. ${formatNumber(x.assistKg)})` : lt === 'bodyweight' || lt === 'band' ? `${x.reps ?? '?'}${x.addedKg ? ` +${formatNumber(x.addedKg)}` : ''}` : `${formatNumber(x.weightKg)}×${x.reps ?? '?'}`).map((t, i) => `${t}${sideMark(work[i])}`),
            ...blocksOf(h.ex.sets).filter((x) => x.block?.segments.length).map((x) => `${METHOD_LABEL[x.method as SetMethod].toLowerCase()}: ${blockText(x, lt, formatNumber)}`),
          ].join(' · ')
          return (
            <a key={h.session.id} className="list-item small" href={href(`progreso/sesion/${h.session.id}?ej=${exerciseId}`)}>
              <span style={{ width: 64 }} className="muted">{formatDateShort(h.date)}</span>
              <span className="grow num">{txt}{h.ex.painFlag ? ' · molestia' : ''}</span>
            </a>
          )
        })}
      </div>
      {every.length > n && <button className="btn ghost small" onClick={() => setN(n + 20)}>Ver más ({every.length - n})</button>}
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
          <span className="small">{ex.loadType === 'assisted' ? 'Salto de ayuda (kg)' : 'Salto de peso (kg)'}</span>
          <DecimalInput className="input" label="Salto de peso en kg" value={setting?.incrementKg ?? null} placeholder={formatNumber(defInc)} onChange={(v) => void save({ incrementKg: v ?? undefined })} max={50} />
        </label>
        <label className="stack-sm grow" style={{ gap: 2 }}>
          <span className="small">Descanso (s)</span>
          <DecimalInput className="input" integer label="Descanso en segundos" value={setting?.restSec ?? null} placeholder="según rutina" onChange={(v) => void save({ restSec: v ?? undefined })} max={900} />
        </label>
      </div>
      <label className="stack-sm" style={{ gap: 2, paddingTop: 8 }}>
        <span className="small">Nota fija</span>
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
