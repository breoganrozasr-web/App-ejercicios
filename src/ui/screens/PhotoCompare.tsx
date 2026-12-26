import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, MoveHorizontal, RotateCcw } from 'lucide-react'
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { PhotoPose, ProgressPhoto } from '../../domain/types'
import { formatDateShort } from '../../domain/util'
import { Segmented } from '../components/inputs'

const START = { split: 50, zoom: 1, px: 0, py: 0, bx: 0, by: 0, bs: 1 }

/**
 * Comparar dos fotos (M13), lado a lado o con deslizador. Solo mueve cómo se ven: los archivos no se tocan, nada se guarda y
 * la app no saca ninguna conclusión de ellas.
 */
export function PhotoCompare({ photos, pose, poses, onPose }: { photos: ProgressPhoto[]; pose: PhotoPose; poses: { value: PhotoPose; label: string }[]; onPose: (p: PhotoPose) => void }) {
  const list = photos.filter((p) => p.pose === pose).sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1))
  const [ids, setIds] = useState<[string, string] | null>(null)
  const [mode, setMode] = useState<'slide' | 'side'>('slide')
  const [tool, setTool] = useState<'see' | 'align'>('see')
  const [v, setV] = useState(START)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; from: typeof START; split: boolean } | null>(null)
  const a = list.find((p) => p.id === ids?.[0]) ?? list[0]
  const b = list.find((p) => p.id === ids?.[1]) ?? list[list.length - 1]
  const lim = (n: number, m: number) => Math.max(-m, Math.min(m, n))
  if (list.length < 2) {
    return (
      <div className="stack">
        <Segmented label="Postura" value={pose} onChange={onPose} options={poses} />
        <p className="small muted">Hacen falta dos fotos de esta postura.</p>
      </div>
    )
  }
  const down = (e: PointerEvent) => {
    const onHandle = !!(e.target as Element).closest('.pc-handle')
    if (tool === 'see' && !onHandle && v.zoom === 1) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, from: v, split: onHandle }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    const r = box.current?.getBoundingClientRect()
    if (!d || !r) return
    const [dx, dy] = [((e.clientX - d.x) / r.width) * 100, ((e.clientY - d.y) / r.height) * 100]
    if (d.split) setV({ ...v, split: Math.max(2, Math.min(98, d.from.split + dx)) })
    else if (tool === 'align') setV({ ...v, bx: lim(d.from.bx + dx / v.zoom, 40), by: lim(d.from.by + dy / v.zoom, 40) })
    else { const m = (v.zoom - 1) * 50; setV({ ...v, px: lim(d.from.px + dx, m), py: lim(d.from.py + dy, m) }) }
  }
  const up = () => { drag.current = null }
  const both = `translate(${v.px}%, ${v.py}%) scale(${v.zoom})`
  const styleA: CSSProperties = { transform: both }
  const styleB: CSSProperties = { transform: `${both} translate(${v.bx}%, ${v.by}%) scale(${v.bs})` }
  const nudge = (x: number, y: number) => setV((o) => ({ ...o, bx: lim(o.bx + x, 40), by: lim(o.by + y, 40) }))
  const pick = (i: 0 | 1, id: string) => { setIds(i ? [a.id, id] : [id, b.id]); setV(START) }
  const alt = (p: ProgressPhoto) => `Foto del ${formatDateShort(p.date)}`
  return (
    <div className="stack">
      <Segmented label="Postura" value={pose} onChange={(p) => { onPose(p); setIds(null); setV(START) }} options={poses} />
      <div className="row">
        {([a, b] as const).map((p, i) => (
          <label key={i} className="field grow"><span className="small">{i ? 'Después' : 'Antes'}</span><select className="input" value={p.id} onChange={(e) => pick(i as 0 | 1, e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{formatDateShort(x.date)}</option>)}</select></label>
        ))}
      </div>
      <Segmented label="Cómo compararlas" value={mode} onChange={setMode} options={[{ value: 'slide', label: 'Con deslizador' }, { value: 'side', label: 'Lado a lado' }]} />
      {mode === 'slide' ? (
        <div ref={box} className={`pc${tool === 'align' || v.zoom > 1 ? ' grab' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <img src={a.dataUrl} alt={alt(a)} style={styleA} draggable={false} />
          <div className="pc-top" style={{ clipPath: `inset(0 0 0 ${v.split}%)` }}><img src={b.dataUrl} alt={alt(b)} style={styleB} draggable={false} /></div>
          <div className="pc-handle" style={{ left: `${v.split}%` }} aria-hidden><i><MoveHorizontal /></i></div>
          <span className="pc-tag">{formatDateShort(a.date)}</span><span className="pc-tag right">{formatDateShort(b.date)}</span>
        </div>
      ) : (
        <div className="pc-side" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <figure><div className="pc-frame"><img src={a.dataUrl} alt={alt(a)} style={styleA} draggable={false} /></div><figcaption>{formatDateShort(a.date)}</figcaption></figure>
          <figure><div className="pc-frame"><img src={b.dataUrl} alt={alt(b)} style={styleB} draggable={false} /></div><figcaption>{formatDateShort(b.date)}</figcaption></figure>
        </div>
      )}
      {mode === 'slide' && <label className="field"><span className="small">Separación</span><input type="range" min={2} max={98} value={Math.round(v.split)} onChange={(e) => setV({ ...v, split: Number(e.target.value) })} /></label>}
      <label className="field"><span className="small">Zoom de las dos</span><input type="range" min={1} max={3} step={0.1} value={v.zoom} onChange={(e) => { const z = Number(e.target.value); const m = (z - 1) * 50; setV({ ...v, zoom: z, px: lim(v.px, m), py: lim(v.py, m) }) }} /></label>
      <details className="more" open={tool === 'align'} onToggle={(e) => setTool(e.currentTarget.open ? 'align' : 'see')}>
        <summary>Alinear la segunda</summary>
        <div className="stack-sm">
          <p className="small muted">Arrastra la foto o usa las flechas hasta que coincidan.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn soft" aria-label="Mover a la izquierda" onClick={() => nudge(-1, 0)}><ArrowLeft size={18} /></button>
            <button className="btn soft" aria-label="Mover arriba" onClick={() => nudge(0, -1)}><ArrowUp size={18} /></button>
            <button className="btn soft" aria-label="Mover abajo" onClick={() => nudge(0, 1)}><ArrowDown size={18} /></button>
            <button className="btn soft" aria-label="Mover a la derecha" onClick={() => nudge(1, 0)}><ArrowRight size={18} /></button>
          </div>
          <label className="field"><span className="small">Tamaño de la segunda</span><input type="range" min={0.7} max={1.5} step={0.01} value={v.bs} onChange={(e) => setV({ ...v, bs: Number(e.target.value) })} /></label>
        </div>
      </details>
      <button className="btn ghost small" style={{ alignSelf: 'center' }} onClick={() => setV(START)}><RotateCcw size={16} aria-hidden /> Reiniciar la vista</button>
      <p className="tiny muted">Solo cambia cómo las ves aquí. Tus fotos no se modifican ni salen del móvil.</p>
    </div>
  )
}
