import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowLeftRight, ArrowRight, CalendarOff, Check, ChevronRight, HeartPulse, PersonStanding, Plus, RotateCcw, Trash2, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { backToVersion, getRoutineBundle, saveRoutineVersion } from '../../data/repo'
import { DAY_KIND_LABEL, addToWeek } from '../../domain/hybridWeek'
import type { ScheduleOverride, Session } from '../../domain/types'
import { WEEKDAY_NAME, addDays, formatDateShort, newId, toLocalDate, upperFirst, weekStart, weekdayMon0 } from '../../domain/util'
import { WEEK_EXTRAS_META, cannotOn, cleanExtras, extraDone, extrasOf, foreverWeek, moveItem, moved, originalWeek, planNotes, swapDates, weekItems, weekOverrides, type PlanWeek, type WeekExtra, type WeekItem } from '../../domain/weekPlan'
import { Segmented } from '../components/inputs'
import { Sheet, useSave, useToast } from '../components/overlay'
import { SportSheet, type SportPick } from '../components/QuickSport'
import { useMetaValue } from '../personal'
import { back, href } from '../router'
import { useAllSessions } from '../sessionsStore'

const NONE: Session[] = [], NO_OV: ScheduleOverride[] = [], NO_EX: WeekExtra[] = []
const day = (d: string) => WEEKDAY_NAME[weekdayMon0(d)]

/**
 * Organizar la semana (1.20): mover, cambiar, adelantar, aplazar, quitar o añadir. Es un borrador con vista previa: se guarda para esta
 * semana —sin tocar la rutina— o para todas. El historial no cambia nunca.
 */
