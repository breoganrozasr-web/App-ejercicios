import { useState } from 'react'
import { getExercise, isCardio } from '../../domain/catalog'
import { anatomyOf, type AnatRole } from '../../domain/catalog/anatomy'
import { FINE, fineOf, groupNames, jointsOf, partsOf, type Fine } from '../../domain/catalog/anatomyFine'
import { EQUIPMENT_LABEL, LOAD_LABEL } from '../../domain/catalog/exercises'
import { CHANGE_LABEL, PHASE_LABEL, changesOf, stepsOf } from '../../domain/content/technique'
import { worksOf } from '../../domain/content/works'
import { REGION_LABEL, contributionOf } from '../../domain/engine/contribution'
import type { Exercise } from '../../domain/types'
import { listText, upperFirst } from '../../domain/util'
import { href } from '../router'
import { BodyMap, RoleSwatch } from './BodyMap'

/** Los mismos bloques en la ficha del ejercicio y en «Cómo se hace» durante el entrenamiento. */

/** Tres claves a la vista; los pasos completos, plegados. */
export function HowTo({ ex, links = true }: { ex: Exercise; links?: boolean }) {
  // Los ejercicios propios anteriores a la 1.7 llevan esta frase de relleno cuando no se escribieron instrucciones.
  const steps = stepsOf(ex).filter((t) => t.text !== 'Ejercicio creado por ti.')
  const keys = ex.keys ?? steps.map((x) => x.text)
  if (!keys.length) return null
  const phases = (
    <ol className="steps-ph small">
      {steps.map((x, i) => <li key={x.text}>{x.phase && x.phase !== steps[i - 1]?.phase && <span className="ph">{PHASE_LABEL[x.phase]}</span>}<span>{x.phase ? '' : `${i + 1}. `}{x.text}</span></li>)}
    </ol>
  )
  return (
    <section className="card stack-sm" aria-label="Cómo hacerlo">
      <h3>Cómo hacerlo</h3>
      {ex.keys || !steps.some((x) => x.phase) ? <ol className="keys small" style={{ marginTop: 0 }}>{keys.map((k) => <li key={k}>{k}</li>)}</ol> : phases}
      <details className="more">
        <summary>{ex.keys ? 'Paso a paso' : 'Más'}</summary>
        <div className="stack-sm small">
          {ex.keys && phases}
          {ex.variantNote && <span><strong>A tener en cuenta:</strong> {ex.variantNote}</span>}
          <span><strong>Qué anotar:</strong> {LOAD_LABEL[ex.loadType].help}{ex.unilateral ? ' Cada lado por separado.' : ''}</span>
          <span><strong>Material:</strong> {ex.equipment.length ? listText(ex.equipment.map((x) => EQUIPMENT_LABEL[x].toLowerCase())) : 'ninguno'}</span>
          {links && (ex.easier || ex.harder) && (
            <span>
              {ex.easier && <>Más fácil: <a href={href(`ejercicios/${ex.easier}`)}>{getExercise(ex.easier)?.name}</a>. </>}
              {ex.harder && <>Más difícil: <a href={href(`ejercicios/${ex.harder}`)}>{getExercise(ex.harder)?.name}</a>.</>}
            </span>
          )}
        </div>
      </details>
    </section>
  )
}

