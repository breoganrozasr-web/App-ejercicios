import { Maximize2, Minimize2 } from 'lucide-react'
import { useId, useState } from 'react'
import { ANAT_LABEL, ANAT_REGIONS, ROLE_LABEL, type AnatRegion, type AnatRole } from '../../domain/catalog/anatomy'
import { FINE, FINE_IDS, FINE_OF_GROUP, type Fine, type FineRoles } from '../../domain/catalog/anatomyFine'
import { piece } from '../piece'
import type { Tone, View } from './BodyFigure'

/**
 * Mapa del cuerpo, de frente y de espalda (1.18). Sirve para orientar «qué zona»: no dice cuánto se activa ni cuánto crece un
 * músculo, y no interviene en el recuento de series. Funciona sin conexión y con cualquier tema y color. Nunca depende solo del
 * color: el principal va liso, el que ayuda rayado, el que aguanta con borde de puntos y lo profundo con línea discontinua, y
 * quien lo usa pone los nombres al lado.
 */
export const BodyFigure = piece(() => import('./BodyFigure').then((m) => m.default), 'El mapa')

export type MapMode =
  | { kind: 'fine'; roles: FineRoles }
  | { kind: 'roles'; roles: Partial<Record<AnatRegion, AnatRole>> }
  | { kind: 'values'; values: Partial<Record<AnatRegion, number>>; unit: string }
  /** 1.20: hecho (liso), previsto y sin hacer (rayado) o prioridad sin nada (borde). */
  | { kind: 'week'; state: Partial<Record<AnatRegion, 'done' | 'plan' | 'prio' | 'none'>> }

const GROUPS_OF: Partial<Record<Fine, AnatRegion[]>> = {}
for (const g of ANAT_REGIONS) for (const f of FINE_OF_GROUP[g]) (GROUPS_OF[f] ??= []).push(g)

const UP = new Set<Fine>(['pec_clav', 'pec_stern', 'serratus', 'lats', 'trap_up', 'trap_mid', 'trap_low', 'rhomboids', 'teres', 'cuff', 'erectors', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'brachialis', 'brachioradialis', 'tri_long', 'tri_lat', 'tri_med', 'fore_flex', 'fore_ext', 'abs', 'obliques', 'transverse'])
/** Los que se ven por los dos lados se enseñan antes por donde se ven mejor. */
const BACK_FIRST = new Set<Fine>(['gastrocnemius', 'soleus', 'glute_med', 'trap_up'])
/** Vista ampliada con la que se abre: la que enseña más músculos principales. */
export function bestView(roles: FineRoles): View {
  const score = (v: View) => (Object.entries(roles) as [Fine, AnatRole][]).reduce((s, [f, r]) => {
    const side = FINE[f].where, seen = (side === 'both' || v.startsWith(side)) && UP.has(f) === v.endsWith('up')
    return s + (seen ? (r === 'primary' ? 10 : r === 'secondary' ? 2 : 0.1) * (side === 'both' && v.startsWith('back') !== BACK_FIRST.has(f) ? 0.4 : 1) : 0)
  }, 0)
  return (['front-up', 'back-up', 'front-down', 'back-down'] as View[]).reduce((a, b) => (score(b) > score(a) ? b : a))
}

