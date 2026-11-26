import { addDays, compareIsoDates, dayOfWeek, daysBetween } from '../lib/dates'
import type { IsoDate, PlannedSession, PlanWeek } from '../domain/types'
import { ACL_PLAN_END, ACL_PLAN_FROM, ACL_SESSIONS, aclWeekFocus } from './acl-plan'
import { RUNNING_PLAN, type RunPlanEntry, type RunSlot } from './running-plan'

export const PLAN_START: IsoDate = '2026-09-21'
/** Open-ended ACL plan; extend `ACL_PLAN_END` when the surgery date is known. */
export const PLAN_END: IsoDate = ACL_PLAN_END
export const TOTAL_WEEKS = Math.floor(daysBetween(PLAN_START, PLAN_END) / 7) + 1
/** Weeks 1–10 come from the half-marathon plan; it ended on 2026-11-25. */
const OLD_PLAN_WEEKS = 10

const WEEK_FOCUS: Record<number, Pick<PlanWeek, 'focus' | 'cutback' | 'taper'>> = {
  1: { focus: 'Establish tolerance' },
  2: { focus: 'Confirm knee/tissue response' },
  3: { focus: 'Recover from illness' },
  4: { focus: 'Rebuild after illness' },
  5: { focus: 'Introduce moderate work' },
  6: { focus: 'Extend controlled work' },
  7: { focus: 'Aerobic strength' },
  8: { focus: 'Cutback', cutback: true },
  9: { focus: 'Return after travel' },
}

export const PLAN_WEEKS: readonly PlanWeek[] = Array.from({ length: TOTAL_WEEKS }, (_, i) => {
  const week = i + 1
  const start = addDays(PLAN_START, i * 7)
  const naturalEnd = addDays(start, 6)
  const focus = WEEK_FOCUS[week] ?? aclWeekFocus(week)
  return {
    week,
    start,
    end: compareIsoDates(naturalEnd, PLAN_END) > 0 ? PLAN_END : naturalEnd,
    ...focus,
  }
})

const pad = (week: number) => String(week).padStart(2, '0')

/**
 * Hockey moved from Wednesday to Thursday on 2026-10-08 (week 3). Weeks 1–2 keep their
 * original layout so logged history still matches; from week 4 PUSH and the midweek run
 * are on Wednesday and hockey is on Thursday.
 */
const HOCKEY_THURSDAY_FROM_WEEK = 3
const WEDNESDAY_MIDWEEK_FROM_WEEK = 4

/**
 * 2026-11-15: back after three weeks of travel (Oct 23 – Nov 13). From week 9 the gym is
 * two full-body sessions (Mon/Wed), runs are Tue/Thu/Sat, Friday is rest, football is
 * dropped and Thursday 23:00 hockey is optional.
 */
const FULL_BODY_FROM_WEEK = 9
const RETURN_WEEK = 9

const THURSDAY_HOCKEY_NOTE: Record<number, string> = {
  9: 'Play easy, and only if you can sleep in on Friday.',
  10: 'Better skipped: this is the biggest running week.',
}

/** First week back after illness: lighter gym work. */
const REBUILD_WEEK = 4
const REBUILD_GYM_NOTE =
  'Back from illness: about 2/3 of the sets at RIR 3; no load increases this week.'

/** Undefined for runs dropped by the ACL plan (from 2026-11-26). */
function runEntry(week: number, slot: RunSlot): RunPlanEntry | undefined {
  return RUNNING_PLAN.find((e) => e.week === week && e.slot === slot)
}

function legTemplate(week: number): string {
  if (week === 1) return 'leg-intro'
  if (week === 2) return 'leg-base'
  return 'leg-full'
}

function runNote(entry: RunPlanEntry): string | undefined {
  const notes: string[] = []
  if (entry.run.conditionalNote) notes.push(entry.run.conditionalNote)
  if (entry.offAllowed) notes.push('Taking the day off instead is part of the plan.')
  if (entry.orSoccer) notes.push('Football replaces this run; it is never added on top.')
  return notes.length ? notes.join(' ') : undefined
}

type PushSession = (s: Omit<PlannedSession, 'week' | 'dayOfWeek'>) => void

