import { ArrowLeft, ArrowRight, HeartPulse, ShieldCheck, Smartphone } from 'lucide-react'
import { Brand, Discs } from '../components/brasa'
import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { saveProfile } from '../../data/repo'
import { moveLocations } from '../../domain/material'
import { MaterialPicker } from '../components/MaterialPicker'
import { allExercises } from '../../domain/catalog'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { priorityRegionsOf, referenceCandidates, targetRegionsFor } from '../../domain/engine/generator'
import { checkScope } from '../../domain/engine/scope'
import { MODALITIES, MODALITY } from '../../domain/hybridWeek'
import { CONTINUITY_LABEL, EXPERIENCE_HELP, EXPERIENCE_LABEL, continuityOf, defaultProfile, effectiveLevel, experienceOf } from '../../domain/profile'
import type { AgeBand, Continuity, Experience, FrequencyPref, Goal, Location, Profile, Region } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, newId, toLocalDate } from '../../domain/util'
import { Chip, Choice, DecimalInput, Segmented, Toggle } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { RestoreOnWelcome } from '../components/RestoreBackup'
import { back, go } from '../router'
import { useProgram } from '../useProgram'
import { PrepareReturn } from './Phase'

const EXPERIENCES: Exclude<Experience, 'unconfirmed'>[] = ['beginner', 'intermediate', 'advanced']
const CONTINUITIES: { v: Continuity; d: string }[] = [
  { v: 'regular', d: '' },
  { v: 'returning', d: '' },
  { v: 'not_started', d: '' },
]
const GOALS: { v: Goal; t: string; d: string }[] = [
  { v: 'hypertrophy', t: 'Ganar músculo', d: 'Hipertrofia' },
  { v: 'strength', t: 'Ganar fuerza', d: 'Mover más carga en básicos' },
  { v: 'mixed', t: 'Ambas cosas', d: 'Fuerza + músculo' },
  { v: 'general', t: 'Condición física', d: 'Salud y forma general' },
]
const AGES: { v: AgeBand; t: string }[] = [
  { v: 'under14', t: 'Menos de 14' }, { v: '14to17', t: '14–17' }, { v: '18to39', t: '18–39' }, { v: '40to64', t: '40–64' }, { v: '65plus', t: '65 o más' },
]
const LOCS: { v: Location; t: string }[] = [
  { v: 'gym', t: 'Gimnasio' }, { v: 'home', t: 'Casa' }, { v: 'outdoor', t: 'Exterior / parque' },
]
const PRIORITY_REGIONS: Region[] = ['chest', 'back', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core']
const EXTRA_FREQ_REGIONS: Region[] = ['delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'calves']

export function OnboardingScreen({ editing = false }: { editing?: boolean }) {
  const { profile: existing } = useApp()
  const [p, setP] = useState<Profile>(() => structuredClone(existing ?? defaultProfile()))
  const [step, setStep] = useState(editing ? -1 : 0)
  const [bw, setBw] = useState<number | null>(null)
  const confirm = useConfirm()
  const toast = useToast()
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))
  // Cada paso empieza arriba, aunque el anterior se dejara a medio bajar.
  useEffect(() => { window.scrollTo(0, 0) }, [step])

  const save = async () => {
    const days = [...new Set(p.days)].sort((a, b) => a - b)
    await saveProfile({ ...p, days }, editing ? 'Perfil editado' : 'Perfil creado')
    if (bw !== null && bw > 0) await db().bodyweight.put({ id: newId('bw'), date: toLocalDate(), kg: bw })
    if (editing) {
      const regen = await confirm({ title: 'Perfil guardado', body: 'Tu rutina actual no cambia. ¿Quieres ver una propuesta nueva con estos datos? Podrás compararla antes de usarla.', confirm: 'Ver propuesta', cancel: 'Ahora no' })
      if (regen) go(p.modality ? 'rutinas/combinado' : 'rutinas/generar')
      else back('ajustes')
      toast('Perfil guardado')
    } else go(p.modality && checkScope(p).kind === 'adult' ? 'rutinas/combinado' : 'rutinas/generar', true)
  }

  const scope = checkScope(p)
  const steps: { title: string; body: ReactNode; valid: boolean }[] = [
    {
      title: 'Tu nivel y objetivo',
      valid: true,
      body: (
        <div className="stack">
          <ExperienceFields p={p} setP={setP} />
          <span className="label">¿Qué buscas principalmente?</span>
          <div className="choice-grid">
            {GOALS.map((g) => <Choice key={g.v} selected={p.goal === g.v && (!p.modality || p.modality === 'custom')} onClick={() => setP((x) => ({ ...x, goal: g.v, modality: x.modality === 'custom' ? 'custom' : undefined }))} title={g.t} desc={g.d} />)}
          </div>
          <details className="more" open={!!p.modality}>
            <summary>O combina pesas, cardio y calistenia</summary>
            <div className="choice-grid" style={{ paddingTop: 8 }}>
              {MODALITIES.map((m) => <Choice key={m} selected={p.modality === m} onClick={() => set('modality', p.modality === m ? undefined : m)} title={MODALITY[m].name} desc={MODALITY[m].desc} />)}
            </div>
            {p.modality && <p className="small muted">{editing ? 'Tu rutina no cambia. Los detalles, en Ajustes, «Modalidad y deportes».' : 'Al terminar te pregunto por el cardio y ves la semana entera.'}</p>}
          </details>
        </div>
      ),
    },
    {
      title: 'Días y tiempo',
      valid: p.days.length > 0,
      body: (
        <div className="stack">
          <span className="label" id="days-lbl">¿Qué días puedes entrenar?</span>
          <div className="weekdays" role="group" aria-labelledby="days-lbl">
            {WEEKDAY_SHORT.map((d, i) => (
              <Chip key={d} on={p.days.includes(i)} label={WEEKDAY_NAME[i]} onClick={() => set('days', p.days.includes(i) ? p.days.filter((x) => x !== i) : [...p.days, i])}>
                {d}
              </Chip>
            ))}
          </div>
          <span className="label">Tiempo por entrenamiento, con descansos</span>
          <Segmented label="Minutos por sesión" value={p.minutesPerSession} onChange={(v) => set('minutesPerSession', v)} options={[30, 45, 60, 75, 90].map((m) => ({ value: m, label: `${m}′` }))} />
        </div>
      ),
    },
    {
      title: 'Dónde y con qué',
      valid: p.locations.length > 0 && (p.equipment.length > 0 || !!p.noEquipment),
      body: (
        <div className="stack">
          <span className="label">¿Dónde vas a entrenar?</span>
          <div className="row wrap">
            {LOCS.map((l) => (
              <Chip
                key={l.v}
                on={p.locations.includes(l.v)}
                onClick={() => {
                  const locs = p.locations.includes(l.v) ? p.locations.filter((x) => x !== l.v) : [...p.locations, l.v]
                  setP((x) => ({ ...x, locations: locs, equipment: moveLocations(x.equipment, x.locations, locs), noEquipment: false }))
                }}
              >
                {l.t}
              </Chip>
            ))}
          </div>
          <span className="label">Qué tienes allí</span>
          <p className="small muted">La rutina y los avisos del entrenamiento solo cuentan con lo marcado.</p>
          <MaterialPicker value={p.equipment} none={!!p.noEquipment} before={editing ? existing?.equipment : undefined} onChange={(equipment, noEquipment) => setP((x) => ({ ...x, equipment, noEquipment }))} />
        </div>
      ),
    },
    {
      title: 'Edad y salud',
      valid: true,
      body: (
        <div className="stack">
          <span className="label">Tu edad</span>
          <div className="row wrap">
            {AGES.map((a) => <Chip key={a.v} on={p.ageBand === a.v} onClick={() => set('ageBand', a.v)}>{a.t}</Chip>)}
          </div>
          <span className="label">¿Alguna de estas situaciones?</span>
          <div className="card flat tight stack-sm">
            <Toggle checked={p.limitations.painNow} onChange={(v) => set('limitations', { ...p.limitations, painNow: v })} label="Dolor persistente" desc="Articular o muscular, al moverte o al entrenar" />
            <Toggle checked={p.limitations.recentInjury} onChange={(v) => set('limitations', { ...p.limitations, recentInjury: v })} label="Lesión reciente o rehabilitación" desc="Incluye cirugía reciente" />
            <Toggle checked={p.limitations.cardioMetabolic} onChange={(v) => set('limitations', { ...p.limitations, cardioMetabolic: v })} label="Problema de corazón, metabólico o renal" desc="Diagnosticado, o síntomas como dolor en el pecho, mareos o falta de aire desproporcionada" />
            <Toggle checked={p.limitations.pregnancy} onChange={(v) => set('limitations', { ...p.limitations, pregnancy: v })} label="Embarazo o posparto reciente" />
            <Toggle checked={p.limitations.otherCondition} onChange={(v) => set('limitations', { ...p.limitations, otherCondition: v })} label="Otra condición médica que limite el ejercicio" />
          </div>
          {scope.kind === 'out' && (
            <div className="note warn">
              <HeartPulse aria-hidden />
              <div className="stack-sm">
                <span>{scope.message}</span>
                {scope.reasons.length > 0 && p.ageBand !== 'under14' && (
                  <Toggle checked={p.limitations.clearedByProfessional} onChange={(v) => set('limitations', { ...p.limitations, clearedByProfessional: v })} label="Un profesional sanitario me ha valorado y autorizado a entrenar" />
                )}
              </div>
            </div>
          )}
          {scope.kind === 'youth' && (
            <div className="note warn">
              <ShieldCheck aria-hidden />
              <span>{scope.message}</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="bw">Peso corporal (opcional)</label>
            <DecimalInput id="bw" className="input" label="Peso corporal en kg" value={bw} onChange={setBw} placeholder="kg" max={400} />
          </div>
        </div>
      ),
    },
    {
      title: 'Preferencias (opcional)',
      valid: true,
      body: (
        <div className="stack">
          <span className="label">Veces por semana que trabajas cada músculo</span>
          <Segmented<string>
            label="Frecuencia"
            value={String(p.frequency)}
            onChange={(v) => set('frequency', (v === 'auto' ? 'auto' : Number(v)) as FrequencyPref)}
            options={[{ value: 'auto', label: 'Auto' }, { value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '3', label: '3×' }]}
          />
          <p className="small muted">Si no lo tienes claro, deja «Auto».</p>
          <details className="more">
            <summary>A qué músculos se aplica</summary>
            <p className="small">{targetRegionsFor(p).map((r, i) => (i ? REGION_LABEL[r].toLowerCase() : REGION_LABEL[r])).join(', ')}. Toca para añadir otros:</p>
            <div className="row wrap" style={{ paddingTop: 8 }}>
              {EXTRA_FREQ_REGIONS.map((r) => {
                const on = (p.frequencyExtraRegions ?? []).includes(r)
                return <Chip key={r} on={on} onClick={() => set('frequencyExtraRegions', on ? (p.frequencyExtraRegions ?? []).filter((x) => x !== r) : [...(p.frequencyExtraRegions ?? []), r])}>{REGION_LABEL[r]}</Chip>
              })}
            </div>
          </details>
          <span className="label">Músculos que quieres trabajar más</span>
          <div className="row wrap">
            {PRIORITY_REGIONS.map((r) => {
              const cur = priorityRegionsOf(p)
              const on = cur.includes(r)
              return (
                <Chip key={r} on={on} onClick={() => set('priorityRegions', on ? cur.filter((x) => x !== r) : [...cur, r])}>
                  {REGION_LABEL[r]}
                </Chip>
              )
            })}
          </div>
          {(p.goal === 'strength' || p.goal === 'mixed') && (
            <>
              <span className="label">Ejercicios en los que quieres ganar fuerza (hasta 3)</span>
              <div className="row wrap">
                {referenceCandidates(p).map((e) => {
                  const refs = p.strengthRefs ?? []
                  const idx = refs.indexOf(e.id)
                  return (
                    <Chip key={e.id} on={idx >= 0} onClick={() => set('strengthRefs', idx >= 0 ? refs.filter((x) => x !== e.id) : refs.length >= 3 ? refs : [...refs, e.id])}>
                      {idx >= 0 ? `${idx + 1}. ` : ''}{e.name}
                    </Chip>
                  )
                })}
              </div>
              <p className="small muted">Van los primeros del día. Elige solo los que ya sabes hacer.</p>
            </>
          )}
          {continuityOf(p) === 'returning' && (
            <Toggle checked={p.returningAdaptation !== false} onChange={(v) => set('returningAdaptation', v)} label="Volver poco a poco" desc="La mitad de las series los primeros 4 días válidos." />
          )}
          <details className="more">
            <summary>Ejercicios que no quiero hacer ({p.excludedExercises.length})</summary>
            <div className="row wrap" style={{ paddingTop: 8 }}>
              {allExercises().filter((e) => e.demoStatus === 'verificada').sort((a, b) => a.name.localeCompare(b.name, 'es')).map((e) => (
                <Chip key={e.id} on={p.excludedExercises.includes(e.id)} onClick={() => set('excludedExercises', p.excludedExercises.includes(e.id) ? p.excludedExercises.filter((x) => x !== e.id) : [...p.excludedExercises, e.id])}>
                  {e.name}
                </Chip>
              ))}
            </div>
          </details>
          <div className="field">
            <label htmlFor="prefs">Notas para ti</label>
            <textarea id="prefs" className="input" value={p.preferences} maxLength={600} onChange={(e) => set('preferences', e.target.value)} placeholder="Ej.: prefiero máquinas; me gusta acabar con abdominales…" />
          </div>
        </div>
      ),
    },
  ]

  if (editing || step === -1) {
    return (
      <>
        <header className="topbar">
          <button className="icon-btn" onClick={() => back('ajustes')} aria-label="Volver"><ArrowLeft /></button>
          <span className="title grow">Tu perfil</span>
        </header>
        <main className="page full">
          {steps.map((s) => (
            <section key={s.title} className="card stack">
              <h2 className="up">{s.title}</h2>
              {s.body}
            </section>
          ))}
        </main>
        <div className="wk-foot"><div className="inner"><button className="btn primary big block" disabled={!steps.every((s) => s.valid)} onClick={() => void save()}>Guardar perfil</button></div></div>
      </>
    )
  }

  if (step === 0) {
    return (
      <main className="page full welcome">
        <Brand />
        <div className="welcome-discs" aria-hidden><Discs /></div>
        <div className="stack">
          <h1>Tu cuaderno de entrenamiento</h1>
          <p className="muted">Elige una rutina, apunta tus series y mira cómo avanzas.</p>
          <div className="note info">
            <Smartphone aria-hidden />
            <span className="small">Tus datos se quedan en este teléfono. En Ajustes puedes hacer copias.</span>
          </div>
        </div>
        <div className="stack-sm">
          <button className="btn primary big block" onClick={() => setStep(1)}>Empezar (2 minutos) <ArrowRight size={20} aria-hidden /></button>
          <RestoreOnWelcome />
        </div>
      </main>
    )
  }

  const cur = steps[step - 1]
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => setStep(step - 1)} aria-label="Paso anterior"><ArrowLeft /></button>
        <div className="grow stack-sm">
          <span className="small muted">Paso {step} de {steps.length}</span>
          <div className="steps-dots" aria-hidden>{steps.map((_, i) => <span key={i} className={i < step ? 'on' : ''} />)}</div>
        </div>
      </header>
      <main className="page full">
        <h1>{cur.title}</h1>
        {cur.body}
      </main>
      <div className="wk-foot"><div className="inner">
          {step < steps.length ? (
            <button className="btn primary big block" disabled={!cur.valid} onClick={() => setStep(step + 1)}>Continuar</button>
          ) : (
            <button className="btn primary big block" onClick={() => void save()}>Ver mi propuesta</button>
          )}
      </div></div>
    </>
  )
}

