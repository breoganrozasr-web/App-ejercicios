import { Maximize2, Pause, Play, Repeat, Rotate3d, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getExercise } from '../../domain/catalog'
import { assetUrl, clipForExercise, positionsFor } from '../../domain/catalog/media'
import { CYCLIC, hasMotion } from '../../domain/motion/ids'
import { ExerciseClip, type StageHandle } from './ExerciseClip'
import { piece } from '../piece'

export const MotionCanvas = piece(() => import('./MotionCanvas').then((m) => m.default), 'La animación')
const RATES = [1, 0.75, 0.5]
const rateText = (r: number) => `${String(r).replace('.', ',')}×`
/** Vistas de la animación: la preparada para ese ejercicio y otras tres girando alrededor. */
const TURNS = [{ name: 'preparada', deg: 0 }, { name: 'girada un cuarto', deg: 90 }, { name: 'desde el otro lado', deg: 180 }, { name: 'girada tres cuartos', deg: 270 }]

/** ¿Hay algo en movimiento que enseñar dentro de la app? */
export const hasStage = (exerciseId: string): boolean => !!clipForExercise(exerciseId) || hasMotion(exerciseId)

/**
 * Visor de la demostración (1.18): el vídeo de la app o, si no lo hay, la animación propia, con los mismos mandos. `compact` deja
 * solo la imagen, que se para y sigue con un toque. Ampliar no crea otra copia: es el mismo visor en primer plano, así que abrirlo
 * en mitad del entrenamiento no toca las series, el descanso ni lo que estuviera a medio escribir.
 */
export function DemoStage({ exerciseId, compact }: { exerciseId: string; compact?: boolean }) {
  const name = getExercise(exerciseId)?.name ?? ''
  const clip = clipForExercise(exerciseId)
  const motion = !clip && hasMotion(exerciseId)
  const handle = useRef<StageHandle>(null)
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(1)
  const [loop, setLoop] = useState(true)
  const [pos, setPos] = useState<0 | 1 | undefined>()
  const [turn, setTurn] = useState(0)
  const [full, setFull] = useState(false)
  const stills = positionsFor(exerciseId)
  const ends = clip ? stills.length === 2 : motion && !CYCLIC.has(exerciseId)

  // En primer plano con «popover» (por encima de cualquier hoja abierta); donde no exista, fijo a toda la pantalla.
  useEffect(() => {
    const el = box.current
    if (!full || !el) return
    const top = typeof el.showPopover === 'function'
    if (top) { el.setAttribute('popover', 'manual'); el.showPopover() }
    el.querySelector<HTMLElement>('.viewer-close')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setFull(false) }
      if (e.key !== 'Tab') return
      const f = [...el.querySelectorAll<HTMLElement>('button')], i = f.indexOf(document.activeElement as HTMLElement)
      if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus() }
    }
    const over = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = over
      if (top && el.isConnected) { el.hidePopover(); el.removeAttribute('popover') }
      opener.current?.focus({ preventScroll: true })
    }
  }, [full])

  const go = (p: 0 | 1) => { handle.current?.pause(); setPos(pos === p ? undefined : p) }
  const toggle = () => {
    if (pos !== undefined) { setPos(undefined); handle.current?.play(); return }
    if (playing) handle.current?.pause(); else handle.current?.play()
  }
  const told = (on: boolean) => { setPlaying(on); if (on) setPos(undefined) }
  const common = { name, rate, loop, onPlaying: told, handle }
  const stage = clip
    ? <ExerciseClip key={exerciseId} clip={clip} {...common} still={pos === undefined ? undefined : assetUrl(stills[pos])} />
    : motion ? (
        <MotionCanvas wait={<div className="clip motion" aria-hidden />} key={exerciseId} exerciseId={exerciseId} {...common} phase={pos} turn={TURNS[turn].deg} wide={full} />
    ) : null
  if (!stage) return null
  if (compact) return stage
  return (
    <div className="viewer" ref={box} data-full={full || undefined} role={full ? 'dialog' : undefined} aria-modal={full || undefined} aria-label={full ? `Demostración de ${name}` : undefined}>
      {full && <div className="viewer-head"><strong className="grow">{name}</strong><button className="icon-btn viewer-close" onClick={() => setFull(false)} aria-label="Cerrar la vista ampliada"><X /></button></div>}
      {stage}
      <div className="viewer-bar" role="group" aria-label="Mandos de la demostración">
        <button className="vb" onClick={toggle} aria-label={playing && pos === undefined ? 'Pausa' : 'Reproducir'}>{playing && pos === undefined ? <Pause aria-hidden /> : <Play aria-hidden />}</button>
        {ends && <button className="vb text" aria-pressed={pos === 0} onClick={() => go(0)}>Inicio</button>}
        {ends && <button className="vb text" aria-pressed={pos === 1} onClick={() => go(1)}>Final</button>}
        <button className="vb text num" onClick={() => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length])} aria-label={`Velocidad ${rateText(rate)}. Cambiar`}>{rateText(rate)}</button>
        <button className="vb" aria-pressed={loop} onClick={() => setLoop(!loop)} aria-label="Repetir en bucle"><Repeat aria-hidden /></button>
        {motion && <button className="vb" onClick={() => setTurn((turn + 1) % TURNS.length)} aria-label={`Vista ${TURNS[turn].name}. Girar`}><Rotate3d aria-hidden /></button>}
        <button className="vb" ref={opener} aria-pressed={full} onClick={() => setFull(!full)} aria-label={full ? 'Reducir' : 'Pantalla completa'}><Maximize2 aria-hidden /></button>
      </div>
    </div>
  )
}
