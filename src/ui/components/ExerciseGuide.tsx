import { getExercise, isCardio } from '../../domain/catalog'
import { ANAT_LABEL, anatomyOf, regionsByRole, type AnatRole } from '../../domain/catalog/anatomy'
import { EQUIPMENT_LABEL, LOAD_LABEL } from '../../domain/catalog/exercises'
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
  const steps = ex.instructions.filter((t) => t !== 'Ejercicio creado por ti.')
  const keys = ex.keys ?? steps
  if (!keys.length) return null
  return (
    <section className="card stack-sm" aria-label="Cómo hacerlo">
      <h3>Cómo hacerlo</h3>
      <ol className="keys small" style={{ marginTop: 0 }}>{keys.map((k) => <li key={k}>{k}</li>)}</ol>
      <details className="more">
        <summary>{ex.keys ? 'Paso a paso' : 'Más'}</summary>
        <div className="stack-sm small">
          {ex.keys && <ol style={{ margin: 0, paddingLeft: 20 }}>{steps.map((t) => <li key={t}>{t}</li>)}</ol>}
          <span><strong>Qué anotar:</strong> {LOAD_LABEL[ex.loadType].help}{ex.unilateral ? ' Cada lado por separado.' : ''}</span>
          <span><strong>Material:</strong> {ex.equipment.length ? listText(ex.equipment.map((x) => EQUIPMENT_LABEL[x].toLowerCase())) : 'ninguno'}</span>
          {ex.variantNote && <span>{ex.variantNote}</span>}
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

/** «Qué trabaja»: dos etiquetas, el dibujo y un error evitable. El resto, plegado. */
export function WhatItWorks({ ex }: { ex: Exercise }) {
  const m = anatomyOf(ex)
  const names = (role: AnatRole) => listText(regionsByRole(m, role).map((r) => ANAT_LABEL[r].toLowerCase()))
  const main = names('primary')
  const help = names('secondary')
  const holds = names('stabilizer')
  const w = worksOf(ex)
  const cardio = isCardio(ex.id)
  const counts = contributionOf(ex.id).items.filter((it) => it.role !== 'estabilizador')
  const countText = counts.map((it) => `${REGION_LABEL[it.region].toLowerCase()} ${it.role === 'principal' ? '1' : '0,5'}`)
  const [first, ...others] = ex.errors
  return (
    <section className="card stack-sm" aria-label="Qué trabaja">
      <h3>Qué trabaja</h3>
      {cardio ? <p className="small">{w?.move}</p> : m.source === 'sin-mapa' ? <p className="small muted">No elegiste ningún músculo al crearlo.</p> : (
        <>
          <dl className="facts">
            {main && <div><dt><RoleSwatch role="primary" /> Principal</dt><dd><strong>{upperFirst(main)}</strong></dd></div>}
            {help && <div><dt><RoleSwatch role="secondary" /> Ayuda</dt><dd>{upperFirst(help)}</dd></div>}
          </dl>
          <BodyMap mode={{ kind: 'roles', roles: m.roles }} title={`Músculos de ${ex.name}`} maxWidth={240} />
        </>
      )}
      {first && <p className="small"><strong>Evita:</strong> {first.charAt(0).toLowerCase() + first.slice(1)}</p>}
      {(w || others.length > 0 || holds) && (
        <details className="more">
          <summary>Más detalle</summary>
          <div className="stack-sm small">
            {w && !cardio && <span><strong>Qué se mueve:</strong> {w.move}</span>}
            {w && <span><strong>Dónde se nota:</strong> {w.feel}{cardio ? '' : ' Si no notas quemazón, no significa que lo hagas mal.'}</span>}
            {w?.change && <span>{w.change}</span>}
            {holds && <span><strong>Aguanta la postura:</strong> {holds}.</span>}
            {others.length > 0 && <div><strong>Otros errores:</strong><ul style={{ margin: 0, paddingLeft: 20 }}>{others.map((t) => <li key={t}>{t}</li>)}</ul></div>}
            {countText.length > 0 && <span><strong>En tus series de la semana</strong> cuenta así: {countText.join(' · ')}.</span>}
            <span className="muted">Si duele, para. Es una guía de Forja, no la revisión de un profesional.{ex.sources?.length ? <> Fuentes: {ex.sources.map((c, i) => <span key={c}>{i ? ', ' : ''}<a href={href(`aprender/fuentes?f=${c}`)}>{c}</a></span>)}.</> : null}</span>
          </div>
        </details>
      )}
    </section>
  )
}
