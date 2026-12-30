import { TriangleAlert } from 'lucide-react'
import { getExercise } from '../../domain/catalog'
import { EXPOSURE_LABEL, MAX_BASICS, SBD, basicProblem, isSbd } from '../../domain/engine/basics'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { referenceCandidates, type BasicsReport, type ConflictAlternative } from '../../domain/engine/generator'
import type { PriorityChange } from '../../domain/engine/priority'
import type { AdvancedTuning, Profile, Region } from '../../domain/types'
import { WEEKDAY_SHORT } from '../../domain/util'
import { Chip, Segmented, Toggle } from './inputs'


/** Elegir los básicos que se quieren desarrollar: automáticos, los tres de SBD o uno a uno, por orden de importancia. */
export function BasicsPicker({ p, set }: { p: Profile; set: (refs: string[]) => void }) {
  const refs = p.strengthRefs ?? []
  const list = referenceCandidates(p)
  const main = list.slice(0, 7), more = list.slice(7)
  const canSbd = SBD.every((id) => basicProblem(id, { equipment: p.equipment, excluded: new Set(p.excludedExercises), level: p.level }) === null)
  const chip = (id: string) => {
    const at = refs.indexOf(id)
    return <Chip key={id} on={at >= 0} onClick={() => set(at >= 0 ? refs.filter((x) => x !== id) : refs.length >= MAX_BASICS ? refs : [...refs, id])}>{at >= 0 ? `${at + 1}. ` : ''}{getExercise(id)?.name}{id === 'dominadas' ? ' (con lastre)' : ''}</Chip>
  }
  return (
    <div className="stack-sm" role="group" aria-labelledby="basics-lbl">
      <span className="label" id="basics-lbl">Básicos que quieres desarrollar</span>
      <div className="row wrap">
        <Chip on={!refs.length} onClick={() => set([])}>Que elija la app</Chip>
        {canSbd && <Chip on={isSbd(refs)} onClick={() => set(isSbd(refs) ? refs.filter((x) => !SBD.includes(x)) : [...SBD, ...refs.filter((x) => !SBD.includes(x))].slice(0, MAX_BASICS))}>SBD: sentadilla, banca y peso muerto</Chip>}
      </div>
      <div className="row wrap">{main.map((e) => chip(e.id))}</div>
      {more.length > 0 && <details className="more" open={more.some((e) => refs.includes(e.id))}><summary>Otros</summary><div className="row wrap" style={{ paddingTop: 8 }}>{more.map((e) => chip(e.id))}</div></details>}
      <p className="small muted">{refs.length ? `Hasta ${MAX_BASICS}, por orden de importancia. ${refs.length >= MAX_BASICS ? 'Quita uno para poner otro.' : 'Elige solo los que ya sabes hacer.'}` : 'Elegirá sentadilla, press de pecho y peso muerto rumano con lo que tengas. El convencional solo entra si lo pides.'}</p>
    </div>
  )
}

