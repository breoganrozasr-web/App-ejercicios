import { useEffect, useRef, useState, type ReactNode } from 'react'
import { formatNumber, parseDecimal } from '../../domain/util'

/** ¿Se ve entera? Ni fuera de la pantalla, ni debajo de la cabecera o de la barra de descanso. */
const inSight = (box: Element): boolean => {
  const r = box.getBoundingClientRect()
  return [r.top + 3, r.bottom - 3].every((y) => document.elementFromPoint(r.left + r.width / 2, y) === box)
}

/**
 * Lleva al centro la casilla en la que se va a escribir, para que la barra de abajo no la tape. El navegador también la mueve al
 * abrir el teclado y, si el móvil va justo, su movimiento pisa a este: se mira dos veces más y, si sigue tapada, se repite.
 * Si la persona desliza la página, se deja donde esté.
 */
function bringIntoView(box: HTMLElement): void {
  let left = false
  const leave = () => { left = true }
  window.addEventListener('touchmove', leave, { passive: true })
  const look = (time: number) => {
    const on = !left && document.activeElement === box
    if (on && (time === 0 || !inSight(box))) box.scrollIntoView({ block: 'center', behavior: time === 0 ? 'smooth' : 'auto' })
    if (on && time < 2) setTimeout(look, 500, time + 1)
    else window.removeEventListener('touchmove', leave)
  }
  setTimeout(look, 250, 0)
}

/**
 * Campo numérico con coma española. Mantiene el texto que escribe la persona ("12," mientras escribe)
 * y notifica el número (o null) al confirmar. Nunca genera NaN. 0 es válido.
 */
export function DecimalInput({
  value, onChange, placeholder, label, integer, className = 'num-input', id, min = 0, max = 1000, onEditing, onNext,
}: {
  value: number | null
  onChange: (v: number | null) => void
  placeholder?: string
  label: string
  integer?: boolean
  className?: string
  id?: string
  min?: number
  max?: number
  /** Avisa al entrar y al salir del campo (para enseñar controles solo mientras se edita). */
  onEditing?: (on: boolean) => void
  /** Intro pasa a la casilla siguiente en vez de cerrar el teclado. */
  onNext?: () => void
}) {
  const [text, setText] = useState(value === null ? '' : formatNumber(value))
  const focused = useRef(false)
  /** Lo último que notificó este campo: si el valor cambia por otro lado (botones − y +), se enseña aunque tenga el cursor. */
  const own = useRef<number | null>(value)
  useEffect(() => {
    if (!focused.current || value !== own.current) setText(value === null ? '' : formatNumber(value))
    own.current = value
  }, [value])
  const commit = (t: string) => {
    let n = parseDecimal(t)
    if (n !== null) {
      if (integer) n = Math.round(n)
      n = Math.min(max, Math.max(min, n))
    }
    own.current = n
    if (n !== value) onChange(n)
  }
  return (
    <input
      id={id}
      className={className}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      pattern={integer ? '[0-9]*' : undefined}
      autoComplete="off"
      enterKeyHint={onNext ? 'next' : 'done'}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => {
        focused.current = true
        onEditing?.(true)
        bringIntoView(e.target)
        // Se entra con el valor seleccionado: escribir lo cambia y, si no se escribe nada, se queda igual. Otro toque pone el cursor.
        const box = e.target
        if (box.value) window.setTimeout(() => { if (document.activeElement === box && box.selectionStart === box.selectionEnd) box.setSelectionRange(0, box.value.length) }, 0)
      }}
      onChange={(e) => {
        const t = e.target.value.replace(/[^0-9.,]/g, '')
        setText(t)
        const n = parseDecimal(t)
        if (t === '' || (n !== null && !/[.,]$/.test(t))) commit(t)
      }}
      onBlur={() => {
        focused.current = false
        onEditing?.(false)
        commit(text)
        const n = parseDecimal(text)
        // Se enseña lo mismo que se guarda: antes una cifra por encima del máximo se veía entera y se guardaba recortada.
        setText(n === null ? '' : formatNumber(Math.min(max, Math.max(min, integer ? Math.round(n) : n))))
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return
        if (onNext) onNext()
        else (e.target as HTMLInputElement).blur()
      }}
    />
  )
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Choice({ selected, onClick, title, desc }: { selected: boolean; onClick: () => void; title: ReactNode; desc?: ReactNode }) {
  return (
    <button type="button" className="choice" aria-pressed={selected} onClick={onClick}>
      <strong>{title}</strong>
      {desc && <span>{desc}</span>}
    </button>
  )
}

export function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick} aria-label={label}>
      {children}
    </button>
  )
}

export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; desc?: ReactNode }) {
  return (
    <label className="switch-row">
      <span className="grow">
        <span style={{ fontWeight: 650 }}>{label}</span>
        {desc && <span className="muted small" style={{ display: 'block' }}>{desc}</span>}
      </span>
      <input type="checkbox" className="check switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
