import { addDays, compareIsoDates } from '../lib/dates'
import type { IsoDate, PlannedSession, Range, RunSegment } from '../domain/types'
import { KNEE_ROUTINE_NOTE } from './running-plan'

/**
 * Partial ACL tear (2026-11-26): the half-marathon is cancelled and the plan becomes an
 * open-ended strength + knee-prehab plan. Every session from this date on comes from here.
 */
export const ACL_PLAN_FROM: IsoDate = '2026-11-26'
/** Extend this when the surgery date is known; rolling 4-week blocks fill up to it. */
export const ACL_PLAN_END: IsoDate = '2027-04-18'
/** First Monday of the rolling 4-week blocks. */
export const ROLLING_FROM: IsoDate = '2027-01-25'

/** A dated session before the plan assigns its ID, week and order. */
export type AclDraft = Omit<PlannedSession, 'id' | 'week' | 'dayOfWeek' | 'order'>

const r = (min: number, max: number = min): Range => ({ min, max })
const span = (m: Range) => (m.min === m.max ? `${m.min}` : `${m.min}–${m.max}`)

// ---------------------------------------------------------------------------
// Session factories
// ---------------------------------------------------------------------------

const LOADS_60 = 'About 60% of your old loads, RIR 3–4.'
const LOADS_RIR = 'RIR 2–3.'
const LIGHT = 'Light: about 2/3 of the sets at RIR 3.'

interface BikeOptions {
  title?: string
  goal?: string
  prescription?: string
  intervals?: { reps: Range; minutes: number }
  segments?: { label: string; detail?: string }[]
  note?: string
  offAllowed?: boolean
}

function bike(minutes: number | Range, options: BikeOptions = {}): AclDraft {
  const m = typeof minutes === 'number' ? r(minutes) : minutes
  const intervals = options.intervals
  const intervalLabel = intervals
    ? `${span(intervals.reps)} × ${intervals.minutes} min at RPE 6–7`
    : undefined
  return {
    date: '',
    type: 'bike',
    title:
      options.title ?? (intervalLabel ? `Bike ${span(m)} min · intervals` : `Bike ${span(m)} min`),
    goal:
      options.goal ??
      (intervalLabel
        ? 'Home trainer with short harder efforts; everything else easy.'
        : 'Easy home-trainer ride: aerobic work without knee stress.'),
    bike: {
      prescription:
        options.prescription ??
        (intervalLabel
          ? `${span(m)} min with ${intervalLabel}, 2 min easy between`
          : `${span(m)} min easy${options.offAllowed ? ' or rest' : ''}`),
      minutes: m,
      segments:
        options.segments ??
        (intervalLabel
          ? [
              { label: `${span(m)} min in total, easy` },
              { label: intervalLabel, detail: '2 min easy between' },
            ]
          : [{ label: `${span(m)} min easy`, detail: 'RPE 2–3' }]),
    },
    offAllowed: options.offAllowed,
    coachingNote: [options.note, KNEE_ROUTINE_NOTE].filter(Boolean).join(' '),
  }
}

function legK(variant: 'A' | 'B', templateId: string, note?: string): AclDraft {
  return {
    date: '',
    type: 'leg',
    title: `Leg Strength — Knee ${variant}`,
    goal:
      variant === 'A'
        ? 'Knee-friendly leg strength: squat, leg press, hamstrings, calves and adductors.'
        : 'Hinge, single-leg and hip work: RDL, step-up, hip thrust, hamstrings and abductors.',
    templateId,
    coachingNote: [note, KNEE_ROUTINE_NOTE].filter(Boolean).join(' '),
  }
}

const upper = (type: 'push' | 'pull', note: string): AclDraft => ({
  date: '',
  type,
  title: 'Upper Body',
  goal:
    type === 'push'
      ? 'Chest, biceps and front-shoulder strength; bench press is the main measurable lift.'
      : 'Back, triceps and rear/lateral shoulder strength; pull-ups are the main measurable lift.',
  templateId: type,
  coachingNote: note,
})

const mob = (core: 'A' | 'B'): AclDraft => ({
  date: '',
  type: 'mob',
  title: `Mobility + Core ${core}`,
  goal: 'Hip, ankle and thoracic mobility, kettlebell core work, then static stretching.',
  templateId: core === 'A' ? 'mob-a' : 'mob-b',
  coreSession: core,
  coachingNote: '90/90 transitions only to the comfortable range.',
})

const RUN_NOTE = 'Only if the run-test criteria hold; otherwise ride BIKE for the same time.'

