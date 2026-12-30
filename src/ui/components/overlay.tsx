import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// ───────────── Hoja inferior ─────────────

export function Sheet({ open, onClose, title, children, labelledBy }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; labelledBy?: string }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // `onClose` suele ser una función nueva en cada repintado. Si el efecto dependiera de ella, la hoja recuperaría el foco
  // cada segundo durante el entrenamiento (por el reloj) y no se podría escribir en ninguna casilla de dentro.
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const sheet = ref.current
    sheet?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      // El foco vuelve a donde estaba, salvo que ya se esté escribiendo en otra casilla: no se le quita el cursor.
      const now = document.activeElement
      if (!now || now === document.body || sheet?.contains(now)) prev?.focus?.({ preventScroll: true })
    }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={labelledBy ?? id} ref={ref} tabIndex={-1}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id={id} className="grow" style={{ fontSize: '1.15rem' }}>{title}</h2>
          <button className="icon-btn soft" onClick={onClose} aria-label="Cerrar">
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

// ───────────── Diálogo de confirmación ─────────────

interface ConfirmOpts {
  title: string
  body?: ReactNode
  confirm?: string
  cancel?: string
  danger?: boolean
  /** Botones extra (devuelven su valor). */
  extra?: { label: string; value: string; primary?: boolean }[]
}
type ConfirmFn = (o: ConfirmOpts) => Promise<string | boolean>

const ConfirmCtx = createContext<ConfirmFn>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

interface ToastItem {
  id: number
  text: string
  action?: { label: string; run: () => void }
}
const ToastCtx = createContext<(text: string, action?: ToastItem['action'], ms?: number) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

/**
 * Guardar algo de la rutina: si el móvil no deja, se dice y todo sigue como estaba; mientras se guarda, otro toque no lo repite.
 * Devuelve si se guardó.
 */
export function useSave(): (fn: () => Promise<unknown>) => Promise<boolean> {
  const toast = useToast()
  const busy = useRef(false)
  return async (fn) => {
    if (busy.current) return false
    busy.current = true
    try {
      await fn()
      return true
    } catch {
      toast('No se pudo guardar. Prueba otra vez.')
      return false
    } finally {
      busy.current = false
    }
  }
}

/**
 * Un doble toque no pulsa lo que acaba de aparecer debajo del dedo (el cronómetro al marcar una serie, una pregunta al
 * guardar…): se ignora el segundo toque si cae en el mismo sitio, enseguida y sobre algo que antes no estaba ahí.
 */
function useDoubleTapGuard() {
  useEffect(() => {
    const OVER = '.scrim, .restbar, .toast-zone, .wk-status, .wk-next'
    let last = { x: 0, y: 0, t: -1e9, over: null as Element | null }
    const onClick = (e: MouseEvent) => {
      if (!e.detail) return // teclado o VoiceOver
      const over = (e.target as Element | null)?.closest?.(OVER) ?? null
      const again = e.timeStamp - last.t < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30
      if (again && over && over !== last.over) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp, over }
    }
    // Si entre medias se ha escrito algo, no es un doble toque.
    const onInput = () => { last.t = -1e9 }
    document.addEventListener('click', onClick, true)
    document.addEventListener('input', onInput, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('input', onInput, true)
    }
  }, [])
}

export function OverlayProvider({ children }: { children: ReactNode }) {
  useDoubleTapGuard()
  const [dlg, setDlg] = useState<(ConfirmOpts & { resolve: (v: string | boolean) => void; from: Element | null }) | null>(null)
  const [toast, setToast] = useState<ToastItem | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const confirm = useCallback<ConfirmFn>((o) => new Promise((resolve) => setDlg({ ...o, resolve, from: document.activeElement })), [])
  // Un aviso dura lo justo para leerlo (unas 15 letras por segundo); con «Deshacer» se deja más tiempo para reaccionar.
  const show = useCallback((text: string, action?: ToastItem['action'], ms = action ? 8000 : Math.min(6000, Math.max(2500, text.length * 65))) => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), text, action })
    timer.current = window.setTimeout(() => setToast(null), ms)
  }, [])
  const close = (v: string | boolean) => {
    dlg?.resolve(v)
    setDlg(null)
  }
  useEffect(() => {
    if (!dlg) return
    const at = window.location.hash
    const cancel = () => { dlg.resolve(false); setDlg(null) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); cancel() } }
    // Si se vuelve atrás con el gesto, la pregunta no se queda encima de otra pantalla: cuenta como «Cancelar».
    const onHash = () => { if (window.location.hash !== at) cancel() }
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('hashchange', onHash)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('hashchange', onHash)
      // El foco vuelve al botón que preguntó; nunca a una casilla, que abriría el teclado.
      const { from } = dlg
      const now = document.activeElement
      if (from instanceof HTMLElement && from.isConnected && !from.matches('input, textarea, select') && (!now || now === document.body)) from.focus({ preventScroll: true })
    }
  }, [dlg])
  // Un aviso de otra pantalla no se queda encima de la sesión: al entrar en el entrenamiento se retira (salvo uno de hace un instante).
  useEffect(() => {
    const onHash = () => {
      if (!window.location.hash.startsWith('#/entreno')) return
      setToast((t) => (t && Date.now() - t.id > 250 ? null : t))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const overWorkout = typeof window !== 'undefined' && window.location.hash.startsWith('#/entreno')
  return (
    <ConfirmCtx.Provider value={confirm}>
      <ToastCtx.Provider value={show}>
        {children}
        {dlg &&
          createPortal(
            <div className="scrim dialog-wrap" onClick={(e) => e.target === e.currentTarget && close(false)}>
              <div className="dialog stack" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
                <h2 id="dlg-title">{dlg.title}</h2>
                {dlg.body && <div className="muted">{dlg.body}</div>}
                <div className="stack-sm" style={{ marginTop: 8 }}>
                  {dlg.extra?.map((x) => (
                    <button key={x.value} className={`btn block ${x.primary ? 'primary' : ''}`} onClick={() => close(x.value)}>
                      {x.label}
                    </button>
                  ))}
                  <button autoFocus className={`btn block ${dlg.danger ? 'danger solid' : dlg.extra?.some((x) => x.primary) ? '' : 'primary'}`} onClick={() => close(true)}>
                    {dlg.confirm ?? 'Aceptar'}
                  </button>
                  <button className="btn block ghost" onClick={() => close(false)}>
                    {dlg.cancel ?? 'Cancelar'}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
        {toast &&
          createPortal(
            <div className={`toast-zone ${overWorkout ? 'over' : ''}`} aria-live="polite">
              <div className="toast" role="status" key={toast.id}>
                <span className="grow">{toast.text}</span>
                {toast.action && (
                  <button
                    className="btn small"
                    onClick={() => {
                      toast.action?.run()
                      setToast(null)
                    }}
                  >
                    {toast.action.label}
                  </button>
                )}
              </div>
            </div>,
            document.body,
          )}
      </ToastCtx.Provider>
    </ConfirmCtx.Provider>
  )
}
