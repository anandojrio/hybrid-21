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

const championship = (): AclDraft => ({
  date: '',
  type: 'ice',
  title: 'Ice Hockey',
  goal: 'IIHF Division IIB',
})

const PHYSIO_BIKE_NOTE =
  'Easy spin on top of physio: RPE 3, cadence 80–90, light resistance. Skip the next ride if the knee is swollen or straightens less the next morning.'
const physioBike = (minutes: number) => bike(minutes, { note: PHYSIO_BIKE_NOTE })

const stab = (note?: string): AclDraft => ({
  date: '',
  type: 'mob',
  title: 'Knee Stability + Core',
  goal: 'Single-leg control, hip strength and reactive stability for the knee.',
  templateId: 'knee-stab',
  coachingNote: [note, KNEE_ROUTINE_NOTE].filter(Boolean).join(' '),
})

const COND_GOAL = 'Referee conditioning: repeated hard efforts on a knee-friendly bike.'
/** Bike conditioning for refereeing (3 periods of skating with repeated bursts). */
const COND = {
  minutes: bike(40, {
    title: 'Bike 40 min · 6 × 1 min',
    goal: COND_GOAL,
    prescription: '10 min easy, 6 × (1 min at RPE 7 + 2 min easy), easy to 40 min',
    segments: [
      { label: '10 min easy' },
      { label: '6 × 1 min at RPE 7', detail: '2 min easy between' },
      { label: 'Easy to 40 min' },
    ],
  }),
  surges: bike(45, {
    title: 'Bike 45 min · 3 × 8 min',
    goal: COND_GOAL,
    prescription:
      '10 min easy, 3 × 8 min at RPE 6 with a 15 s surge every 2 min, 3 min easy between',
    segments: [
      { label: '10 min easy' },
      { label: '3 × 8 min at RPE 6', detail: '15 s surge every 2 min, 3 min easy between' },
      { label: 'Easy to 45 min' },
    ],
  }),
  sprints: bike(50, {
    title: 'Bike 50 min · 10 × 30 s + tempo',
    goal: COND_GOAL,
    prescription:
      '10 min easy, 10 × (30 s at RPE 8 + 60 s easy), 5 min easy, 15 min at RPE 5–6, 5 min easy',
    segments: [
      { label: '10 min easy' },
      { label: '10 × 30 s at RPE 8', detail: '60 s easy between' },
      { label: '5 min easy' },
      { label: '15 min tempo at RPE 5–6' },
      { label: '5 min easy' },
    ],
  }),
  periods: bike(75, {
    title: 'Bike 75 min · 3 periods',
    goal: 'Championship simulation: three 18-minute periods with surges.',
    prescription:
      '10 min easy, 3 × 18 min at RPE 5–6 with a 20 s surge every 90 s, 3 min easy between, 5 min easy',
    segments: [
      { label: '10 min easy' },
      { label: '3 × 18 min at RPE 5–6', detail: '20 s surge every 90 s, 3 min easy between' },
      { label: '5 min easy' },
    ],
  }),
  sharpen: bike(30, {
    title: 'Bike 30 min + 4 × 20 s',
    goal: 'Stay sharp and fresh before the championship.',
    prescription: '30 min easy with 4 × 20 s quick spins in the second half',
    segments: [{ label: '30 min easy' }, { label: '4 × 20 s quick spin', detail: 'second half' }],
  }),
}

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
  // Physio (Dec 1–16, daily, owner schedules the time): easy bike and, from Dec 7, upper body.
  ['2026-12-04', physioBike(30)],
  ['2026-12-06', physioBike(30)],
  // Week 12
  ['2026-12-07', upper('push', `First session back. ${LOADS_60}`)],
  ['2026-12-08', physioBike(35)],
  ['2026-12-09', upper('pull', LOADS_60)],
  ['2026-12-10', physioBike(35)],
  ['2026-12-11', upper('push', 'About 70% of your old loads, RIR 3.')],
  ['2026-12-12', physioBike(40)],
  // Week 13: physio ends Dec 16, legs start Dec 17
  ['2026-12-14', upper('pull', LOADS_RIR)],
  ['2026-12-15', physioBike(40)],
  ['2026-12-16', upper('push', LOADS_RIR)],
  ['2026-12-17', legK('A', 'leg-k-a-goblet', 'First leg session: about 60%, RIR 3–4.')],
  ['2026-12-18', upper('pull', LOADS_RIR)],
  ['2026-12-19', COND.minutes, stab('Start with firm-floor balance.')],
  // Week 14 · build 1
  ['2026-12-21', legK('A', 'leg-k-a-goblet', LOADS_RIR)],
  ['2026-12-22', upper('push', LOADS_RIR)],
  ['2026-12-23', COND.surges, stab()],
  ['2026-12-24', upper('pull', LOADS_RIR)],
  ['2026-12-25', legK('B', 'leg-k-b', 'First LEG-K B: about 60%, RIR 3.')],
  ['2026-12-26', COND.sprints],
  // Week 15 · build 2 (Dec 31 and Jan 1 are rest days)
  ['2026-12-28', legK('A', 'leg-k-a', 'The back squat to a box returns: start near 60 kg.')],
  ['2026-12-29', upper('push', LOADS_RIR)],
  ['2026-12-30', COND.sprints, stab('Drop landings may start if the criteria hold.')],
  ['2027-01-02', legK('B', 'leg-k-b')],
  ['2027-01-03', upper('pull', LOADS_RIR)],
  // Week 16 · peak
  ['2027-01-04', legK('A', 'leg-k-a', 'Heaviest week: RIR 2.')],
  ['2027-01-05', upper('push', LOADS_RIR)],
  ['2027-01-06', COND.periods, stab()],
  ['2027-01-07', upper('pull', LOADS_RIR)],
  ['2027-01-08', legK('B', 'leg-k-b', 'Heaviest week: RIR 2.')],
  ['2027-01-09', COND.sprints],
  // Week 17 · taper before the championship
  ['2027-01-11', legK('A', 'leg-k-a', LIGHT)],
  ['2027-01-12', upper('push', LIGHT)],
  ['2027-01-13', legK('B', 'leg-k-b', `Last leg session before the championship. ${LIGHT}`)],
  ['2027-01-14', upper('pull', LIGHT)],
  ['2027-01-15', COND.sharpen],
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
  const labels: Record<number, { focus: string; cutback?: boolean }> = {
    10: { focus: 'Rebuild' },
    11: { focus: 'Rest + physio' },
    12: { focus: 'Physio + upper body' },
    13: { focus: 'Physio ends · legs from Thursday' },
    14: { focus: 'Pre-championship · build 1' },
    15: { focus: 'Pre-championship · build 2' },
    16: { focus: 'Pre-championship · peak' },
    17: { focus: 'Pre-championship · taper', cutback: true },
  }
  if (labels[week]) return labels[week]
  if (week === 18) return { focus: 'IIHF Division IIB' }
  const i = week - 19
  const n = (i % 4) + 1
  const block = Math.floor(i / 4) + 2
  return n === 4
    ? { focus: `Block ${block} · week 4 · deload`, cutback: true }
    : { focus: `Block ${block} · week ${n}` }
}
