import { getSessionsForDate, getVisibleSessionsForDate } from '@/data/training-plan'
import type { IsoDate, SessionLog } from '@/domain/types'
import type { WeekStripDay } from '@/components/week-strip'
import { addDays } from '@/lib/dates'
import { gameAdjustment } from '@/lib/game-day'
import { dayStatus, listedStatus } from './use-session-state'

/** The seven week-strip cells from `weekStart`; a game hides the unlogged sessions it replaces. */
export function weekStripDays(
  weekStart: IsoDate,
  logs: readonly SessionLog[],
  games: ReadonlySet<IsoDate>,
): WeekStripDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i)
    const sessions = getVisibleSessionsForDate(date)
      .map((s) => ({
        type: s.type,
        status: listedStatus(s, logs),
        replaced: gameAdjustment(s, games)?.kind === 'replaced',
      }))
      .filter((s) => !s.replaced || s.status !== 'planned')
      .map(({ type, status }) => ({ type, status }))
    return {
      date,
      status: dayStatus(getSessionsForDate(date), logs),
      sessions,
      game: games.has(date),
    }
  })
}
