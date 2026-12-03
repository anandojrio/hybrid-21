import { createContext, useCallback, useContext, type MouseEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { SessionType } from '@/domain/types'

type OpenSession = (
  session: { id: string; type: SessionType },
  event?: MouseEvent<HTMLElement>,
  hash?: string,
) => void

const SessionTransitionContext = createContext<OpenSession | null>(null)

/**
 * Opens a session detail screen. It uses the shell's push slide like every other screen
 * (owner choice 2026-12-03); the earlier color flood from the tap point is retired.
 */
export function SessionTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const open = useCallback<OpenSession>(
    (session, _event, hash = '') => navigate(`/session/${session.id}${hash}`),
    [navigate],
  )
  return (
    <SessionTransitionContext.Provider value={open}>{children}</SessionTransitionContext.Provider>
  )
}

/** Opens a session detail screen. */
// eslint-disable-next-line react-refresh/only-export-components
export function useOpenSession(): OpenSession {
  const open = useContext(SessionTransitionContext)
  const navigate = useNavigate()
  return open ?? ((session, _event, hash = '') => navigate(`/session/${session.id}${hash}`))
}