/** Fallos propios de este movimiento. */
export function Mistakes({ ex }: { ex: Exercise }) {
  if (!ex.errors.length) return null
  return (
    <section className="card stack-sm" aria-label="Errores habituales">
      <h3>Errores habituales</h3>
      <ul className="small" style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>{ex.errors.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  )
}

/** «Qué trabaja»: el resumen, el mapa y qué hace cada músculo. Lo demás, plegado. */
export function WhatItWorks({ ex }: { ex: Exercise }) {
  const [picked, setPicked] = useState<Fine | null>(null)
  const m = anatomyOf(ex)
  const roles = fineOf(ex)
  const parts = partsOf(ex)
  const names = (role: AnatRole) => listText(groupNames(parts.filter((p) => p.role === role).map((p) => p.fine)))
  const main = names('primary'), help = names('secondary')
  const w = worksOf(ex)
  const cardio = isCardio(ex.id)
  const joints = jointsOf(ex)
  const changes = changesOf(ex)
  const counts = contributionOf(ex.id).items.filter((it) => it.role !== 'estabilizador')
  const countText = counts.map((it) => `${REGION_LABEL[it.region].toLowerCase()} ${it.role === 'principal' ? '1' : '0,5'}`)
  const shown = parts.filter((p) => p.role !== 'stabilizer'), holds = parts.filter((p) => p.role === 'stabilizer')
  const numbers = Object.fromEntries(shown.map((p, i) => [p.fine, i + 1])) as Partial<Record<Fine, number>>
  const row = (p: (typeof parts)[number]) => (
    <li key={p.fine}>
      <button aria-pressed={picked === p.fine} onClick={() => setPicked(picked === p.fine ? null : p.fine)}>
        {numbers[p.fine] ? <span className="n" aria-hidden>{numbers[p.fine]}</span> : <span />}
        <RoleSwatch role={p.role} />
        <span className="stack-sm" style={{ gap: 0 }}><strong>{FINE[p.fine].name}</strong><span className="muted">{upperFirst(p.text)}.{FINE[p.fine].deep ? ` ${FINE[p.fine].deep}` : ''}</span></span>
      </button>
    </li>
  )
  return (
    <section className="card stack-sm" aria-label="Qué trabaja">
      <h3>Qué trabaja</h3>
      {cardio ? <p className="small">{w?.move}</p> : m.source === 'sin-mapa' ? <p className="small muted">No elegiste ningún músculo al crearlo.</p> : parts.length > 0 && (
        <>
          <dl className="facts">
            {main && <div><dt><RoleSwatch role="primary" /> Principal</dt><dd><strong>{upperFirst(main)}</strong></dd></div>}
            {help && <div><dt><RoleSwatch role="secondary" /> Ayuda</dt><dd>{upperFirst(help)}</dd></div>}
          </dl>
          <BodyMap mode={{ kind: 'fine', roles }} title={`Músculos de ${ex.name}`} maxWidth={300} zoom picked={picked} onPick={setPicked} numbers={numbers} />
          {picked && !roles[picked] && <p className="small muted" role="status" style={{ textAlign: 'center' }}>{FINE[picked].name}: no tiene un papel destacado aquí.</p>}
          <details className="more" open={picked && roles[picked] ? true : undefined}>
            <summary>Qué hace cada músculo</summary>
            <div className="stack-sm small">
              <ul className="mus-list">{shown.map(row)}</ul>
              {holds.length > 0 && <><strong>Aguantan la postura</strong><ul className="mus-list">{holds.map(row)}</ul></>}
              {joints.length > 0 && <span><strong>Se mueve:</strong> {listText(joints.map((j) => j.toLowerCase()))}.</span>}
              <span className="muted">El mapa dice qué participa. No mide cuánto trabaja cada músculo ni cuánto va a crecer.</span>
            </div>
          </details>
        </>
      )}
      {!cardio && (changes.length > 0 || w?.change) && (
        <details className="more">
          <summary>Qué cambia según cómo lo hagas</summary>
          <div className="stack-sm small">
            {w?.change && <span>{w.change}</span>}
            {changes.length > 0 && <dl className="changes">{changes.map((c) => <div key={c.kind}><dt>{CHANGE_LABEL[c.kind]}</dt><dd>{c.text}</dd></div>)}</dl>}
          </div>
        </details>
      )}
      {w && (
        <details className="more">
          <summary>Dónde se nota</summary>
          <div className="stack-sm small">
            {!cardio && <span>{w.move}</span>}
            <span><strong>Lo habitual:</strong> {w.feel}{cardio && w.change ? ` ${w.change}` : ''}</span>
            {!cardio && <span>Notar más o menos quemazón no dice si lo haces bien. Un esfuerzo que sube poco a poco en el músculo es normal; un pinchazo, un dolor en la articulación o algo que sigue al soltar el peso, no: para y cambia de ejercicio.</span>}
            {countText.length > 0 && <span><strong>En tus series de la semana</strong> cuenta así: {countText.join(' · ')}.</span>}
            <span className="muted">Es una guía de Forja, no la revisión de un profesional.{ex.sources?.length ? <> Fuentes: {ex.sources.map((c, i) => <span key={c}>{i ? ', ' : ''}<a href={href(`aprender/fuentes?f=${c}`)}>{c}</a></span>)}.</> : null}</span>
          </div>
        </details>
      )}
    </section>
  )
}