/** Weeks 9–12: Mon FULL A · Tue RUN + MOB · Wed FULL B · Thu RUN + optional ICE · Fri rest. */
function buildFullBodyWeek(
  planWeek: PlanWeek,
  push: PushSession,
  date: (offset: number) => IsoDate,
) {
  const { week, focus } = planWeek
  const w = pad(week)

  push({
    id: `w${w}-mon-full`,
    date: date(0),
    order: 1,
    type: 'full',
    title: 'Full Body A',
    goal: 'Heavy squat, bench and pull-ups with a short hinge, calf and trunk finish.',
    templateId: 'full-a',
    coachingNote:
      week === RETURN_WEEK
        ? 'Back after travel: about 10% lighter loads at RIR 3 this week.'
        : undefined,
  })

  const tue = runEntry(week, 'tue')!
  push({
    id: `w${w}-tue-run`,
    date: tue.date,
    order: 1,
    type: 'run',
    title: tue.title,
    goal: focus,
    run: tue.run,
    coachingNote: runNote(tue),
  })
  const core = week % 2 === 1 ? 'A' : 'B'
  const twoSets = week === RETURN_WEEK
  push({
    id: `w${w}-tue-mob`,
    date: date(1),
    order: 2,
    type: 'mob',
    title: `Mobility + Core ${core}`,
    goal: 'Hip, ankle and thoracic mobility, kettlebell core work, then static stretching.',
    templateId: core === 'A' ? 'mob-a' : 'mob-b',
    coreSession: core,
    twoSetsAllowed: twoSets || undefined,
    coachingNote: twoSets ? 'Two sets per exercise are fine this week.' : undefined,
  })

  push({
    id: `w${w}-wed-full`,
    date: date(2),
    order: 1,
    type: 'full',
    title: 'Full Body B',
    goal: 'Single-leg work and upper-body volume, lighter on the legs than session A.',
    templateId: 'full-b',
    coachingNote:
      week === RETURN_WEEK
        ? 'Back after travel: about 10% lighter loads at RIR 3 this week.'
        : undefined,
  })

  const thu = runEntry(week, 'thu')
  if (!thu) return
  push({
    id: `w${w}-thu-run`,
    date: thu.date,
    order: 1,
    type: 'run',
    title: thu.title,
    goal: focus,
    run: thu.run,
    offAllowed: thu.offAllowed,
    coachingNote: runNote(thu),
  })
  push({
    id: `w${w}-thu-ice`,
    date: date(3),
    order: 2,
    type: 'ice',
    title: 'Ice Hockey (optional)',
    goal: 'Optional late hockey session (23:00).',
    coachingNote: THURSDAY_HOCKEY_NOTE[week],
  })
}

function buildWeek(planWeek: PlanWeek): PlannedSession[] {
  const { week, start, focus } = planWeek
  const w = pad(week)
  const date = (offset: number) => addDays(start, offset)
  const twoSetsAllowed =
    week <= REBUILD_WEEK || week === RETURN_WEEK || Boolean(planWeek.cutback || planWeek.taper)
  const gymNote = week === REBUILD_WEEK ? REBUILD_GYM_NOTE : undefined
  const sessions: PlannedSession[] = []

  const push = (s: Omit<PlannedSession, 'week' | 'dayOfWeek'>) =>
    sessions.push({ ...s, week, dayOfWeek: dayOfWeek(s.date) })

  if (week >= FULL_BODY_FROM_WEEK) {
    buildFullBodyWeek(planWeek, push, date)
  } else {
    // Monday — LEG
    push({
      id: `w${w}-mon-leg`,
      date: date(0),
      order: 1,
      type: 'leg',
      title: 'Leg Strength',
      goal: 'Lower-body strength: squat, hinge, single-leg work, hamstrings, calves and adductors.',
      templateId: legTemplate(week),
      coachingNote: gymNote,
    })

    // Tuesday — RUN, then MOB later in the day
    const tue = runEntry(week, 'tue')!
    push({
      id: `w${w}-tue-run`,
      date: tue.date,
      order: 1,
      type: 'run',
      title: tue.title,
      goal: focus,
      run: tue.run,
      coachingNote: runNote(tue),
    })
    const core = week % 2 === 1 ? 'A' : 'B'
    push({
      id: `w${w}-tue-mob`,
      date: date(1),
      order: 2,
      type: 'mob',
      title: `Mobility + Core ${core}`,
      goal: 'Hip, ankle and thoracic mobility, kettlebell core work, then static stretching.',
      templateId: core === 'A' ? 'mob-a' : 'mob-b',
      coreSession: core,
      twoSetsAllowed: twoSetsAllowed || undefined,
      coachingNote: twoSetsAllowed ? 'Two sets per exercise are fine this week.' : undefined,
    })

    const pushSession = (day: 'wed' | 'thu', order: number) =>
      push({
        id: `w${w}-${day}-push`,
        date: date(day === 'wed' ? 2 : 3),
        order,
        type: 'push',
        title: 'Upper Body',
        goal: 'Chest, biceps and front-shoulder strength; bench press is the main measurable lift.',
        templateId: 'push',
        coachingNote: gymNote,
      })

    const iceSession = (day: 'wed' | 'thu', order = 1) =>
      push({
        id: `w${w}-${day}-ice`,
        date: date(day === 'wed' ? 2 : 3),
        order,
        type: 'ice',
        title: 'Ice Hockey',
        goal: 'Ice hockey session.',
      })

    // Midweek run (Thursday in weeks 1–2, Wednesday from week 4), optionally football.
    const midweekRun = (slot: 'wed' | 'thu', order: number) => {
      const entry = runEntry(week, slot)!
      const choiceGroupId = entry.orSoccer ? `w${w}-${slot}-choice` : undefined
      push({
        id: `w${w}-${slot}-run`,
        date: entry.date,
        order,
        type: 'run',
        title: entry.title,
        goal: focus,
        run: entry.run,
        choiceGroupId,
        offAllowed: entry.offAllowed,
        coachingNote: runNote(entry),
      })
      if (entry.orSoccer) {
        push({
          id: `w${w}-${slot}-soc`,
          date: entry.date,
          order: order + 1,
          type: 'soc',
          title: 'Football',
          goal: 'Optional football instead of the midweek run.',
          choiceGroupId,
          coachingNote: 'Football replaces the easy run; it is never added on top.',
        })
      }
    }

    if (week >= WEDNESDAY_MIDWEEK_FROM_WEEK) {
      // Wednesday — PUSH plus easy RUN (or football); Thursday — ICE
      pushSession('wed', 1)
      midweekRun('wed', 2)
      iceSession('thu')
    } else if (week >= HOCKEY_THURSDAY_FROM_WEEK) {
      // Transition week: Wednesday hockey already played; Thursday Oct 8 keeps PUSH (done
      // in the gym before evening hockey) and drops its run.
      iceSession('wed')
      pushSession('thu', 1)
      iceSession('thu', 2)
    } else {
      // Wednesday — ICE; Thursday — PUSH plus easy RUN (or football)
      iceSession('wed')
      pushSession('thu', 1)
      midweekRun('thu', 2)
    }

    // Friday — PULL
    push({
      id: `w${w}-fri-pull`,
      date: date(4),
      order: 1,
      type: 'pull',
      title: 'Upper Body',
      goal: 'Back, triceps and rear/lateral shoulder strength; pull-ups are the main measurable lift.',
      templateId: 'pull',
      coachingNote: gymNote,
    })
  }

  // Saturday — LONG
  const sat = runEntry(week, 'sat')
  if (sat) {
    push({
      id: `w${w}-sat-long`,
      date: sat.date,
      order: 1,
      type: 'long',
      title: sat.title,
      goal: focus,
      run: sat.run,
      coachingNote: runNote(sat),
    })
  }

  // Sunday — ICE
  push({
    id: `w${w}-sun-ice`,
    date: date(6),
    order: 1,
    type: 'ice',
    title: 'Ice Hockey',
    goal: 'Ice hockey session.',
  })

  // Everything from the ACL cutover on comes from the ACL plan.
  return sessions.filter((s) => compareIsoDates(s.date, ACL_PLAN_FROM) < 0)
}

