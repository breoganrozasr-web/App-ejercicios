import { ChevronRight, Clock, Hourglass, Play, Timer } from 'lucide-react'
import { getExercise } from '../../domain/catalog'
import { EQUIPMENT_LABEL } from '../../domain/catalog/exercises'
import { shortDose } from '../../domain/engine/prescription'
import { nextUp } from '../../domain/nextSet'
import type { Session } from '../../domain/types'
import { formatDateShort, formatDuration, minutesText } from '../../domain/util'
import { staleReview } from '../../domain/stale'
import { whenText } from './ReviewSheet'
import { Discs, Sec } from '../components/brasa'
import { Thumb } from '../components/RoutineParts'
import { useNow } from '../hooks'
import { href } from '../router'
import type { OwnPace } from '../../domain/timeLeft'
import { Elapsed, TimeLeftLine } from './Clock'
import { exerciseDone } from './SessionSheet'

/** Dónde está la sesión abierta: la misma función que usa el entrenamiento, para que «Continuar» diga la verdad. */
export function whereAmI(s: Session) {
  const up = nextUp(s.exercises)
  const i = up ? s.exercises.findIndex((e) => e.uid === up.uid) : -1
  const e = i >= 0 ? s.exercises[i] : undefined
  const set = e?.sets.find((x) => x.id === up?.setId)
  const work = e?.sets.filter((x) => x.kind === 'work') ?? []
  const label = !s.exercises.length ? 'Continuar' : !e || !set ? 'Revisar y terminar'
    : set.kind === 'warmup' ? 'Continuar · Calentamiento'
      : set.block ? `Continuar · ${set.block.segments.length ? 'Siguiente tramo' : 'Bloque'}`
        : `Continuar · Serie ${work.findIndex((x) => x.id === set.id) + 1} de ${work.length}`
  return { e, i, label }
}

const short = (t: string) => t.replace(/^Día [A-Z0-9]+ · /, '')
export function ActiveHero({ s, pace }: { s: Session; /** undefined = no se enseña el tiempo que queda. */ pace?: OwnPace | null }) {
  const { e, i, label } = whereAmI(s)
  const title = e?.nameSnapshot ?? s.title
  const long = title.length > 24 || title.split(' ').some((w) => w.length > 11)
  const stale = staleReview(s, useNow(30_000, !s.backdated))
  if (stale) return (
    <section className="brasa-hero on-dark long" aria-label="Entrenamiento en curso">
      <Discs />
      <span className="kicker">{short(s.title)} · sin terminar</span>
      <div className="hero-title">¿Sigues entrenando?</div>
      <div className="meta">
        <span><Clock aria-hidden /> Abierta desde {whenText(stale.startedAt).replace(/^a /, '')}: {minutesText(stale.totalMin)}</span>
        <span>{stale.last ? `Última serie, ${whenText(stale.last.at)}` : 'Sin series registradas'}</span>
      </div>
      <a className="btn go big block" href={href(`entreno/${s.id}`)}><Hourglass size={20} style={{ fill: 'none' }} aria-hidden /> Revisar la sesión</a>
    </section>
  )
  return (
    <>
      <section className={`brasa-hero on-dark${long ? ' long' : ''}`} aria-label="Entrenamiento en curso">
        <Discs />
        <span className="kicker">{short(s.title)} · {s.backdated ? `del ${formatDateShort(s.date)}` : s.pausedAt ? 'en pausa' : 'en curso'}</span>
        <div className="hero-title">{title}</div>
        <div className="meta">
          {!s.backdated && <span className="num"><Clock aria-hidden /> <Elapsed s={s} /></span>}
          {e ? <span>Ejercicio {i + 1} de {s.exercises.length}</span> : s.exercises.length ? <span>Todo hecho</span> : <span>Aún sin ejercicios</span>}
        </div>
        {s.exercises.length > 1 && <div className="wk-progress" aria-hidden>{s.exercises.map((x, k) => <span key={x.uid} className={exerciseDone(x) ? 'done' : k === i ? 'cur' : ''} />)}</div>}
        {pace !== undefined && !s.backdated && <TimeLeftLine s={s} pace={pace} long />}
        <a className="btn go big block" href={href(`entreno/${s.id}`)}><Play size={20} aria-hidden /> {label}</a>
      </section>
      <RestLine s={s} />
    </>
  )
}

function RestLine({ s }: { s: Session }) {
  const now = useNow(1000, !!s.rest)
  const left = s.rest ? Math.round((s.rest.startedAt + s.rest.durationSec * 1000 - now) / 1000) : 0
  if (!s.rest || left <= 0 || s.pausedAt) return null
  return <div className="card tight row rest-line"><Timer className="accent-ic" aria-hidden /><span className="grow">Descanso</span><strong className="num">{formatDuration(left)}</strong></div>
}

export function ActiveNext({ s }: { s: Session }) {
  const { i } = whereAmI(s)
  const next = s.exercises.filter((e, k) => k !== i && !exerciseDone(e)).slice(0, 2)
  if (!next.length) return null
  return (
    <section aria-label="Después">
      <Sec title="Después" to={href(`entreno/${s.id}`)} link="Ver sesión" />
      <div className="list">
        {next.map((e) => {
          const ex = getExercise(e.exerciseId)
          return (
            <a key={e.uid} className="list-item" href={href(`entreno/${s.id}?ej=${encodeURIComponent(e.uid)}`)}>
              <Thumb exerciseId={e.exerciseId} />
              <span className="grow stack-sm" style={{ gap: 2 }}><strong>{e.nameSnapshot}</strong><span className="small muted">{e.prescription ? shortDose(e.prescription, ex, false) : ex?.equipment.length ? EQUIPMENT_LABEL[ex.equipment[0]] : ''}</span></span>
              <ChevronRight size={18} className="faint" aria-hidden />
            </a>
          )
        })}
      </div>
    </section>
  )
}
