import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import discsUrl from '../../assets/brasa/discos.webp'

/** La F de Forja, en el color de acento. */
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 36 34" aria-hidden><path fill="currentColor" transform="translate(5 1) skewX(-7)" d="M2 5h30l-5 7H2zM2 15h21l-5 7H9v5l-7 4zM2 0h8l-1 3H2z" /></svg>
      <span>FORJA</span>
    </span>
  )
}
/** Discos decorativos: su sitio está reservado y, si no cargan, no falta nada. */
export const Discs = () => <img className="discs" src={discsUrl} alt="" width={720} height={720} decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />

/** Título de apartado con su enlace o botón a la derecha. */
export function Sec({ title, to, link, onLink, id }: { title: ReactNode; to?: string; link?: ReactNode; onLink?: () => void; id?: string }) {
  return (
    <div className="sec">
      <h2 id={id}>{title}</h2>
      {to ? <a href={to}>{link}<ChevronRight aria-hidden /></a> : onLink ? <button className="link" onClick={onLink}>{link}<ChevronRight aria-hidden /></button> : link ? <span className="small muted">{link}</span> : null}
    </div>
  )
}

/** Fila con icono: la de Ajustes, Hoy y las hojas de opciones. */
export function RowLink({ icon, title, desc, value, href, onClick, danger, disabled }: { icon?: ReactNode; title: ReactNode; desc?: ReactNode; value?: ReactNode; href?: string; onClick?: () => void; danger?: boolean; disabled?: boolean }) {
  const body = (
    <>
      {icon && <span className={`tile ${danger ? 'danger' : ''}`} aria-hidden>{icon}</span>}
      <span className="grow stack-sm" style={{ gap: 2 }}><strong>{title}</strong>{desc && <span className="small muted">{desc}</span>}</span>
      {value && <span className="small muted set-value">{value}</span>}
      <ChevronRight size={18} className="faint" aria-hidden style={{ flex: 'none' }} />
    </>
  )
  return href ? <a className="list-item" href={href}>{body}</a> : <button className="list-item" onClick={onClick} disabled={disabled}>{body}</button>
}