export function BodyMap({ mode, title, selected, onSelect, picked, onPick, numbers, zoom, maxWidth = 360, deepAlways }: {
  mode: MapMode; title: string; selected?: AnatRegion | null; onSelect?: (r: AnatRegion | null) => void
  /** Lo mismo que `selected` y `onSelect`, por músculo y no por grupo. */
  picked?: Fine | null; onPick?: (f: Fine | null) => void
  numbers?: Partial<Record<Fine, number>>
  /** Botón para ampliar una parte del cuerpo. */
  zoom?: boolean
  maxWidth?: number
  deepAlways?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const [view, setView] = useState<View>('both')
  const max = mode.kind === 'values' ? Math.max(0, ...Object.values(mode.values).map((v) => v ?? 0)) : 0
  const tone = (f: Fine): Tone => {
    if (mode.kind === 'fine') return mode.roles[f] ?? 'off'
    const groups = GROUPS_OF[f] ?? []
    if (mode.kind === 'week') { const st = groups.map((g) => mode.state[g]); return st.includes('done') ? 'primary' : st.includes('plan') ? 'secondary' : st.includes('prio') ? 'stabilizer' : 'off' }
    if (mode.kind === 'roles') return groups.map((g) => mode.roles[g]).find(Boolean) ?? 'off'
    return Math.max(0, ...groups.map((g) => mode.values[g] ?? 0)) || 'off'
  }
  const inRoles = mode.kind === 'week' ? ANAT_REGIONS.filter((r) => (mode.state[r] ?? 'none') !== 'none').map((r) => `${ANAT_LABEL[r]} (${{ done: 'hecho', plan: 'previsto, sin hacer', prio: 'prioridad, sin nada', none: '' }[mode.state[r]!]})`)
    : mode.kind === 'fine' ? FINE_IDS.filter((f) => mode.roles[f]).map((f) => `${FINE[f].name} (${ROLE_LABEL[mode.roles[f]!].toLowerCase()})`)
    : ANAT_REGIONS.filter((r) => (mode.kind === 'roles' ? !!mode.roles[r] : (mode.values[r] ?? 0) > 0)).map((r) => `${ANAT_LABEL[r]} (${mode.kind === 'roles' ? ROLE_LABEL[mode.roles[r]!].toLowerCase() : `${String(Math.round((mode.values[r] ?? 0) * 10) / 10).replace('.', ',')} ${mode.unit}`})`)
  const aria = inRoles.length ? `${title}: ${inRoles.join(', ')}` : `${title}: sin zonas marcadas`
  const pick = onPick ? (f: Fine) => onPick(picked === f ? null : f) : onSelect ? (f: Fine) => { const g = GROUPS_OF[f]?.[0] ?? FINE[f].group; onSelect(selected === g ? null : g) } : undefined
  const chosen = picked ? [picked] : selected ? FINE_OF_GROUP[selected] : []
  const [front, up] = [view.startsWith('front'), view.endsWith('up')]
  const seg = (label: string, on: boolean, to: View) => <button type="button" className="chip small" aria-pressed={on} onClick={() => setView(to)}>{label}</button>
  return (
    <div className="body-map stack-sm">
      <BodyFigure wait={<div aria-hidden style={{ width: '100%', maxWidth, aspectRatio: '1325 / 1262', alignSelf: 'center' }} />} uid={uid} view={view} tone={tone} max={max} aria={aria} selected={chosen} onPick={pick} numbers={numbers} maxWidth={maxWidth} deepAlways={deepAlways} />
      {view === 'both' && <div className="map-sides tiny muted" style={{ maxWidth }} aria-hidden><span>Frente</span><span>Espalda</span></div>}
      {zoom && (
        <div className="row wrap" role="group" aria-label="Vista del mapa" style={{ justifyContent: 'center', gap: 6 }}>
          {view === 'both'
            ? <button type="button" className="chip small" onClick={() => setView(mode.kind === 'fine' ? bestView(mode.roles) : 'front-up')}><Maximize2 size={15} aria-hidden /> Ampliar</button>
            : <>
                {seg('Frente', front, up ? 'front-up' : 'front-down')}{seg('Espalda', !front, up ? 'back-up' : 'back-down')}
                {seg('Arriba', up, front ? 'front-up' : 'back-up')}{seg('Abajo', !up, front ? 'front-down' : 'back-down')}
                <button type="button" className="chip small" onClick={() => setView('both')}><Minimize2 size={15} aria-hidden /> Entero</button>
              </>}
        </div>
      )}
      {mode.kind === 'values' && <span className="tiny muted" style={{ textAlign: 'center' }}>Más intenso, más series</span>}
    </div>
  )
}

/** Muestra de color que acompaña a cada papel: la misma trama que en el dibujo. */
export function RoleSwatch({ role }: { role: AnatRole }) {
  const id = `sw-${useId().replace(/:/g, '')}`
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden style={{ flex: 'none' }}>
      <defs>
        <pattern id={id} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="3" fill="var(--accent-soft)" />
          <line x1="0" y1="0" x2="0" y2="3" stroke="var(--accent)" strokeWidth="1.3" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="16" height="10" rx="3" fill={role === 'primary' ? 'var(--accent)' : role === 'secondary' ? `url(#${id})` : 'none'} stroke="var(--accent)" strokeDasharray={role === 'stabilizer' ? '1 2.4' : undefined} strokeLinecap="round" />
    </svg>
  )
}
