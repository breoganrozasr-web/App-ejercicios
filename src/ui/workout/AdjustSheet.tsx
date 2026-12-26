import { Disc3 } from 'lucide-react'
import { useState } from 'react'
import { describePlates, platesFor } from '../../domain/plates'
import { KG_MAX } from '../../domain/setEntry'
import type { LoadType, SetEntry } from '../../domain/types'
import { formatNumber, listText } from '../../domain/util'
import { bumpWeight } from '../../domain/weightStep'
import { DecimalInput } from '../components/inputs'
import { Sheet } from '../components/overlay'

export interface AdjustTarget {
  name: string
  /** «serie 2» o «calentamiento 1». */
  setName: string
  setId: string
  field: 'weightKg' | 'assistKg' | 'addedKg'
  kg: number | null
  step: number
  lt: LoadType
  barKg: number
  /** Las otras series normales por hacer que hoy llevan ese mismo peso y nadie ha escrito a mano. */
  others: { id: string; n: number }[]
}

/** Ajuste detallado del peso: cerrar no cambia nada; aplicarlo a otras series se pide con su propio botón. */
export function AdjustSheet({ t, plates, onClose, onUse }: { t: AdjustTarget | null; plates: number[]; onClose: () => void; onUse: (ids: string[], patch: Partial<SetEntry>) => void }) {
  return (
    <Sheet open={!!t} onClose={onClose} title={t?.field === 'assistKg' ? 'Ajustar la ayuda' : 'Ajustar el peso'}>
      {t && <Body key={t.setId} t={t} plates={plates} onClose={onClose} onUse={onUse} />}
    </Sheet>
  )
}
function Body({ t, plates, onClose, onUse }: { t: AdjustTarget; plates: number[]; onClose: () => void; onUse: (ids: string[], patch: Partial<SetEntry>) => void }) {
  const [kg, setKg] = useState<number | null>(t.kg)
  const bump = (d: 1 | -1) => setKg((x) => (x === null ? x : bumpWeight(x, d, t.step, t.lt, t.barKg)))
  const r = t.lt === 'barbell_total' && kg !== null ? platesFor(kg, t.barKg, plates) : null
  const use = (ids: string[]) => { if (kg !== null) onUse(ids, { [t.field]: kg }); onClose() }
  const n = Number(t.setName.replace(/\D+/g, ''))
  return (
    <div className="stack">
      <p className="small muted" style={{ marginTop: -8 }}>{t.name} · {t.setName}</p>
      <div className="big-adjust">
        <button className="btn soft" disabled={kg === null || bumpWeight(kg, -1, t.step, t.lt, t.barKg) === kg} onClick={() => bump(-1)} aria-label={`Bajar ${formatNumber(t.step)} kg`}>−</button>
        <label><DecimalInput className="big-kg num" label={t.field === 'assistKg' ? 'Kilos de ayuda' : 'Kilos'} value={kg} onChange={setKg} max={KG_MAX} placeholder="—" /><span className="muted">kg{t.lt === 'dumbbell_each' ? ' c/u' : ''}</span></label>
        <button className="btn soft" disabled={kg === null} onClick={() => bump(1)} aria-label={`Subir ${formatNumber(t.step)} kg`}>+</button>
      </div>
      {r && (
        <div className="card tight row" data-testid="plates-line">
          <Disc3 className="accent-ic" aria-hidden />
          <span className="grow">{r.belowBar ? <strong>Menos que la barra sola ({formatNumber(t.barKg)} kg)</strong> : <><strong>Por lado</strong> {describePlates(r.perSide, formatNumber)}<br /><span className="small muted">Barra de {formatNumber(t.barKg)} kg</span></>}</span>
        </div>
      )}
      {r && !r.belowBar && !r.exact && <p className="small">Con tus discos no salen {formatNumber(kg)} kg: lo más cercano por debajo son {formatNumber(r.totalKg)}. <button className="btn small ghost" onClick={() => setKg(r.totalKg)}>Poner {formatNumber(r.totalKg)} kg</button></p>}
      <button className="btn primary big block" disabled={kg === null} onClick={() => use([t.setId])}>Usar solo en {/calent/.test(t.setName) ? 'el' : 'la'} {t.setName}</button>
      {t.others.length > 0 && <button className="btn soft block" disabled={kg === null} onClick={() => use([t.setId, ...t.others.map((x) => x.id)])}>Usar en las series {listText([n, ...t.others.map((x) => x.n)].map(String))}</button>}
    </div>
  )
}
