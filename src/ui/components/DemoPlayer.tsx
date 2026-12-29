import { useLiveQuery } from 'dexie-react-hooks'
import { Image as ImageIcon, TriangleAlert, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../data/db'
import { getExercise } from '../../domain/catalog'
import { assetUrl, clipForExercise, mediaForExercise, positionsFor } from '../../domain/catalog/media'
import { hasMotion } from '../../domain/motion/ids'
import { useOnline } from '../hooks'
import { DemoStage, hasStage } from './DemoStage'
import { ExerciseVideo } from './ExerciseVideo'

/** La última imagen propia de un ejercicio. */
export async function ownImage(exerciseId: string) {
  const list = await db().userMedia.where('exerciseId').equals(exerciseId).filter((m) => m.kind === 'image').sortBy('createdAt')
  return list[list.length - 1]
}

/**
 * Cómo se hace un ejercicio: el vídeo corto de la app y, debajo, las imágenes de «Inicio» y «Final». Todo dentro de la app
 * y disponible sin conexión una vez guardado. `compact` (una cosa por pantalla al entrenar) enseña solo lo primero que haya.
 */
export function DemoPlayer({ exerciseId, compact }: { exerciseId: string; compact?: boolean }) {
  if (compact) {
    return (
      <div className="stack-sm" style={{ gap: 4 }}>
        {hasStage(exerciseId) ? <DemoStage key={exerciseId} exerciseId={exerciseId} compact /> : <Positions key={exerciseId} exerciseId={exerciseId} />}
        <Credits exerciseId={exerciseId} only={hasStage(exerciseId) ? 'clip' : 'image'} />
      </div>
    )
  }
  return (
    <ExerciseVideo key={exerciseId} exerciseId={exerciseId}>
      <Positions exerciseId={exerciseId} />
      <Credits exerciseId={exerciseId} />
    </ExerciseVideo>
  )
}

/** Crédito corto bajo el vídeo y las imágenes; la licencia completa está en Ajustes → Versión y créditos. */
function Credits({ exerciseId, only }: { exerciseId: string; only?: 'clip' | 'image' }) {
  const clip = only === 'image' ? undefined : clipForExercise(exerciseId)
  const media = only === 'clip' ? undefined : mediaForExercise(exerciseId)
  const motion = only !== 'image' && !clip && hasMotion(exerciseId)
  if (!clip && !media && !motion) return null
  const link = (text: string, to: string) => <a href={to} target="_blank" rel="noreferrer">{text}</a>
  return (
    <p className="credit">
      {clip && <span>Vídeo: {link(clip.author, clip.sourceUrl)}, {link(clip.license, clip.licenseUrl)}, recortado.</span>}
      {motion && <span>Animación: dibujo propio de Forja, no revisado por un entrenador.</span>}
      {(clip || motion) && media && media.provider !== 'forja' && ' '}
      {media && media.provider !== 'forja' && (media.provider === 'repdb'
        ? <span>Dibujos: {link('Exercise data by RepDB (repdb.co)', 'https://repdb.co/')}.</span>
        : <span>{media.provider === 'wger' ? 'Fotos' : 'Dibujos'}: {link(media.author, media.sourceUrl)}, {link(media.license, media.licenseUrl)}.</span>)}
    </p>
  )
}

/** Imágenes de «Inicio» y «Final», una al lado de la otra. Una postura que se mantiene lleva una sola. */
function Positions({ exerciseId }: { exerciseId: string }) {
  const ex = getExercise(exerciseId)
  const name = ex?.name ?? ''
  const media = mediaForExercise(exerciseId)
  const frames = positionsFor(exerciseId)
  const image = useLiveQuery(() => ownImage(exerciseId), [exerciseId])
  const online = useOnline()
  const [failed, setFailed] = useState(false)
  const [n, setN] = useState(0)
  if (!frames.length) {
    // Con animación propia ya se ve el principio y el final en el visor.
    if (hasMotion(exerciseId)) return null
    if (image) return <div className="demo"><div className="stage"><img src={image.value} alt={`Imagen propia de ${name || 'ejercicio'}`} style={{ filter: 'none' }} /></div></div>
    return (
      <div className="row small muted" role="status">
        <ImageIcon size={18} aria-hidden />
        <span className="grow">{ex?.custom ? 'Sin imagen. Puedes añadir una en su ficha.' : 'No hay imágenes de este ejercicio.'}</span>
      </div>
    )
  }
  if (failed) {
    return (
      <div className="note warn" role="status">
        {online ? <TriangleAlert aria-hidden /> : <WifiOff aria-hidden />}
        <div className="stack-sm">
          <strong>No se pudieron cargar las imágenes</strong>
          <span>{online ? 'Las instrucciones de abajo siguen disponibles.' : 'Sin conexión y estas no están guardadas.'}</span>
          <button className="btn small soft" onClick={() => { setFailed(false); setN(n + 1) }}>Reintentar</button>
        </div>
      </div>
    )
  }
  const one = frames.length === 1
  return (
    <div className="demo" role="group" aria-label={`${one ? 'Imagen' : 'Inicio y final'}: ${name}`}>
      <div className="frames-static" data-one={one || undefined}>
        {frames.map((f, i) => {
          const label = one ? null : i === 0 ? 'Inicio' : 'Final'
          return (
            <figure key={`${f}-${n}`}>
              <img className="frame" src={assetUrl(f)} alt={label ? `${name}: ${label.toLowerCase()}` : name} data-colored={media?.colored || undefined} onError={() => setFailed(true)} draggable={false} />
              {label && <figcaption>{label}</figcaption>}
            </figure>
          )
        })}
      </div>
    </div>
  )
}
