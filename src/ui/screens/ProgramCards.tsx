import { updateProgramState } from '../../data/repo'
import { PHASE_RULES, decideReview, endReadaptation, type ProgramView } from '../../domain/program'
import { formatDateShort, toLocalDate } from '../../domain/util'
import { useToast } from '../components/overlay'
import { href } from '../router'
import { useProgram } from '../useProgram'

export const days = (n: number) => `${n} ${n === 1 ? 'día válido' : 'días válidos'}`

/** En qué punto está, en una frase. */
export function phaseText(v: ProgramView): string {
  if (v.phase === 'learning' && v.learning) {
    if (v.learning.extended) return 'Sigues con la mitad de las series, como pediste.'
    if (v.learning.unit === 'weeks') return `Semana ${v.learning.completed + 1} de ${v.learning.total} con una serie menos por ejercicio.`
    return `${v.learning.completed} de ${days(v.learning.total)} con la mitad de las series, para ${v.learning.reason === 'returning' ? 'volver poco a poco' : 'aprender los movimientos'}.`
  }
  return `${days(v.validDays)}${v.firstValid ? ` desde el ${formatDateShort(v.firstValid)}` : ''}.`
}

/** Tarjetas en Hoy: revisión de fase (una sola, no intrusiva), readaptación tras pausa y paso a Consolidación. */
export function TodayProgramCards({ hasActive }: { hasActive: boolean }) {
  const { view, state, bundle } = useProgram()
  const toast = useToast()
  const today = toLocalDate()
  if (!view || hasActive) return null
  const seenKey = bundle ? `consolidation:${bundle.version.id}` : ''
  const showDone = !!view.learningDoneOn && view.phase === 'consolidation' && !!bundle && !(state.seen ?? []).includes(seenKey) && view.learningDoneOn >= addDaysSafe(today, -21)
  return (
    <>
      {view.reviewDue && (
        <section className="card stack-sm" aria-label="Revisión del programa">
          <strong>Ya puedes revisar tu programa</strong>
          <span className="small muted">Llevas {days(view.validDays)} en {Math.max(1, Math.round(view.spanDays / 7))} semanas. Son tres preguntas.</span>
          <a className="btn tint small" href={href('progreso/fase')}>Revisar</a>
          <div className="row">
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'declined', today, view.validDays)); toast('Sigues como estás') }}>Seguir como estoy</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'postponed', today, view.validDays)); toast('Te lo preguntaré más adelante') }}>Más adelante</button>
          </div>
        </section>
      )}
      {view.readaptation.offer && (
        <section className="card stack-sm" aria-label="Vuelta tras una pausa">
          <strong>No hay entrenamientos apuntados desde el {formatDateShort(view.lastValid as string)} ({view.readaptation.gapDays} días). ¿Has entrenado sin la app?</strong>
          <span className="small muted">Si has parado, puedes hacer {PHASE_RULES.readaptationSessions} días con la mitad de las series.</span>
          <div className="stack-sm">
            <button className="btn tint small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'accepted', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Vuelta poco a poco aceptada'); toast('Los próximos días llevan la mitad de las series') }}>He parado: volver poco a poco</button>
            <button className="btn soft small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'trained_outside', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Entrenó sin la app'); toast('Apuntado: no lo cuento como parón') }}>Sí, he entrenado sin la app</button>
            <button className="btn ghost small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'declined', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Vuelta poco a poco rechazada'); toast('Sigues con todas las series') }}>He parado, pero sigo como antes</button>
          </div>
        </section>
      )}
      {view.readaptation.ended && (
        <section className="card stack-sm" aria-label="Fin de la vuelta poco a poco">
          <strong>Ya has hecho los {days(view.readaptation.ended.total)} de vuelta. ¿Qué tal?</strong>
          <div className="row">
            <button className="btn tint small grow" onClick={async () => { await updateProgramState((s) => endReadaptation(s, 'continue'), 'Fin de la vuelta poco a poco'); toast('Vuelves a todas las series') }}>Bien: todas las series</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => endReadaptation(s, 'extend'), 'Dos días más de vuelta poco a poco'); toast('Dos días más con la mitad') }}>Costó: 2 días más</button>
          </div>
        </section>
      )}
      {showDone && (
        <section className="card stack-sm" aria-label="Fin del aprendizaje">
          <strong>Terminaste los días de aprendizaje: ahora, todas las series</strong>
          <div className="row">
            <button className="btn tint small grow" onClick={() => void updateProgramState((s) => ({ ...s, seen: [...(s.seen ?? []), seenKey] }))}>Vale</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => ({ ...s, extendLearning: true, seen: [...(s.seen ?? []), seenKey] }), 'Aprendizaje alargado'); toast('Seguirás con la mitad hasta que lo quites en «Tu programa»') }}>Seguir con la mitad</button>
          </div>
        </section>
      )}
    </>
  )
}

function addDaysSafe(d: string, n: number): string {
  const [y, m, dd] = d.split('-').map(Number)
  const t = new Date(y, m - 1, dd + n)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
