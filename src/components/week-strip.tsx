import { ChevronLeft, ChevronRight, Moon, Whistle } from 'lucide-react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { useId } from 'react'
import { useReduceMotion } from '@/app/motion-preference'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import type { IsoDate, SessionStatus, SessionType } from '@/domain/types'
import { formatIsoDate } from '@/lib/dates'
import { familyStyle } from '@/lib/session-types'
import { SessionTypeIcon } from './session-type-badge'
import { dayAccessibleLabel } from './week-strip-label'
import { StatusMarker } from './status-marker'

export interface WeekStripSession {
  type: SessionType
  status: SessionStatus
}

export interface WeekStripDay {
  date: IsoDate
  sessions: readonly WeekStripSession[]
  /** Day-level marker; omit when nothing is logged yet. */
  status?: Exclude<SessionStatus, 'planned'>
  /** A refereed game is planned that day. */
  game?: boolean
}

interface WeekStripProps {
  title: string
  days: readonly WeekStripDay[]
  selectedDate: IsoDate
  today: IsoDate
  onSelectDate: (date: IsoDate) => void
  onPrevWeek?: () => void
  onNextWeek?: () => void
  onToday?: () => void
  /** +1 when moving forward, -1 backward; drives the slide direction. */
  direction?: number
  /** Only the seven day cells, no title or week buttons (Today, blend A). */
  compact?: boolean
  className?: string
}

const SWIPE_DISTANCE = 60
const MAX_ICONS = 3

export function WeekStrip({
  title,
  days,
  selectedDate,
  today,
  onSelectDate,
  onPrevWeek,
  onNextWeek,
  onToday,
  direction = 0,
  compact = false,
  className,
}: WeekStripProps) {
  const reduceMotion = useReduceMotion()
  // Per strip, so the selection never flies between two screens during a transition.
  const selectionId = useId()
  const weekKey = days[0]?.date ?? 'empty'

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x <= -SWIPE_DISTANCE) onNextWeek?.()
    else if (info.offset.x >= SWIPE_DISTANCE) onPrevWeek?.()
  }

  return (
    <section className={cn('flex flex-col gap-3', className)} aria-label="Week">
      {compact ? null : (
        <div className="flex items-center gap-1">
          <h2 className="text-ink tabular flex-1 truncate text-base font-semibold">{title}</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous week"
            onClick={onPrevWeek}
            disabled={!onPrevWeek}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next week"
            onClick={onNextWeek}
            disabled={!onNextWeek}
          >
            <ChevronRight />
          </Button>
          {onToday ? (
            <Button variant="secondary" size="sm" onClick={onToday}>
              Today
            </Button>
          ) : null}
        </div>
      )}

      <div className="overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.ol
            key={weekKey}
            custom={direction}
            // Slides a full week, like scrolling; reduced motion keeps only a short fade.
            initial={reduceMotion ? { opacity: 0 } : { x: `${direction * 100}%`, opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { x: `${direction * -100}%`, opacity: 0.4 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            drag={onPrevWeek || onNextWeek ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={handleDragEnd}
            className="grid touch-pan-y grid-cols-7 gap-1"
          >
            {days.map((day) => (
              <DayPill
                key={day.date}
                day={day}
                selected={day.date === selectedDate}
                isToday={day.date === today}
                label={dayAccessibleLabel(day, today)}
                selectionId={selectionId}
                reduceMotion={reduceMotion}
                onSelect={() => onSelectDate(day.date)}
              />
            ))}
          </motion.ol>
        </AnimatePresence>
      </div>
    </section>
  )
}

interface DayPillProps {
  day: WeekStripDay
  selected: boolean
  isToday: boolean
  label: string
  onSelect: () => void
  selectionId: string
  reduceMotion: boolean
}

function DayPill({
  day,
  selected,
  isToday,
  label,
  onSelect,
  selectionId,
  reduceMotion,
}: DayPillProps) {
  const shown = day.sessions.slice(0, day.game ? MAX_ICONS - 1 : MAX_ICONS)
  const cellColor = selected ? 'var(--navy)' : 'var(--surface)'
  return (
    <li className="flex min-w-0">
      {/* Blend A `.d`: white cell, today outlined in red, selected day filled navy. */}
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        aria-pressed={selected}
        className={cn(
          'bg-surface relative flex w-full min-w-11 flex-col items-center gap-[3px] rounded-(--radius-cell) pt-1.5 pb-[7px] text-[11px] transition-colors duration-(--dur-base)',
          selected ? 'text-white' : 'text-ink',
        )}
        style={isToday && !selected ? { boxShadow: 'inset 0 0 0 2.5px var(--red)' } : undefined}
      >
        {/* The navy selection slides to the tapped day. */}
        {selected ? (
          <motion.span
            aria-hidden
            layoutId={selectionId}
            transition={
              reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }
            }
            className="bg-navy absolute inset-0 rounded-(--radius-cell)"
          />
        ) : null}
        <span aria-hidden className="relative">
          {formatIsoDate(day.date, 'EEEEE')}
        </span>
        <b className="tabular relative text-[15px] leading-tight" aria-hidden>
          {formatIsoDate(day.date, 'd')}
        </b>
        <span className="relative flex h-[26px] items-center justify-center" aria-hidden>
          {day.game ? (
            <span
              data-game-tile
              className="inline-grid size-[26px] shrink-0 place-items-center rounded-[8px]"
              style={familyStyle('ice')}
            >
              <Whistle className="size-[15px]" strokeWidth={2} />
            </span>
          ) : null}
          {shown.length === 0 && !day.game ? (
            <Moon className="size-[15px] opacity-60" strokeWidth={2} />
          ) : (
            shown.map((session, i) => (
              <SessionTypeIcon
                key={`${session.type}-${i}`}
                type={session.type}
                className={i > 0 || day.game ? '-ml-3' : undefined}
                style={i > 0 || day.game ? { boxShadow: `0 0 0 2px ${cellColor}` } : undefined}
              />
            ))
          )}
        </span>
        <span className="relative flex h-3.5 items-center" aria-hidden>
          {day.status ? <StatusMarker status={day.status} variant="dot" /> : null}
        </span>
      </button>
    </li>
  )
}
