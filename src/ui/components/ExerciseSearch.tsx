import { Check, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { allExercises, getExercise, hasEquipment } from '../../domain/catalog'
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../../domain/catalog/exercises'
import { alternativesFor } from '../../domain/engine/substitution'
import { forYou, forYouLine } from '../../domain/forYou'
import { useForYou } from '../personal'
import { useAllSessions } from '../sessionsStore'
import { closestExercises, searchExercises } from '../../domain/search'
import type { EquipmentId, Exercise, Level, MuscleId, Session } from '../../domain/types'
import { useFavoriteExercises, useRecentExercises } from '../favorites'
import { Chip } from './inputs'
import { NewExerciseForm, PICK_MUSCLES } from './NewExerciseForm'
import { Sheet } from './overlay'
import { Thumb } from './RoutineParts'

/** Casilla de búsqueda, igual en «Ejercicios» y al elegir uno para la rutina o el entrenamiento. */
export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="row" style={{ position: 'relative' }}>
      <Search size={18} style={{ position: 'absolute', left: 12 }} aria-hidden />
      <input className="input" style={{ paddingLeft: 38 }} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" placeholder="Buscar ejercicio o músculo" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} aria-label="Buscar ejercicio" />
    </label>
  )
}

/** «Pecho, Tríceps · Barra y discos, Banco». */
export function exerciseLine(e: Exercise): string {
  if (e.pattern === 'cardio') return 'Cardio · en minutos'
  if (e.pattern === 'power' || e.pattern === 'mobility') return `${e.pattern === 'power' ? 'Potencia' : 'Movilidad'} · ${e.equipment.length ? EQUIPMENT_LABEL[e.equipment[0]] : 'Sin material'}`
  return `${e.primary.map((m) => MUSCLE_LABEL[m]).join(', ')} · ${e.equipment.length ? e.equipment.map((x) => EQUIPMENT_LABEL[x]).join(', ') : 'Sin material'}`
}

/** Sin resultados: se dice por qué y se ofrece algo que pulsar (quitar filtros, lo más parecido o crearlo). */
export function NoResults({ query, hidden, onClearFilters, onPick, onCreate }: { query: string; hidden: number; onClearFilters: () => void; onPick: (e: Exercise) => void; onCreate: (name: string) => void }) {
  const near = useMemo(() => (query && !hidden ? closestExercises(allExercises(), query) : []), [query, hidden])
  return (
    <div className="stack-sm" role="status" style={{ padding: '12px 0' }}>
      <p>{query ? `No hay ningún ejercicio con «${query}»${hidden ? ' y esos filtros' : ''}.` : 'No hay ejercicios con esos filtros.'}</p>
      {hidden > 0 && <button className="btn soft" onClick={onClearFilters}>Quitar filtros ({hidden})</button>}
      {near.length > 0 && (
        <>
          <span className="small muted">Lo más parecido:</span>
          <div className="list">
            {near.map((e) => (
              <button key={e.id} className="list-item" onClick={() => onPick(e)}>
                <Thumb exerciseId={e.id} />
                <span className="grow"><span style={{ fontWeight: 650 }}>{e.name}</span><span className="tiny muted" style={{ display: 'block' }}>{exerciseLine(e)}</span></span>
              </button>
            ))}
          </div>
        </>
      )}
      {query && <button className="btn soft" onClick={() => onCreate(query)}><Plus size={18} aria-hidden /> Crear «{query}»</button>}
    </div>
  )
}

/**
 * Elegir ejercicio. Al sustituir se enseñan primero las mejores alternativas; al añadir se pueden marcar varios y
 * añadirlos de una vez (antes la hoja se cerraba tras cada uno).
 */
export function ExercisePicker({ open, ...props }: { open: boolean } & PickerProps) {
  return (
    <Sheet open={open} onClose={props.onClose} title={props.title ?? (props.replacing ? `Cambiar ${getExercise(props.replacing)?.name ?? 'ejercicio'}` : 'Añadir ejercicios')}>
      {/* La hoja se monta al abrir: cada vez empieza sin búsqueda ni marcas anteriores. */}
      {open && <PickerBody {...props} />}
    </Sheet>
  )
}

interface PickerProps {
  onClose: () => void
  onPick: (list: Exercise[]) => void
  replacing?: string
  equipment?: EquipmentId[]
  level: Level
  title?: string
  /** Los que no quiere: no se proponen como alternativa. */
  excluded?: string[]
  /** Además de sus favoritos, los marcados en las máquinas de este lugar. */
  favorites?: string[]
  /** Elegir uno solo: se elige al tocarlo, sin botón de añadir. */
  single?: boolean
}