const DAY_SLUG = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

/** ACL-plan sessions get the same stable `w..-day-type` IDs as the old plan. */
function aclSessions(): PlannedSession[] {
  return ACL_SESSIONS.map((s) => {
    const week = Math.floor(daysBetween(PLAN_START, s.date) / 7) + 1
    const day = dayOfWeek(s.date)
    return { ...s, id: `w${pad(week)}-${DAY_SLUG[day - 1]}-${s.type}`, week, dayOfWeek: day }
  })
}

function sortSessions(a: PlannedSession, b: PlannedSession): number {
  return compareIsoDates(a.date, b.date) || a.order - b.order
}

/** The canonical, immutable plan. UI and calendar sync both derive from this list. */
export const PLANNED_SESSIONS: readonly PlannedSession[] = [
  ...PLAN_WEEKS.slice(0, OLD_PLAN_WEEKS).flatMap(buildWeek),
  ...aclSessions(),
].sort(sortSessions)

const byId = new Map(PLANNED_SESSIONS.map((s) => [s.id, s]))

export function getSession(id: string): PlannedSession | undefined {
  return byId.get(id)
}

export function getSessionsForDate(date: IsoDate): PlannedSession[] {
  return PLANNED_SESSIONS.filter((s) => s.date === date)
}

/**
 * Sessions as the UI lists them: an either/or midweek run shows as the run only, because
 * football is chosen inside the run's form.
 */
export function getVisibleSessionsForDate(date: IsoDate): PlannedSession[] {
  return getSessionsForDate(date).filter((s) => !(s.type === 'soc' && s.choiceGroupId))
}

export function getSessionsBetween(from: IsoDate, to: IsoDate): PlannedSession[] {
  return PLANNED_SESSIONS.filter(
    (s) => compareIsoDates(s.date, from) >= 0 && compareIsoDates(s.date, to) <= 0,
  )
}

export function getChoiceGroup(choiceGroupId: string): PlannedSession[] {
  return PLANNED_SESSIONS.filter((s) => s.choiceGroupId === choiceGroupId)
}

/** Plan week containing the date, or null outside the plan. */
export function getPlanWeek(date: IsoDate): PlanWeek | null {
  const offset = daysBetween(PLAN_START, date)
  if (offset < 0 || compareIsoDates(date, PLAN_END) > 0) return null
  return PLAN_WEEKS[Math.floor(offset / 7)] ?? null
}
