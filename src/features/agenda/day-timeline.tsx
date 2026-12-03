import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useLogs } from '@/app/logs-store'
import { useOpenSession } from '@/app/session-transition'
import { ListGroup } from '@/components/list-group'
import { SessionTypeIcon } from '@/components/session-type-badge'
import type { AgendaItem, IsoDate, PlannedSession } from '@/domain/types'
import { sessionDurationLabel } from '@/features/sessions/session-content'
import { gameAdjustment, gameDates } from '@/lib/game-day'
import { cn } from 'cn'
import { AgendaEditor, type AgendaDraft } from './agenda-editor'
import { AgendaRow, TimeCell } from './agenda-row'

type Entry =
  | { kind: 'agenda'; time?: string; item: AgendaItem }
  | { kind: 'session'; time?: undefined; session: PlannedSession }

/**
 * Today as one timeline: physio, games and dated reminders at their time, then the day's
 * sessions ("Any time"), so the whole day reads top to bottom.
 */
export function DayTimeline({
  date,
  sessions,
}: {
  date: IsoDate
  sessions: readonly PlannedSession[]
}) {
  const { agenda, saveAgenda } = useLogs()
  const openSession = useOpenSession()
  const [draft, setDraft] = useState<AgendaDraft | null>(null)
  const games = gameDates(agenda)

  const timed: Entry[] = agenda
    .filter((a) => a.date === date && !(a.kind === 'reminder' && a.done))
    .map((item) => ({ kind: 'agenda' as const, time: item.time, item }))
  const entries: Entry[] = [
    ...timed.filter((e) => e.time).sort((a, b) => a.time!.localeCompare(b.time!)),
    ...sessions.map((session) => ({ kind: 'session' as const, session })),
    ...timed.filter((e) => !e.time),
  ]

  return (
    <>
      <ListGroup title="Your day">
        {entries.map((entry) =>
          entry.kind === 'agenda' ? (
            <AgendaRow
              key={entry.item.id}
              item={entry.item}
              timeline
              onEdit={setDraft}
              onToggle={(item) => void saveAgenda({ ...item, done: !item.done })}
            />
          ) : (
            <SessionEntry
              key={entry.session.id}
              session={entry.session}
              replaced={gameAdjustment(entry.session, games)?.kind === 'replaced'}
              onOpen={(e) => openSession(entry.session, e)}
            />
          ),
        )}
        <button
          type="button"
          onClick={() => setDraft({ date })}
          className="press text-navy flex min-h-11 w-full items-center gap-2.5 px-3.5 py-[11px] text-[15px] font-semibold"
        >
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          Add physio, game or reminder
        </button>
      </ListGroup>
      <AgendaEditor draft={draft} onClose={() => setDraft(null)} />
    </>
  )
}

function SessionEntry({
  session,
  replaced,
  onOpen,
}: {
  session: PlannedSession
  replaced: boolean
  onOpen: (e: React.MouseEvent<HTMLElement>) => void
}) {
  const duration = session.choiceGroupId
    ? `${sessionDurationLabel(session) ?? ''} · or football`
    : sessionDurationLabel(session)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="press flex min-h-11 w-full items-center gap-2.5 py-[11px] pr-3.5 pl-3.5 text-left text-[15px]"
    >
      <TimeCell />
      <SessionTypeIcon type={session.type} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('text-ink truncate', replaced && 'text-ink-muted line-through')}>
          {session.title}
        </span>
        <span className="text-ink-muted truncate text-[13px]">
          {replaced ? 'Replaced by the game' : duration}
        </span>
      </span>
    </button>
  )
}
