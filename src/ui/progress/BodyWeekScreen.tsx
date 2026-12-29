import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { getRoutineBundle } from '../../data/repo'
import type { AnatRegion } from '../../domain/catalog/anatomy'
import { REGION_ANAT, bodyWeek, mapOfWeek, type BodyWeekRow, type WeekState } from '../../domain/bodyWeek'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { priorityRegionsOf } from '../../domain/engine/generator'
import type { Region, RoutineVersion, Session } from '../../domain/types'
import { addDays, countText, daysBetween, formatDateShort, formatNumber, toLocalDate, weekStart } from '../../domain/util'
import { BodyMap, RoleSwatch } from '../components/BodyMap'
import { daysAgoText } from '../screens/Body'
import { back, href } from '../router'
import { useAllSessions } from '../sessionsStore'

const NONE: Session[] = []
const STATE: Record<WeekState, string> = { done: 'Hecho', plan: 'Previsto', prio: 'Prioridad', none: 'Sin nada' }
const rank: Record<WeekState, number> = { done: 0, plan: 1, prio: 2, none: 3 }

/** La semana en tu cuerpo: lo hecho, lo previsto y lo prioritario. Tocar un músculo enseña su semana y lleva a su historial. */
export function BodyWeekScreen() {
  const { profile, currentRoutineId } = useApp()
  const sessions = useAllSessions() ?? NONE
  const today = toLocalDate()
  const [back4, setBack] = useState(0)
  const [sel, setSel] = useState<Region | null>(null)
  const monday = addDays(weekStart(today), -7 * back4)
  const versions = useLiveQuery(() => db().routineVersions.toArray(), [], [] as RoutineVersion[])
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId], null)
  const { rows, planKnown } = useMemo(() => bodyWeek({ sessions, versions, version: bundle?.version ?? null, monday, today, routineId: currentRoutineId, priorities: profile ? priorityRegionsOf(profile) : [] }), [sessions, versions, bundle, monday, today, currentRoutineId, profile])
  const order = [...rows].sort((a, b) => rank[a.state] - rank[b.state] || Number(b.priority) - Number(a.priority) || b.direct - a.direct)
  const row = rows.find((r) => r.region === sel)
  const pick = (a: AnatRegion | null) => {
    if (!a) return setSel(null)
    const hit = order.find((r) => (REGION_ANAT[r.region] ?? []).includes(a))
    setSel(hit ? hit.region : null)
  }
  const nDone = rows.filter((r) => r.state === 'done').length, nPlan = rows.filter((r) => r.state === 'plan').length
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">La semana en tu cuerpo</h1>
      </header>
      <main className="page">
        <div className="row">
          <button className="icon-btn" aria-label="Semana anterior" onClick={() => { setBack(back4 + 1); setSel(null) }}><ChevronLeft /></button>
          <h2 className="grow center plain-h" aria-live="polite">{back4 === 0 ? 'Esta semana' : `Del ${formatDateShort(monday)} al ${formatDateShort(addDays(monday, 6))}`}</h2>
          <button className="icon-btn" aria-label="Semana siguiente" disabled={back4 === 0} onClick={() => { setBack(Math.max(0, back4 - 1)); setSel(null) }}><ChevronRight /></button>
        </div>
        <section className="card stack-sm" aria-label="Mapa de la semana">
          <BodyMap mode={{ kind: 'week', state: mapOfWeek(rows) }} title="Trabajo de la semana" selected={sel ? (REGION_ANAT[sel] ?? [])[0] ?? null : null} onSelect={pick} zoom />
          <div className="map-key small">
            <span><RoleSwatch role="primary" /> Hecho</span><span><RoleSwatch role="secondary" /> Previsto, sin hacer</span><span><RoleSwatch role="stabilizer" /> Prioridad, sin nada</span>
          </div>
          <p className="small muted">{nDone ? `${countText(nDone, 'grupo trabajado', 'grupos trabajados')}${nPlan ? ` y ${nPlan} por hacer` : ''}.` : nPlan ? 'Todavía nada esta semana.' : 'Sin trabajo registrado.'} El color son series apuntadas, no lo recuperado que estás.</p>
        </section>
        {row && <Detail r={row} today={today} monday={monday} current={back4 === 0} />}
        <section aria-label="Por músculo">
          <div className="sec"><h2>Por músculo</h2></div>
          <div className="list">
            {order.filter((r) => r.state !== 'none').map((r) => (
              <button key={r.region} className="list-item" aria-pressed={sel === r.region} onClick={() => { setSel(sel === r.region ? null : r.region); if (sel !== r.region) window.scrollTo({ top: 0 }) }}>
                <RoleSwatch role={r.state === 'done' ? 'primary' : r.state === 'plan' ? 'secondary' : 'stabilizer'} />
                <span className="grow stack-sm" style={{ gap: 2 }}><strong>{REGION_LABEL[r.region]}{r.priority && <> <Star size={14} className="accent-ic" aria-label="prioridad" fill="currentColor" /></>}</strong><span className="small muted">{line(r)}</span></span>
                <ChevronRight size={18} className="faint" aria-hidden />
              </button>
            ))}
          </div>
          {!order.some((r) => r.state !== 'none') && <p className="small muted">Nada apuntado ni previsto.</p>}
        </section>
        {!planKnown && back4 > 0 && <p className="small muted">De esa semana no consta qué tocaba: se enseña solo lo hecho.</p>}
      </main>
    </>
  )
}
const line = (r: BodyWeekRow): string => {
  const unit = r.region === 'core_iso' ? 'por tiempo' : ''
  const sets = r.planned !== null && r.planned > 0 ? `${formatNumber(r.direct)} de ${countText(r.planned, 'serie', 'series')}` : r.direct ? countText(r.direct, 'serie', 'series') : 'Nada esta semana'
  return [sets, unit, r.days ? countText(r.days, 'día', 'días') : '', r.help ? `ayuda en ${r.help}` : ''].filter(Boolean).join(' · ')
}

