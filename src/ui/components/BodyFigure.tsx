import type { SVGProps } from 'react'
import { FINE, type Fine } from '../../domain/catalog/anatomyFine'
import type { AnatRole } from '../../domain/catalog/anatomy'
import { BACK, FRONT, type Figure, type Piece } from './bodyPaths'

/** El dibujo del cuerpo. Va aparte para que solo se descargue cuando se enseña un mapa. */
export type View = 'both' | 'front-up' | 'front-down' | 'back-up' | 'back-down'
export type Tone = AnatRole | 'off' | number

const BOX: Record<View, string> = { both: '42 88 1325 1262', 'front-up': '120 282 488 410', 'front-down': '204 604 320 660', 'back-up': '843 282 488 410', 'back-down': '927 604 320 660' }
/** Dónde va el número de cada músculo, en la vista ampliada. */
const AT: Record<'front' | 'back', Partial<Record<Fine, [number, number]>>> = {
  front: { pec_clav: [430, 342], pec_stern: [424, 404], serratus: [460, 456], trap_up: [424, 300], delt_front: [482, 338], delt_side: [522, 352], biceps: [528, 454], brachialis: [556, 482], brachioradialis: [571, 566], fore_flex: [545, 606], abs: [394, 520], obliques: [446, 548], transverse: [420, 590], hip_flexors: [408, 676], rectus_femoris: [458, 780], vasti: [474, 880], glute_med: [472, 664], adductors: [408, 742], gastrocnemius: [418, 1112], soleus: [474, 1150], tibialis: [448, 1090], tri_long: [502, 452] },
  back: { trap_up: [1126, 322], trap_mid: [1110, 366], trap_low: [1105, 424], rhomboids: [1134, 390], cuff: [1176, 352], teres: [1190, 392], lats: [1160, 480], erectors: [1116, 556], delt_rear: [1214, 336], delt_side: [1250, 352], tri_long: [1232, 492], tri_lat: [1236, 416], tri_med: [1256, 520], fore_ext: [1302, 600], fore_flex: [1262, 612], glute_max: [1142, 712], glute_med: [1162, 640], adductors: [1112, 812], hamstrings: [1160, 880], vasti: [1202, 834], gastrocnemius: [1168, 1062], soleus: [1168, 1220], obliques: [1172, 602] },
}

export default function BodyFigure({ uid, view, tone, max = 0, aria, selected = [], onPick, numbers, maxWidth, deepAlways }: { uid: string; view: View; tone: (f: Fine) => Tone; max?: number; aria: string; selected?: readonly Fine[]; onPick?: (f: Fine) => void; /** Número de cada músculo en la lista que acompaña al dibujo. */ numbers?: Partial<Record<Fine, number>>; maxWidth: number; deepAlways?: boolean }) {
  const style = (f: Fine, deep: boolean): SVGProps<SVGPathElement> => {
    const t = tone(f), sel = selected.includes(f)
    const line = { stroke: sel ? 'var(--text)' : 'var(--map-line)', strokeWidth: sel ? 7 : 2, strokeLinejoin: 'round' as const }
    const dash = deep ? { strokeDasharray: '9 6', stroke: sel ? 'var(--text)' : 'var(--accent)', strokeWidth: sel ? 6 : 3.5 } : {}
    if (t === 'primary') return { ...line, fill: 'var(--accent)', fillOpacity: deep ? 0.45 : 1, ...dash }
    if (t === 'secondary') return { ...line, fill: `url(#h-${uid})`, fillOpacity: deep ? 0.6 : 1, ...dash }
    if (t === 'stabilizer') return { ...line, fill: 'var(--map-off)', fillOpacity: deep ? 0 : 1, stroke: sel ? 'var(--text)' : 'var(--accent)', strokeWidth: sel ? 7 : 3.5, strokeDasharray: '3 7', strokeLinecap: 'round' }
    if (typeof t === 'number' && t > 0 && max > 0) return { ...line, fill: 'var(--accent)', fillOpacity: 0.25 + 0.75 * Math.min(1, t / max) }
    return { ...line, fill: deep ? 'none' : 'var(--map-off)', ...(deep ? { strokeDasharray: '9 6', strokeWidth: sel ? 6 : 3 } : {}) }
  }
  const figure = (fig: Figure, key: 'front' | 'back') => {
    const flip = `translate(${fig.axis * 2} 0) scale(-1 1)`
    const piece = ([f, d, clip]: Piece, i: number, deep: boolean, side: 'r' | 'l') => {
      const id = `c-${uid}-${key}-${i}`
      return (
        <g key={`${side}${deep ? 'd' : ''}${i}`} transform={side === 'l' ? flip : undefined} data-muscle={f} data-tone={String(tone(f))} onClick={onPick && !deep ? () => onPick(f) : undefined} style={{ cursor: onPick && !deep ? 'pointer' : undefined, pointerEvents: deep ? 'none' : undefined }}>
          <title>{FINE[f].name}</title>
          {onPick && !deep && <path d={d} clipPath={clip ? `url(#${id})` : undefined} fill="transparent" stroke="transparent" strokeWidth={clip ? 0 : 14} />}
          <path d={d} clipPath={clip ? `url(#${id})` : undefined} {...style(f, deep)} />
        </g>
      )
    }
    return (
      <g key={key} transform={view === 'both' && key === 'back' ? 'translate(-44 0)' : undefined}>
        {fig.muscles.map(([, , clip], i) => clip && <clipPath key={i} id={`c-${uid}-${key}-${i}`}><polygon points={clip} /></clipPath>)}
        <g fill="var(--map-body)" stroke="var(--map-line)" strokeWidth="2">
          {fig.mid.map((d, i) => <path key={i} d={d} />)}
          {fig.rest.map((d, i) => <path key={i} d={d} />)}
          <g transform={flip}>{fig.rest.map((d, i) => <path key={i} d={d} />)}</g>
        </g>
        {(['r', 'l'] as const).map((s) => fig.muscles.map((p, i) => piece(p, i, false, s)))}
        {(['r', 'l'] as const).map((s) => fig.deep.map((p, i) => (deepAlways || tone(p[0]) !== 'off' || selected.includes(p[0]) ? piece(p, i, true, s) : null)))}
        {numbers && view.startsWith(key) && (Object.entries(AT[key]) as [Fine, [number, number]][]).map(([f, [x, y]]) => numbers[f] ? (
          <g key={f} pointerEvents="none">
            <circle cx={x} cy={y} r={view.endsWith('up') ? 12 : 15} fill="var(--surface)" stroke="var(--text)" strokeWidth="1.6" />
            <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize={view.endsWith('up') ? 15 : 18} fontWeight="700" fill="var(--text)">{numbers[f]}</text>
          </g>
        ) : null)}
      </g>
    )
  }
  return (
    <svg viewBox={BOX[view]} role="img" aria-label={aria} style={{ width: '100%', maxWidth: view === 'both' ? maxWidth : view.endsWith('down') ? 230 : 420, alignSelf: 'center', touchAction: 'manipulation' }}>
      <defs>
        <pattern id={`h-${uid}`} width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="13" height="13" fill="var(--accent-soft)" />
          <line x1="0" y1="0" x2="0" y2="13" stroke="var(--accent)" strokeWidth="6" />
        </pattern>
      </defs>
      {(view === 'both' || view.startsWith('front')) && figure(FRONT, 'front')}
      {(view === 'both' || view.startsWith('back')) && figure(BACK, 'back')}
    </svg>
  )
}
