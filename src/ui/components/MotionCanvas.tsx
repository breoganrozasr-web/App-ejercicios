import { Play } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { getExercise } from '../../domain/catalog'
import { anatomyOf } from '../../domain/catalog/anatomy'
import { MOTIONS } from '../../domain/motion/poses'
import { fitView, paint, type Cam, type Theme } from '../../domain/motion/paint'
import { useReducedMotion } from '../hooks'
import type { StageProps } from './ExerciseClip'

/** Segundos de una repetición si la animación no dice otra cosa. */
const SEC = 3.4

const hex = (css: string, fallback: string): string => {
  const s = css.trim()
  if (/^#[0-9a-f]{6}$/i.test(s)) return s
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`
  const m = s.match(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/)
  return m ? `#${[m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('')}` : fallback
}
/** Los colores salen del tema y del color de acento que haya elegido la persona. */
function themeOf(el: Element): Theme {
  const css = getComputedStyle(el), v = (n: string, f: string) => hex(css.getPropertyValue(n), f)
  const bg = v('--surface-2', '#f4f1ec'), dark = parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16) < 380
  const accent = v('--accent', '#d24a12')
  return dark
    ? { body: '#8d9299', edge: 'rgba(0,0,0,.45)', main: accent, help: accent, steel: '#6d737b', pad: '#3d4249', wood: '#6b5138', shadow: 'rgba(0,0,0,.35)', ink: '#c9cdd2', band: '#5fd0a5' }
    : { body: '#cfc9c0', edge: 'rgba(40,34,28,.38)', main: accent, help: accent, steel: '#9b9891', pad: '#3d3a37', wood: '#b98d5f', shadow: 'rgba(40,34,28,.12)', ink: '#4a4642', band: '#0f8a63' }
}

/**
 * Animación de un ejercicio dibujada en el móvil (1.18): un muñeco con proporciones fijas que hace la repetición entera. No se
 * descarga ningún vídeo. Se gira arrastrando de lado; el dedo hacia arriba o hacia abajo sigue moviendo la página.
 */
export default function MotionCanvas({ exerciseId, name, rate = 1, loop = true, onPlaying, handle, phase, turn = 0, wide }: StageProps & { exerciseId: string; /** Punto fijo que se enseña: 0 al empezar, 1 al final. */ phase?: 0 | 1; /** Giro añadido a la vista de siempre, en grados. */ turn?: number; wide?: boolean }) {
  const m = MOTIONS[exerciseId]
  const reduced = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(!reduced)
  const at = useRef(0)
  const drag = useRef(0)
  const [, redraw] = useState(0)
  const live = useRef({ playing, rate, loop, phase, turn })
  live.current = { playing, rate, loop, phase, turn }
  const set = (on: boolean) => { if (on && !live.current.loop && at.current >= 1) at.current = 0; setPlaying(on); onPlaying?.(on) }
  useImperativeHandle(handle, () => ({ play: () => set(true), pause: () => set(false) }))
  useEffect(() => { onPlaying?.(!reduced); if (reduced) setPlaying(false) }, [reduced])
  // Al cambiar de vista se vuelve a la preparada: lo que se había girado con el dedo se suma solo hasta ese momento.
  useEffect(() => { drag.current = 0 }, [turn])

  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g || !m) return
    const ex = getExercise(exerciseId)
    const roles = ex ? anatomyOf(ex).roles : {}
    let raf = 0, last = 0, count = 0, th = themeOf(el), seen = true, was = ''
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((l) => { seen = l[0].isIntersecting })
    io?.observe(el)
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const s = live.current, dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      if (!seen || document.hidden) return
      if (s.playing && s.phase === undefined) {
        at.current += (dt * s.rate) / (m.sec ?? SEC)
        if (at.current >= 1) { if (s.loop) at.current %= 1; else { at.current = 1; set(false) } }
      }
      if (count++ % 45 === 0) th = themeOf(el)
      const r = el.getBoundingClientRect(), k = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k)
      if (!w || !h) return
      const p = s.phase === undefined ? Math.min(0.99999, at.current) : s.phase === 0 ? 0 : m.cut ? 0.85 : 0.5
      const cam: Cam = { yaw: (m.view ?? -25) + s.turn + drag.current, pitch: 7 }
      const key = `${p.toFixed(4)} ${cam.yaw} ${w} ${h} ${th.main}${th.body}`
      if (key === was) return
      was = key
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h }
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, w, h)
      g.setTransform(k, 0, 0, k, 0, 0)
      paint(g, m, p, cam, fitView(m, cam, r.width, r.height), roles, th)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); io?.disconnect() }
  }, [exerciseId, m])

  const from = useRef<{ x: number; yaw: number; moved: boolean } | null>(null)
  if (!m) return null
  return (
    <div className="clip motion" data-wide={wide || undefined} role="group" aria-label={`Animación: ${name}`} data-playing={playing}>
      <canvas ref={canvas} role="img" aria-label={`${name}, animación${m.say ? `: ${m.say}` : ''}`} />
      <button
        className="clip-tap"
        aria-label={playing ? 'Parar la animación' : 'Ver la animación'}
        onPointerDown={(e) => { from.current = { x: e.clientX, yaw: drag.current, moved: false } }}
        onPointerMove={(e) => {
          const f = from.current
          if (!f || (!f.moved && Math.abs(e.clientX - f.x) < 8)) return
          f.moved = true
          drag.current = f.yaw + (e.clientX - f.x) * 0.6
          redraw((x) => x + 1)
        }}
        onPointerCancel={() => { from.current = null }}
        onPointerLeave={() => { if (from.current && !from.current.moved) from.current = null }}
        onClick={() => { const f = from.current; from.current = null; if (!f?.moved) set(!playing) }}
      >
        {!playing && phase === undefined && <span><Play aria-hidden /></span>}
      </button>
    </div>
  )
}
