import { useRef } from 'react'
import { Link } from 'react-router'
import { useOpenSession } from '@/app/session-transition'
import { SessionTypeBadge } from '@/components/session-type-badge'
import { StatusMarker } from '@/components/status-marker'
import { getExercise } from '@/data/exercises'
import { getTemplate } from '@/data/workout-templates'
import { estimateTemplateMinutes, formatMinutesRange } from '@/domain/calculations'
import type { IsoDate, PlannedSession, PrescribedExercise, Range } from '@/domain/types'
import { SESSION_TYPE_META } from '@/lib/session-types'
import { GymLockerRow } from '@/features/sessions/gym-locker'
import { SessionActions } from '@/features/sessions/session-actions'
import {
  hasGymSession,
  sessionDurationRange,
  sessionSections,
} from '@/features/sessions/session-content'
import { useSessionState } from '@/features/sessions/use-session-state'
import { GameNote, useGameAdjustment } from '@/features/agenda/game-note'
import { cn } from 'cn'
import { useCountUp } from '@/lib/motion'

const span = (r: Range) => (r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`)

/** Short prescription for the right-hand value, e.g. `3 × 6–8` or `2 × 25–40 s`. */
function prescriptionValue(e: PrescribedExercise): string {
  if (e.holdSeconds) return `${span(e.sets)} × ${span(e.holdSeconds)} s`
  if (e.reps) return `${span(e.sets)} × ${span(e.reps)}`
  return e.prescription
}

/** Big number and meta line of the amber block (blend A `.sess`). */
function blockFigures(session: PlannedSession): { big?: string; label: string; detail: string } {
  if (session.templateId) {
    const template = getTemplate(session.templateId)
    return {
      big: String(template.exercises.length),
      label: template.kind === 'mobility' ? 'core exercises' : 'exercises',
      detail: `about ${formatMinutesRange(estimateTemplateMinutes(template))}`,
    }
  }
  const planned = sessionDurationRange(session)
  if (planned) {
    return {
      big: span(planned.range),
      label: 'min',
      detail: session.bike?.prescription ?? session.run?.prescription ?? session.goal,
    }
  }
  return { label: session.title, detail: session.goal }
}

interface Row {
  id: string
  label: string
  note?: string
  value?: string
}

/** The white list under the block: exercises with prescriptions, or the ride/run plan. */
function rows(session: PlannedSession): Row[] {
  if (session.templateId) {
    return getTemplate(session.templateId).exercises.map((e) => ({
      id: e.exerciseId,
      label: getExercise(e.exerciseId).name,
      note: e.focus,
      value: prescriptionValue(e),
    }))
  }
  const plan = sessionSections(session).find((s) => s.id === 'plan')
  return (plan?.items ?? []).map((i) => ({ id: i.id, label: i.label, note: i.detail }))
}

interface TodaySessionProps {
  session: PlannedSession
  today: IsoDate
  onLog: (session: PlannedSession) => void
}

/**
 * One of today's sessions in blend A: the amber block with the big League Gothic number,
 * a white list (exercises or plan, plus the gym locker on gym days), the coach note and
 * the actions.
 */
export function TodaySession({ session, today, onLog }: TodaySessionProps) {
  const openSession = useOpenSession()
  const state = useSessionState(session)
  const Icon = SESSION_TYPE_META[session.type].icon
  const figures = blockFigures(session)
  const list = rows(session)
  const gym = hasGymSession([session])
  const adjustment = useGameAdjustment(session)
  const replaced = adjustment?.kind === 'replaced'
  const bigRef = useRef<HTMLSpanElement>(null)
  useCountUp(bigRef, figures.big)

  return (
    <article
      aria-label={`${SESSION_TYPE_META[session.type].slug} ${session.title}`}
      className="flex flex-col gap-2.5"
    >
      <GameNote adjustment={adjustment} />
      <Link
        to={`/session/${session.id}`}
        onClick={(e) => {
          e.preventDefault()
          openSession(session, e)
        }}
        data-replaced={replaced || undefined}
        className={cn(
          'bg-amber flex flex-col gap-2 rounded-(--radius-block) px-[18px] py-3.5 text-black transition-[opacity,filter] duration-500',
          replaced && 'opacity-45 grayscale',
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <SessionTypeBadge type={session.type} size="sm" />
          <StatusMarker status={state.status} />
        </span>
        <span className="flex items-end gap-3">
          {figures.big ? (
            <span ref={bigRef} className="font-numeral text-[80px] leading-[0.78]">
              {figures.big}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-col">
            <b className="text-[17px]">{figures.label}</b>
            <span className="text-sm">{figures.detail}</span>
          </span>
        </span>
      </Link>

      {list.length || gym ? (
        <div className="bg-surface divide-separator divide-y overflow-hidden rounded-(--radius-group)">
          {list.map((row) => (
            <div key={row.id} className="flex items-center gap-2.5 px-3.5 py-[11px] text-[15px]">
              <Icon aria-hidden className="size-5 shrink-0" strokeWidth={2} />
              <div className="min-w-0 flex-1">
                {row.label}
                {row.note ? (
                  <small className="block text-[13px] opacity-75">{row.note}</small>
                ) : null}
              </div>
              {row.value ? (
                <span className="tabular ml-auto text-right whitespace-nowrap">{row.value}</span>
              ) : null}
            </div>
          ))}
          {gym && session.date === today ? <GymLockerRow date={today} /> : null}
        </div>
      ) : null}

      {session.coachingNote ? (
        <p className="bg-surface rounded-(--radius-group) px-3.5 py-[11px] text-[15px]">
          <span className="font-label font-semibold">Coach · </span>
          {session.coachingNote}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <SessionActions session={session} today={today} onLog={onLog} />
      </div>
    </article>
  )
}
