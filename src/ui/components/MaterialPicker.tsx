import { Check } from 'lucide-react'
import { EQUIPMENT_LABEL } from '../../domain/catalog/exercises'
import { EQ_ORDER, PRESETS, inOrder, presetOf } from '../../domain/material'
import type { EquipmentId } from '../../domain/types'
import { listText } from '../../domain/util'
import { Chip } from './inputs'

const low = (e: EquipmentId) => { const t = EQUIPMENT_LABEL[e]; return /^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1) }

/** Qué hay en un sitio: una preselección o pieza a pieza. Solo cambia el borrador; guarda quien lo usa. */
export function MaterialPicker({ value, none, before, onChange }: { value: EquipmentId[]; none: boolean; /** Lo guardado: para decir qué cambiaría. */ before?: EquipmentId[]; onChange: (eq: EquipmentId[], none: boolean) => void }) {
  const cur = presetOf(value)
  const plus = before ? inOrder(value.filter((x) => !before.includes(x))) : []
  const minus = before ? inOrder(before.filter((x) => !value.includes(x))) : []
  return (
    <div className="stack">
      <div className="list presets" role="group" aria-label="Preselecciones de material">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="list-item" aria-pressed={cur?.id === p.id} onClick={() => onChange([...p.items], false)}>
            <span className="grow stack-sm" style={{ gap: 2 }}><strong>{p.name}</strong><span className="small muted">{p.items.length > 6 ? `${p.items.slice(0, 4).map(low).join(', ')} y ${p.items.length - 4} más` : listText(inOrder(p.items).map(low))}</span></span>
            {cur?.id === p.id && <Check className="accent-ic" size={20} aria-hidden />}
          </button>
        ))}
        {!cur && value.length > 0 && <div className="list-item" aria-current="true"><span className="grow"><strong>Personalizado</strong><br /><span className="small muted">{value.length} {value.length === 1 ? 'cosa marcada' : 'cosas marcadas'}</span></span><Check className="accent-ic" size={20} aria-hidden /></div>}
      </div>
      <span className="label">Quita o añade lo que haga falta</span>
      <div className="row wrap" role="group" aria-label="Material de este lugar">
        {EQ_ORDER.map((e) => <Chip key={e} on={value.includes(e)} onClick={() => onChange(value.includes(e) ? value.filter((x) => x !== e) : [...value, e], false)}>{EQUIPMENT_LABEL[e]}</Chip>)}
      </div>
      {!value.length && (
        <div className="card tight stack-sm">
          <span className="small">Aún no hay nada marcado.</span>
          <Chip on={none} onClick={() => onChange([], !none)}>No hay material: solo suelo</Chip>
        </div>
      )}
      {before && before.length > 0 && (plus.length > 0 || minus.length > 0) && (
        <p className="small muted" role="status">{[plus.length ? `Se añade: ${listText(plus.map(low))}.` : '', minus.length ? `Se quita: ${listText(minus.map(low))}.` : ''].filter(Boolean).join(' ')}</p>
      )}
    </div>
  )
}
