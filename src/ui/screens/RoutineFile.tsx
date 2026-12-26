import { ChevronRight, FileInput, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { customsIn, exportRoutine, findSame, importRoutine, parseRoutineFile, reviewRoutine, routineFileName } from '../../data/routineFile'
import { getExercise } from '../../domain/catalog'
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../../domain/catalog/exercises'
import { MAX_ROUTINE_BYTES, RoutineFileError, methodsAllowed, type ImportIssue, type ImportLine, type SharedRoutine } from '../../domain/routineShare'
import type { Routine, RoutineVersion } from '../../domain/types'
import { WEEKDAY_SHORT, listText, timeRangeLabel } from '../../domain/util'
import { ExercisePicker } from '../components/ExerciseSearch'
import { Segmented } from '../components/inputs'
import { Sheet, useToast } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'
import { shareOrDownload } from '../files'
import { go } from '../router'

/** Compartir una rutina (M22): antes de crear el archivo se ve su nombre y qué se hace con los ejercicios propios. */
export function ShareRoutineSheet({ open, onClose, name, version }: { open: boolean; onClose: () => void; name: string; version: RoutineVersion }) {
  return <Sheet open={open} onClose={onClose} title="Compartir rutina">{open && <ShareBody name={name} version={version} onClose={onClose} />}</Sheet>
}
function ShareBody({ name, version, onClose }: { name: string; version: RoutineVersion; onClose: () => void }) {
  const { profile } = useApp()
  const toast = useToast()
  const [title, setTitle] = useState(name)
  const [swap, setSwap] = useState<Record<string, string>>({})
  const [pick, setPick] = useState<string | null>(null)
  const customs = customsIn(version.days)
  return (
    <div className="stack">
      <label className="field"><span>Nombre que verán</span><input className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {customs.length > 0 && (
        <div className="stack-sm">
          <span className="label">Ejercicios tuyos</span>
          <p className="small muted">De estos solo se manda el nombre, los músculos y el material. También puedes cambiarlos por uno de la app.</p>
          {customs.map((c) => (
            <div key={c.id} className="card flat tight stack-sm">
              <strong>{c.name}</strong>
              <span className="small muted">{listText(c.primary.map((m) => MUSCLE_LABEL[m].toLowerCase()))}{c.equipment.length ? ` · ${listText(c.equipment.map((x) => EQUIPMENT_LABEL[x].toLowerCase()))}` : ''}</span>
              <Segmented label={`Qué hacer con ${c.name}`} value={swap[c.id] ? 'swap' : 'send'} onChange={(v) => { if (v === 'swap') setPick(c.id); else setSwap(({ [c.id]: _, ...r }) => r) }} options={[{ value: 'send', label: 'Mandarlo así' }, { value: 'swap', label: 'Cambiarlo' }]} />
              {swap[c.id] && <span className="small">Irá «{getExercise(swap[c.id])?.name}».</span>}
            </div>
          ))}
        </div>
      )}
      <div className="note info small"><span>Van los días, los ejercicios, las series, los rangos, el RIR y los descansos. <strong>No</strong> van tus kilos, notas, fotos, fechas ni nada de tu perfil.</span></div>
      <button className="btn primary big block" disabled={!title.trim()} onClick={async () => {
        try {
          const how = await shareOrDownload(routineFileName(title), JSON.stringify(exportRoutine(title, version, swap)), 'application/json')
          toast(how === 'shared' ? 'Rutina compartida' : 'Archivo guardado')
          onClose()
        } catch (e) { if ((e as Error).name !== 'AbortError') toast('No se pudo crear el archivo.') }
      }}><Share2 size={18} aria-hidden /> Compartir archivo</button>
      <ExercisePicker open={!!pick} single title="Cambiarlo por" level={profile?.level ?? 'beginner'} onClose={() => setPick(null)} onPick={([e]) => { if (e.custom) toast('Elige uno de la app, no otro tuyo.'); else if (pick) { setSwap((s) => ({ ...s, [pick]: e.id })); setPick(null) } }} />
    </div>
  )
}

const ISSUE: Record<ImportIssue, string> = {
  unknown: 'No está en tu app: elige otro o déjalo fuera',
  excluded: 'Lo tienes excluido en tu perfil',
  equipment: 'No tienes ese material',
  custom_new: 'Ejercicio de otra persona: se añadirá a los tuyos',
  custom_same: 'Ya tienes uno igual: se usa el tuyo',
}

/** Traer una rutina de un archivo: se revisa entera antes de guardar nada, y entra sin activarse. */
export function ImportRoutineSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="Traer una rutina">{open && <ImportBody onClose={onClose} />}</Sheet>
}
function ImportBody({ onClose }: { onClose: () => void }) {
  const { profile } = useApp()
  const toast = useToast()
  const [file, setFile] = useState<SharedRoutine | null>(null)
  const [same, setSame] = useState<Routine | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [choice, setChoice] = useState<Record<string, string | null>>({})
  const [pick, setPick] = useState<ImportLine | null>(null)
  const [picking, setPicking] = useState<ImportLine | null>(null)
  const [busy, setBusy] = useState(false)
  const lines = useMemo(() => (file ? reviewRoutine(file, profile) : []), [file, profile])
  const read = async (f: File | undefined) => {
    if (!f) return
    setError(null)
    setFile(null)
    try {
      if (f.size > MAX_ROUTINE_BYTES * 4) throw new RoutineFileError('El archivo es demasiado grande para ser una rutina. Si es una copia de seguridad, se recupera en Ajustes.')
      const r = parseRoutineFile(await f.text())
      setSame(await findSame(r))
      setName(r.name)
      setChoice({})
      setFile(r)
    } catch (e) { setError(e instanceof RoutineFileError ? e.message : 'No se pudo leer el archivo.') }
  }
  // Lo que no existe aquí hay que resolverlo: elegir otro o dejarlo fuera.
  const todo = lines.filter((l) => l.issue === 'unknown' && !(l.key in choice))
  const blocks = !!file?.days.some((d) => d.exercises.some((e) => e.method)) && !methodsAllowed(profile)
  const save = async () => {
    if (!file) return
    setBusy(true)
    try {
      const r = await importRoutine(file, lines, choice, name, profile)
      toast('Rutina guardada. Actívala cuando quieras.')
      onClose()
      go(`rutinas/${r.id}`)
    } catch (e) { setError(`${(e as Error).message || 'No se pudo guardar.'} No se ha guardado nada.`) } finally { setBusy(false) }
  }
  return (
    <div className="stack">
      {!file && <p className="small muted">Un archivo de rutina de Forja que te haya pasado alguien. No cambia la que usas.</p>}
      {error && <div className="note danger" role="alert"><span className="small">{error}</span></div>}
      <label className={`btn ${file ? 'soft' : 'primary'} block`}>
        <FileInput size={18} aria-hidden /> {file ? 'Elegir otro archivo' : 'Elegir archivo'}
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void read(f) }} />
      </label>
      {file && (
        <>
          {same && <div className="note warn small" role="status"><span>Ya tienes una igual: «{same.name}». Si la guardas, quedará repetida.</span></div>}
          {blocks && <div className="note info small"><span>Trae series descendentes o rest-pause. En tu caso entran como series normales.</span></div>}
          <label className="field"><span>Nombre</span><input className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
          {file.days.map((d, i) => (
            <section key={i} className="stack-sm" aria-label={d.name}>
              <div className="row between"><strong>{d.name}</strong><span className="small muted">{d.weekdays.map((w) => WEEKDAY_SHORT[w]).join(' ') || 'sin día fijo'}</span></div>
              <div className="list">
                {lines.filter((l) => l.day === i).map((l) => {
                  const out = l.key in choice && choice[l.key] === null
                  const id = l.key in choice ? choice[l.key] : l.exerciseId
                  const e = l.dose
                  return (
                    <button key={l.key} className="list-item" style={{ opacity: out ? 0.6 : 1 }} onClick={() => setPick(l)}>
                      {id ? <Thumb exerciseId={id} /> : <span className="tile" aria-hidden>?</span>}
                      <span className="grow stack-sm" style={{ gap: 2 }}>
                        <strong>{id ? getExercise(id)?.name : l.name}</strong>
                        <span className="small muted">{out ? 'Se queda fuera' : `${e.sets} × ${e.timeMinSec ? timeRangeLabel(e.timeMinSec, e.timeMaxSec ?? e.timeMinSec) : e.repMin === e.repMax ? e.repMin : `${e.repMin}–${e.repMax}`}`}</span>
                        {l.issue && !(l.key in choice) && <span className="small" style={{ color: l.issue.startsWith('custom') ? 'var(--muted)' : 'var(--warn)' }}>{ISSUE[l.issue]}</span>}
                      </span>
                      <ChevronRight size={18} className="faint" aria-hidden />
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
          {todo.length > 0 && <p className="small" role="status">{todo.length === 1 ? 'Falta decidir un ejercicio.' : `Falta decidir ${todo.length} ejercicios.`}</p>}
          <button className="btn primary big block" disabled={busy || !name.trim() || todo.length > 0} onClick={() => void save()}>Guardar sin activarla</button>
        </>
      )}
      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick?.name}>
        {pick && (
          <div className="stack">
            {pick.issue && <p className="small">{ISSUE[pick.issue]}.</p>}
            <button className="btn soft block" onClick={() => setPicking(pick)}>Cambiar por otro</button>
            <button className="btn soft block" onClick={() => { setChoice((c) => ({ ...c, [pick.key]: null })); setPick(null) }}>Dejarlo fuera</button>
            {pick.key in choice && <button className="btn ghost block" onClick={() => { setChoice(({ [pick.key]: _, ...r }) => r); setPick(null) }}>Como venía</button>}
          </div>
        )}
      </Sheet>
      <ExercisePicker open={!!picking} single title="Cambiar por" level={profile?.level ?? 'beginner'} equipment={profile?.equipment} onClose={() => setPicking(null)} onPick={([e]) => { if (picking) setChoice((c) => ({ ...c, [picking.key]: e.id })); setPicking(null); setPick(null) }} />
    </div>
  )
}
