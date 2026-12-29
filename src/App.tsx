import { useLiveQuery } from 'dexie-react-hooks'
import { ChartNoAxesCombined, Dumbbell, House, Layers, RefreshCw } from 'lucide-react'
import { Suspense, createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { ScreenGuard, later, preloadScreens } from './ui/later'
import { db } from './data/db'
import { keepRoutineMedia } from './data/offline'
import { getActiveSession, getMeta, getRoutineBundle } from './data/repo'
import { isRegion } from './domain/muscleReview'
import type { Profile, Session } from './domain/types'
import { OverlayProvider } from './ui/components/overlay'
import { BodyFigure } from './ui/components/BodyMap'
import { MotionCanvas } from './ui/components/DemoStage'
import { useOnline } from './ui/hooks'
import { useNeedRefresh } from './ui/pwa'
import { go, href, useRoute } from './ui/router'
import { TodayScreen } from './ui/screens/Today'

/** Hoy va con la app; las demás pantallas llegan después, en este orden. */
const WorkoutScreen = later(() => import('./ui/screens/Workout'), (m) => m.WorkoutScreen)
const ProgressScreen = later(() => import('./ui/screens/Progress'), (m) => m.ProgressScreen)
const ExerciseDetailScreen = later(() => import('./ui/screens/Exercises'), (m) => m.ExerciseDetailScreen)
const ExercisesScreen = later(() => import('./ui/screens/Exercises'), (m) => m.ExercisesScreen)
const NewExerciseScreen = later(() => import('./ui/screens/Exercises'), (m) => m.NewExerciseScreen)
const GenerateScreen = later(() => import('./ui/screens/Routines'), (m) => m.GenerateScreen)
const RoutineDetailScreen = later(() => import('./ui/screens/Routines'), (m) => m.RoutineDetailScreen)
const RoutineEditScreen = later(() => import('./ui/screens/Routines'), (m) => m.RoutineEditScreen)
const RoutinesScreen = later(() => import('./ui/screens/Routines'), (m) => m.RoutinesScreen)
const SettingsScreen = later(() => import('./ui/screens/Settings'), (m) => m.SettingsScreen)
const SessionDetailScreen = later(() => import('./ui/screens/SessionDetail'), (m) => m.SessionDetailScreen)
const TemplateCompareScreen = later(() => import('./ui/screens/Catalog'), (m) => m.TemplateCompareScreen)
const TemplatePreviewScreen = later(() => import('./ui/screens/Catalog'), (m) => m.TemplatePreviewScreen)
const TemplatesScreen = later(() => import('./ui/screens/Catalog'), (m) => m.TemplatesScreen)
const WeekScreen = later(() => import('./ui/screens/Week'), (m) => m.WeekScreen)
const CardioReviewScreen = later(() => import('./ui/screens/Cardio'), (m) => m.CardioReviewScreen)
const ProgramsScreen = later(() => import('./ui/screens/Cardio'), (m) => m.ProgramsScreen)
const BodySearchScreen = later(() => import('./ui/screens/BodySearch'), (m) => m.BodySearchScreen)
const LearnScreen = later(() => import('./ui/screens/Learn'), (m) => m.LearnScreen)
const OnboardingScreen = later(() => import('./ui/screens/Onboarding'), (m) => m.OnboardingScreen)
const MuscleScreen = later(() => import('./ui/screens/Muscle'), (m) => m.MuscleScreen)
const PhaseScreen = later(() => import('./ui/screens/Phase'), (m) => m.PhaseScreen)
const PlacesScreen = later(() => import('./ui/screens/Places'), (m) => m.PlacesScreen)
const CalendarScreen = later(() => import('./ui/progress/CalendarScreen'), (m) => m.CalendarScreen)
const CompareScreen = later(() => import('./ui/progress/CompareScreen'), (m) => m.CompareScreen)
const GoalsScreen = later(() => import('./ui/progress/GoalsScreen'), (m) => m.GoalsScreen)
const PerformanceScreen = later(() => import('./ui/progress/PerformanceScreen'), (m) => m.PerformanceScreen)
const BodyWeekScreen = later(() => import('./ui/progress/BodyWeekScreen'), (m) => m.BodyWeekScreen)
const YearScreen = later(() => import('./ui/progress/YearScreen'), (m) => m.YearScreen)
const HybridScreen = later(() => import('./ui/screens/Hybrid'), (m) => m.HybridScreen)

interface AppState {
  profile: Profile | undefined
  currentRoutineId: string | null
  activeSession: Session | undefined
  loaded: boolean
}
const AppCtx = createContext<AppState>({ profile: undefined, currentRoutineId: null, activeSession: undefined, loaded: false })
export const useApp = () => useContext(AppCtx)

export function App() {
  const route = useRoute()
  const profile = useLiveQuery(() => db().profile.get('me'), [], null)
  const currentRoutineId = useLiveQuery(async () => ((await db().meta.get('currentRoutineId'))?.value as string | null) ?? null, [], null)
  const activeSession = useLiveQuery(() => getActiveSession(), [], null)
  const loaded = profile !== null && activeSession !== null
  const state: AppState = { profile: profile ?? undefined, currentRoutineId: currentRoutineId ?? null, activeSession: activeSession ?? undefined, loaded }

  const [section] = route.path
  useEffect(() => {
    if (!route.path.length) go('hoy', true)
  }, [route.path.length])
  useScrollRestoration(route.path.join('/'))
  useEffect(() => { if (loaded) preloadScreens() }, [loaded])
  useRoutineMedia(currentRoutineId ?? null)
  // El dibujo del cuerpo y el de las animaciones se traen en un rato libre: después no dependen de la red.
  useEffect(() => {
    if (!loaded) return
    const t = window.setTimeout(() => { BodyFigure.warm(); MotionCanvas.warm() }, 2500)
    return () => window.clearTimeout(t)
  }, [loaded])

  let screen: ReactNode
  let tab: string | null = section ?? 'hoy'
  if (!loaded) screen = <div className="page" aria-busy="true" />
  else if (!state.profile && section !== 'ajustes') {
    screen = <OnboardingScreen />
    tab = null
  } else {
    switch (section) {
      case 'entreno':
        screen = <WorkoutScreen sessionId={route.path[1]} />
        tab = null
        break
      case 'rutinas':
        if (route.path[1] === 'plantillas' && route.path[2] === 'comparar') screen = <TemplateCompareScreen ids={(route.query.get('ids') ?? '').split(',').filter(Boolean)} />
        else if (route.path[1] === 'plantillas' && route.path[2]) screen = <TemplatePreviewScreen key={route.path[2]} templateId={route.path[2]} />
        else if (route.path[1] === 'plantillas') screen = <TemplatesScreen />
        else if (route.path[1] === 'generar') screen = <GenerateScreen />
        else if (route.path[1] === 'programas') screen = <ProgramsScreen key={route.path[2] ?? ''} id={route.path[2]} />
        else if (route.path[1] === 'revision') screen = <CardioReviewScreen />
        else if (route.path[1] === 'semana') {
          screen = <WeekScreen />
          tab = null // abajo va «Guardar»
        }
        else if (route.path[1] === 'combinado') {
          screen = <HybridScreen />
          tab = null
        }
        else if (route.path[1] && route.path[2] === 'editar') {
          screen = <RoutineEditScreen key={route.path[1]} routineId={route.path[1]} />
          tab = null // abajo va «Guardar»
        }
        else if (route.path[1]) screen = <RoutineDetailScreen routineId={route.path[1]} />
        else screen = <RoutinesScreen />
        break
      case 'ejercicios':
        if (route.path[1] === 'cuerpo') screen = <BodySearchScreen />
        else if (route.path[1] === 'nuevo') screen = <NewExerciseScreen />
        else if (route.path[1]) screen = <ExerciseDetailScreen key={route.path[1]} exerciseId={route.path[1]} />
        else screen = <ExercisesScreen />
        break
      case 'progreso':
        if (route.path[1] === 'sesion' && route.path[2]) screen = <SessionDetailScreen sessionId={route.path[2]} />
        else if (route.path[1] === 'calendario') screen = <CalendarScreen />
        else if (route.path[1] === 'objetivos') screen = <GoalsScreen />
        else if (route.path[1] === 'rendimiento') screen = <PerformanceScreen />
        else if (route.path[1] === 'anual') screen = <YearScreen />
        else if (route.path[1] === 'comparar') screen = <CompareScreen />
        else if (route.path[1] === 'semana') screen = <BodyWeekScreen />
        else if (route.path[1] === 'fase') screen = <PhaseScreen />
        else if (route.path[1] === 'musculo' && isRegion(route.path[2])) screen = <MuscleScreen key={route.path[2]} region={route.path[2]} />
        else screen = <ProgressScreen />
        break
      case 'ajustes':
        screen = route.path[1] === 'gimnasios' ? <PlacesScreen id={route.path[2]} /> : route.path[1] === 'deportes' ? <HybridScreen key="dep" settings /> : <SettingsScreen section={route.path[1]} />
        tab = null
        break
      case 'perfil':
        screen = <OnboardingScreen editing />
        tab = null
        break
      case 'aprender':
        screen = <LearnScreen section={route.path[1]} focus={route.query.get('f')} />
        tab = null
        break
      default:
        screen = <TodayScreen />
        tab = 'hoy'
    }
  }

  return (
    <AppCtx.Provider value={state}>
      <OverlayProvider>
        <div className="app">
          <UpdateBanner hasActive={!!state.activeSession} />
          <ScreenGuard at={route.path.join('/')}><Suspense fallback={<div className="page" aria-busy="true" />}>{screen}</Suspense></ScreenGuard>
        </div>
        {tab && <TabBar current={tab} />}
      </OverlayProvider>
    </AppCtx.Provider>
  )
}

/** Al elegir o cambiar la rutina se guardan sus vídeos e imágenes en segundo plano (con un margen para no competir con la carga). */
function useRoutineMedia(routineId: string | null): void {
  const online = useOnline()
  const version = useLiveQuery(async () => (routineId ? (await getRoutineBundle(routineId))?.version ?? null : null), [routineId])
  useEffect(() => {
    if (!version || !online) return
    const t = window.setTimeout(() => {
      void getMeta<boolean>('autoDrawings', true).then((on) => keepRoutineMedia(version.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)), on))
    }, 1500)
    return () => window.clearTimeout(t)
  }, [version?.id, online])
}

