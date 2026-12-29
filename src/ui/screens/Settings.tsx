import { MOTION_IDS } from '../../domain/motion/ids'
import { countText } from '../../domain/util'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, BookOpen, ChartLine, Check, Compass, Download, Dumbbell, FileDown, HardDrive, HeartPulse, Info, LayoutList, Lightbulb, MapPin, Palette, Pencil, ShieldCheck, Smartphone, Sparkles, Trash2, Upload, User, Volume2, Zap } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useFavoriteExercises } from '../favorites'
import { useApp } from '../../App'
import { CONTINUITY_LABEL, EXPERIENCE_LABEL, continuityOf, experienceOf } from '../../domain/profile'
import { APP_VERSION, BackupError, backupFileName, exportBackup, markBackupDone, parseBackupText, previewBackup, restoreBackup, sessionsToCsv, type BackupPreview } from '../../data/backup'
import { SCHEMA_VERSION, TABLES, db } from '../../data/db'
import { clearDemo, loadDemo } from '../../data/demo'
import { clearDemos, demoCacheInfo, downloadDemos, formatBytes } from '../../data/offline'
import { getMeta, getProgramState, getRoutineBundle, saveProfile, setMeta, updateProgramState } from '../../data/repo'
import { EXTERNAL_DEMOS } from '../../domain/catalog/external'
import { ALL_MEDIA, COMMONS_MANIFEST, MEDIA_MANIFEST, REPDB_MANIFEST, VIDEO_MANIFEST, demoBytes } from '../../domain/catalog/media'
import { MODALITY } from '../../domain/hybridWeek'
import { ENGINE_VERSION } from '../../domain/engine/params'
import { DEFAULT_PLATES } from '../../domain/plates'
import type { Increments, ProgramState, Session } from '../../domain/types'
import { formatDateShort, formatNumber, toLocalDate } from '../../domain/util'
import { Segmented, Toggle } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { useRoutineOffline } from '../components/OfflineStatus'
import { useOnline } from '../hooks'
import { LAST_BACKUP_INFO, guessBackup, spaceLeft, type LastBackup, type Space } from '../../data/storage'
import { isStandalone, persistenceStatus, requestPersistence } from '../pwa'
import { back, href } from '../router'
import { download, shareOrDownload } from '../files'
import { currentGym, listGyms } from '../../data/places'
import { RowLink } from '../components/brasa'
import { ACCENTS, DEFAULT_HOME, HOME_MODULES, getTheme, setPrefs, setTheme, syncPrefs, usePrefs, type HomeModule, type Theme } from '../prefs'
import { savePersonal, useExercisePrefs, usePersonal } from '../personal'
import { EXERCISE_PREFS_META } from '../../domain/personal'
import { LoadsForm } from './Places'
import { getKeepAwake, getSoundMode, hasAudioSessionApi, setKeepAwake, setSoundMode, testSound, type SoundMode } from '../sound'
import { wakeLockSupported } from '../wakelock'

const GOAL_TXT = { hypertrophy: 'Ganar músculo', strength: 'Ganar fuerza', mixed: 'Fuerza + músculo', general: 'Condición física' }

const sameHome = (l: HomeModule[]) => l.length === DEFAULT_HOME.length && l.every((x) => DEFAULT_HOME.includes(x))

/** Una fila que se abre al tocarla. A la derecha, el valor actual: casi siempre basta con verlo. */
function Row({ id, icon, title, value, open, danger, children }: { id: string; icon: ReactNode; title: string; value?: ReactNode; open: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <details id={`s-${id}`} className="more set-row" open={open} style={{ scrollMarginTop: 70 }}>
      <summary><span className={`tile${danger ? ' danger' : ''}`} aria-hidden>{icon}</span><span className="grow">{title}</span>{value && <span className="small muted set-value">{value}</span>}</summary>
      <div className="stack" style={{ padding: '4px 0 14px' }}>{children}</div>
    </details>
  )
}
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stack-sm">
      <h2 className="section-title">{title}</h2>
      <div className="card flat list set-list">{children}</div>
    </section>
  )
}
/** Enlaces antiguos a secciones que ahora comparten fila. */
const ROW_OF: Record<string, string> = { sonido: 'entreno', almacenamiento: 'copias', material: 'incrementos', perfil: '', aprender: '', ayuda: '' }