function walkJog(
  title: string,
  prescription: string,
  segment: RunSegment,
  note?: string,
): AclDraft {
  return {
    date: '',
    type: 'run',
    title,
    goal: 'Return-to-run test on flat ground: effort and symptoms beat the plan.',
    run: { prescription, primaryIntensity: 'easy', segments: [segment], returnToRun: true },
    coachingNote: [note, RUN_NOTE].filter(Boolean).join(' '),
  }
}

const intervalsRun = (reps: number, jog: number, walk = 1, prefix = 'Walk–jog') =>
  walkJog(
    `${prefix} ${reps} × (${jog}/${walk})`,
    `${reps} × (${jog} min easy jog + ${walk} min walk), flat ground`,
    { kind: 'walk-jog', reps, jogMinutes: jog, walkMinutes: walk },
  )

const continuousRun = (minutes: number) =>
  walkJog(`Easy run ${minutes} min`, `${minutes} min continuous easy jog, flat ground`, {
    kind: 'continuous',
    intensity: 'easy',
    minutes: r(minutes),
  })

const SKATE_GOAL = '20–30 min with the knee brace: easy, no contact, no hard stops or sharp turns.'
const skate = (n: number, note?: string): AclDraft => ({
  date: '',
  type: 'ice',
  title: `Test skate ${n}`,
  goal: SKATE_GOAL,
  coachingNote: note,
})

const championship = (): AclDraft => ({
  date: '',
  type: 'ice',
  title: 'Ice Hockey',
  goal: 'IIHF Division IIB',
})

// ---------------------------------------------------------------------------
// Dated plan
// ---------------------------------------------------------------------------

const DAYS: [IsoDate, ...AclDraft[]][] = [
  // Rebuild (week 0)
  [
    '2026-11-27',
    bike(30, {
      title: 'Bike 30 min test',
      goal: 'Test ride: does the knee tolerate 20 minutes of moderate effort?',
      prescription: '30 min test: 5 min easy, 20 min at RPE 3–4, 5 min easy',
      segments: [{ label: '5 min easy' }, { label: '20 min at RPE 3–4' }, { label: '5 min easy' }],
      note: 'Next morning: check for swelling and whether flexion is unchanged.',
    }),
  ],
  ['2026-11-29', bike(30, { note: 'Only if Friday’s test caused no reaction.' })],
  ['2026-11-30', upper('push', `Light: bench 3 sets, the rest 2 sets. ${LOADS_60}`)],
  ['2026-12-01', bike(30)],
  ['2026-12-03', upper('pull', `Light: pull-ups 3 sets, the rest 2 sets. ${LOADS_60}`)],
  ['2026-12-04', bike(30)],
  ['2026-12-05', bike(40)],

  // Block 1 · week 1
  ['2026-12-07', legK('A', 'leg-k-a-goblet')],
  ['2026-12-08', upper('push', LOADS_60)],
  ['2026-12-09', bike(35), mob('A')],
  ['2026-12-10', upper('pull', LOADS_60)],
  ['2026-12-12', bike(45)],
  ['2026-12-13', skate(1)],
  // Week 2
  ['2026-12-14', legK('A', 'leg-k-a-goblet')],
  ['2026-12-15', upper('push', LOADS_RIR)],
  ['2026-12-16', bike(40), mob('B')],
  ['2026-12-17', upper('pull', LOADS_RIR)],
  ['2026-12-19', bike(r(45, 50))],
  ['2026-12-20', skate(2, 'Only if test skate 1 caused no reaction.')],
  // Week 3
  ['2026-12-21', legK('A', 'leg-k-a', 'The back squat returns: start near 60 kg.')],
  ['2026-12-22', upper('push', LOADS_RIR)],
  ['2026-12-23', bike(40, { intervals: { reps: r(5), minutes: 3 } }), mob('A')],
  ['2026-12-24', upper('pull', LOADS_RIR)],
  ['2026-12-25', bike(30, { offAllowed: true })],
  ['2026-12-26', legK('B', 'leg-k-b')],
  // Week 4 · deload (Dec 31 and Jan 1 are rest days)
  ['2026-12-28', legK('A', 'leg-k-a', LIGHT)],
  ['2026-12-29', upper('push', LIGHT)],
  ['2026-12-30', bike(30), mob('B')],
  ['2027-01-02', upper('pull', LIGHT)],
  // Week 5
  ['2027-01-04', legK('A', 'leg-k-a')],
  ['2027-01-05', upper('push', LOADS_RIR)],
  ['2027-01-06', bike(40, { intervals: { reps: r(6), minutes: 3 } }), mob('A')],
  ['2027-01-07', upper('pull', LOADS_RIR)],
  ['2027-01-08', { ...intervalsRun(10, 1), title: 'Walk–jog test 1' }],
  ['2027-01-09', legK('B', 'leg-k-b')],
  ['2027-01-10', skate(3, 'Last check before the championship.')],
  // Week 6 · pre-championship
  ['2027-01-11', legK('A', 'leg-k-a', LIGHT)],
  ['2027-01-12', upper('push', LIGHT)],
  [
    '2027-01-13',
    bike(30),
    {
      ...intervalsRun(10, 1),
      title: 'Walk–jog test 2',
      coachingNote: `Only if test 1 caused no reaction. ${RUN_NOTE}`,
    },
  ],
  ['2027-01-14', upper('pull', LIGHT)],
  ['2027-01-15', bike(20)],
  // IIHF Division IIB: the owner referees 5 games, no training. Jan 24 is a rest day.
  ...Array.from({ length: 7 }, (_, i): [IsoDate, AclDraft] => [
    addDays('2027-01-17', i),
    championship(),
  ]),
]

