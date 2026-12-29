import { useLiveQuery } from 'dexie-react-hooks'
import { Award, Check, ChevronRight, Pause, Play, Plus, Scale, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { BODY_GOALS_META, BODY_SITE, MAX_LOSS, bodyGoalView, bodyRows, bodyTitle, bodyValue, cleanBodyGoals, tooLow, type BodyGoal, type BodySite } from '../../domain/bodyGoals'
import { checkScope } from '../../domain/engine/scope'
import { milestones } from '../../domain/milestones'
import type { BodyWeightEntry, MeasurementEntry, Session } from '../../domain/types'
import { formatDateShort, newId, toLocalDate } from '../../domain/util'
import { Chip, DecimalInput } from '../components/inputs'
import { Sheet, useToast } from '../components/overlay'
import { useMetaValue } from '../personal'
import { usePrefs } from '../prefs'
import { href } from '../router'

const NO: BodyGoal[] = [], NO_W: BodyWeightEntry[] = [], NO_M: MeasurementEntry[] = []
const writeGoals = (f: (l: BodyGoal[]) => BodyGoal[]) => db().transaction('rw', db().meta, async () => { const cur = cleanBodyGoals((await db().meta.get(BODY_GOALS_META))?.value); await db().meta.put({ key: BODY_GOALS_META, value: f(cur) }) })

/** Un peso o una medida a los que llegar. Sin fecha, sin ritmo y sin decir qué comer. */
export function BodyGoalsSection() {
  const { profile } = useApp()
  const goals = useMetaValue(BODY_GOALS_META, cleanBodyGoals, NO)
  const weights = useLiveQuery(() => db().bodyweight.toArray(), [], NO_W)
  const measures = useLiveQuery(() => db().measurements.toArray(), [], NO_M)
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [site, setSite] = useState<BodySite>('weight')
  const [target, setTarget] = useState<number | null>(null)
  const toast = useToast()
  const today = toLocalDate()
  // Con menos de 18 años no hay objetivos de peso ni de medidas.
  if (profile && checkScope(profile).kind !== 'adult') return null
  const list = goals.filter((g) => g.status !== 'archived').sort((a, b) => b.updatedAt - a.updatedAt)
  const start = bodyRows(site, weights, measures).at(-1) ?? null
  const low = target !== null && tooLow(site, target, start?.value ?? null)
  const sel = goals.find((g) => g.id === open)
  const add = async () => {
    if (!target || low) return
    const now = Date.now()
    await writeGoals((l) => [...l, { id: newId('bg'), site, target, from: today, start, status: 'active', doneAt: null, createdAt: now, updatedAt: now }])
    setAdding(false)
    setTarget(null)
    toast('Objetivo guardado')
  }
  const set = async (patch: Partial<BodyGoal>, text: string) => { if (!sel) return; await writeGoals((l) => l.map((g) => (g.id === sel.id ? { ...g, ...patch, updatedAt: Date.now() } : g))); setOpen(null); toast(text) }
  return (
    <section aria-label="Cuerpo">
      <div className="sec"><h2>Cuerpo</h2><button className="btn ghost small" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Añadir</button></div>
      {list.length ? (
        <div className="list">
          {list.map((g) => { const v = bodyGoalView(g, weights, measures); return (
            <button key={g.id} className="list-item" onClick={() => setOpen(g.id)}>
              <span className="tile" aria-hidden><Scale /></span>
              <span className="grow stack-sm" style={{ gap: 3 }}><strong>{bodyTitle(g)}</strong><span className="small muted">{v.now ? `Ahora: ${bodyValue(g.site, v.now.value)}, ${formatDateShort(v.now.date)}` : 'Aún no has apuntado ninguno'}</span><span className={`tiny ${v.met ? 'ok-text' : 'muted'}`}>{v.state}</span></span>
              <ChevronRight size={18} className="faint" aria-hidden />
            </button>
          ) })}
        </div>
      ) : <p className="small muted">Un peso o una medida, si te interesa. Es opcional.</p>}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Objetivo corporal">
        <div className="stack">
          <div className="row wrap" role="group" aria-label="Qué medir">{(Object.keys(BODY_SITE) as BodySite[]).map((s) => <Chip key={s} on={site === s} onClick={() => { setSite(s); setTarget(null) }}>{BODY_SITE[s]}</Chip>)}</div>
          <label className="field"><span>{site === 'weight' ? 'Kilos' : 'Centímetros'}</span><DecimalInput className="input" label={site === 'weight' ? 'Kilos del objetivo' : 'Centímetros del objetivo'} value={target} onChange={setTarget} min={1} max={site === 'weight' ? 400 : 250} /></label>
          <p className="small muted">{start ? `Partes de ${bodyValue(site, start.value)}, del ${formatDateShort(start.date)}.` : 'No hay ninguno apuntado: empezará a contar con el primero.'} La app no pone fecha ni ritmo, y no cambia tu rutina.</p>
          {low && <p className="small" role="alert">Es más de un {Math.round(MAX_LOSS * 100)} % por debajo de tu peso de ahora. Para bajar tanto, mejor con un médico o un dietista-nutricionista.</p>}
          <div className="sheet-foot"><button className="btn primary big block" disabled={!target || low} onClick={() => void add()}>Guardar objetivo</button></div>
        </div>
      </Sheet>
      <Sheet open={!!sel} onClose={() => setOpen(null)} title="Objetivo corporal">
        {sel && (
          <div className="stack">
            <h3>{bodyTitle(sel)}</h3>
            <dl className="kv"><dt>Al ponerlo</dt><dd>{sel.start ? `${bodyValue(sel.site, sel.start.value)}, ${formatDateShort(sel.start.date)}` : 'Sin dato'}</dd><dt>Desde</dt><dd>{formatDateShort(sel.from)}</dd></dl>
            <a className="btn soft block" href={href('progreso?vista=cuerpo')}>Apuntar {sel.site === 'weight' ? 'mi peso' : 'una medida'}</a>
            <div className="list">
              {sel.status === 'active' && <button className="list-item" onClick={() => void set({ status: 'paused' }, 'En pausa')}><Pause size={20} aria-hidden /> Pausar</button>}
              {sel.status === 'paused' && <button className="list-item" onClick={() => void set({ status: 'active' }, 'En marcha otra vez')}><Play size={20} aria-hidden /> Reanudar</button>}
              {sel.status !== 'done' && <button className="list-item" onClick={() => void set({ status: 'done', doneAt: today }, 'Marcado como conseguido')}><Check size={20} aria-hidden /> Darlo por conseguido</button>}
              <button className="list-item danger-text" onClick={() => { const old = sel; setOpen(null); void writeGoals((l) => l.filter((g) => g.id !== old.id)); toast('Objetivo borrado', { label: 'Deshacer', run: () => void writeGoals((l) => [...l, old]) }) }}><Trash2 size={20} aria-hidden /> Borrar</button>
            </div>
          </div>
        )}
      </Sheet>
    </section>
  )
}

/** Hitos: lo ya conseguido, con fecha. Lo que falta va plegado y sin prisa. Se ocultan en Ajustes. */
export function MilestonesSection({ sessions }: { sessions: Session[] }) {
  const on = usePrefs().milestones
  const today = toLocalDate()
  const list = useMemo(() => (on ? milestones(sessions, today) : []), [on, sessions, today])
  const done = list.filter((m) => m.date).sort((a, b) => (b.date as string).localeCompare(a.date as string)), left = list.filter((m) => !m.date)
  if (!on || !done.length) return null
  return (
    <section aria-label="Hitos">
      <div className="sec"><h2>Hitos</h2></div>
      <div className="list">
        {done.map((m) => <a key={m.id} className="list-item" href={href(`progreso/sesion/${m.sessionId}`)}><span className="tile" aria-hidden><Award /></span><span className="grow stack-sm" style={{ gap: 2 }}><strong>{m.name}</strong><span className="small muted">{formatDateShort(m.date as string)}{(m.date as string).slice(0, 4) !== today.slice(0, 4) ? ` de ${(m.date as string).slice(0, 4)}` : ''}</span></span><ChevronRight size={18} className="faint" aria-hidden /></a>)}
      </div>
      {left.length > 0 && <details className="more"><summary>Otros que hay</summary><ul className="plain-list small">{left.map((m) => <li key={m.id}><span>{m.name}<br /><span className="muted">{m.what}</span></span>{m.progress && <span className="num muted">{m.progress}</span>}</li>)}</ul></details>}
    </section>
  )
}
