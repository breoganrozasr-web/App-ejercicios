import { Check } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { DEMOS_CHANGED, downloadDemos, routineOfflineStatus } from '../../data/offline'
import { setMeta } from '../../data/repo'
import { useOnline } from '../hooks'

type Status = Awaited<ReturnType<typeof routineOfflineStatus>>

/** Qué hay guardado de verdad para entrenar sin conexión (la app y los dibujos de la rutina). Los vídeos quedan fuera: siempre necesitan internet. */
export function useRoutineOffline(exerciseIds: string[]): { st: Status | null; busy: boolean; retry: () => Promise<void> } {
  const [st, setSt] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  const key = exerciseIds.join(',')
  const read = useCallback(() => routineOfflineStatus(key ? key.split(',') : []).then((s) => { setSt(s); return s }), [key])
  useEffect(() => {
    // Se mira cada 3 segundos hasta que está todo, y otra vez si se borran o se guardan dibujos: no hace falta gastar más batería.
    let t = 0
    let on = true
    const look = () => {
      window.clearTimeout(t)
      void read().then((s) => { if (on && !(s.appCached && s.prepared === s.local)) t = window.setTimeout(look, 3000) }, () => undefined)
    }
    look()
    window.addEventListener(DEMOS_CHANGED, look)
    return () => { on = false; window.clearTimeout(t); window.removeEventListener(DEMOS_CHANGED, look) }
  }, [read])
  const retry = async () => {
    setBusy(true)
    void setMeta('autoDrawings', true)
    try { await downloadDemos(key ? key.split(',') : []) } catch { /* sin espacio: el contador lo dice */ }
    await read()
    setBusy(false)
  }
  return { st, busy, retry }
}

/** Una línea en Hoy: «Lista sin conexión» o «Faltan 2 dibujos · Reintentar». Mientras se guardan solos no dice nada. */
export function OfflineLine({ exerciseIds }: { exerciseIds: string[] }) {
  const { st, busy, retry } = useRoutineOffline(exerciseIds)
  const online = useOnline()
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 10_000)
    return () => window.clearTimeout(t)
  }, [])
  if (!st?.appCached) return null
  const missing = st.local - st.prepared
  if (!missing) return <span className="tiny muted" data-testid="offline-line"><Check size={13} aria-hidden /> Lista sin conexión</span>
  if (!waited && online) return null
  const text = missing === 1 ? 'Falta 1 dibujo' : `Faltan ${missing} dibujos`
  return (
    <span className="tiny muted row" data-testid="offline-line" style={{ gap: 4 }}>
      {text}{online ? ' ·' : ' y no hay conexión'}
      {online && <button className="btn ghost small" style={{ minHeight: 44, padding: '0 6px' }} disabled={busy} onClick={() => void retry()}>{busy ? 'Guardando…' : 'Reintentar'}</button>}
    </span>
  )
}
