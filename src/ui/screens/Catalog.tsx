import { shorten } from '../../domain/engine/fitTime'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, CalendarDays, Clock, Info, Search, Star, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useKept } from '../kept'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { usePlanProfile } from '../personal'
import { createRoutine, saveProfile, setCurrentRoutine, setMeta } from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { pickSpacedDays, targetRegionsFor, type RoutineDraft } from '../../domain/engine/generator'
import {
  GOAL_LABEL, MIX_LABEL, PLACE_LABEL, RECIPES, RETIRED_TEMPLATES, SPLIT_LABEL, SPLIT_PREF_LABEL, basicsPractice, calendarText, equipmentText,
  minutesText, onMyDays, rankRecipes, recipeMatches, timeAlternatives, weekdaysFor, type RecipeChanges, type RecipeFit, type RecipeMix, type RecipePlace, type RecipeSplit,
} from '../../domain/engine/recipes'
import type { Goal, SplitPref } from '../../domain/types'
import { WEEKDAY_NAME, listText, timeRangeLabel, upperFirst } from '../../domain/util'
import { ExercisePicker } from '../components/ExerciseSearch'
import { Chip } from '../components/inputs'
import { useSave, useToast } from '../components/overlay'
import { RoutineDaysView, ScheduleEditor, VolumePanel } from '../components/RoutineParts'
import { back, go, href } from '../router'
import { useProgram } from '../useProgram'

function Header({ title, onBack = () => back('rutinas') }: { title: string; onBack?: () => void }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onBack} aria-label="Volver"><ArrowLeft /></button>
      <span className="title grow">{title}</span>
    </header>
  )
}

/** Plantillas evaluadas para el perfil actual (fuera de Aprendizaje no se impone otra familiarización). */
function useFits(changes?: { id: string; map: RecipeChanges }): RecipeFit[] | null {
  const profile = usePlanProfile(useApp().profile)
  const { view: program } = useProgram()
  const learningDone = !!program && program.phase !== 'learning' && (program.validDays > 0 || program.phase === 'progression')
  return useMemo(() => (profile ? rankRecipes(profile, { learningDone, changes }) : null), [profile, learningDone, changes])
}

/** Guardar la plantilla como rutina actual. La anterior no se borra: se puede volver a ella desde el aviso o en Rutinas. */
function useTemplate(): (draft: RoutineDraft, name: string) => Promise<boolean> {
  const { currentRoutineId } = useApp()
  const toast = useToast()
  const save = useSave()
  return async (draft, name) => {
    const before = currentRoutineId
    if (!(await save(() => createRoutine(draft, { makeCurrent: true, changeNote: `Plantilla «${name}»` })))) return false
    toast(`Tu rutina ahora es «${name}»`, before ? { label: 'Deshacer', run: () => void setCurrentRoutine(before) } : undefined)
    go('hoy')
    return true
  }
}

const daysText = (days: number[]) => upperFirst(listText([...days].sort((a, b) => a - b).map((d) => WEEKDAY_NAME[d])))
const TRAINING_NOW = 'Termina o descarta el entrenamiento que tienes abierto para cambiar de rutina.'

function useFavorites(): [string[], (id: string) => void] {
  const fav = useLiveQuery(async () => ((await db().meta.get('favoriteTemplates'))?.value as string[] | undefined) ?? [], [], [] as string[])
  const toggle = (id: string) => void setMeta('favoriteTemplates', fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id])
  return [fav, toggle]
}

function longestText(f: RecipeFit): string {
  const longest = f.build.minutes.reduce((a, b) => (b.base.minutes > a.base.minutes ? b : a))
  return minutesText(longest.base)
}

// ───────────────────────── Catálogo ─────────────────────────

const DAY_OPTS = [2, 3, 4, 5, 6]
const GOAL_OPTS: Goal[] = ['hypertrophy', 'mixed', 'strength', 'general']
const PLACE_OPTS: RecipePlace[] = ['gym', 'machines', 'home_db', 'home_mixed', 'home_none', 'park']
const SPLIT_OPTS: RecipeSplit[] = ['full', 'upper_lower', 'ppl', 'ant_post', 'strength', 'groups', 'paired']
const MIXES: RecipeMix[] = ['hybrid', 'endurance', 'calisthenics']
const TIME_OPTS = [45, 60, 75]

