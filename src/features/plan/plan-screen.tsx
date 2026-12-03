import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useLogs } from '@/app/logs-store'
import { useOpenSession } from '@/app/session-transition'
import { ListGroup, ListRow } from '@/components/list-group'
import { ScreenHeader } from '@/components/screen-header'
import { SessionTypeBadge } from '@/components/session-type-badge'
import { StatusMarker } from '@/components/status-marker'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { WeekStrip } from '@/components/week-strip'
import { weekStripDays } from '@/features/sessions/week-days'
import { adjustmentNote, gameAdjustment, gameDates } from '@/lib/game-day'
import { DayAgenda } from '@/features/agenda/day-agenda'
import { AgendaEditor, type AgendaDraft } from '@/features/agenda/agenda-editor'
import { getPlanWeek, getVisibleSessionsForDate, PLAN_END, PLAN_START } from '@/data/training-plan'
import { INTENSITY_GUIDE, INTENSITY_NOTICE, KNEE_RULES } from '@/data/running-plan'
import { formatPaceRange } from '@/domain/calculations'
import type { Intensity, IsoDate } from '@/domain/types'
import { useToday } from '@/hooks/use-today'
import { addDays, compareIsoDates, formatIsoDate, isIsoDate, startOfIsoWeek } from '@/lib/dates'
import { sessionDurationLabel } from '@/features/sessions/session-content'
import { listedStatus, sessionStateFor } from '@/features/sessions/use-session-state'

/** Effort scale for the intensity bars (HR zone blue ramp, light to dark). */
const EFFORT_LEVEL: Record<Intensity, number> = {
  recovery: 1,
  easy: 2,
  steady: 3,
  upperSteady: 4,
  hmEffort: 4,
  threshold: 5,
}

const FIRST_WEEK = startOfIsoWeek(PLAN_START)
const LAST_WEEK = startOfIsoWeek(PLAN_END)

const clampToPlan = (date: IsoDate) =>
  compareIsoDates(date, PLAN_START) < 0
    ? PLAN_START
    : compareIsoDates(date, PLAN_END) > 0
      ? PLAN_END
      : date

