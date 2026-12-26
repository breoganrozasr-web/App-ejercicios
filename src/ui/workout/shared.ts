import type { Session } from '../../domain/types'

export type Upd = (f: (s: Session) => Session, undoLabel?: string) => void
