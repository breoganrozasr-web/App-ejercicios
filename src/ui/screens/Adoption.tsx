import { useLiveQuery } from 'dexie-react-hooks'
import { Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { backToVersion, createRoutine, saveRoutineVersion, setCurrentRoutine, setMeta } from '../../data/repo'
import { dayDuration, weeklyRegionVolume } from '../../domain/engine/analysis'
import { DEFAULT_TARGET_REGIONS, REGION_LABEL } from '../../domain/engine/contribution'
import { PROPOSAL_VERSION } from '../../domain/engine/params'
import { RECIPE_BY_ID, onMyDays, rankRecipes, type RecipeBuild } from '../../domain/engine/recipes'
import type { Routine, RoutineVersion } from '../../domain/types'
import { useSave, useToast } from '../components/overlay'
import { RoutineDaysView } from '../components/RoutineParts'
import { go } from '../router'
import { usePlanProfile } from '../personal'
import { useProgram } from '../useProgram'

/** a < b en versiones «x.y.z». La última cifra son correcciones pequeñas: no es motivo para proponer otra rutina. */
export function olderVersion(a: string | undefined, b: string): boolean {
  const pa = (a ?? '0').split('.').map((x) => Number(x) || 0)
  const pb = b.split('.').map((x) => Number(x) || 0)
  for (let i = 0; i < 2; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0)
  return false
}

/**
 * ¿Hay nuevas opciones para revisar esta rutina? Solo para rutinas de plantilla o generadas con un motor o una versión
 * editorial anterior. Las rutinas manuales no se marcan como incorrectas por su edad.
 */
export function adoptionCandidate(routine: Routine, version: RoutineVersion): boolean {
  if (routine.kind !== 'template' && routine.kind !== 'generated') return false
  if (routine.isDemo || version.plan?.hybrid) return false
  const t = version.plan?.template
  if (t) {
    const r = RECIPE_BY_ID[t.id]
    return !!r && r.version > t.version
  }
  return olderVersion(version.engineVersion, PROPOSAL_VERSION)
}

/** Lo que ya se ha contestado: por versión de rutina (hasta la 1.7) o por rutina y propuesta, para no volver a preguntar tras editarla. */
function useDismissed(): Record<string, number> {
  return useLiveQuery(async () => ((await db().meta.get('adoptionDismissed'))?.value as Record<string, number> | undefined) ?? {}, [], {} as Record<string, number>)
}
function offerKey(routine: Routine, version: RoutineVersion): string {
  const t = version.plan?.template
  return `${routine.id}:${t ? `${t.id}@${RECIPE_BY_ID[t.id]?.version}` : PROPOSAL_VERSION.split('.').slice(0, 2).join('.')}`
}
const pending = (routine: Routine, version: RoutineVersion, dismissed: Record<string, number>) => adoptionCandidate(routine, version) && !dismissed[version.id] && !dismissed[offerKey(routine, version)]

/** Enlace discreto para Hoy (una sola línea). */
export function useAdoptionPending(routine: Routine | undefined, version: RoutineVersion | undefined): boolean {
  const dismissed = useDismissed()
  return !!routine && !!version && pending(routine, version, dismissed)
}

export function AdoptionCard({ routine, version }: { routine: Routine; version: RoutineVersion }) {
  const { profile: saved, activeSession } = useApp()
  const profile = usePlanProfile(saved)
  const dismissed = useDismissed()
  const { view: program } = useProgram()
  const [open, setOpen] = useState(false)
  const toast = useToast()
  const save = useSave()
  const learningDone = !!program && program.phase !== 'learning' && (program.validDays > 0 || program.phase === 'progression')
  const proposal = useMemo<{ build: RecipeBuild; same: boolean } | null>(() => {
    if (!profile || !open) return null
    const fits = rankRecipes(profile, { learningDone })
    const same = routine.templateId ? fits.find((f) => f.recipe.id === routine.templateId) : undefined
    if (same) return { build: same.build, same: true }
    const top = fits.find((f) => f.fits)
    return top ? { build: top.build, same: false } : null
  }, [profile, open, routine.templateId, learningDone])
  if (!profile || !pending(routine, version, dismissed)) return null
  const keep = async () => {
    await setMeta('adoptionDismissed', { ...dismissed, [offerKey(routine, version)]: Date.now() })
    toast('Tu rutina se queda como está')
  }
  return (
    <section className="card flat stack-sm" aria-label="Propuesta más nueva para tu rutina">
      <div className="row"><Sparkles size={18} aria-hidden className="faint" /><strong className="grow">Hay una propuesta más nueva</strong></div>
      <div className="row">
        <button className="btn soft small grow" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ocultar' : 'Comparar'}</button>
        <button className="btn ghost small" onClick={() => void keep()}>Mantener la mía</button>
      </div>
      {open && !proposal && <p className="small muted">Ahora mismo ninguna plantilla encaja con tu perfil.</p>}
      {open && proposal && (
        <div className="stack-sm">
          <p className="small">{proposal.same ? `«${proposal.build.recipe.name}» ha cambiado desde que la elegiste.` : `La que mejor encaja contigo ahora: «${proposal.build.recipe.name}».`}</p>
          <Comparison version={version} build={proposal.build} />
          {activeSession && <p className="small muted">Termina o descarta el entrenamiento que tienes abierto para cambiar de rutina.</p>}
          {proposal.same && (
            <button
              className="btn primary block"
              disabled={!!activeSession}
              onClick={async () => {
                const d = onMyDays(proposal.build, profile.days)
                const ok = await save(() => saveRoutineVersion(routine.id, { days: d.days, schedule: d.schedule, rationale: d.rationale, warnings: d.warnings, engineVersion: d.engineVersion, plan: d.plan, familiarization: d.familiarization, rampWeeks: 0 }, `Plantilla actualizada: «${proposal.build.recipe.name}»`))
                if (ok) toast('Rutina actualizada', { label: 'Deshacer', run: () => void backToVersion(routine.id, version.id) })
              }}
            >
              Actualizar mi rutina
            </button>
          )}
          <button
            className={`btn ${proposal.same ? 'soft' : 'primary'} block`}
            disabled={!!activeSession}
            onClick={async () => {
              let id = ''
              const ok = await save(async () => { id = (await createRoutine(onMyDays(proposal.build, profile.days), { makeCurrent: true, changeNote: `Plantilla «${proposal.build.recipe.name}»` })).id })
              if (!ok) return
              toast(`Tu rutina ahora es «${proposal.build.recipe.name}»`, { label: 'Deshacer', run: () => void setCurrentRoutine(routine.id) })
              go(`rutinas/${id}`)
            }}
          >
            {proposal.same ? 'Guardarla como otra rutina' : 'Usar la nueva'}
          </button>
        </div>
      )}
    </section>
  )
}

function Comparison({ version, build }: { version: RoutineVersion; build: RecipeBuild }) {
  const before = weeklyRegionVolume(version)
  const minBefore = Math.max(0, ...version.days.map((d) => dayDuration(d).minutes))
  const cell = (n?: number, d?: number) => `${String(n ?? 0).replace('.', ',')} en ${d ?? 0} ${d === 1 ? 'día' : 'días'}`
  return (
    <>
      <table className="freq-table small" style={{ width: '100%' }}>
        <thead><tr><th scope="col" style={{ textAlign: 'left' }}>Series</th><th scope="col">La tuya</th><th scope="col">La nueva</th></tr></thead>
        <tbody>
          {DEFAULT_TARGET_REGIONS.map((r) => {
            const a = before.find((x) => x.region === r), b = build.volume.find((x) => x.region === r)
            return <tr key={r}><th scope="row" style={{ textAlign: 'left' }}>{REGION_LABEL[r]}</th><td className="num">{cell(a?.direct, a?.directDays)}</td><td className="num">{cell(b?.direct, b?.directDays)}</td></tr>
          })}
          <tr><th scope="row" style={{ textAlign: 'left' }}>Días</th><td className="num">{version.days.length}</td><td className="num">{build.draft.days.length}</td></tr>
          <tr><th scope="row" style={{ textAlign: 'left' }}>Sesión más larga</th><td className="num">≈{minBefore} min</td><td className="num">≈{build.maxMinutes} min</td></tr>
        </tbody>
      </table>
      <details className="more">
        <summary>Ver sus ejercicios</summary>
        <RoutineDaysView version={{ ...build.draft }} />
      </details>
    </>
  )
}
