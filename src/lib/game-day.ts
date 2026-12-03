import type { AgendaItem, IsoDate, PlannedSession } from '../domain/types'
import { addDays } from './dates'

/**
 * A refereed game is the priority of its day (owner decision 2026-12-03):
 * - game day: every session except upper body is replaced by the game;
 * - the day before and after: leg sessions become light, hard bike sessions an easy 30 min;
 * - upper body is never changed. Deleting the game restores everything.
 */
export type GameAdjustment =
  | { kind: 'replaced' }
  | { kind: 'light'; when: 'before' | 'after' }
  | { kind: 'easy-bike'; when: 'before' | 'after' }

const UNTOUCHED = new Set<PlannedSession['type']>(['push', 'pull', 'ice'])

/** Bike sessions with more than one segment have hard intervals. */
const isHardBike = (s: PlannedSession) => (s.bike?.segments.length ?? 0) > 1

export function gameDates(agenda: readonly AgendaItem[]): Set<IsoDate> {
  return new Set(
    agenda.filter((a) => a.kind === 'game' && !a.deleted && a.date).map((a) => a.date!),
  )
}

export function gameAdjustment(
  session: PlannedSession,
  games: ReadonlySet<IsoDate>,
): GameAdjustment | undefined {
  if (UNTOUCHED.has(session.type) || games.size === 0) return undefined
  if (games.has(session.date)) return { kind: 'replaced' }
  const when = games.has(addDays(session.date, 1))
    ? 'before'
    : games.has(addDays(session.date, -1))
      ? 'after'
      : undefined
  if (!when) return undefined
  if (session.type === 'leg' || session.type === 'full') return { kind: 'light', when }
  if (session.type === 'bike' && isHardBike(session)) return { kind: 'easy-bike', when }
  return undefined
}

const gameWhen = (when: 'before' | 'after') => (when === 'before' ? 'tomorrow' : 'yesterday')

/** Coach line shown on the session. */
export function adjustmentNote(a: GameAdjustment): string {
  switch (a.kind) {
    case 'replaced':
      return 'Game day: the game replaces this session.'
    case 'light':
      return `Game ${gameWhen(a.when)}: light version, about 2/3 of the sets at RIR 4.`
    case 'easy-bike':
      return `Game ${gameWhen(a.when)}: ride 30 min easy instead of the intervals.`
  }
}

/** Calendar title for an adjusted plan event, from its normal title. */
export function adjustedSummary(base: string, a: GameAdjustment): string {
  switch (a.kind) {
    case 'replaced':
      return `${base} · replaced by game`
    case 'light':
      return `${base} · light (game)`
    case 'easy-bike':
      return 'BIKE · Easy 30 min (game)'
  }
}