export default function PlanScreen() {
  const today = useToday()
  const openSession = useOpenSession()
  const { logs, agenda } = useLogs()
  const games = gameDates(agenda)
  const [agendaDraft, setAgendaDraft] = useState<AgendaDraft | null>(null)
  const [params, setParams] = useSearchParams()
  const [direction, setDirection] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const dayParam = params.get('day')
  const weekParam = params.get('week')
  const selectedDate = dayParam && isIsoDate(dayParam) ? clampToPlan(dayParam) : clampToPlan(today)
  // The viewed week moves on its own; the selected day stays selected until another is tapped.
  const weekStart =
    weekParam && isIsoDate(weekParam)
      ? startOfIsoWeek(clampToPlan(weekParam))
      : startOfIsoWeek(selectedDate)

  const days = weekStripDays(weekStart, logs, games)

  const show = (day: IsoDate, week: IsoDate) =>
    setParams(week === startOfIsoWeek(day) ? { day } : { day, week }, { replace: true })
  const selectDay = (date: IsoDate) => show(date, startOfIsoWeek(date))
  const moveWeek = (delta: number) => {
    const next = addDays(weekStart, delta * 7)
    if (compareIsoDates(next, FIRST_WEEK) < 0 || compareIsoDates(next, LAST_WEEK) > 0) return
    setDirection(delta)
    show(selectedDate, next)
  }

  const week = getPlanWeek(weekStart) ?? getPlanWeek(selectedDate)
  const title = `${week ? `Week ${week.week} · ` : ''}${formatIsoDate(weekStart, 'MMM d')} – ${formatIsoDate(addDays(weekStart, 6), 'MMM d')}`
  const selectedSessions = getVisibleSessionsForDate(selectedDate)

  return (
    <>
      <ScreenHeader
        title="Plan"
        subtitle={`${formatIsoDate(PLAN_START, 'MMM d')} – ${formatIsoDate(PLAN_END, 'MMM d, yyyy')} · strength + knee prehab`}
      />

      <WeekStrip
        title={title}
        days={days}
        selectedDate={selectedDate}
        today={today}
        direction={direction}
        onSelectDate={(date) => {
          selectDay(date)
          setDrawerOpen(true)
        }}
        onPrevWeek={compareIsoDates(weekStart, FIRST_WEEK) > 0 ? () => moveWeek(-1) : undefined}
        onNextWeek={compareIsoDates(weekStart, LAST_WEEK) < 0 ? () => moveWeek(1) : undefined}
        onToday={() => {
          const target = clampToPlan(today)
          setDirection(Math.sign(compareIsoDates(startOfIsoWeek(target), weekStart)))
          selectDay(target)
        }}
      />

      {week ? (
        <ListGroup title="This week">
          <ListRow
            title={week.focus}
            subtitle={week.cutback && week.week <= 8 ? 'Cutback week' : `Week ${week.week}`}
          />
        </ListGroup>
      ) : null}

      <ListGroup title="Knee rules">
        <ul className="flex flex-col gap-2 px-4 py-3">
          {KNEE_RULES.map((rule) => (
            <li key={rule} className="text-ink text-base">
              {rule}
            </li>
          ))}
        </ul>
      </ListGroup>

      <ListGroup title="Run intensity" footer={INTENSITY_NOTICE}>
        {INTENSITY_GUIDE.map((g) => (
          <div key={g.intensity} className="flex gap-3 px-4 py-3">
            <span
              aria-hidden
              className="w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: `var(--chart-zone-${EFFORT_LEVEL[g.intensity]})` }}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink text-base font-semibold">{g.label}</span>
                <span className="text-ink tabular text-[17px] font-semibold whitespace-nowrap">
                  {formatPaceRange(g.paceSecPerKm)}
                </span>
              </div>
              <span className="text-ink-muted tabular text-sm">
                {g.hr.min}–{g.hr.max} bpm · RPE{' '}
                {g.rpe.min === g.rpe.max ? g.rpe.min : `${g.rpe.min}–${g.rpe.max}`}
              </span>
              <span className="text-theme-ink text-sm font-medium">“{g.talkTest}”</span>
            </div>
          </div>
        ))}
      </ListGroup>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="bg-page mx-auto max-w-(--app-max-width)">
          <DrawerHeader>
            <DrawerTitle className="font-display text-[34px] leading-[0.9] font-normal tracking-[0.01em] uppercase">
              {formatIsoDate(selectedDate, 'EEEE, MMMM d')}
            </DrawerTitle>
            <DrawerDescription>{title}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-[max(24px,env(safe-area-inset-bottom))]">
            <ListGroup>
              {selectedSessions.length === 0 ? (
                <ListRow title="Rest day" subtitle="No planned sessions" />
              ) : (
                selectedSessions.map((session) => {
                  const state = sessionStateFor(session, logs)
                  const status = listedStatus(session, logs)
                  const adjustment = gameAdjustment(session, games)
                  return (
                    <ListRow
                      key={session.id}
                      leading={<SessionTypeBadge type={session.type} size="sm" />}
                      title={session.title}
                      subtitle={
                        state.replacedBy
                          ? 'Replaced by its alternative'
                          : adjustment
                            ? adjustmentNote(adjustment)
                            : session.choiceGroupId
                              ? `${sessionDurationLabel(session) ?? ''} · or football`
                              : sessionDurationLabel(session)
                      }
                      trailing={<StatusMarker status={status} variant="dot" />}
                      onClick={(e) => {
                        setDrawerOpen(false)
                        openSession(session, e)
                      }}
                    />
                  )
                })
              )}
            </ListGroup>
            <div className="mt-2.5">
              <DayAgenda
                date={selectedDate}
                onOpen={(draft) => {
                  setDrawerOpen(false)
                  setAgendaDraft(draft)
                }}
              />
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      <AgendaEditor draft={agendaDraft} onClose={() => setAgendaDraft(null)} />
    </>
  )
}
