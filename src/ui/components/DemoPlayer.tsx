import { useLiveQuery } from 'dexie-react-hooks'
import { Image as ImageIcon, Pause, Play, TriangleAlert, WifiOff } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../../data/db'
import { getExercise } from '../../domain/catalog'
import { APPROX_REFERENCE } from '../../domain/catalog/exercises'
import { assetUrl, mediaForExercise } from '../../domain/catalog/media'
import type { MediaItem } from '../../domain/types'
import { useOnline, useReducedMotion } from '../hooks'
import { ExerciseVideo } from './ExerciseVideo'

/** La última imagen propia de un ejercicio. */
export async function ownImage(exerciseId: string) {
  const list = await db().userMedia.where('exerciseId').equals(exerciseId).filter((m) => m.kind === 'image').sortBy('createdAt')
  return list[list.length - 1]
}

/**
 * Cómo se hace un ejercicio: dibujo (disponible sin conexión) y debajo el vídeo. Los dibujos de línea se animan alternando
 * posiciones; los de RepDB enseñan «Inicio» y «Final» lado a lado, porque la vista cambia de uno a otro.
 */
export function DemoPlayer({ exerciseId, onOpenReference }: { exerciseId: string; onOpenReference?: (id: string) => void }) {
  return (
    <div className="stack-sm">
      <Drawing exerciseId={exerciseId} onOpenReference={onOpenReference} />
      <ExerciseVideo key={exerciseId} exerciseId={exerciseId} />
    </div>
  )
}

function Drawing({ exerciseId, onOpenReference }: { exerciseId: string; onOpenReference?: (id: string) => void }) {
  const ex = getExercise(exerciseId)
  const media = mediaForExercise(exerciseId)
  const image = useLiveQuery(() => ownImage(exerciseId), [exerciseId])
  if (media?.frames?.length) {
    const frames = media.frames.map(assetUrl)
    return media.provider === 'repdb'
      ? <Positions key={exerciseId} frames={frames} name={ex?.name ?? ''} />
      : <FramesPlayer key={exerciseId} frames={frames} durations={media.frameDurationsMs ?? null} colored={!!media.colored} name={ex?.name ?? ''} media={media} />
  }
  if (image) return <div className="demo"><div className="stage"><img src={image.value} alt={`Imagen propia de ${ex?.name ?? 'ejercicio'}`} style={{ filter: 'none' }} /></div></div>
  const ref = APPROX_REFERENCE[exerciseId]
  return (
    <div className="row small muted" role="status">
      <ImageIcon size={18} aria-hidden />
      <span className="grow">{ex?.custom ? 'Sin dibujo. Puedes añadir una imagen en su ficha.' : 'No hay dibujo de este ejercicio.'}</span>
      {ref && onOpenReference && <button className="btn small soft" onClick={() => onOpenReference(ref)}>Ver uno parecido</button>}
    </div>
  )
}

/** Crédito corto bajo el dibujo; la licencia completa está en Ajustes → Créditos. */
function Credit({ media }: { media?: MediaItem }) {
  if (!media) return <div className="credit"><a href="https://repdb.co/" target="_blank" rel="noreferrer">Exercise data by RepDB (repdb.co)</a></div>
  return <div className="credit">Dibujo: <a href={media.sourceUrl} target="_blank" rel="noreferrer">{media.author}</a>, <a href={media.licenseUrl} target="_blank" rel="noreferrer">{media.license}</a></div>
}

function Broken({ retry }: { retry: () => void }) {
  const online = useOnline()
  return (
    <div className="note warn" role="status">
      {online ? <TriangleAlert aria-hidden /> : <WifiOff aria-hidden />}
      <div className="stack-sm">
        <strong>No se pudo cargar el dibujo</strong>
        <span>{online ? 'Las instrucciones de abajo siguen disponibles.' : 'Sin conexión y este dibujo no está guardado.'}</span>
        <button className="btn small soft" onClick={retry}>Reintentar</button>
      </div>
    </div>
  )
}