/** Friday run per rolling-block week (block 1–3 of the run progression, week 1–4). */
const RUN_PROGRESSION: AclDraft[][] = [
  [intervalsRun(10, 1), intervalsRun(8, 2), intervalsRun(6, 3), intervalsRun(8, 2)],
  [intervalsRun(5, 4), intervalsRun(4, 5), continuousRun(20), continuousRun(15)],
  [continuousRun(25), continuousRun(30), continuousRun(30), continuousRun(20)],
]

/**
 * Rolling 4-week blocks from 2027-01-25. Week 1: 3 gym days at about 90%; weeks 2–3: four
 * gym days (Saturday LEG-K B) and bike intervals; week 4: deload with the week-1 layout.
 * After the third block the run progression stays at its last block.
 */
function rollingWeek(monday: IsoDate, index: number): [IsoDate, ...AclDraft[]][] {
  const blockWeek = index % 4
  const run =
    RUN_PROGRESSION[Math.min(Math.floor(index / 4), RUN_PROGRESSION.length - 1)]![blockWeek]!
  const deload = blockWeek === 3
  const hard = blockWeek === 1 || blockWeek === 2
  const note = deload ? LIGHT : blockWeek === 0 ? 'About 90% of your usual loads.' : LOADS_RIR
  const core = index % 2 === 0 ? 'B' : 'A'
  const d = (offset: number) => addDays(monday, offset)
  return [
    [d(0), legK('A', 'leg-k-a', deload || blockWeek === 0 ? note : undefined)],
    [d(1), upper('push', note)],
    [
      d(2),
      hard ? bike(40, { intervals: { reps: r(5, 6), minutes: 3 } }) : bike(deload ? 30 : 40),
      mob(core),
    ],
    [d(3), upper('pull', note)],
    [d(4), run],
    [d(5), hard ? legK('B', 'leg-k-b') : bike(deload ? 45 : r(45, 60))],
  ]
}

function rollingDays(): [IsoDate, ...AclDraft[]][] {
  const days: [IsoDate, ...AclDraft[]][] = []
  for (
    let monday = ROLLING_FROM, i = 0;
    compareIsoDates(monday, ACL_PLAN_END) <= 0;
    monday = addDays(monday, 7), i++
  ) {
    days.push(...rollingWeek(monday, i))
  }
  return days.filter(([date]) => compareIsoDates(date, ACL_PLAN_END) <= 0)
}

/** Every ACL-plan session with its date and order within the day. */
export const ACL_SESSIONS: readonly (AclDraft & { order: number })[] = [
  ...DAYS,
  ...rollingDays(),
].flatMap(([date, ...sessions]) => sessions.map((s, i) => ({ ...s, date, order: i + 1 })))

/** Phase label per Monday-based plan week number (weeks 10–30). */
export function aclWeekFocus(week: number): { focus: string; cutback?: boolean } {
  if (week <= 11) return { focus: 'Rebuild' }
  if (week <= 17) {
    const n = week - 11
    return n === 4
      ? { focus: 'Block 1 · week 4 · deload', cutback: true }
      : { focus: n === 6 ? 'Block 1 · week 6 · pre-championship' : `Block 1 · week ${n}` }
  }
  if (week === 18) return { focus: 'IIHF Division IIB' }
  const i = week - 19
  const n = (i % 4) + 1
  const block = Math.floor(i / 4) + 2
  return n === 4
    ? { focus: `Block ${block} · week 4 · deload`, cutback: true }
    : { focus: `Block ${block} · week ${n}` }
}
