import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { useApp } from '../App'
import { currentGym } from '../data/places'
import { profileAt } from '../domain/places'
import type { Profile } from '../domain/types'

/** El perfil tal como vale donde se entrena ahora: con el material de ese gimnasio, no con el del sitio de siempre. */
export function useHere(): Profile | undefined {
  const { profile } = useApp()
  const gym = useLiveQuery(() => currentGym(), [])
  return useMemo(() => (profile ? profileAt(profile, gym) : undefined), [profile, gym])
}
