import { Play, RotateCcw, WifiOff } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { assetUrl, type ExerciseClip as Clip } from '../../domain/catalog/media'
import { useOnline, useReducedMotion } from '../hooks'

/** Lo que el visor puede pedir a lo que se esté viendo, sea vídeo o animación. */
export interface StageHandle { play: () => void; pause: () => void }
export interface StageProps {
  name: string
  rate?: number
  loop?: boolean
  onPlaying?: (on: boolean) => void
  handle?: Ref<StageHandle>
}

/**
 * Vídeo corto de la app: en bucle, sin sonido y dentro de la página. Arranca solo (salvo con «reducir movimiento») y un
 * toque lo para o lo sigue. Debajo está siempre su primera imagen, por si tarda o el móvil no deja arrancarlo solo.
 */
export function ExerciseClip({ clip, name, rate = 1, loop = true, onPlaying, handle, still }: StageProps & { clip: Clip; /** Imagen fija que se enseña encima: la del inicio o la del final. */ still?: string }) {
  const reduced = useReducedMotion()
  const online = useOnline()
  const video = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState<'red' | 'formato' | null>(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [poster, setPoster] = useState(true)
  const [late, setLate] = useState(false)
  const [n, setN] = useState(0)
  const file = assetUrl(clip.file)

  useEffect(() => {
    let on = true
    let local: string | null = null
    setFailed(null)
    // Se pide entero y se reproduce como archivo del teléfono: así sale de lo guardado sin depender de que cada navegador
    // sepa pedirle trozos de vídeo a la caché.
    fetch(file)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob() })
      .then((b) => {
        if (!on) return
        local = URL.createObjectURL(b.type.startsWith('video/') ? b : new Blob([b], { type: 'video/mp4' }))
        setSrc(local)
      })
      .catch(() => { if (on) setFailed('red') })
    return () => { on = false; if (local) URL.revokeObjectURL(local) }
  }, [file, n])

  // Al volver la conexión se vuelve a intentar solo.
  const again = failed === 'red' && online
  useEffect(() => {
    if (!again) return
    const t = window.setTimeout(() => setN((x) => x + 1), 1500)
    return () => window.clearTimeout(t)
  }, [again])

  const start = () => {
    const v = video.current
    if (!v) return
    v.defaultMuted = true
    v.muted = true
    void v.play().catch(() => undefined)
  }
  useImperativeHandle(handle, () => ({ play: start, pause: () => video.current?.pause() }))
  // El iPhone no carga imágenes del vídeo hasta que se le pide reproducir, y con el ahorro de batería no lo deja arrancar
  // solo. Por eso se pide en cuanto está el archivo, sin esperar a que avise, y si no arranca se enseña el botón.
  useEffect(() => {
    setLate(false)
    if (!src) return
    if (!reduced) start()
    const t = window.setTimeout(() => setLate(true), 900)
    return () => window.clearTimeout(t)
  }, [src, reduced])
  // El iPhone vuelve a la velocidad normal cada vez que carga el archivo: se fijan las dos.
  useEffect(() => {
    const v = video.current
    // Al cambiar la velocidad, WebKit le quitaba el silencio. Los vídeos no llevan sonido, pero así tampoco paran la música.
    if (v) { v.defaultPlaybackRate = rate; v.playbackRate = rate; v.muted = true }
  }, [rate, src])
  const tell = (on: boolean) => { setPlaying(on); onPlaying?.(on) }
  const broke = () => {
    // Si el archivo local no arranca, se prueba una vez con la dirección normal antes de rendirse.
    if (src && src !== file) setSrc(file)
    else setFailed('formato')
  }
  return (
    <div className="stack-sm" style={{ gap: 4 }}>
      <div className="clip" role="group" aria-label={`Vídeo: ${name}`} data-playing={playing}>
        {poster && <img src={assetUrl(clip.poster)} alt={`${name}, en vídeo`} onError={() => setPoster(false)} draggable={false} />}
        {src && failed !== 'formato' && (
          <video
            ref={video}
            src={src}
            muted
            onVolumeChange={(e) => { if (!e.currentTarget.muted) e.currentTarget.muted = true }}
            loop={loop}
            playsInline
            autoPlay={!reduced}
            disablePictureInPicture
            preload="auto"
            style={{ opacity: ready ? 1 : 0 }}
            onLoadedData={() => { setReady(true); if (video.current) video.current.playbackRate = rate; if (!reduced) start() }}
            onPlaying={() => { setReady(true); tell(true) }}
            onPause={() => tell(false)}
            onEnded={() => tell(false)}
            onError={broke}
            aria-hidden
          />
        )}
        {still && <img className="clip-still" src={still} alt="" draggable={false} />}
        {src && !failed && (
          <button className="clip-tap" onClick={() => (playing ? video.current?.pause() : start())} aria-label={playing ? 'Parar el vídeo' : 'Ver el vídeo'}>
            {!playing && !still && (ready || late || reduced) && <span><Play aria-hidden /></span>}
          </button>
        )}
      </div>
      {clip.note && <span className="tiny muted">{clip.note}</span>}
      {failed === 'red' && (
        <span className="tiny muted row" role="status" style={{ gap: 6 }}>
          <WifiOff size={14} aria-hidden />
          <span className="grow">{online ? 'No se pudo cargar el vídeo.' : 'Sin conexión y este vídeo no está guardado. Ábrelo una vez con conexión y se queda.'}</span>
          {online && <button className="btn ghost small" onClick={() => setN(n + 1)}><RotateCcw size={14} aria-hidden /> Reintentar</button>}
        </span>
      )}
      {failed === 'formato' && <span className="tiny muted" role="status">Este navegador no puede reproducir el vídeo.</span>}
    </div>
  )
}
