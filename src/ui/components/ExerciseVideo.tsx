import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, Play, Search, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../data/db'
import { getExercise } from '../../domain/catalog'
import { externalDemoFor, muscleWikiUrl, videoSearchUrl } from '../../domain/catalog/external'
import { youTubeEmbedUrl, youTubeId } from '../../domain/catalog/media'
import { useOnline } from '../hooks'
import { useConfirm, useToast } from './overlay'

/** Clave del vídeo propio: uno por ejercicio, va en las copias. */
export const ownVideoKey = (exerciseId: string) => `video-${exerciseId}`

/**
 * Vídeo de un ejercicio, igual en la ficha y durante el entrenamiento. Orden: «Mi vídeo» (el que haya puesto la persona),
 * «Ver vídeo» (dentro de la app o en MuscleWiki) y «Buscar vídeo». No se pide nada a YouTube hasta que se pulsa.
 */
export function ExerciseVideo({ exerciseId }: { exerciseId: string }) {
  const ex = getExercise(exerciseId)
  const online = useOnline()
  const toast = useToast()
  const confirm = useConfirm()
  const links = useLiveQuery(() => db().userMedia.where('exerciseId').equals(exerciseId).filter((m) => m.kind === 'link').toArray(), [exerciseId], [])
  const [playing, setPlaying] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [url, setUrl] = useState('')
  if (!ex) return null
  const key = ownVideoKey(exerciseId)
  // El propio manda; los ejercicios creados antes de la 1.7 pueden tener un enlace guardado con otra clave.
  const own = links.find((m) => m.id === key) ?? [...links].sort((a, b) => b.createdAt - a.createdAt)[0]
  const ownId = own ? youTubeId(own.value) : null
  const demo = externalDemoFor(exerciseId)
  const wiki = muscleWikiUrl(exerciseId)
  const demoId = demo?.videoUrl ? youTubeId(demo.videoUrl) : null
  const page = wiki ?? demo?.pageUrl ?? null
  const typed = youTubeId(url)
  const save = async () => {
    if (!typed) return
    await db().transaction('rw', db().userMedia, async () => {
      if (own && own.id !== key) await db().userMedia.delete(own.id)
      await db().userMedia.put({ id: key, exerciseId, kind: 'link', value: `https://www.youtube.com/watch?v=${typed}`, createdAt: Date.now() })
    })
    setEditing(false)
    setPlaying(null)
    toast('Vídeo guardado')
  }
  const remove = async () => {
    if (!own || !(await confirm({ title: '¿Quitar tu vídeo?', body: 'Se quita solo el enlace de este ejercicio.', confirm: 'Quitar', danger: true }))) return
    await db().userMedia.delete(own.id)
    setEditing(false)
    setPlaying(null)
    toast('Vídeo quitado')
  }
  const offline = <span className="row small muted" style={{ justifyContent: 'center' }}><WifiOff size={16} aria-hidden /> Sin conexión: los vídeos no se pueden ver</span>
  return (
    <section className="stack-sm" aria-label={`Vídeo de ${ex.name}`}>
      {playing && online && (
        <>
          <div className="demo" style={{ aspectRatio: '16 / 9' }}>
            <iframe
              src={youTubeEmbedUrl(playing)}
              title={`Vídeo: ${ex.name}`}
              style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <a className="tiny" href={`https://www.youtube.com/watch?v=${playing}`} target="_blank" rel="noopener noreferrer">¿No carga? Ábrelo en YouTube</a>
        </>
      )}
      {!online ? offline : !playing && (
        <div className="stack-sm">
          {own && (ownId
            ? <button className="btn primary block" onClick={() => setPlaying(ownId)}><Play size={18} aria-hidden /> Mi vídeo</button>
            : <a className="btn primary block" href={own.value} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden /> Mi vídeo</a>)}
          {demoId
            ? <button className={`btn block ${own ? 'soft' : 'primary'}`} onClick={() => setPlaying(demoId)}><Play size={18} aria-hidden /> Ver vídeo</button>
            : page && <a className={`btn block ${own ? 'soft' : 'primary'}`} href={page} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden /> Ver vídeo</a>}
          {(demoId || page) && <span className="tiny muted center">{demoId ? `${demo?.author}, en inglés` : wiki ? 'En MuscleWiki' : `En la web de ${demo?.author}, en inglés`}</span>}
        </div>
      )}
      <div className="row" style={{ gap: 6 }}>
        {online && <a className={`btn small grow ${own || demoId || page ? 'ghost' : 'soft'}`} href={videoSearchUrl(ex.name)} target="_blank" rel="noopener noreferrer"><Search size={16} aria-hidden /> Buscar vídeo</a>}
        <button className="btn ghost small grow" aria-expanded={editing} onClick={() => { setUrl(''); setEditing(!editing) }}>{own ? 'Cambiar mi vídeo' : 'Poner mi vídeo'}</button>
      </div>
      {editing && (
        <div className="card flat stack-sm" style={{ background: 'var(--surface-2)' }}>
          <span className="small">En YouTube: Compartir → Copiar enlace. Pégalo aquí.</span>
          <input className="input" type="url" inputMode="url" autoComplete="off" placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Enlace de YouTube" />
          {url.trim() && !typed && <span className="small" role="alert">Ese enlace no es de un vídeo de YouTube.</span>}
          <div className="row">
            <button className="btn primary small" disabled={!typed} onClick={() => void save()}>Guardar vídeo</button>
            {own && <button className="btn ghost danger small" onClick={() => void remove()}>Quitar mi vídeo</button>}
          </div>
        </div>
      )}
    </section>
  )
}