export function WeekScreen() {
  const { currentRoutineId } = useApp()
  const today = toLocalDate()
  const [next, setNext] = useState(false)
  const monday = addDays(weekStart(today), next ? 7 : 0)
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const overrides = useLiveQuery(async () => (currentRoutineId ? await db().overrides.where('routineId').equals(currentRoutineId).toArray() : NO_OV), [currentRoutineId], undefined as ScheduleOverride[] | undefined)
  const allExtras = useMetaValue(WEEK_EXTRAS_META, cleanExtras, NO_EX)
  const sessions = useAllSessions() ?? NONE
  const saved = useMemo(() => (bundle && overrides ? weekItems(bundle.version, monday, overrides, sessions, bundle.routine.id) : null), [bundle, overrides, monday, sessions])
  const savedExtras = useMemo(() => extrasOf(allExtras, currentRoutineId, monday), [allExtras, currentRoutineId, monday])
  const [draft, setDraft] = useState<WeekItem[] | null>(null)
  const [extras, setExtras] = useState<WeekExtra[] | null>(null)
  const [scope, setScope] = useState<'once' | 'always'>('once')
  const [open, setOpen] = useState<string | null>(null)
  const [addOn, setAddOn] = useState<string | null>(null)
  const [what, setWhat] = useState<'cardio' | 'mobility' | null>(null)
  const [cannot, setCannot] = useState<string | null>(null)
  const toast = useToast()
  const save = useSave()
  const header = (
    <header className="topbar">
      <button className="icon-btn" onClick={() => back('hoy')} aria-label="Volver"><ArrowLeft /></button>
      <h1 className="title grow">Organizar la semana</h1>
    </header>
  )
  if (bundle === undefined || (bundle && !saved)) return null
  if (!bundle || !saved || !bundle.version.schedule.length) return <>{header}<main className="page"><div className="empty"><p>{bundle ? 'Tu rutina no tiene días de la semana puestos.' : 'Necesitas una rutina para organizar la semana.'}</p><a className="btn soft" href={href(bundle ? `rutinas/${bundle.routine.id}/editar` : 'rutinas')}>{bundle ? 'Ponerlos' : 'Ver rutinas'}</a></div></main></>

  const v: PlanWeek = bundle.version, routineId = bundle.routine.id
  const items = draft ?? saved, ex = extras ?? savedExtras
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const reset = () => { setDraft(null); setExtras(null); setCannot(null); setScope('once') }
  // Tras cada cambio se baja a la vista previa: guardar sin haberla visto no tendría gracia.
  const put = (n: WeekItem[]) => { setDraft(n); setCannot(null); window.setTimeout(() => document.getElementById('week-preview')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60) }
  const changed = items.filter((i) => i.date !== saved.find((s) => s.key === i.key)?.date)
  const added = ex.filter((x) => !savedExtras.some((s) => s.id === x.id)), removed = savedExtras.filter((s) => !ex.some((x) => x.id === s.id))
  const dirty = changed.length + added.length + removed.length > 0
  const before = planNotes(v, saved, savedExtras), after = planNotes(v, items, ex)
  const custom = moved(saved).length > 0 || savedExtras.length > 0
  const it = items.find((i) => i.key === open)
  const options = cannot ? cannotOn(v, items, cannot, today, ex) : []
  const forever = foreverWeek(v, items)
  const always = scope === 'always'
  const blocked = always && !forever ? (items.some((i) => !i.date) ? 'Para todas las semanas no puede quedar una sesión sin día.' : 'Para todas las semanas, cada sesión necesita su propio día.') : null

  const store = async () => {
    if (always && forever) {
      let week: PlanWeek = { ...bundle.version, ...forever }
      for (const x of added) week = addToWeek(week as never, { title: x.title, items: x.items }, { weekday: weekdayMon0(x.date) }) as PlanWeek
      if (!(await save(async () => {
        await saveRoutineVersion(routineId, { days: week.days, schedule: week.schedule }, 'Semana reorganizada')
        // La semana que se estaba mirando queda como la rutina nueva: los cambios sueltos de esa semana ya no pintan nada.
        await db().overrides.bulkDelete((overrides ?? []).filter((o) => o.fromDate >= monday && o.fromDate <= addDays(monday, 6)).map((o) => o.id))
      }))) return
      const old = (overrides ?? []).filter((o) => o.fromDate >= monday && o.fromDate <= addDays(monday, 6))
      reset()
      toast('Tu rutina cambia desde ahora', { label: 'Deshacer', run: () => void backToVersion(routineId, bundle.version.id).then(() => db().overrides.bulkPut(old)) })
      return
    }
    const w = weekOverrides(items, routineId, overrides ?? [], () => newId('ov'))
    const keep = allExtras.filter((x) => !savedExtras.some((s) => s.id === x.id) && x.date >= addDays(today, -56))
    const [oldOv, oldEx] = [overrides ?? [], allExtras]
    if (!(await save(() => db().transaction('rw', db().overrides, db().meta, async () => {
      await db().overrides.bulkDelete(w.remove)
      await db().overrides.bulkPut(w.put)
      await db().meta.put({ key: WEEK_EXTRAS_META, value: [...keep, ...ex] })
    })))) return
    reset()
    toast(next ? 'Guardado solo para la semana que viene' : 'Guardado solo para esta semana', { label: 'Deshacer', run: () => void db().transaction('rw', db().overrides, db().meta, async () => { await db().overrides.where('routineId').equals(routineId).delete(); await db().overrides.bulkPut(oldOv); await db().meta.put({ key: WEEK_EXTRAS_META, value: oldEx }) }) })
  }
  const addExtra = (p: SportPick) => {
    if (!addOn || !what) return
    setExtras([...ex, { id: newId('ex'), routineId, date: addOn, kind: what, title: p.title, items: p.items }])
    setWhat(null)
    setAddOn(null)
  }
  const open7 = days.filter((d) => d >= today)
  return (
    <>
      {header}
      <main className="page">
        <Segmented label="Qué semana" value={next ? 'next' : 'this'} onChange={(x) => { setNext(x === 'next'); reset() }} options={[{ value: 'this', label: 'Esta semana' }, { value: 'next', label: 'La que viene' }]} />
        <section className="card stack-sm" aria-label="Días">
          <ul className="wk-days">
            {days.map((d) => {
              const here = items.filter((i) => i.date === d), mine = ex.filter((x) => x.date === d), past = d < today
              return (
                <li key={d} className={d === today ? 'today' : ''}>
                  <span className="wd"><strong>{upperFirst(day(d).slice(0, 3))}</strong><span className="small muted num">{Number(d.slice(8))}</span></span>
                  <span className="grow stack-sm" style={{ gap: 6 }}>
                    {here.map((i) => (
                      <button key={i.key} className="wk-item" disabled={i.done} onClick={() => setOpen(i.key)}>
                        <span className="grow stack-sm" style={{ gap: 0 }}><strong>{i.name}</strong><span className="tiny muted">{i.done ? 'Hecha' : past ? 'Sin hacer' : DAY_KIND_LABEL[i.kind]}{i.date !== i.original ? ` · era el ${day(i.original)}` : ''}</span></span>
                        {i.done ? <Check size={18} className="ok-ic" aria-hidden /> : <ChevronRight size={18} className="faint" aria-hidden />}
                      </button>
                    ))}
                    {mine.map((x) => (
                      <span key={x.id} className="wk-item extra">
                        <span className="grow stack-sm" style={{ gap: 0 }}><strong>{x.title}</strong><span className="tiny muted">{extraDone(x, sessions) ? 'Hecho' : 'Solo esta semana'}</span></span>
                        <button className="icon-btn" aria-label={`Quitar ${x.title} del ${day(d)}`} onClick={() => setExtras(ex.filter((e) => e.id !== x.id))}><Trash2 size={18} /></button>
                      </span>
                    ))}
                    {!here.length && !mine.length && <span className="small muted" style={{ justifySelf: 'start', alignSelf: 'flex-start' }}>Descanso</span>}
                  </span>
                  {!past && <button className="icon-btn" aria-label={`Añadir cardio o movilidad el ${day(d)}`} onClick={() => setAddOn(d)}><Plus /></button>}
                </li>
              )
            })}
          </ul>
          {items.some((i) => !i.date) && items.filter((i) => !i.date).map((i) => <div key={i.key} className="row between"><span className="small muted grow">Sin hacer esta semana: {i.name}</span><button className="btn ghost small" onClick={() => put(moveItem(items, i.key, i.original >= today ? i.original : open7[0] ?? i.original))}>Recuperar</button></div>)}
        </section>

        {dirty && (
          <section id="week-preview" className="card stack-sm" aria-label="Vista previa" style={{ scrollMarginBlock: '80px 120px' }}>
            <h3>Así quedaría</h3>
            <ul className="plain-list small">
              {changed.map((i) => { const was = saved.find((s) => s.key === i.key)?.date; return <li key={i.key}><span>{i.name}</span><span className="num row" style={{ gap: 6 }}>{was ? day(was) : 'sin día'} <ArrowRight size={14} aria-label="pasa a" /> <strong>{i.date ? day(i.date) : 'no se hace'}</strong></span></li> })}
              {added.map((x) => <li key={x.id}><span>{x.title}</span><strong>nuevo, {day(x.date)}</strong></li>)}
              {removed.map((x) => <li key={x.id}><span>{x.title}</span><strong>se quita</strong></li>)}
            </ul>
            <div role="status" className="stack-sm">
              {after.length ? after.slice(0, 3).map((t) => <span key={t} className="small row" style={{ alignItems: 'flex-start' }}><TriangleAlert size={16} className="warn-ic" aria-hidden /> <span>{t}{before.includes(t) ? ' Ya pasaba antes.' : ''}</span></span>) : <span className="small"><Check size={16} className="ok-ic" aria-hidden /> No se pisa nada.</span>}
            </div>
            <Segmented label="Para cuándo" value={scope} onChange={setScope} options={[{ value: 'once', label: next ? 'Solo la que viene' : 'Solo esta semana' }, { value: 'always', label: 'Todas las semanas' }]} />
            <p className="small muted">{always ? 'Cambia tu rutina: se guarda como versión nueva. Lo ya hecho no cambia.' : 'Tu rutina no cambia. La semana siguiente vuelve a ser la de siempre.'}</p>
            {blocked && <p className="small" role="alert">{blocked}</p>}
          </section>
        )}

        {open7.some((d) => items.some((i) => i.date === d && !i.done)) && (
          <section className="card stack-sm" aria-label="No puedo un día">
            <h3>¿Un día no puedes?</h3>
            <div className="row wrap" role="group" aria-label="Día que no puedes">{open7.filter((d) => items.some((i) => i.date === d && !i.done)).map((d) => <button key={d} className="chip" aria-pressed={cannot === d} onClick={() => setCannot(cannot === d ? null : d)}>{upperFirst(day(d))}</button>)}</div>
            {options.map((o) => (
              <button key={o.id} className="choice" onClick={() => put(o.items)}><strong>{o.text}</strong><span className="small">{o.id === 'drop' ? 'No se acumula: el resto sigue igual.' : o.notes.length ? o.notes[0] : 'No se pisa con nada.'}</span></button>
            ))}
          </section>
        )}

        {!dirty && before.length > 0 && <div className="note warn" role="status"><TriangleAlert aria-hidden /><span className="stack-sm">{before.slice(0, 3).map((t) => <span key={t} className="small">{t}</span>)}</span></div>}
        {!dirty && custom && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => { setDraft(originalWeek(saved)); setExtras([]) }}><RotateCcw size={16} aria-hidden /> Recuperar la semana original</button>}

      </main>
      {dirty && (
        <div className="use-bar">
          <div className="row"><button className="btn soft" onClick={reset}>Descartar</button><button className="btn primary big grow" disabled={!!blocked} onClick={() => void store()}>Guardar</button></div>
        </div>
      )}
      <Sheet open={!!it} onClose={() => setOpen(null)} title={it?.name ?? ''}>
        {it && (
          <div className="stack">
            <span className="label">Pasarla al</span>
            <div className="row wrap" role="group" aria-label="Día nuevo">{open7.map((d) => <button key={d} className="chip" aria-pressed={it.date === d} onClick={() => { put(moveItem(items, it.key, d)); setOpen(null) }}>{upperFirst(day(d))}{d === today ? ' (hoy)' : ''}</button>)}</div>
            {!open7.length && <p className="small muted">Esta semana ya no quedan días.</p>}
            <div className="list">
              {items.filter((o) => o.key !== it.key && !o.done && o.date && o.date !== it.date && it.date && o.date >= today && it.date >= today).map((o) => (
                <button key={o.key} className="list-item" onClick={() => { put(swapDates(items, it.date as string, o.date as string)); setOpen(null) }}><ArrowLeftRight size={20} aria-hidden /> <span className="grow">Cambiarla por «{o.name}», del {day(o.date as string)}</span></button>
              ))}
              {it.date !== it.original && it.original >= today && <button className="list-item" onClick={() => { put(moveItem(items, it.key, it.original)); setOpen(null) }}><RotateCcw size={20} aria-hidden /> <span className="grow">Devolverla al {day(it.original)}</span></button>}
              {it.date && <button className="list-item" onClick={() => { put(moveItem(items, it.key, null)); setOpen(null) }}><CalendarOff size={20} aria-hidden /> <span className="grow">Esta semana, descansar ese día</span></button>}
            </div>
            <p className="small muted">Nada se guarda hasta que lo confirmes.</p>
          </div>
        )}
      </Sheet>
      <Sheet open={!!addOn && !what} onClose={() => setAddOn(null)} title={addOn ? `Añadir el ${day(addOn)}, ${formatDateShort(addOn)}` : ''}>
        <div className="list">
          <button className="list-item" onClick={() => setWhat('cardio')}><span className="tile" aria-hidden><HeartPulse /></span><span className="grow"><strong>Cardio</strong><br /><span className="small muted">Correr, bici, remo, caminar…</span></span><ChevronRight size={18} className="faint" aria-hidden /></button>
          <button className="list-item" onClick={() => setWhat('mobility')}><span className="tile" aria-hidden><PersonStanding /></span><span className="grow"><strong>Movilidad</strong><br /><span className="small muted">5, 10 o 15 minutos</span></span><ChevronRight size={18} className="faint" aria-hidden /></button>
        </div>
      </Sheet>
      <SportSheet what={what} onClose={() => { setWhat(null); setAddOn(null) }} action="Añadir" onPick={addExtra} />
    </>
  )
}
