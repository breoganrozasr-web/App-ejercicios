import { useState } from 'react'
import { saveCustomExercise } from '../../data/repo'
import { EQUIPMENT_LABEL, LOAD_LABEL, MUSCLE_LABEL, PATTERN_LABEL } from '../../domain/catalog/exercises'
import { newId } from '../../domain/util'
import type { EquipmentId, Exercise, LoadType, MuscleId, Pattern } from '../../domain/types'
import { Chip } from './inputs'

/** Todos los músculos, en el orden en que se buscan en un gimnasio (antes faltaban trapecio, aductores y antebrazo). */
export const PICK_MUSCLES: MuscleId[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'traps', 'forearms', 'adductors', 'lower_back']

/** Cómo se apunta cada ejercicio, dicho como se diría en el gimnasio. */
const LOAD_CHOICES: [LoadType, string][] = [
  ['barbell_total', 'Barra'],
  ['dumbbell_each', 'Mancuernas'],
  ['machine', 'Máquina'],
  ['cable', 'Polea'],
  ['bodyweight', 'Peso corporal'],
  ['assisted', 'Máquina con ayuda'],
  ['band', 'Banda elástica'],
  ['time', 'Por tiempo'],
]

/** Movimiento más habitual de cada músculo: se puede cambiar en «Más opciones». */
const DEFAULT_PATTERN: Partial<Record<MuscleId, Pattern>> = {
  chest: 'push_h', back: 'pull_h', shoulders: 'push_v', biceps: 'biceps', triceps: 'triceps', quads: 'squat', hamstrings: 'knee_flex',
  glutes: 'glute', calves: 'calves', abs: 'core_flex', obliques: 'core_stab', traps: 'traps', forearms: 'biceps', adductors: 'hip_add', lower_back: 'back_ext',
}
const ISOLATION: Pattern[] = ['biceps', 'triceps', 'shoulder_lat', 'shoulder_rear', 'chest_iso', 'knee_ext', 'knee_flex', 'calves', 'lats_iso', 'traps', 'hip_abd', 'hip_add']
const PATTERNS = Object.keys(PATTERN_LABEL) as Pattern[]

/** Formulario de ejercicio propio: solo tres datos obligatorios y ninguno marcado de antemano. */
export function NewExerciseForm({ initialName = '', onCreated }: { initialName?: string; onCreated: (e: Exercise) => void }) {
  const [name, setName] = useState(() => initialName.trim().replace(/^./, (c) => c.toUpperCase()))
  const [primary, setPrimary] = useState<MuscleId[]>([])
  const [load, setLoad] = useState<LoadType | null>(null)
  const [pattern, setPattern] = useState<Pattern | null>(null)
  const [equip, setEquip] = useState<EquipmentId[]>([])
  const [uni, setUni] = useState(false)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const pat = pattern ?? (primary.length ? DEFAULT_PATTERN[primary[0]] ?? 'push_h' : null)
  const missing = [!name.trim() && 'el nombre', !primary.length && 'el músculo', !load && 'con qué se hace'].filter(Boolean) as string[]
  const save = async () => {
    if (!load || !pat || missing.length || busy) return
    setBusy(true)
    const e: Exercise = {
      id: `propio_${newId().slice(0, 8)}`, name: name.trim().slice(0, 80), synonyms: [], primary, secondary: [], equipment: equip, pattern: pat,
      category: ISOLATION.includes(pat) ? 'isolation' : pat.startsWith('core') ? 'core' : 'compound',
      minLevel: 'beginner', loadType: load, unilateral: uni, repProfile: 'moderate',
      instructions: notes.trim() ? notes.trim().split('\n').slice(0, 10) : ['Ejercicio creado por ti.'],
      errors: [], media: [], demoStatus: 'pendiente', custom: true, createdAt: Date.now(),
    }
    await saveCustomExercise(e)
    onCreated(e)
  }
  return (
    <div className="stack">
      <div className="field"><label htmlFor="nname">Nombre</label><input id="nname" className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="stack-sm" role="group" aria-label="Qué músculo trabaja">
        <span className="label">Qué músculo trabaja</span>
        <div className="row wrap" style={{ gap: 6 }}>{PICK_MUSCLES.map((m) => <Chip key={m} on={primary.includes(m)} onClick={() => setPrimary(primary.includes(m) ? primary.filter((x) => x !== m) : [...primary, m])}>{MUSCLE_LABEL[m]}</Chip>)}</div>
      </div>
      <div className="stack-sm" role="group" aria-label="Con qué se hace">
        <span className="label">Con qué se hace</span>
        <div className="row wrap" style={{ gap: 6 }}>{LOAD_CHOICES.map(([l, t]) => <Chip key={l} on={load === l} onClick={() => setLoad(l)}>{t}</Chip>)}</div>
        {load && <span className="tiny muted">{LOAD_LABEL[load].help}</span>}
      </div>
      <details className="more">
        <summary>Más opciones</summary>
        <div className="stack">
          <label className="row"><input type="checkbox" className="check" checked={uni} onChange={(e) => setUni(e.target.checked)} /> Se hace con un lado y luego el otro</label>
          <div className="field">
            <label htmlFor="npat">Tipo de movimiento</label>
            <select id="npat" className="input" value={pat ?? ''} onChange={(e) => setPattern(e.target.value as Pattern)}>
              {!pat && <option value="">Según el músculo</option>}
              {PATTERNS.map((p) => <option key={p} value={p}>{PATTERN_LABEL[p]}</option>)}
            </select>
          </div>
          <div className="stack-sm">
            <span className="label">Material que necesita</span>
            <div className="row wrap" style={{ gap: 6 }}>{(Object.keys(EQUIPMENT_LABEL) as EquipmentId[]).map((q) => <Chip key={q} on={equip.includes(q)} onClick={() => setEquip(equip.includes(q) ? equip.filter((x) => x !== q) : [...equip, q])}>{EQUIPMENT_LABEL[q]}</Chip>)}</div>
          </div>
          <div className="field"><label htmlFor="nnotes">Instrucciones (una por línea)</label><textarea id="nnotes" className="input" maxLength={1500} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        </div>
      </details>
      <button className="btn primary big block" disabled={!!missing.length || busy} onClick={() => void save()}>Crear ejercicio</button>
      {missing.length > 0 && <span className="tiny muted center">Falta {missing.join(', ').replace(/, ([^,]*)$/, ' y $1')}.</span>}
    </div>
  )
}