function Detail({ r, today, monday, current }: { r: BodyWeekRow; today: string; monday: string; current: boolean }) {
  const max = Math.max(1, ...r.trail.map((t) => t.sets))
  return (
    <section className="card stack-sm" aria-label={`${REGION_LABEL[r.region]}, esta semana`} aria-live="polite">
      <div className="row between wrap"><h2>{REGION_LABEL[r.region]}</h2><span className={`badge ${r.state === 'done' ? 'ok' : r.state === 'none' ? '' : 'accent'}`}>{STATE[r.state]}</span></div>
      <dl className="kv">
        <dt>Series directas</dt><dd>{formatNumber(r.direct)}{r.planned !== null ? ` de ${formatNumber(r.planned)} previstas` : ''}</dd>
        {r.region !== 'core_iso' && <><dt>Ayuda</dt><dd>{r.help ? `${countText(r.help, 'serie', 'series')} de otros ejercicios` : 'Ninguna'}</dd></>}
        <dt>Días</dt><dd>{r.days}{r.plannedDays !== null ? ` de ${r.plannedDays}` : ''}</dd>
        <dt>{current ? 'La última vez' : 'La última, hasta entonces'}</dt><dd>{r.last ? `${formatDateShort(r.last)}${current ? `, ${daysAgoText(daysBetween(r.last, today))}` : ''}` : 'Sin registros'}</dd>
        {r.priority && <><dt>Prioridad</dt><dd>Sí, la elegiste tú</dd></>}
      </dl>
      <div className="trail" role="img" aria-label={`Series directas, semana a semana: ${r.trail.map((t) => t.sets).join(', ')}`}>
        {r.trail.map((t) => <span key={t.monday} className={t.monday === monday ? 'now' : ''}><i style={{ height: `${Math.max(3, (t.sets / max) * 100)}%` }} /><b className="num">{formatNumber(t.sets)}</b><em>{formatDateShort(t.monday)}</em></span>)}
      </div>
      <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={href(`progreso/musculo/${r.region}`)}>Ver su historial</a>
    </section>
  )
}