/** Una o dos posiciones fijas. Una sola imagen no se duplica. */
function Positions({ frames, name }: { frames: string[]; name: string }) {
  const [failed, setFailed] = useState(false)
  const [n, setN] = useState(0)
  if (failed) return <Broken retry={() => { setFailed(false); setN(n + 1) }} />
  const labels = frames.length === 1 ? [null] : ['Inicio', 'Final']
  return (
    <div className="demo" role="group" aria-label={`Dibujo: ${name}`}>
      <div className="frames-static" style={frames.length === 1 ? { gridTemplateColumns: 'minmax(0, 260px)', justifyContent: 'center' } : undefined}>
        {frames.map((f, i) => (
          <figure key={`${f}-${n}`}>
            <img className="frame" src={f} alt={labels[i] ? `${name}: ${labels[i]?.toLowerCase()}` : name} style={{ width: '100%', aspectRatio: '1', objectFit: 'contain', display: 'block', filter: 'none' }} onError={() => setFailed(true)} draggable={false} />
            {labels[i] && <figcaption>{labels[i]}</figcaption>}
          </figure>
        ))}
      </div>
      <Credit />
    </div>
  )
}

/** Dibujo de línea: alterna las posiciones (dos con fundido; secuencias con la duración de cada fotograma). */
function FramesPlayer({ frames, durations, colored, name, media }: { frames: string[]; durations: number[] | null; colored: boolean; name: string; media: MediaItem }) {
  const reduced = useReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [idx, setIdx] = useState(0)
  const [failed, setFailed] = useState<Set<number>>(new Set())
  // Dos posiciones (Everkinetic): fundido suave. Secuencias (Commons): cada fotograma con su duración, sin fundido.
  const phase = 1150
  const frameMs = durations ? durations[idx] ?? 400 : phase
  useEffect(() => {
    if (!playing || frames.length < 2) return
    const id = window.setTimeout(() => setIdx((i) => (i + 1) % frames.length), frameMs)
    return () => window.clearTimeout(id)
  }, [playing, frameMs, idx, frames.length])
  const allFailed = failed.size >= frames.length
  const imgFilter = colored ? 'none' : 'var(--demo-filter)'
  const labels = useMemo(
    () => frames.map((_, i) => (frames.length === 1 ? 'Posición mantenida' : frames.length === 2 ? (i === 0 ? 'Posición A' : 'Posición B') : durations ? `Fotograma ${i + 1} de ${frames.length}` : `Posición ${i + 1}`)),
    [frames, durations],
  )
  if (allFailed) return <Broken retry={() => setFailed(new Set())} />
  if (frames.length === 1) {
    return (
      <div className="demo" role="group" aria-label={`Demostración: ${name}`}>
        <div className="stage">
          <img src={frames[0]} alt={`${name}: posición mantenida`} style={{ filter: imgFilter }} onError={() => setFailed(new Set([0]))} draggable={false} />
        </div>
        <Credit media={media} />
      </div>
    )
  }
  if (reduced && !playing) {
    return (
      <div className="demo">
        <div className="frames-static" style={{ padding: 8 }}>
          {frames.map((f, i) => (
            <figure key={f}>
              <img src={f} alt={`${name}: ${labels[i]}`} style={{ width: '100%', aspectRatio: '1', objectFit: 'contain', filter: imgFilter }} onError={() => setFailed((s) => new Set(s).add(i))} />
              <figcaption>{labels[i]}</figcaption>
            </figure>
          ))}
        </div>
        <div className="controls">
          <button className="btn small soft" onClick={() => setPlaying(true)}>
            <Play size={18} /> Animar
          </button>
          <span className="tiny muted grow">Movimiento reducido activado: se muestran las posiciones.</span>
        </div>
        <Credit media={media} />
      </div>
    )
  }
  return (
    <div className="demo" role="group" aria-label={`Demostración animada: ${name}`}>
      <div className="stage" style={{ ['--fade' as string]: durations ? '0ms' : `${Math.round(phase * 0.42)}ms` }}>
        {frames.map((f, i) => (
          <img
            key={f}
            className="frame"
            src={f}
            alt={i === idx ? `${name}: ${labels[i]}` : ''}
            aria-hidden={i !== idx}
            style={{ opacity: i === idx ? 1 : 0, filter: imgFilter }}
            onError={() => setFailed((s) => new Set(s).add(i))}
            draggable={false}
          />
        ))}
      </div>
      <div className="controls">
        <button className="icon-btn soft" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pausar' : 'Reproducir'}>
          {playing ? <Pause /> : <Play />}
        </button>
        <span className="small muted grow" aria-live="polite">{playing ? '' : labels[idx]}</span>
      </div>
      <Credit media={media} />
    </div>
  )
}
