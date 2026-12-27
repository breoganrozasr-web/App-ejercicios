import { countText } from '../../domain/util'
import { syncPrefs } from '../prefs'
import { Upload } from 'lucide-react'
import { useState } from 'react'
import { BackupError, parseBackupText, previewBackup, restoreBackup } from '../../data/backup'
import { formatDateShort, toLocalDate } from '../../domain/util'
import { useToast } from './overlay'
import { go } from '../router'

type Preview = Awaited<ReturnType<typeof previewBackup>>

/** «Ya tengo una copia» en la bienvenida: recupera los datos sin pasar antes por el cuestionario. */
export function RestoreOnWelcome() {
  const [pv, setPv] = useState<Preview | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const restore = async () => {
    if (!pv || busy) return
    setBusy(true)
    try {
      await restoreBackup(pv.file, 'replace')
      await syncPrefs()
      toast('Datos recuperados')
      go('hoy', true)
    } catch (e) {
      setErr(e instanceof BackupError ? e.message : 'No se pudo recuperar la copia.')
      setBusy(false)
    }
  }
  return (
    <div className="stack-sm">
      <label className="btn ghost block">
        <Upload size={18} aria-hidden /> Ya tengo una copia
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={async (e) => {
            setErr(null)
            setPv(null)
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              setPv(await previewBackup(parseBackupText(await f.text())))
            } catch (x) {
              setErr(x instanceof BackupError ? x.message : 'No se pudo leer el archivo.')
            }
          }}
        />
      </label>
      {err && <div className="note danger" role="alert"><span className="small">{err}</span></div>}
      {pv && (
        <section className="card flat stack-sm" aria-label="Copia elegida">
          <strong>Copia{pv.file.exportedAt ? ` del ${formatDateShort(toLocalDate(new Date(pv.file.exportedAt)))}` : ''}</strong>
          <span className="small">{countText(pv.counts.sessions ?? 0, 'entrenamiento', 'entrenamientos')} · {countText(pv.counts.routines ?? 0, 'rutina', 'rutinas')} · {countText(pv.counts.customExercises ?? 0, 'ejercicio propio', 'ejercicios propios')}</span>
          <button className="btn primary block" disabled={busy} onClick={() => void restore()}>Recuperar mis datos</button>
        </section>
      )}
    </div>
  )
}