/**
 * Posición de desplazamiento por entrada del historial (F7): al entrar en una pantalla nueva (p. ej. una ficha),
 * arriba del todo; al volver atrás, la posición en la que estabas (p. ej. en la lista de ejercicios).
 */
function useScrollRestoration(key: string): void {
  const positions = useRef(new Map<string, number>())
  const currentEntry = useRef<string | null>(null)
  useEffect(() => {
    try {
      history.scrollRestoration = 'manual'
    } catch {
      /* navegador antiguo */
    }
    const onScroll = () => {
      if (currentEntry.current) positions.current.set(currentEntry.current, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    let entry = (history.state as { forjaKey?: string } | null)?.forjaKey
    const saved = entry ? positions.current.get(entry) : undefined
    if (!entry) {
      entry = `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
      try {
        history.replaceState({ ...(history.state ?? {}), forjaKey: entry }, '')
      } catch {
        /* sin history */
      }
    }
    currentEntry.current = entry
    if (saved === undefined) {
      window.scrollTo(0, 0)
      return
    }
    // Volver: restaurar cuando el contenido ya tenga altura suficiente (los datos cargan de forma asíncrona).
    let tries = 0
    let raf = 0
    const tick = () => {
      if (document.documentElement.scrollHeight - window.innerHeight >= saved - 2 || tries++ > 60) {
        window.scrollTo(0, saved)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key])
}

function TabBar({ current }: { current: string }) {
  const items = [
    { id: 'hoy', label: 'Hoy', icon: <House aria-hidden /> },
    { id: 'rutinas', label: 'Rutinas', icon: <Layers aria-hidden /> },
    { id: 'ejercicios', label: 'Ejercicios', icon: <Dumbbell aria-hidden /> },
    { id: 'progreso', label: 'Progreso', icon: <ChartNoAxesCombined aria-hidden /> },
  ]
  return (
    <div className="tabbar">
      <nav aria-label="Secciones">
        {items.map((it) => (
          <a key={it.id} className="tab" href={href(it.id)} aria-current={current === it.id ? 'page' : undefined}>
            {it.icon}
            {it.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

function UpdateBanner({ hasActive }: { hasActive: boolean }) {
  const [need, update] = useNeedRefresh()
  if (!need) return null
  return (
    <div className="note info" role="status" style={{ margin: '8px 16px 0', marginTop: 'calc(var(--safe-top) + 8px)' }}>
      <RefreshCw aria-hidden />
      <div className="grow stack-sm">
        <strong>Hay una versión nueva de la app</strong>
        {hasActive ? (
          <span className="small">Se aplicará cuando termines el entrenamiento en curso. Tus datos ya están guardados.</span>
        ) : (
          <>
            <span className="small">Actualizar no borra tus datos.</span>
            <button className="btn small primary" onClick={() => void update()}>Actualizar ahora</button>
          </>
        )}
      </div>
    </div>
  )
}
