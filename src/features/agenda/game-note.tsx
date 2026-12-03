import { Whistle } from 'lucide-react'
import { useLogs } from '@/app/logs-store'
import type { PlannedSession } from '@/domain/types'
import { adjustmentNote, gameAdjustment, gameDates, type GameAdjustment } from '@/lib/game-day'
import { familyStyle } from '@/lib/session-types'

/** How a refereed game changes this session, if at all. */
export function useGameAdjustment(session: PlannedSession): GameAdjustment | undefined {
  const { agenda } = useLogs()
  return gameAdjustment(session, gameDates(agenda))
}

/** Ice-family note above a session that a game changed. */
export function GameNote({ adjustment }: { adjustment: GameAdjustment | undefined }) {
  if (!adjustment) return null
  return (
    <p
      role="note"
      data-game-note
      className="flex items-start gap-2.5 rounded-(--radius-group) px-3.5 py-[11px] text-[15px] font-medium"
      style={familyStyle('ice')}
    >
      <Whistle aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2.25} />
      {adjustmentNote(adjustment)}
    </p>
  )
}
