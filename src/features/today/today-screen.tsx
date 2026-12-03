import { HardDriveDownload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useStaggerIn } from '@/lib/motion'
import { useNavigate } from 'react-router'
import { useOpenSession } from '@/app/session-transition'
import { ListGroup, ListRow } from '@/components/list-group'
import { ScreenHeader } from '@/components/screen-header'
import { SessionTypeBadge } from '@/components/session-type-badge'
import { getPlanWeek, getVisibleSessionsForDate, PLAN_END, PLAN_START } from '@/data/training-plan'
import type { PlannedSession } from '@/domain/types'
import { useBackupStatus } from '@/hooks/use-backup-status'
import { useToday } from '@/hooks/use-today'
import { addDays, compareIsoDates, formatIsoDate, startOfIsoWeek } from '@/lib/dates'
import { LogForm } from '@/features/logging/log-form'
import { MorningCheckInPrompt } from '@/features/logging/morning-check-in'
import { ChoiceCard } from '@/features/sessions/session-card'
import { WeekStrip } from '@/components/week-strip'
import { weekStripDays } from '@/features/sessions/week-days'
import { gameAdjustment, gameDates } from '@/lib/game-day'
import { DayAgenda } from '@/features/agenda/day-agenda'
import { dayAgenda } from '@/features/agenda/agenda-meta'
import { useLogs } from '@/app/logs-store'
import { TodaySession } from './today-session'
import { sessionDurationLabel } from '@/features/sessions/session-content'

export default function TodayScreen() {
  const today = useToday()
  const navigate = useNavigate()
  const openSession = useOpenSession()
  const week = getPlanWeek(today)
  const tomorrow = addDays(today, 1)
  const tomorrowSessions = getVisibleSessionsForDate(tomorrow)
  const { reminderDue } = useBackupStatus()
  const [formSession, setFormSession] = useState<PlannedSession | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  useStaggerIn(contentRef, 'today')

  const { logs, agenda } = useLogs()
  const games = gameDates(agenda)
  const todayAgenda = dayAgenda(agenda, today)
  const visible = getVisibleSessionsForDate(today)
  const weekStart = startOfIsoWeek(today)
  const days = weekStripDays(weekStart, logs, games)

  const beforePlan = compareIsoDates(today, PLAN_START) < 0
  const afterPlan = compareIsoDates(today, PLAN_END) > 0

  return (
    <>
      <ScreenHeader
        title={
          games.has(today)
            ? 'Game day'
            : (visible.find((s) => gameAdjustment(s, games)?.kind !== 'replaced')?.title ??
              (todayAgenda.some((a) => a.kind === 'physio') ? 'Physio' : 'Rest day'))
        }
        brand
        srPrefix="Today"
        subtitle={`${formatIsoDate(today, 'EEEE d MMM')}${week ? ` · ${week.focus}` : ''}`}
      />

      <div ref={contentRef} className="contents">
        <MorningCheckInPrompt today={today} />

        {reminderDue ? (
          <ListGroup>
            <ListRow
              leading={<HardDriveDownload aria-hidden className="text-theme-ink size-5" />}
              title="Back up your logs"
              subtitle="No backup in the last 7 days"
              onClick={() => navigate('/settings')}
            />
          </ListGroup>
        ) : null}

        {beforePlan ? (
          <ListGroup>
            <ListRow title="The plan starts Monday, September 21" />
          </ListGroup>
        ) : afterPlan ? (
          <ListGroup>
            <ListRow
              title="The plan is complete"
              subtitle={`The last block ended ${formatIsoDate(PLAN_END, 'EEEE, MMMM d')}.`}
            />
          </ListGroup>
        ) : (
          <>
            <WeekStrip
              title={week ? `Week ${week.week}` : 'This week'}
              compact
              days={days}
              selectedDate=""
              today={today}
              onSelectDate={(date) => navigate(`/plan?day=${date}`)}
            />
            <DayAgenda date={today} />
            {visible.length === 0 && todayAgenda.length === 0 ? (
              <ListGroup>
                <ListRow title="Rest day" subtitle="No planned sessions today." />
              </ListGroup>
            ) : (
              visible.map((session) =>
                session.choiceGroupId ? (
                  <ChoiceCard
                    key={session.id}
                    choiceGroupId={session.choiceGroupId}
                    today={today}
                    onLog={setFormSession}
                  />
                ) : (
                  <TodaySession
                    key={session.id}
                    session={session}
                    today={today}
                    onLog={setFormSession}
                  />
                ),
              )
            )}
          </>
        )}

        {tomorrowSessions.length ? (
          <ListGroup title={`Tomorrow · ${formatIsoDate(tomorrow, 'EEE, MMM d')}`}>
            {tomorrowSessions.map((session) => (
              <ListRow
                key={session.id}
                leading={<SessionTypeBadge type={session.type} size="sm" />}
                title={session.title}
                subtitle={
                  session.choiceGroupId
                    ? `${sessionDurationLabel(session) ?? ''} · or football`
                    : sessionDurationLabel(session)
                }
                onClick={(e) => openSession(session, e)}
              />
            ))}
          </ListGroup>
        ) : null}
      </div>

      {formSession ? <LogForm session={formSession} onClose={() => setFormSession(null)} /> : null}
    </>
  )
}