const BEST = 4
const NO_SESSIONS: Session[] = []

function PickerBody({ onPick, replacing, equipment, level, excluded, favorites, single }: PickerProps) {
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState<MuscleId | null>(null)
  const [onlyMine, setOnlyMine] = useState(!!equipment)
  const [all, setAll] = useState(false)
  const [chosen, setChosen] = useState<string[]>([])
  const [creating, setCreating] = useState<string | null>(null)
  const [fav] = useFavoriteExercises()
  const mine = useForYou(useAllSessions() ?? NO_SESSIONS)
  const recent = useRecentExercises()
  const query = q.trim()
  const multi = !replacing && !single
  const alts = useMemo(() => (replacing ? forYou(alternativesFor(replacing, onlyMine ? equipment ?? null : null, level, excluded), { ...mine, favorites: [...(mine.favorites ?? []), ...(favorites ?? [])] }) : []), [replacing, onlyMine, equipment, level, excluded, favorites, mine])
  const suggesting = !!replacing && !query && !all
  const { list, hidden } = useMemo(() => {
    const everything = allExercises().filter((e) => e.id !== replacing)
    const found = searchExercises(everything, query)
    const shown = found.filter((e) => (!onlyMine || !equipment || hasEquipment(equipment, e)) && (!muscle || e.primary.includes(muscle)))
    // Sin búsqueda: favoritos y recientes primero.
    const rank = (id: string) => (fav.includes(id) ? 0 : recent.includes(id) ? 1 : 2)
    if (!query) shown.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name, 'es'))
    return { list: shown, hidden: shown.length ? 0 : found.length }
  }, [query, muscle, onlyMine, equipment, replacing, fav, recent])
  const pick = (e: Exercise) => {
    if (!multi) return onPick([e])
    setChosen((c) => (c.includes(e.id) ? c.filter((x) => x !== e.id) : [...c, e.id]))
  }
  const accept = (extra?: Exercise) => onPick([...chosen.map((id) => getExercise(id)).filter((e): e is Exercise => !!e), ...(extra ? [extra] : [])])
  if (creating !== null) {
    return (
      <div className="stack">
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setCreating(null)}>Volver a la búsqueda</button>
        <NewExerciseForm initialName={creating} onCreated={(e) => accept(e)} />
      </div>
    )
  }
  const row = (ex: Exercise, why: string) => {
    const on = chosen.includes(ex.id)
    return (
      <button key={ex.id} className="list-item" aria-pressed={multi ? on : undefined} onClick={() => pick(ex)}>
        <Thumb exerciseId={ex.id} />
        <span className="grow stack-sm" style={{ gap: 2 }}>
          <span style={{ fontWeight: 650 }}>{fav.includes(ex.id) ? '★ ' : ''}{ex.name}</span>
          <span className="tiny muted">{why}</span>
        </span>
        {multi && <span className={`pick-dot ${on ? 'on' : ''}`} aria-hidden>{on && <Check size={16} />}</span>}
      </button>
    )
  }
  return (
    <div className="stack">
      <SearchBox value={q} onChange={setQ} />
      {!suggesting && (
        <div className="chips-scroll" role="group" aria-label="Filtrar por músculo">
          {PICK_MUSCLES.map((m) => <Chip key={m} on={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{MUSCLE_LABEL[m]}</Chip>)}
        </div>
      )}
      {equipment && (
        <label className="row small">
          <input type="checkbox" className="check" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Solo con mi material
        </label>
      )}
      {suggesting ? (
        <div className="stack-sm">
          <div className="list">{alts.slice(0, BEST).map((a) => row(a.exercise, forYouLine({ ...a, favorite: false })))}</div>
          {!alts.length && <p className="small muted">No hay otro que trabaje lo mismo.</p>}
          <button className="btn soft" onClick={() => setAll(true)}>Ver todos los ejercicios</button>
        </div>
      ) : (
        <>
          <div className="list">{list.slice(0, 120).map((ex) => row(ex, exerciseLine(ex)))}</div>
          {!list.length && <NoResults query={query} hidden={hidden} onClearFilters={() => { setMuscle(null); setOnlyMine(false) }} onPick={pick} onCreate={setCreating} />}
          {list.length > 0 && query && <button className="btn ghost small" onClick={() => setCreating(query)}><Plus size={16} aria-hidden /> ¿No está? Crear «{query}»</button>}
        </>
      )}
      {multi && (
        <div className="sheet-foot">
          <button className="btn primary big block" disabled={!chosen.length} onClick={() => accept()}>{chosen.length > 1 ? `Añadir ${chosen.length} ejercicios` : 'Añadir ejercicio'}</button>
        </div>
      )}
    </div>
  )
}
