import { Download, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import discsUrl from '../../assets/brasa/discos.webp'
import { SHARE_DEFAULT, shareContent, type ShareContent } from '../../domain/shareCard'
import type { Session } from '../../domain/types'
import { toLocalDate } from '../../domain/util'
import { Toggle } from '../components/inputs'
import { Sheet, useToast } from '../components/overlay'
import { getPrefs } from '../prefs'

const W = 1080
const H = 1350
const HUE = { brasa: 0, acero: 196, violeta: 241, oro: 26 } as const

/** Dibuja la tarjeta en el móvil. No sale nada de él hasta que la persona pulsa compartir o guardar. */
export async function drawCard(canvas: HTMLCanvasElement, c: ShareContent): Promise<void> {
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  if (!g) throw new Error('No se pudo crear la imagen.')
  await Promise.all([document.fonts?.load('700 100px "Barlow Condensed"'), document.fonts?.load('400 40px Inter'), document.fonts?.load('700 40px Inter')]).catch(() => undefined)
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--acc-d').trim() || '#ff763d'
  g.fillStyle = '#17191b'
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W, 330, 40, W, 330, 820)
  glow.addColorStop(0, getComputedStyle(document.documentElement).getPropertyValue('--hero-glow').trim() || '#75321c')
  glow.addColorStop(1, 'rgba(23,25,27,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)
  const img = await new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = discsUrl })
  if (img) {
    g.save()
    if ('filter' in g && HUE[getPrefs().accent]) g.filter = `hue-rotate(${HUE[getPrefs().accent]}deg)`
    g.drawImage(img, 500, 40, 740, 740)
    g.restore()
  }
  const text = (s: string, x: number, y: number, font: string, color: string, max = W - 160) => {
    g.font = font
    g.fillStyle = color
    let t = s
    if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1); t = `${t.trimEnd()}…` }
    g.fillText(t, x, y)
  }
  // Marca
  g.save()
  g.translate(80, 84)
  g.scale(2.1, 2.1)
  g.transform(1, 0, -0.12, 1, 5, 1)
  g.fillStyle = accent
  g.fill(new Path2D('M2 5h30l-5 7H2zM2 15h21l-5 7H9v5l-7 4zM2 0h8l-1 3H2z'))
  g.restore()
  text('FORJA', 170, 142, 'italic 700 62px Inter, sans-serif', '#f7f7f8')
  // Título en una o dos líneas, sin pisar los discos
  const lines: string[] = []
  g.font = '700 132px "Barlow Condensed", sans-serif'
  for (const w of c.title.toUpperCase().split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && g.measureText(`${last} ${w}`).width < (lines.length === 1 ? 620 : 900)) lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  let y = 560 - Math.max(0, Math.min(lines.length, 3) - 1) * 126
  for (const l of lines.slice(0, 3)) { text(l, 80, y, '700 132px "Barlow Condensed", sans-serif', '#f7f7f8', 940); y += 126 }
  y = 580
  if (c.date) text(c.date, 80, (y += 40), '400 38px Inter, sans-serif', '#cfd2d8')
  // Cifras
  y += 60
  const col = (W - 160 - (c.stats.length - 1) * 24) / c.stats.length
  c.stats.forEach((s, i) => {
    const x = 80 + i * (col + 24)
    g.fillStyle = '#25272b'
    g.beginPath()
    g.roundRect(x, y, col, 190, 28)
    g.fill()
    text(s.value, x + 32, y + 108, '700 104px "Barlow Condensed", sans-serif', accent, col - 40)
    text(s.label, x + 32, y + 158, '400 32px Inter, sans-serif', '#cfd2d8', col - 40)
  })
  y += 250
  if (c.records.length) {
    text('MARCAS', 80, (y += 20), '700 44px "Barlow Condensed", sans-serif', '#73e0b0')
    for (const r of c.records) { text(`${r.name} · ${r.value}`, 80, (y += 50), '700 34px Inter, sans-serif', '#f7f7f8') }
    y += 30
  }
  // Ejercicios en dos columnas: caben todos los de una sesión normal.
  if (c.exercises.length) {
    const cell = (W - 160 - 30) / 2
    const items = c.more ? [...c.exercises, `y ${c.more} más`] : c.exercises
    items.forEach((n, i) => text(n, 80 + (i % 2) * (cell + 30), y + 48 + Math.floor(i / 2) * 50, '400 31px Inter, sans-serif', '#f7f7f8', cell))
  }
}

export function ShareSheet({ s, all, open, onClose }: { s: Session; all: Session[]; open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="Compartir">{open && <Body s={s} all={all} />}</Sheet>
}
function Body({ s, all }: { s: Session; all: Session[] }) {
  const [o, setO] = useState(SHARE_DEFAULT)
  const ref = useRef<HTMLCanvasElement>(null)
  const toast = useToast()
  const c = shareContent(s, all, o)
  const key = JSON.stringify(c)
  useEffect(() => { if (ref.current) void drawCard(ref.current, c).catch((e: Error) => toast(e.message)) }, [key])
  const file = async () => {
    const blob = await new Promise<Blob | null>((ok) => ref.current?.toBlob(ok, 'image/png'))
    if (!blob) throw new Error('No se pudo crear la imagen.')
    return new File([blob], `forja-${toLocalDate()}.png`, { type: 'image/png' })
  }
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const save = async () => {
    const f = await file()
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
    toast('Imagen guardada')
  }
  const share = async () => {
    try {
      const f = await file()
      if (!nav.canShare?.({ files: [f] })) return await save()
      await nav.share({ files: [f] })
    } catch (e) { if ((e as Error).name !== 'AbortError') toast('No se pudo compartir. Prueba a guardarla.') }
  }
  return (
    <div className="stack">
      <canvas ref={ref} className="share-canvas" role="img" aria-label={`Vista previa: ${[c.title, c.date, ...c.stats.map((x) => `${x.value} ${x.label}`), ...c.records.map((r) => `${r.name} ${r.value}`), ...c.exercises].filter(Boolean).join(', ')}`} />
      <div className="list">
        <Toggle checked={o.title} onChange={(v) => setO({ ...o, title: v })} label="Nombre de la sesión" />
        <Toggle checked={o.date} onChange={(v) => setO({ ...o, date: v })} label="Fecha" />
        <Toggle checked={o.exercises} onChange={(v) => setO({ ...o, exercises: v })} label="Ejercicios" />
        <Toggle checked={o.records} onChange={(v) => setO({ ...o, records: v })} label="Marcas de ese día" />
      </div>
      <p className="tiny muted">La imagen se hace en tu móvil. Nunca lleva notas, fotos, dónde entrenas ni datos de salud.</p>
      <button className="btn primary big block" onClick={() => void share()}><Share2 size={18} aria-hidden /> Compartir imagen</button>
      <button className="btn soft block" onClick={() => void save().catch(() => toast('No se pudo guardar la imagen.'))}><Download size={18} aria-hidden /> Guardar imagen</button>
    </div>
  )
}