/**
 * Experiencia declarada y situación actual, juntas y en lenguaje sencillo (1.5). Son dimensiones independientes: se
 * puede tener experiencia y estar volviendo. Ninguna elección cambia una sesión activa ni aumenta series.
 */
export function ExperienceFields({ p, setP }: { p: Profile; setP: (f: (x: Profile) => Profile) => void }) {
  const program = useProgram()
  const exp = experienceOf(p)
  const cont = continuityOf(p)
  const setExp = (e: Exclude<Experience, 'unconfirmed'>) => setP((x) => ({ ...x, experience: e, level: effectiveLevel(e), continuity: (e !== 'beginner' && continuityOf(x) === 'not_started') ? 'regular' : continuityOf(x) }))
  const setCont = (c: Continuity) => setP((x) => ({ ...x, continuity: c }))
  return (
    <div className="stack">
      <span className="label" id="exp-lbl">Tu experiencia</span>
      {exp === 'unconfirmed' && <p className="small note info" style={{ margin: 0 }}>Antes pusiste que volvías tras una pausa, pero falta tu experiencia. Elígela cuando quieras: tu rutina no cambia.</p>}
      <div className="stack-sm" role="group" aria-labelledby="exp-lbl">
        {EXPERIENCES.map((e) => <Choice key={e} selected={exp === e} onClick={() => setExp(e)} title={EXPERIENCE_LABEL[e]} desc={EXPERIENCE_HELP[e]} />)}
      </div>
      <span className="label" id="cont-lbl">Ahora mismo</span>
      <div className="row wrap" role="group" aria-labelledby="cont-lbl">
        {CONTINUITIES.map((c) => <Chip key={c.v} on={cont === c.v} onClick={() => setCont(c.v)}>{CONTINUITY_LABEL[c.v]}</Chip>)}
      </div>
      {cont === 'returning' && <PrepareReturn compact program={program} />}
    </div>
  )
}
