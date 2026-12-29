import { Heart, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../App'
import { saveProfile } from '../../data/repo'
import { avoiding, emptyPref, type Avoid, type ExercisePref } from '../../domain/personal'
import type { Exercise } from '../../domain/types'
import { addDays, formatDateShort, toLocalDate } from '../../domain/util'
import { useFavoriteExercises } from '../favorites'
import { saveExercisePref, useExercisePrefs } from '../personal'
import { href } from '../router'
import { RowLink } from './brasa'
import { Segmented, Toggle } from './inputs'
import { Sheet, useToast } from './overlay'

/** Lo dicho de un ejercicio, en pocas palabras. */
function summary(p: ExercisePref | undefined, fav: boolean, out: boolean, today: string): string {
  const a = avoiding(p, today)
  const l = [out && 'Fuera de tus propuestas', a && (a.why === 'pain' ? 'Apartado por una molestia' : 'Apartado un tiempo'), p?.noGear && 'No tienes el material', fav && 'Favorito', p?.comfortable && 'Te resulta cómodo', p?.other && 'Prefieres otra variante'].filter((x): x is string => !!x)
  return l.length ? l.slice(0, 2).join(' · ') : 'Gustos, material y qué no proponer'
}

/**
 * Qué piensas de un ejercicio (1.20). Cada cosa va por su lado: un gusto ordena, la falta de material y lo apartado quitan de las
 * propuestas, y una molestia no se guarda como gusto. Nada de esto cambia la rutina que ya tienes ni lo hecho.
 */
export function OpinionRow({ ex }: { ex: Exercise }) {
  const { profile } = useApp()
  const prefs = useExercisePrefs()
  const [favs, toggleFav] = useFavoriteExercises()
  const [open, setOpen] = useState(false)
  const [why, setWhy] = useState<Avoid['why']>('other')
  const toast = useToast()
  const today = toLocalDate()
  const p = prefs[ex.id], fav = favs.includes(ex.id), out = !!profile?.excludedExercises.includes(ex.id), a = avoiding(p, today)
  const put = (patch: Partial<ExercisePref>) => void saveExercisePref(ex.id, patch)
  const avoid = (weeks: number | null) => { put({ avoid: { why, since: today, until: weeks === null ? null : addDays(today, weeks * 7) } }); toast(weeks === null ? 'Apartado hasta que lo quites' : `Apartado hasta el ${formatDateShort(addDays(today, weeks * 7))}`) }
  return (
    <>
      <RowLink icon={<Heart />} title="Qué te parece este ejercicio" desc={summary(p, fav, out, today)} onClick={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={ex.name}>
        <div className="stack">
          <section className="stack-sm" aria-label="Gustos">
            <h3>Gustos</h3>
            <Toggle checked={fav} onChange={() => toggleFav(ex.id)} label="Favorito" desc="Sale el primero al buscar y al cambiar un ejercicio." />
            <Toggle checked={!!p?.comfortable} onChange={(v) => put({ comfortable: v || undefined, ...(v ? { other: undefined } : {}) })} label="Me resulta cómodo" />
            <Toggle checked={!!p?.other} onChange={(v) => put({ other: v || undefined, ...(v ? { comfortable: undefined } : {}) })} label="Prefiero otra variante" desc="Se sigue proponiendo, pero más abajo." />
          </section>
          <section className="stack-sm" aria-label="Material">
            <h3>Material</h3>
            <Toggle checked={!!p?.noGear} onChange={(v) => put({ noGear: v || undefined })} label="No tengo este material" desc="Solo quita este ejercicio de las propuestas." />
            <a className="small tap" href={href('ajustes/gimnasios')}>Cambiar todo mi material</a>
          </section>
          <section className="stack-sm" aria-label="Evitar un tiempo">
            <h3>Evitar un tiempo</h3>
            {a ? (
              <div className="card flat tight row">
                <span className="grow small"><strong>{a.why === 'pain' ? 'Por una molestia' : 'Apartado'}</strong> desde el {formatDateShort(a.since)}{a.until ? `, hasta el ${formatDateShort(a.until)}` : ', hasta que lo quites'}.{a.why === 'pain' ? ' Si no mejora, consúltalo con un profesional antes de volver.' : ''}</span>
                <button className="btn soft small" onClick={() => put({ avoid: null })}><X size={16} aria-hidden /> Quitar</button>
              </div>
            ) : (
              <>
                {p?.avoid?.until && p.avoid.until < today && <p className="small muted">Lo apartaste hasta el {formatDateShort(p.avoid.until)}{p.avoid.why === 'pain' ? ' por una molestia. Si aún molesta, vuelve a apartarlo' : ''}.</p>}
                <Segmented label="Por qué lo evitas" value={why} onChange={setWhy} options={[{ value: 'other', label: 'No me apetece' }, { value: 'pain', label: 'Me molesta' }]} />
                {why === 'pain' && <p className="small">Se guarda como molestia, no como gusto. La app no sabe a qué se debe: si dura o va a más, consúltalo.</p>}
                <div className="row wrap">
                  <button className="btn soft small grow" onClick={() => avoid(2)}>2 semanas</button>
                  <button className="btn soft small grow" onClick={() => avoid(4)}>4 semanas</button>
                  <button className="btn soft small grow" onClick={() => avoid(null)}>Hasta que lo quite</button>
                </div>
              </>
            )}
          </section>
          {profile && (
            <section className="stack-sm" aria-label="Excluir">
              <h3>Para siempre</h3>
              <Toggle checked={out} onChange={(v) => void saveProfile({ ...profile, excludedExercises: v ? [...profile.excludedExercises, ex.id] : profile.excludedExercises.filter((x) => x !== ex.id), updatedAt: Date.now() }, v ? `Excluido de las propuestas: ${ex.name}` : `Vuelve a las propuestas: ${ex.name}`)} label="Excluir de mis propuestas" desc="Lo puedes seguir añadiendo a mano." />
            </section>
          )}
          <p className="tiny muted">Tu rutina de ahora y tu historial no cambian. Los problemas de salud se ponen en <a href={href('perfil')}>tu perfil</a>, no aquí.</p>
          {(!emptyPref(p)) && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => put({ comfortable: undefined, other: undefined, noGear: undefined, avoid: null })}>Borrar lo dicho de este ejercicio</button>}
        </div>
      </Sheet>
    </>
  )
}