export function TemplatesScreen() {
  const { profile } = useApp()
  const fits = useFits()
  const [fav, toggleFav] = useFavorites()
  const [q, setQ] = useKept('pl.q', '')
  const [days, setDays] = useKept<number | null>('pl.dias', null)
  const [goal, setGoal] = useKept<Goal | null>('pl.objetivo', null)
  const [place, setPlace] = useKept<RecipePlace | null>('pl.sitio', null)
  const [split, setSplit] = useKept<RecipeSplit | null>('pl.reparto', null)
  const [mix, setMix] = useKept<RecipeMix | null>('pl.mezcla', null)
  const [maxMin, setMaxMin] = useKept<number | null>('pl.min', null)
  const [onlyFav, setOnlyFav] = useKept('pl.fav', false)
  const [showAll, setShowAll] = useKept('pl.todas', false)
  const [compare, setCompare] = useKept<string[]>('pl.comparar', [])
  const [filtersOpen, setFiltersOpen] = useKept('pl.filtros', false)
  if (!profile || !fits) return null
  const filtering = !!q.trim() || days !== null || goal !== null || place !== null || split !== null || mix !== null || maxMin !== null || onlyFav
  const pass = (f: RecipeFit) =>
    recipeMatches(f.recipe, q) &&
    (days === null || f.recipe.sessions.length === days) &&
    (goal === null || f.recipe.goals.includes(goal)) &&
    (place === null || f.recipe.place === place) &&
    (split === null || f.recipe.splits.includes(split)) &&
    (mix === null || !!f.recipe.mix?.includes(mix)) &&
    (maxMin === null || f.build.maxMinutes <= maxMin) &&
    (!onlyFav || fav.includes(f.recipe.id))
  const matching = fits.filter(pass)
  const fitting = matching.filter((f) => f.fits)
  const byCode = [...matching].sort((a, b) => a.recipe.code.localeCompare(b.recipe.code))
  const toggleCompare = (id: string) => setCompare(compare.includes(id) ? compare.filter((x) => x !== id) : compare.length >= 3 ? compare : [...compare, id])
  const nActive = [days, goal, place, split, mix, maxMin].filter((x) => x !== null).length + (onlyFav ? 1 : 0)
  return (
    <>
      <Header title="Plantillas" />
      <main className="page">
        <label className="row" style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12 }} aria-hidden />
          <input className="input" style={{ paddingLeft: 38 }} type="search" placeholder="Torso pierna, por grupos, máquinas…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar plantilla" />
        </label>
        <div className="row wrap">
          <button className="chip" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>Filtros{nActive ? ` (${nActive})` : ''}</button>
          <Chip on={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Star aria-hidden /> Favoritas</Chip>
        </div>
        <div className="row">
          <label className="row small grow" style={{ minWidth: 0, flexWrap: 'wrap' }}>
            <span className="small" style={{ flex: 'none' }}>Reparto</span>
            <select className="input" style={{ minHeight: 44, minWidth: 0, flex: '1 1 160px', maxWidth: '100%' }} aria-label="Reparto preferido" value={profile.splitPref ?? 'none'} onChange={(e) => void saveProfile({ ...profile, splitPref: e.target.value as SplitPref, updatedAt: Date.now() }, 'Reparto preferido actualizado')}>
              {(Object.keys(SPLIT_PREF_LABEL) as SplitPref[]).map((k) => <option key={k} value={k}>{SPLIT_PREF_LABEL[k]}</option>)}
            </select>
          </label>
        </div>
        {filtersOpen && (
          <section className="card flat stack-sm" aria-label="Filtros">
            <FilterRow label="Días">{DAY_OPTS.map((d) => <Chip key={d} on={days === d} onClick={() => setDays(days === d ? null : d)}>{d}</Chip>)}</FilterRow>
            <FilterRow label="Objetivo">{GOAL_OPTS.map((g) => <Chip key={g} on={goal === g} onClick={() => setGoal(goal === g ? null : g)}>{GOAL_LABEL[g]}</Chip>)}</FilterRow>
            <FilterRow label="Con cardio o calistenia">{MIXES.map((x) => <Chip key={x} on={mix === x} onClick={() => setMix(mix === x ? null : x)}>{MIX_LABEL[x]}</Chip>)}</FilterRow>
            <FilterRow label="Lugar y material">{PLACE_OPTS.map((p) => <Chip key={p} on={place === p} onClick={() => setPlace(place === p ? null : p)}>{PLACE_LABEL[p]}</Chip>)}</FilterRow>
            <FilterRow label="Reparto">{SPLIT_OPTS.map((x) => <Chip key={x} on={split === x} onClick={() => setSplit(split === x ? null : x)}>{SPLIT_LABEL[x]}</Chip>)}</FilterRow>
            <FilterRow label="Duración máxima">{TIME_OPTS.map((m) => <Chip key={m} on={maxMin === m} onClick={() => setMaxMin(maxMin === m ? null : m)}>≤ {m} min</Chip>)}</FilterRow>
            {nActive > 0 && <button className="btn ghost small" onClick={() => { setDays(null); setGoal(null); setPlace(null); setSplit(null); setMix(null); setMaxMin(null); setOnlyFav(false) }}>Quitar filtros</button>}
          </section>
        )}
        {compare.length > 0 && (
          <div className="note info" style={{ alignItems: 'center' }}>
            <span className="grow small">{compare.length} de 3 para comparar</span>
            <button className="btn primary small" disabled={compare.length < 2} onClick={() => go(`rutinas/plantillas/comparar?ids=${compare.join(',')}`)}>Comparar</button>
            <button className="btn ghost small" onClick={() => setCompare([])}>Vaciar</button>
          </div>
        )}
        {filtering ? (
          <>
            <h2 className="section-title">{matching.length} {matching.length === 1 ? 'resultado' : 'resultados'}{fitting.length !== matching.length ? ` · ${fitting.length} ${fitting.length === 1 ? 'encaja' : 'encajan'} contigo` : ''}</h2>
            {matching.length === 0 && <p className="small muted">Nada coincide. Prueba otra palabra o quita filtros.</p>}
            {matching.map((f) => <RecipeCard key={f.recipe.id} f={f} fav={fav.includes(f.recipe.id)} onFav={() => toggleFav(f.recipe.id)} comparing={compare.includes(f.recipe.id)} onCompare={() => toggleCompare(f.recipe.id)} />)}
          </>
        ) : (
          <>
            <h2 className="section-title">Encajan contigo ({fitting.length})</h2>
            {fitting.length === 0 && <p className="small muted">Ninguna encaja del todo. En el catálogo completo, cada una dice qué le falta.</p>}
            {fitting.map((f) => <RecipeCard key={f.recipe.id} f={f} fav={fav.includes(f.recipe.id)} onFav={() => toggleFav(f.recipe.id)} comparing={compare.includes(f.recipe.id)} onCompare={() => toggleCompare(f.recipe.id)} />)}
            <button className="btn soft block" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Ocultar el catálogo completo' : `Ver todas (${RECIPES.length})`}</button>
            {showAll && (
              <>
                <h2 className="section-title">Catálogo completo</h2>
                {byCode.map((f) => <RecipeCard key={f.recipe.id} f={f} fav={fav.includes(f.recipe.id)} onFav={() => toggleFav(f.recipe.id)} comparing={compare.includes(f.recipe.id)} onCompare={() => toggleCompare(f.recipe.id)} />)}
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="stack-sm" role="group" aria-label={label}>
      <span className="tiny muted">{label}</span>
      <div className="row wrap" style={{ gap: 6 }}>{children}</div>
    </div>
  )
}

function RecipeCard({ f, fav, onFav, comparing, onCompare }: { f: RecipeFit; fav: boolean; onFav: () => void; comparing: boolean; onCompare: () => void }) {
  const r = f.recipe
  // Primero lo que impide usarla; si encaja, solo lo que conviene saber.
  const notes = [...f.conflicts].sort((a, b) => Number(b.hard) - Number(a.hard))
  return (
    <section className="card stack-sm" aria-label={r.name}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <h3 className="grow">{r.name}</h3>
        <button className="icon-btn" aria-pressed={fav} aria-label={fav ? `Quitar ${r.name} de favoritas` : `Añadir ${r.name} a favoritas`} onClick={onFav}><Star fill={fav ? 'currentColor' : 'none'} /></button>
      </div>
      <span className="small"><CalendarDays size={14} aria-hidden /> {calendarText(r)} · <Clock size={14} aria-hidden /> {longestText(f)} · {PLACE_LABEL[r.place]}</span>
      <span className="small muted">{r.summary}</span>
      {notes.length > 0 && <span className="tiny muted"><TriangleAlert size={13} aria-hidden /> {f.fits ? '' : 'No encaja: '}{notes.map((c) => c.text).join(' ')}</span>}
      <div className="row">
        <a className="btn soft small grow" href={href(`rutinas/plantillas/${r.id}`)}>Ver</a>
        <button className="chip" aria-pressed={comparing} onClick={onCompare}>Comparar</button>
      </div>
    </section>
  )
}

// ───────────────────────── Comparador (hasta 3) ─────────────────────────

const CMP_REGIONS = ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'delt_side', 'biceps', 'triceps'] as const

export function TemplateCompareScreen({ ids }: { ids: string[] }) {
  const fits = useFits()
  if (!fits) return null
  const list = ids.map((id) => fits.find((f) => f.recipe.id === id)).filter((x): x is RecipeFit => !!x).slice(0, 3)
  const cell = { padding: '6px 4px', textAlign: 'right' as const }
  if (!list.length) return <><Header title="Comparar plantillas" onBack={() => back('rutinas/plantillas')} /><main className="page"><div className="empty"><p>Elige dos o tres plantillas para compararlas.</p><a className="btn soft" href={href('rutinas/plantillas')}>Ver plantillas</a></div></main></>
  return (
    <>
      <Header title="Comparar plantillas" onBack={() => back('rutinas/plantillas')} />
      <main className="page">
        <section className="card stack-sm" aria-label="Plantillas comparadas">
          {list.map((f, i) => (
            <div key={f.recipe.id} className="stack-sm" style={{ gap: 2 }}>
              <strong>{i + 1}. {f.recipe.name}</strong>
              <span className="tiny muted">{calendarText(f.recipe)} · {longestText(f)} por sesión</span>
              {!f.fits && <span className="tiny muted">No encaja: {f.conflicts.filter((c) => c.hard).map((c) => c.text).join(' ')}</span>}
            </div>
          ))}
        </section>
        <section className="card stack-sm">
          <h3>Series y días por músculo</h3>
          <table className="freq-table small" style={{ width: '100%', tableLayout: 'fixed' }}>
            <thead><tr><th scope="col" style={{ textAlign: 'left' }}>Grupo</th>{list.map((f, i) => <th key={f.recipe.id} scope="col" style={cell}>{i + 1}</th>)}</tr></thead>
            <tbody>
              {CMP_REGIONS.map((r) => (
                <tr key={r}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>{REGION_LABEL[r]}</th>
                  {list.map((f) => {
                    const v = f.build.volume.find((x) => x.region === r)
                    return <td key={f.recipe.id} className="num" style={cell}>{fmt(v?.direct ?? 0)}{v?.secondary ? ` +${fmt(v.secondary * 0.5)}` : ''}<br /><span className="tiny muted">{v?.directDays ?? 0} {v?.directDays === 1 ? 'día' : 'días'}</span></td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card stack-sm">
          <h3>Días con cada básico</h3>
          {list.map((f, i) => {
            const b = basicsPractice(f.recipe)
            return <span key={f.recipe.id} className="small">{i + 1}. {b.length ? b.map((x) => `${x.name.replace(' con barra', '')} ${x.days}`).join(' · ') : 'Sin sentadilla, banca ni peso muerto con barra'}</span>
          })}
        </section>
        {list.map((f, i) => (
          <details key={f.recipe.id} className="more card flat">
            <summary>{i + 1}. Ejercicios de {f.recipe.name}</summary>
            <div className="stack-sm" style={{ paddingTop: 8 }}>
              {f.recipe.sessions.map((s, si) => (
                <div key={si} className="stack-sm" style={{ gap: 2 }}>
                  <strong className="small">{WEEKDAY_NAME[s.weekday]} · {s.name} <span className="tiny muted">({minutesText(f.build.minutes[si].base)})</span></strong>
                  <span className="tiny">{s.items.map((it) => `${getExercise(it[0])?.name ?? it[0]} ${it[5] ? timeRangeLabel(it[2], it[3]) : `${it[1]}×${it[2]}–${it[3]}${it[4] === 's' ? ' s' : ''}`}`).join(' · ')}</span>
                </div>
              ))}
            </div>
          </details>
        ))}
        <div className="stack-sm">
          {list.map((f, i) => <a key={f.recipe.id} className="btn soft block" href={href(`rutinas/plantillas/${f.recipe.id}`)}>Ver la {i + 1}</a>)}
        </div>
      </main>
    </>
  )
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10).replace('.', ',')
}

// ───────────────────────── Vista previa ─────────────────────────

/** Cambios hechos en cada vista previa mientras se mira (al abrir la ficha de un ejercicio no se pierden). No se guardan. */
const drafts = new Map<string, RecipeChanges>()

export function TemplatePreviewScreen({ templateId }: { templateId: string }) {
  const { profile: saved, activeSession } = useApp()
  const profile = usePlanProfile(saved)
  const [changes, setChanges] = useState<RecipeChanges>(() => drafts.get(templateId) ?? {})
  const edited = useMemo(() => ({ id: templateId, map: changes }), [templateId, changes])
  const fits = useFits(edited)
  const [schedule, setSchedule] = useState<{ weekday: number; dayId: string }[] | null>(null)
  const [slot, setSlot] = useState<string | null>(null)
  const [brief, setBrief] = useState(false)
  const apply = useTemplate()
  const toast = useToast()
  const retired = RETIRED_TEMPLATES[templateId]
  const leave = () => { drafts.delete(templateId); back('rutinas/plantillas') }
  const change = (map: RecipeChanges) => { drafts.set(templateId, map); setChanges(map) }
  if (retired) {
    return (
      <>
        <Header title="Plantilla" onBack={leave} />
        <main className="page">
          <h1>{retired.name}</h1>
          <p className="small muted">Ya no está en el catálogo. Las rutinas y sesiones que la usaron siguen igual.</p>
          <a className="btn soft block" href={href('rutinas/plantillas')}>Ver las {RECIPES.length} plantillas</a>
        </main>
      </>
    )
  }
  const f = fits?.find((x) => x.recipe.id === templateId)
  if (!profile || !fits) return null
  if (!f) return <><Header title="Plantilla" onBack={leave} /><main className="page"><p>No encontrada.</p></main></>
  const r = f.recipe
  const b = f.build
  const cut = shorten(b.draft.days, profile.minutesPerSession)
  const short = brief && cut.list.length > 0
  const shownDays = short ? cut.days : b.draft.days
  const sched = schedule ?? onMyDays(b, profile.days).schedule
  const version = { days: shownDays, schedule: sched, engineVersion: b.draft.engineVersion, plan: b.draft.plan, familiarization: b.draft.familiarization }
  const missing = b.missing.length > 0 ? f.conflicts.find((c) => c.kind === 'material')?.text ?? 'Falta material.' : null
  const blockedReason = b.blocked ?? missing ?? (activeSession ? TRAINING_NOW : null)
  // Si no se puede usar por edad o salud, lo demás sobra.
  const notes = b.blocked ? [] : f.conflicts.filter((c) => c.text !== blockedReason)
  const timeConflict = !b.blocked && f.conflicts.some((c) => c.kind === 'time')
  const spaced = pickSpacedDays([0, 1, 2, 3, 4, 5, 6], r.sessions.length)
  const isSpaced = sched.length === spaced.length && sched.every((s, i) => s.weekday === spaced[i])
  const consecutive = sched.some((s) => sched.some((t) => t.weekday === (s.weekday + 1) % 7))
  const standard = r.standardOf ? RECIPES.find((x) => x.code === r.standardOf) : undefined
  const changed = Object.keys(changes).length
  const row = slot ? b.draft.days.flatMap((d) => d.exercises).find((e) => e.uid === slot) : undefined
  return (
    <>
      <Header title="Plantilla" onBack={leave} />
      <main className="page with-bar">
        <section className="stack-sm">
          <h1>{r.name}</h1>
          <p>{r.summary}</p>
          <span className="small"><CalendarDays size={14} aria-hidden /> {daysText(sched.map((s) => s.weekday))} · <Clock size={14} aria-hidden /> {longestText(f)}</span>
          <span className="small muted">{equipmentText(r)}</span>
        </section>
        {notes.length > 0 && (
          <section className="card flat stack-sm" aria-label="Qué no encaja">
            {notes.map((c) => <span key={c.text} className="small"><TriangleAlert size={15} aria-hidden className="faint" /> {c.text}</span>)}
          </section>
        )}
        {timeConflict && (
          <section className="card stack-sm" aria-label="Si no cabe en tu tiempo">
            <h3>Si no cabe en {profile.minutesPerSession} min</h3>
            {cut.list.length > 0 && (
              <div className="stack-sm">
                <button className="choice" aria-pressed={short} onClick={() => setBrief(!short)}><strong>{short ? 'Versión corta puesta. Volver a la entera' : `Versión corta, para ${profile.minutesPerSession} min`}</strong><span className="small">{cut.fits ? 'Los dos ejercicios principales de cada día se quedan enteros.' : 'Se acerca, pero algún día aún pasa: los ejercicios principales no se recortan.'}</span></button>
                <details className="more" open={short || undefined}><summary>Qué se quita</summary>
                  <div className="stack-sm small">{cut.list.map((d) => <div key={d.dayId}><strong>{d.name}</strong>: de {d.before} a {d.after} min<ul style={{ margin: 0, paddingLeft: 18 }}>{d.changes.map((c) => <li key={c}>{c}</li>)}</ul></div>)}</div>
                </details>
              </div>
            )}
            {timeAlternatives(f, fits, profile).map((a) => (
              <a key={a.label} className="choice" href={href(a.recipeId ? `rutinas/plantillas/${a.recipeId}` : 'perfil')}><strong>{a.label}</strong><span className="small">{a.detail}</span></a>
            ))}
          </section>
        )}
        {changed > 0 && (
          <div className="row between">
            <span className="small">{changed === 1 ? 'Has cambiado 1 ejercicio' : `Has cambiado ${changed} ejercicios`}</span>
            <button className="btn ghost small" onClick={() => change({})}>Volver a los originales</button>
          </div>
        )}
        <RoutineDaysView version={version} onOpenExercise={(id) => go(`ejercicios/${id}`)} onChange={b.blocked ? undefined : setSlot} />
        <VolumePanel version={version} targets={targetRegionsFor(profile)} wanted={profile.frequency === 'auto' ? null : profile.frequency} />
        <details className="more card flat">
          <summary><CalendarDays size={18} aria-hidden /> Cambiar los días</summary>
          <div className="stack-sm" style={{ paddingTop: 8 }}>
            {consecutive && !isSpaced && <button className="btn soft block" onClick={() => setSchedule(b.draft.days.map((d, i) => ({ weekday: spaced[i], dayId: d.id })))}>Días separados: {listText(spaced.map((d) => WEEKDAY_NAME[d]))}</button>}
            <ScheduleEditor days={b.draft.days} schedule={sched} onChange={setSchedule} />
          </div>
        </details>
        <details className="more card flat">
          <summary><Info size={18} aria-hidden /> Más información</summary>
          <ul className="small stack-sm" style={{ paddingLeft: 18 }}>
            <li>Para quién: {r.forWhom}.</li>
            {[...b.draft.warnings.filter((w) => !f.conflicts.some((c) => c.text === w)), ...b.draft.rationale.slice(1)].map((x) => <li key={x}>{x}</li>)}
            {standard && <li>Tiene menos trabajo que <a href={href(`rutinas/plantillas/${standard.id}`)}>{standard.name}</a>.</li>}
          </ul>
        </details>
        {b.blocked && f.conflicts.some((c) => c.kind === 'blocked') && <a className="btn soft block" href={href('rutinas/generar')}>Ver la propuesta para mí</a>}
      </main>
      <div className="use-bar">
        {blockedReason && <p className="small" role="status">{blockedReason}</p>}
        <button className="btn primary big block" disabled={!!blockedReason} onClick={async () => { if (await apply({ ...b.draft, days: shownDays, schedule: sched, ...(short ? { rationale: [...b.draft.rationale, `Versión corta para ${profile.minutesPerSession} minutos: ${cut.list.flatMap((d) => d.changes.map((c) => `${d.name}, ${c.charAt(0).toLowerCase() + c.slice(1)}`)).join('; ')}.`] } : {}) }, r.name)) drafts.delete(templateId) }}>Usar esta plantilla</button>
      </div>
      <ExercisePicker
        open={!!row}
        replacing={row?.exerciseId}
        equipment={profile.equipment}
        level={profile.level}
        onClose={() => setSlot(null)}
        onPick={([ex]) => {
          const key = slot ? b.positions[slot] : undefined
          setSlot(null)
          if (!ex || !key) return
          if (profile.excludedExercises.includes(ex.id)) return toast('Lo tienes excluido o apartado. Se cambia en su ficha')
          const [di, ii] = key.split('-').map(Number)
          const { [key]: _old, ...rest } = changes
          void _old
          change(ex.id === r.sessions[di].items[ii][0] ? rest : { ...rest, [key]: ex.id })
        }}
      />
    </>
  )
}

// ───────────────────────── La que mejor encaja (en «Proponerme una») ─────────────────────────

/** Una sola plantilla, la primera que encaja y cabe, con todo lo necesario para decidir. Si ninguna encaja, se dice por qué. */
export function RecommendedTemplates() {
  const { profile: saved, activeSession } = useApp()
  const profile = usePlanProfile(saved)
  const fits = useFits()
  const apply = useTemplate()
  if (!fits || !profile) return null
  const ok = fits.filter((f) => f.fits)
  const top = ok.find((f) => f.build.maxMinutes <= profile.minutesPerSession * 1.05) ?? ok[0]
  const near = top ?? [...fits].sort((a, b) => a.conflicts.filter((c) => c.hard).length - b.conflicts.filter((c) => c.hard).length)[0]
  const days = weekdaysFor(near.recipe, profile.days)
  return (
    <section className="card stack-sm" aria-label="Plantilla que encaja contigo">
      <span className="small muted">{top ? 'La que mejor encaja contigo' : 'Ninguna encaja del todo. La más cercana:'}</span>
      <h2>{near.recipe.name}</h2>
      <span className="small"><CalendarDays size={14} aria-hidden /> {daysText(days)} · <Clock size={14} aria-hidden /> {longestText(near)}</span>
      <span className="small muted">{equipmentText(near.recipe)}</span>
      {near.conflicts.map((c) => <span key={c.text} className="small"><TriangleAlert size={15} aria-hidden className="faint" /> {c.text}</span>)}
      <div className="row">
        {top && <button className="btn primary grow" disabled={!!activeSession} onClick={() => void apply(onMyDays(near.build, profile.days), near.recipe.name)}>Usar</button>}
        <a className="btn soft grow" href={href(`rutinas/plantillas/${near.recipe.id}`)}>Ver</a>
      </div>
      {activeSession && top && <span className="tiny muted">{TRAINING_NOW}</span>}
      <a className="btn ghost block" href={href('rutinas/plantillas')}><Search size={18} aria-hidden /> Ver las {RECIPES.length} plantillas</a>
    </section>
  )
}
