import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { assetUrl, mediaForExercise, positionsFor } from '../../domain/catalog/media'
import { ownImage } from '../ownImage'

/** Imagen pequeña: la del final del movimiento. Sin imagen (o si no está guardada y no hay conexión), siempre el mismo icono. */
export function Thumb({ exerciseId }: { exerciseId: string }) {
  const m = mediaForExercise(exerciseId)
  const own = useLiveQuery(async () => (mediaForExercise(exerciseId) ? undefined : (await ownImage(exerciseId))?.value), [exerciseId])
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    if (!broken) return
    const retry = () => setBroken(false)
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [broken])
  const last = positionsFor(exerciseId).at(-1)
  const src = last ? assetUrl(last) : own
  return (
    <div className="demo-thumb" aria-hidden>
      {src && !broken ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} data-line={m?.colored || own ? undefined : ''} style={m?.colored || own ? { filter: 'none', padding: 0 } : undefined} /> : <Dumbbell size={20} strokeWidth={1.6} />}
    </div>
  )
}
