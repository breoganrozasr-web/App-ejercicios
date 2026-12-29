import { ArrowLeft, Star } from 'lucide-react'
import { useMemo } from 'react'
import { useApp } from '../../App'
import { ROLE_LABEL } from '../../domain/catalog/anatomy'
import { FINE, FINE_IDS, type Fine } from '../../domain/catalog/anatomyFine'
import { exercisesForMuscle, type MuscleHit } from '../../domain/muscleSearch'
import type { Session } from '../../domain/types'
import { BodyMap, RoleSwatch } from '../components/BodyMap'
import { Chip } from '../components/inputs'
import { Thumb } from '../components/RoutineParts'
import { useFavoriteExercises } from '../favorites'
import { useHere } from '../here'
import { useKept } from '../kept'
import { back, href } from '../router'
import { useAllSessions } from '../sessionsStore'

const NONE: Session[] = []

/** Buscar ejercicios tocando una zona del cuerpo (1.18). */
export function BodySearchScreen() {
  const { profile } = useApp()
  const here = useHere()
  const sessions = useAllSessions() ?? NONE
  const [fav, toggleFav] = useFavoriteExercises()
  const [muscle, setMuscle] = useKept<Fine | null>('cuerpo.zona', null)
  const [mine, setMine] = useKept('cuerpo.mio', true)
  const [onlyMain, setOnlyMain] = useKept('cuerpo.principal', false)
  const [onlyFav, setOnlyFav] = useKept('cuerpo.fav', false)
  const hits = useMemo(() => (muscle ? exercisesForMuscle(muscle, { equipment: here?.equipment ?? null, favorites: fav, sessions, excluded: profile?.excludedExercises ?? [] }) : []), [muscle, here, fav, sessions, profile])
  const list = hits.filter((h) => (!mine || h.available) && (!onlyMain || h.role === 'primary') && (!onlyFav || h.favorite))
  const row = (h: MuscleHit) => (
    <div className="ex-row" key={h.exercise.id}>
      <a className="list-item" href={href(`ejercicios/${h.exercise.id}`)}>
        <Thumb exerciseId={h.exercise.id} />
        <span className="grow stack-sm" style={{ gap: 2 }}>
          <strong>{h.exercise.name}</strong>
          <span className="small muted">{h.line}</span>
        </span>
      </a>
      <button className="icon-btn" aria-pressed={h.favorite} aria-label={h.favorite ? `Quitar ${h.exercise.name} de favoritos` : `Añadir ${h.exercise.name} a favoritos`} onClick={() => toggleFav(h.exercise.id)}><Star fill={h.favorite ? 'currentColor' : 'none'} className={h.favorite ? 'accent-ic' : 'faint'} /></button>
    </div>
  )
  const group = (role: 'primary' | 'secondary', title: string) => {
    const l = list.filter((h) => h.role === role)
    return l.length > 0 && (
      <section aria-label={title}>
        <div className="sec"><h2 className="row" style={{ gap: 8 }}><RoleSwatch role={role} /> {title}</h2><span className="small muted">{l.length}</span></div>
        <div className="list">{l.map(row)}</div>
      </section>
    )
  }
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('ejercicios')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Buscar por zona</span>
      </header>
      <main className="page">
        <section className="card stack-sm" aria-label="Mapa del cuerpo">
          <p className="small muted" style={{ textAlign: 'center' }}>{muscle ? FINE[muscle].name : 'Toca un músculo'}</p>
          <BodyMap mode={{ kind: 'fine', roles: muscle ? { [muscle]: 'primary' } : {} }} title="Mapa para elegir músculo" zoom picked={muscle} onPick={setMuscle} />
          <label className="field"><span className="small muted">O elígelo en la lista</span>
            <select className="input" aria-label="Músculo" value={muscle ?? ''} onChange={(e) => setMuscle((e.target.value || null) as Fine | null)}>
              <option value="">Ninguno</option>
              {FINE_IDS.map((f) => <option key={f} value={f}>{FINE[f].name}</option>)}
            </select>
          </label>
          {muscle && <p className="small">{FINE[muscle].does}{FINE[muscle].deep ? ` ${FINE[muscle].deep}` : ''}</p>}
        </section>
        {muscle && (
          <>
            <div className="filter-row" role="group" aria-label="Filtros">
              <Chip on={mine} onClick={() => setMine(!mine)}>Con mi material</Chip>
              <Chip on={onlyMain} onClick={() => setOnlyMain(!onlyMain)}>{ROLE_LABEL.primary}</Chip>
              <Chip on={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Star size={17} aria-hidden /> Favoritos</Chip>
            </div>
            {!list.length && <p className="small muted" role="status">{hits.length ? 'Ninguno con esos filtros.' : 'En la app no hay ejercicios que lo trabajen de forma destacada.'}</p>}
            {group('primary', 'Principal')}
            {group('secondary', 'Ayuda')}
            {list.length > 0 && <p className="tiny muted">Orden: tu material, el papel del músculo, tus favoritos y lo que ya has hecho. No es una lista de mejores a peores.</p>}
          </>
        )}
      </main>
    </>
  )
}