const REGIONS: Region[] = ['chest', 'back', 'quads', 'hamstrings']
/** Ajustes de nivel avanzado. Sin tocar nada, sale lo mismo que con intermedio. */
export function TuningFields({ p, set }: { p: Profile; set: (t: AdvancedTuning | undefined) => void }) {
  const t = p.tuning ?? {}
  const put = (x: Partial<AdvancedTuning>) => { const n = { ...t, ...x }; for (const k of Object.keys(n) as (keyof AdvancedTuning)[]) if (n[k] === undefined) delete n[k]; set(Object.keys(n).length ? n : undefined) }
  const day = (r: Region, v: string) => { const n = { ...(t.regionDays ?? {}) }; if (v === '0') delete n[r]; else n[r] = Number(v) as 1 | 2 | 3; put({ regionDays: Object.keys(n).length ? n : undefined }) }
  const basics = p.goal === 'strength' || p.goal === 'mixed'
  return (
    <details className="more" open={!!p.tuning}>
      <summary>Ajustes de avanzado</summary>
      <div className="stack" style={{ paddingTop: 8 }}>
        <p className="small muted">Decir que eres avanzado no suma series, peso ni días: abre estos ajustes. Todo es opcional.</p>
        <Toggle checked={t.useHistory !== false} onChange={(v) => put({ useHistory: v ? undefined : false })} label="Partir de lo que ya hago" desc="Con tres semanas entrenadas o más, cuenta tus series de verdad y deja sitio para un 20 % más. Si vienes cansado, no sube." />
        <span className="label">Cuánto trabajo por músculo</span>
        <Segmented<string> label="Volumen" value={t.volume ?? 'usual'} onChange={(v) => put({ volume: v === 'usual' ? undefined : (v as 'less' | 'more') })} options={[{ value: 'less', label: 'Menos' }, { value: 'usual', label: 'Normal' }, { value: 'more', label: 'Más' }]} />
        <span className="label">Repeticiones en multiarticulares{basics ? ', fuera de los básicos' : ''}</span>
        <Segmented<string> label="Repeticiones en multiarticulares" value={t.compoundReps ?? '8-12'} onChange={(v) => put({ compoundReps: v === '8-12' ? undefined : (v as '6-10' | '10-15') })} options={[{ value: '6-10', label: '6–10' }, { value: '8-12', label: '8–12' }, { value: '10-15', label: '10–15' }]} />
        {basics && <>
          <span className="label">Días pesados de cada básico</span>
          <Segmented<string> label="Días pesados de cada básico" value={String(t.heavyDays ?? 1)} onChange={(v) => put({ heavyDays: v === '2' ? 2 : undefined })} options={[{ value: '1', label: 'Uno' }, { value: '2', label: 'Dos' }]} />
          <p className="small muted">El resto de los días es moderado. El peso muerto lleva siempre uno como mucho.</p>
        </>}
        {p.goal !== 'strength' && <>
          <span className="label">Días por semana de cada músculo</span>
          {REGIONS.map((r) => <div key={r} className="row between"><span className="small">{REGION_LABEL[r]}</span><Segmented<string> label={`Días de ${REGION_LABEL[r].toLowerCase()}`} value={String(t.regionDays?.[r] ?? 0)} onChange={(v) => day(r, v)} options={[{ value: '0', label: 'Auto' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }]} /></div>)}
        </>}
      </div>
    </details>
  )
}

/** Los básicos de la propuesta: qué días, con cuánta exigencia, cuáles no han entrado y qué se puede hacer. */
export function BasicsCard({ report, onPick }: { report: BasicsReport; onPick: (a: ConflictAlternative) => void }) {
  const Options = ({ list }: { list: ConflictAlternative[] }) => <>{list.map((a) => <button key={a.label} className="choice" onClick={() => onPick(a)}><strong>{a.label}</strong><span>{a.explanation}</span></button>)}</>
  if (!report.rows.length && !report.missing.length) return null
  return (
    <section className="card stack-sm" aria-label="Tus básicos">
      <h3>{report.approach === 'sbd' ? 'Tus básicos: enfoque SBD' : report.approach === 'own' ? 'Tus básicos' : 'Básicos elegidos por la app'}</h3>
      <ul className="basics small">
        {report.rows.map((r) => <li key={r.id}><strong>{r.name}</strong><span className="muted">{r.days.map((d) => `${WEEKDAY_SHORT[d.weekday]} ${EXPOSURE_LABEL[d.exposure]}`).join(' · ')}</span></li>)}
      </ul>
      {report.missing.map((m) => (
        <div key={m.id} className="stack-sm">
          <span className="small"><TriangleAlert size={15} aria-hidden className="faint" /> {m.text}</span>
          <Options list={m.alternatives} />
        </div>
      ))}
      {report.alternatives.length > 0 && <details className="more"><summary>Otras maneras de repartirlos</summary><div className="stack-sm" style={{ paddingTop: 8 }}><Options list={report.alternatives} /></div></details>}
    </section>
  )
}

/** «Qué cambia con tu prioridad»: antes y ahora, con números sacados de comparar las dos propuestas. */
export function PriorityCard({ list }: { list: PriorityChange[] }) {
  const less = list[0]?.less ?? []
  return (
    <details className="more card flat">
      <summary>Qué cambia con tu prioridad</summary>
      <div className="stack-sm" style={{ paddingTop: 8 }}>
        {list.map((c) => (
          <div key={c.region} className="stack-sm" style={{ gap: 2 }}>
            <strong>{c.label}{c.kind === 'more' && <span className="num">: de {c.before.sets} a {c.after.sets} series</span>}</strong>
            <span className="small">{c.text}</span>
          </div>
        ))}
        {less.length > 0 && <p className="small muted">Para hacerle sitio: {less.map((x) => `${x.label.toLowerCase()} de ${x.before} a ${x.after}`).join(', ')}.</p>}
      </div>
    </details>
  )
}