export function SettingsScreen({ section }: { section?: string }) {
  const { profile, currentRoutineId } = useApp()
  const toast = useToast()
  const confirm = useConfirm()
  const online = useOnline()
  const lastBackup = useLiveQuery(() => getMeta<number | null>('lastBackupAt', null), [], null)
  const sinceBackup = useLiveQuery(() => getMeta<number>('sessionsSinceBackup', 0), [], 0)
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const demoCount = useLiveQuery(() => db().sessions.filter((s) => !!s.isDemo).count(), [], 0)
  const [cache, setCache] = useState<{ files: number; bytes: number } | null>(null)
  const [dl, setDl] = useState<string | null>(null)
  const [persist, setPersist] = useState<boolean | null>(null)
  const [preview, setPreview] = useState<BackupPreview | null>(null)
  const [restoreErr, setRestoreErr] = useState<string | null>(null)
  const [theme, setThemeNow] = useState<Theme>(getTheme)
  const prefs = usePrefs()
  const personal = usePersonal()
  const prefsEx = useExercisePrefs()
  const opinions = Object.keys(prefsEx).length
  const gyms = useLiveQuery(() => listGyms(), [], [])
  const gymName = useLiveQuery(async () => (await currentGym()).name, [], '')
  const [sound, setSound] = useState<SoundMode>(getSoundMode())
  const [awake, setAwake] = useState(getKeepAwake())
  const [showKcal, setShowKcal] = useState(() => { try { return localStorage.getItem('forja-show-kcal') !== 'off' } catch { return true } })
  const [withPhotos, setWithPhotos] = useState(false)
  const photoCount = useLiveQuery(() => db().photos.count(), [], 0)
  const plates = useLiveQuery(() => getMeta<number[]>('plates', DEFAULT_PLATES), [], DEFAULT_PLATES)
  const program = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const routineExIds = bundle ? [...new Set(bundle.version.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))] : []
  const { st } = useRoutineOffline(routineExIds)
  const [favs] = useFavoriteExercises()
  const allBytes = useMemo(() => demoBytes(ALL_MEDIA.map((m) => m.exerciseId)), [])
  const target = section ? ROW_OF[section] ?? section : undefined
  const guess = useLiveQuery(() => (target === 'copias' ? guessBackup() : Promise.resolve(null)), [target, lastBackup], null)
  const lastInfo = useLiveQuery(() => getMeta<LastBackup | null>(LAST_BACKUP_INFO, null), [], null)
  const [space, setSpace] = useState<Space | null>(null)
  useEffect(() => { if (target === 'copias' || target === 'demos') void spaceLeft().then(setSpace) }, [target])

  useEffect(() => {
    void demoCacheInfo().then(setCache)
    void persistenceStatus().then(setPersist)
  }, [])
  useEffect(() => {
    if (target) setTimeout(() => document.getElementById(`s-${target}`)?.scrollIntoView({ block: 'start' }), 100)
  }, [target])

  const doDownload = async (ids: string[]) => {
    setDl('0 %')
    void setMeta('autoDrawings', true)
    try {
      const r = await downloadDemos(ids, (d, t) => setDl(`${Math.round((d / t) * 100)} %`))
      toast(r.failed ? `Guardados ${r.ok}; fallaron ${r.failed}` : 'Dibujos guardados')
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setDl(null)
      setCache(await demoCacheInfo())
    }
  }

  const exportJson = async () => {
    let text: string
    try {
      const data = await exportBackup({ includePhotos: withPhotos })
      text = JSON.stringify(data)
      // Se vuelve a leer antes de entregarla: una copia que no se pueda restaurar no sirve de nada.
      parseBackupText(text)
    } catch { return void toast('No se pudo preparar la copia. Tus datos siguen intactos; prueba sin las fotos.') }
    try {
      const how = await shareOrDownload(backupFileName(), text, 'application/json')
      await markBackupDone()
      await setMeta(LAST_BACKUP_INFO, { at: Date.now(), sessions: guess?.sessions ?? 0, photos: withPhotos ? photoCount : 0, photosLeftOut: withPhotos ? 0 : photoCount, bytes: new Blob([text]).size } satisfies LastBackup)
      toast(how === 'shared' ? 'Copia lista: comprueba que se ha guardado donde querías' : 'Copia descargada')
    } catch {
      toast('Exportación cancelada')
    }
  }

  const setIncrement = (k: keyof Increments, v: number) => {
    if (!profile || v < 0) return
    void saveProfile({ ...profile, increments: { ...profile.increments, [k]: v } }, 'Incrementos de carga actualizados')
  }
  const is = (id: string) => target === id
  const ready = !!st && st.appCached && st.prepared === st.local

  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('hoy')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Ajustes</span>
      </header>
      <main className="page">
        {profile && (
          <a className="profile-head" href={href('perfil')}>
            <span className="avatar" aria-hidden><User /></span>
            <span className="grow stack-sm" style={{ gap: 2 }}>
              <strong>Mi perfil</strong>
              <span className="small muted">{EXPERIENCE_LABEL[experienceOf(profile)]} · {CONTINUITY_LABEL[continuityOf(profile)].toLowerCase()} · {GOAL_TXT[profile.goal].toLowerCase()} · {profile.days.length} días · {profile.minutesPerSession} min</span>
            </span>
            <Pencil size={20} className="faint" aria-hidden />
          </a>
        )}
        <Group title="Entrenamiento">
          {profile && <RowLink icon={<HeartPulse />} title="Modalidad y deportes" value={profile.modality ? MODALITY[profile.modality].name : 'La de siempre'} href={href('ajustes/deportes')} />}
          <RowLink icon={<Compass />} title="Cómo avanza mi programa" href={href('progreso/fase')} />
          <Row id="entreno" icon={<Volume2 />} title="Sonido y pantalla" value={{ always: 'Siempre suena', mix: 'Con música', off: 'Sin sonido' }[sound]} open={is('entreno')}>
            <Segmented label="Aviso al terminar el descanso" value={sound} onChange={(v) => { setSound(v); setSoundMode(v) }} options={[{ value: 'always', label: 'Siempre' }, { value: 'mix', label: 'Con música' }, { value: 'off', label: 'Sin sonido' }]} />
            <p className="small muted">{{ always: 'Suena aunque el iPhone esté en silencio, pero puede parar tu música.', mix: 'Suena sin parar tu música, pero no con el iPhone en silencio.', off: 'Solo se ve en la pantalla.' }[sound]}</p>
            {sound !== 'off' && <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={() => testSound()}><Volume2 size={16} /> Probar sonido</button>}
            {sound === 'always' && !hasAudioSessionApi() && <p className="small muted">Si no oyes la prueba, quita el modo silencio: este navegador no deja elegir.</p>}
            <Toggle checked={awake} onChange={(v) => { setAwake(v); setKeepAwake(v) }} label="Pantalla encendida al entrenar" desc={wakeLockSupported() ? 'Con la pantalla bloqueada, el aviso no puede sonar.' : 'Este navegador no lo permite.'} />
          </Row>
          <Row id="ayudas" icon={<Lightbulb />} title="Ayudas" value={[prefs.timeLeft, prefs.tips, prefs.celebrate, prefs.milestones].filter(Boolean).length === 4 ? 'Todas' : undefined} open={is('ayudas')}>
            <Toggle checked={prefs.timeLeft} onChange={(v) => setPrefs({ timeLeft: v })} label="Tiempo que queda y hora de salida" />
            <Toggle checked={prefs.tips} onChange={(v) => setPrefs({ tips: v })} label="Consejos con mis datos" desc="Uno cada vez, en Hoy. Los avisos de seguridad salen siempre." />
            <Toggle checked={prefs.celebrate} onChange={(v) => setPrefs({ celebrate: v })} label="Señalar mis récords al conseguirlos" />
            <Toggle checked={prefs.milestones} onChange={(v) => setPrefs({ milestones: v })} label="Hitos personales" desc="El primer entrenamiento, los primeros 5 km… En Objetivos y al terminar." />
            <Toggle checked={showKcal} onChange={(v) => { setShowKcal(v); try { localStorage.setItem('forja-show-kcal', v ? 'on' : 'off') } catch { /* nada */ } }} label="Calorías aproximadas en el resumen" />
          </Row>
          <Row id="adaptacion" icon={<Sparkles />} title="Adaptarse a mí" value={personal.on ? 'Sí' : 'No'} open={is('adaptacion')}>
            <Toggle checked={personal.on} onChange={(v) => void savePersonal({ ...personal, on: v })} label="Usar mi historial para ajustar las ayudas" desc="Cuánto sueles tardar y qué alternativas van antes al cambiar un ejercicio." />
            <p className="small muted">Son reglas fijas y se calculan en tu móvil. No cambian lo que tú eliges, ni tu rutina, ni tus pesos. {personal.from ? `Ahora solo miran lo hecho desde el ${formatDateShort(toLocalDate(personal.from))}.` : 'Miran todo tu historial.'}</p>
            <div className="row wrap">
              <button className="btn soft small" onClick={() => { const old = personal; void savePersonal({ ...personal, from: Date.now() }); toast('Empieza de cero. Tu historial sigue entero', { label: 'Deshacer', run: () => void savePersonal(old) }) }}>Empezar de cero</button>
              {personal.from !== null && <button className="btn ghost small" onClick={() => void savePersonal({ ...personal, from: null })}>Volver a mirar todo</button>}
            </div>
            {opinions > 0 && <><p className="small muted">Has dicho algo de {opinions === 1 ? 'un ejercicio' : `${opinions} ejercicios`} en su ficha.</p><button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={async () => { if (!(await confirm({ title: '¿Borrar lo dicho de los ejercicios?', body: 'Se quitan los gustos, la falta de material y lo apartado un tiempo. Los favoritos, los excluidos del perfil y tu historial no cambian.', confirm: 'Borrar', danger: true }))) return; const old = prefsEx; await setMeta(EXERCISE_PREFS_META, {}); toast('Borrado', { label: 'Deshacer', run: () => void setMeta(EXERCISE_PREFS_META, old) }) }}>Borrar lo dicho de los ejercicios</button></>}
          </Row>
          <Row id="tecnicas" icon={<Zap />} title="Técnicas para ahorrar tiempo" value={program.techniquesConsent ? 'Sí' : 'No'} open={is('tecnicas')}>
            <Toggle checked={!!program.techniquesConsent} onChange={(v) => void updateProgramState((s) => ({ ...s, techniquesConsent: v }), v ? 'Técnicas opcionales activadas' : 'Técnicas opcionales desactivadas')} label="Proponerme superseries, descendentes y rest-pause" desc="No hacen falta para progresar. Apuntarlas siempre se puede." />
          </Row>
        </Group>

        <Group title="Gimnasios y material">
          <RowLink icon={<MapPin />} title="Mis gimnasios" value={gyms.length > 1 ? `${gyms.length} · ${gymName}` : gymName} href={href('ajustes/gimnasios')} />
          {profile && (
            <Row id="incrementos" icon={<Dumbbell />} title="Pesos que tengo" value={`barra +${formatNumber(profile.increments.barbellKg)} kg`} open={is('incrementos')}>
              {gyms.length > 1 && <p className="small muted">Los de «{gyms[0].name}». Los de otros sitios se cambian en cada uno.</p>}
              <LoadsForm inc={profile.increments} onInc={setIncrement} plates={plates} onPlates={(p) => void setMeta('plates', p)} />
            </Row>
          )}
        </Group>

        <Group title="Apariencia">
          <Row id="hoy" icon={<LayoutList />} title="Pantalla Hoy" value={sameHome(prefs.home) ? 'La de siempre' : `${prefs.home.length} partes`} open={is('hoy')}>
            <p className="small muted">El entrenamiento va siempre lo primero. Elige qué más quieres ver; lo que no tenga datos no ocupa sitio.</p>
            {HOME_MODULES.map((m) => <Toggle key={m.id} checked={prefs.home.includes(m.id)} onChange={(v) => setPrefs({ home: HOME_MODULES.map((x) => x.id).filter((x) => (x === m.id ? v : prefs.home.includes(x))) })} label={m.name} desc={m.desc} />)}
            {!sameHome(prefs.home) && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPrefs({ home: DEFAULT_HOME })}>Volver a la de siempre</button>}
          </Row>
          <Row id="apariencia" icon={<Palette />} title="Aspecto" value={{ auto: 'Como el iPhone', light: 'Claro', dark: 'Oscuro' }[theme]} open={is('apariencia')}>
            <Segmented label="Tema" value={theme} onChange={(v) => { setThemeNow(v); setTheme(v) }} options={[{ value: 'auto', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />
            <Toggle checked={prefs.oled} onChange={(v) => setPrefs({ oled: v })} label="Fondo negro puro" desc="Solo cuando se ve el tema oscuro." />
            <span className="label" id="acc">Color</span>
            <div className="accents" role="radiogroup" aria-labelledby="acc">
              {ACCENTS.map((a) => (
                <button key={a.id} role="radio" aria-checked={prefs.accent === a.id} className="accent-pick" data-pick={a.id} onClick={() => setPrefs({ accent: a.id })}>
                  <i aria-hidden>{prefs.accent === a.id && <Check />}</i>{a.name}
                </button>
              ))}
            </div>
            <div className="look-demo" aria-hidden><span className="btn primary small">Empezar</span><span className="badge ok"><Check size={14} /> Hecha</span><span className="badge accent">Propuesta</span></div>
            {(prefs.accent !== 'brasa' || prefs.oled) && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPrefs({ accent: 'brasa', oled: false })}>Volver al aspecto de siempre</button>}
          </Row>
        </Group>

        <Group title="Datos y copias">
          <Row id="copias" icon={<HardDrive />} title="Copia de seguridad" value={lastBackup ? formatDateShort(toLocalDate(lastBackup)) : 'nunca'} open={is('copias')}>
            <p className="small">Todo está solo en este teléfono. Si borras los datos de Safari o cambias de móvil sin una copia, se pierde.</p>
            <p className="small">Última copia: <strong>{lastBackup ? formatDateShort(toLocalDate(lastBackup)) : 'nunca'}</strong>{sinceBackup > 0 ? ` · ${sinceBackup} ${sinceBackup === 1 ? 'entrenamiento' : 'entrenamientos'} sin guardar en ella` : ''}</p>
            {lastInfo && lastBackup && <p className="small muted" data-testid="last-backup">Llevaba {countText(lastInfo.sessions, 'entrenamiento', 'entrenamientos')}, {lastInfo.photos ? countText(lastInfo.photos, 'foto', 'fotos') : lastInfo.photosLeftOut ? 'sin tus fotos' : 'sin fotos'}. {formatBytes(lastInfo.bytes)}.</p>}
            {guess && (
              <div className="card tight stack-sm" data-testid="backup-guess">
                <strong className="small">La de ahora llevaría</strong>
                <span className="small">{[countText(guess.sessions, 'entrenamiento', 'entrenamientos'), countText(guess.routines, 'rutina', 'rutinas'), guess.measures ? countText(guess.measures, 'medida', 'medidas') : '', 'marcas, objetivos, gimnasios, notas y ajustes', guess.machinePhotos ? countText(guess.machinePhotos, 'foto de máquina', 'fotos de máquinas') : '', withPhotos && photoCount ? countText(photoCount, 'foto tuya', 'fotos tuyas') : ''].filter(Boolean).join(' · ')}</span>
                <span className="small muted">Unos {formatBytes(guess.bytes + (withPhotos ? guess.photoBytes : 0))}.{photoCount > 0 && !withPhotos ? ' Tus fotos no van.' : ''} Los vídeos de los ejercicios no hacen falta: se vuelven a descargar.</span>
              </div>
            )}
            {space && <p className={space.low ? 'note warn small' : 'small muted'} role={space.low ? 'alert' : undefined}>{space.low ? `Queda poco sitio para la app (${formatBytes(space.free)}). Haz una copia y libera espacio en el móvil.` : `La app ocupa ${formatBytes(space.used)}. Sitio de sobra, según el navegador.`}</p>}
            {photoCount > 0 && <Toggle checked={withPhotos} onChange={setWithPhotos} label={`Incluir mis fotos (${photoCount})`} />}
            <button className="btn primary" onClick={() => void exportJson()}><FileDown size={18} /> Exportar copia completa</button>
            <label className="btn soft">
              <Upload size={18} /> Restaurar una copia…
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  setRestoreErr(null)
                  setPreview(null)
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  try {
                    const file = parseBackupText(await f.text())
                    setPreview(await previewBackup(file))
                  } catch (err) {
                    setRestoreErr(err instanceof BackupError ? err.message : 'No se pudo leer el archivo.')
                  }
                }}
              />
            </label>
            {restoreErr && <div className="note danger" role="alert"><span className="small"><strong>No se ha restaurado nada.</strong> {restoreErr} Tus datos siguen intactos.</span></div>}
            {preview && (
              <div className="card flat stack-sm" style={{ background: 'var(--surface-2)' }}>
                <strong>Vista previa de la copia</strong>
                <span className="small">{preview.file.exportedAt ? new Date(preview.file.exportedAt).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : 'Fecha desconocida'} · app {preview.file.appVersion || '?'}</span>
                <span className="small">{countText(preview.counts.sessions ?? 0, 'sesión', 'sesiones')}{preview.sessionRange ? ` (${formatDateShort(preview.sessionRange.from)} – ${formatDateShort(preview.sessionRange.to)})` : ''} · {countText(preview.counts.routines ?? 0, 'rutina', 'rutinas')} · {countText(preview.counts.customExercises ?? 0, 'ejercicio propio', 'ejercicios propios')} · {countText(preview.counts.bodyweight ?? 0, 'peso', 'pesos')} · {countText(preview.counts.measurements ?? 0, 'medida', 'medidas')}{preview.file.tables.photos ? ` · ${preview.counts.photos ?? 0} fotos` : ''}</span>
                {preview.existingIds > 0 && <span className="small">{preview.existingIds} ya los tienes aquí.</span>}
                {preview.warnings.map((w) => <span key={w} className="small muted">{w}</span>)}
                <button className="btn primary" onClick={async () => { if (!(await confirm({ title: 'Fusionar', body: 'Se añade lo que no tienes. Si algo está en los dos sitios, se queda lo más reciente.', confirm: 'Fusionar' }))) return; const r = await restoreBackup(preview.file, 'merge'); await syncPrefs(); setPreview(null); toast(`Fusionado: ${r.added} nuevos, ${r.updated} actualizados`) }}>Fusionar con mis datos</button>
                <button className="btn soft danger" onClick={async () => { if (!(await confirm({ title: 'Reemplazar todo', body: 'Se borran TODOS los datos de este teléfono y se cargan los de la copia. Si algo falla, no se borra nada.', confirm: 'Reemplazar', danger: true }))) return; await restoreBackup(preview.file, 'replace'); await syncPrefs(); setPreview(null); toast('Datos reemplazados por la copia') }}>Reemplazar mis datos</button>
                <button className="btn ghost" onClick={() => setPreview(null)}>Cancelar</button>
              </div>
            )}
            <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={async () => { const s = (await db().sessions.toArray()).filter((x: Session) => !x.isDemo); download(`forja-registros-${toLocalDate()}.csv`, sessionsToCsv(s), 'text/csv;charset=utf-8'); toast('Archivo descargado') }}><FileDown size={16} /> Exportar mis series para Excel (.csv)</button>
            {persist === false && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={async () => setPersist(await requestPersistence())}><HardDrive size={16} /> Pedir que no se borren por falta de espacio</button>}
            <details className="more">
              <summary>Cambiar de móvil</summary>
              <ol className="small stack-sm" style={{ paddingLeft: 18 }}>
                <li>En el antiguo: exporta la copia y guárdala en Archivos o mándatela.</li>
                <li>En el nuevo: abre la app y pulsa «Ya tengo una copia».</li>
                <li>Safari y la app de la pantalla de inicio pueden tener datos distintos: haz la copia desde donde entrenas.</li>
              </ol>
            </details>
          </Row>
          <Row id="demos" icon={<Download />} title="Usarla sin conexión" value={!bundle || !st ? undefined : ready ? 'Lista' : st.prepared < st.local ? `Faltan ${st.local - st.prepared}` : undefined} open={is('demos')}>
            {bundle && st ? (
              <ul className="small stack-sm" style={{ margin: 0, paddingLeft: 18 }} aria-label="Estado sin conexión de tu rutina">
                <li>La app: {st.appCached ? <strong>guardada</strong> : <strong>aún no; ábrela otra vez con conexión</strong>}.</li>
                <li>Vídeos e imágenes de tu rutina: <strong>{st.prepared} de {st.local}</strong> ejercicios guardados.</li>
                <li>Solo necesitan conexión los vídeos de YouTube que pongas tú.</li>
              </ul>
            ) : <p className="small muted">Elige una rutina y sus vídeos e imágenes se guardarán solos.</p>}
            {dl && <p className="small" aria-live="polite">Guardando… {dl}</p>}
            {!online && <p className="small muted">Ahora no hay conexión.</p>}
            <dl className="kv small" aria-label="Espacio de los vídeos e imágenes">
              <dt>Todo lo que hay</dt><dd className="num">{formatBytes(allBytes)}</dd>
              <dt>Guardado aquí</dt><dd className="num">{cache ? `${formatBytes(cache.bytes)}, ${countText(cache.files, 'archivo', 'archivos')}` : '…'}</dd>
              {space && <><dt>Sitio libre, según el navegador</dt><dd className="num">{space.free > 10 * 1024 ** 3 ? 'Más de 10 GB' : formatBytes(space.free)}</dd></>}
            </dl>
            {bundle && st && (st.prepared < st.local ? <button className="btn primary" disabled={!!dl || !online} onClick={() => void doDownload(routineExIds)}><Download size={18} /> Guardar mi rutina ({formatBytes(demoBytes(routineExIds))})</button> : <p className="small"><Check size={16} className="ok-ic" aria-hidden /> Tu rutina ya está guardada.</p>)}
            {favs.length > 0 && <button className="btn soft" disabled={!!dl || !online} onClick={() => void doDownload(favs)}><Download size={18} /> Guardar mis favoritos ({formatBytes(demoBytes(favs))})</button>}
            <button className="btn soft" disabled={!!dl || !online} onClick={() => void doDownload(ALL_MEDIA.map((m) => m.exerciseId))}><Download size={18} /> Guardar todos los ejercicios ({formatBytes(allBytes)})</button>
            {!!cache?.files && <button className="btn ghost danger small" style={{ alignSelf: 'flex-start' }} onClick={async () => { if (await confirm({ title: 'Borrar vídeos e imágenes guardados', body: 'Solo se borran los de los ejercicios. Tus entrenamientos, tus fotos y tus estadísticas no se tocan. Podrás volver a guardarlos con conexión.', confirm: 'Borrar', danger: true })) { await setMeta('autoDrawings', false); await clearDemos(); setCache(await demoCacheInfo()); toast('Borrados') } }}><Trash2 size={16} /> Borrar lo guardado ({formatBytes(cache.bytes)})</button>}
            <p className="tiny muted">Las animaciones dibujadas no ocupan: van dentro de la app.</p>
          </Row>
          <Row id="demo" icon={<ChartLine />} title="Datos de ejemplo" value={demoCount > 0 ? 'Puestos' : undefined} open={is('demo')}>
            <p className="small muted">Sirven para ver cómo quedan los gráficos. No se mezclan con los tuyos.</p>
            {demoCount > 0 ? (
              <button className="btn soft danger" onClick={async () => { const n = await clearDemo(); toast(`${n} sesiones de ejemplo borradas`) }}><Trash2 size={18} /> Borrar datos de ejemplo ({demoCount})</button>
            ) : (
              <button className="btn soft" onClick={async () => { const n = await loadDemo(); toast(`${n} sesiones de ejemplo cargadas`) }}>Cargar datos de ejemplo</button>
            )}
          </Row>
        </Group>

        <Group title="Privacidad e información">
          <Row id="privacidad" icon={<ShieldCheck />} title="Privacidad" value="En tu móvil" open={is('privacidad')}>
            <p className="small">Tus entrenamientos, medidas, notas y fotos se guardan en este teléfono. No hay cuentas, anuncios ni seguimiento, y la app no los manda a ningún sitio.</p>
            <p className="small">Solo sale algo si tú lo compartes: una copia, una imagen de la sesión o una rutina. Las dos últimas no llevan notas, fotos ni datos de salud.</p>
            <p className="small">La app se descarga de GitHub Pages. Los vídeos de YouTube solo se cargan si los pulsas.</p>
          </Row>
          <RowLink icon={<BookOpen />} title="Aprender" href={href('aprender')} />
          <Row id="instalar" icon={<Smartphone />} title="Instalar en el iPhone" value={isStandalone() ? 'Instalada' : undefined} open={is('instalar')}>
            {isStandalone() ? <p className="small">Ya la tienes instalada.</p> : (
              <ol className="small stack-sm" style={{ paddingLeft: 18 }}>
                <li>Abre esta página en Safari.</li>
                <li>Pulsa Compartir (el cuadrado con la flecha).</li>
                <li>Elige «Añadir a pantalla de inicio».</li>
              </ol>
            )}
          </Row>
          <Row id="licencias" icon={<Info />} title="Versión y créditos" value={APP_VERSION} open={is('licencias')}>
            <p className="small">App {APP_VERSION}. Sin anuncios ni cuentas: nada sale de tu teléfono.</p>
            <p className="small">Vídeos ({VIDEO_MANIFEST.clips.length}) y fotos: {VIDEO_MANIFEST.clips.filter((c) => c.author.startsWith('Goulart')).length} de Goulart en <a href="https://wger.de/" target="_blank" rel="noreferrer">wger</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, y {VIDEO_MANIFEST.clips.filter((c) => c.author === 'FitnessScape').length} de FitnessScape en <a href="https://commons.wikimedia.org/wiki/File:Half_rack_resistance_exercise_workout.webm" target="_blank" rel="noreferrer">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>. Recortados, sin sonido y en bucle; los de CC BY-SA mantienen su licencia.</p>
            <p className="small">Dibujos de línea ({MEDIA_MANIFEST.items.length}): <a href={MEDIA_MANIFEST.source.repo} target="_blank" rel="noreferrer">Everkinetic</a> (Greg Priday), <a href={MEDIA_MANIFEST.source.licenseUrl} target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Adaptados: escala de grises, formato WebP y colores invertidos en modo oscuro; misma licencia.</p>
            <p className="small">Dibujos en color ({REPDB_MANIFEST.items.length}): <a href="https://repdb.co/" target="_blank" rel="noreferrer">Exercise data by RepDB (repdb.co)</a>, <a href={REPDB_MANIFEST.items[0].licenseUrl} target="_blank" rel="noreferrer">RepDB Free Tier License</a>. Solo se ha cambiado el tamaño.</p>
            <p className="small">Otros dibujos ({COMMONS_MANIFEST.items.length}): Wikimedia Commons. «Squats.gif» de Wensceslao y «Plank exercise.svg» de Pk0001 (CC BY-SA 4.0), y los CDC de EE. UU. (dominio público).</p>
            <p className="small">Animaciones ({MOTION_IDS.size}) y sus láminas: dibujo propio de Forja, no revisado por un entrenador. Mapa del cuerpo: contornos de <a href="https://www.npmjs.com/package/react-muscle-highlighter" target="_blank" rel="noreferrer">react-muscle-highlighter</a> (© 2024 My Muscle Contributors, licencia MIT), repartidos en porciones por Forja.</p>
            <p className="small">Los de YouTube (el que pongas tú y los de {EXTERNAL_DEMOS.length} ejercicios) se ven dentro de la app al pulsarlos y son de sus autores. Código: licencia MIT. Letras Barlow Condensed e Inter (SIL Open Font License). Iconos Lucide (ISC).</p>
            <p className="tiny muted">Para informar de un fallo: build <span data-testid="build-commit">{__BUILD_COMMIT__}</span> · reglas {ENGINE_VERSION} · datos v{SCHEMA_VERSION}</p>
          </Row>
        </Group>

        <Group title="Zona delicada">
          <Row id="borrar" danger icon={<Trash2 />} title="Borrar todos mis datos" open={is('borrar')}>
            <p className="small">No se puede deshacer: exporta antes una copia.</p>
            <button className="btn danger solid" onClick={async () => {
              if (!(await confirm({ title: '¿Borrar todos tus datos?', body: 'Perfil, rutinas, sesiones, pesos, medidas, fotos y ejercicios propios de este teléfono.', confirm: 'Continuar', danger: true }))) return
              if (!(await confirm({ title: 'Última pregunta', body: 'No se puede deshacer.', confirm: 'Borrar definitivamente', danger: true }))) return
              await db().transaction('rw', TABLES.map((t) => db().table(t)), async () => { for (const t of TABLES) await db().table(t).clear() })
              window.location.hash = '#/hoy'
              toast('Datos borrados')
            }}><Trash2 size={18} /> Borrar todo</button>
          </Row>
        </Group>
      </main>
    </>
  )
}
