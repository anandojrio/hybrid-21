import { runDurationRange } from '../domain/calculations'
import { dayOfWeek, isIsoDate } from '../lib/dates'
import { ACL_PLAN_FROM } from './acl-plan'
import { getExercise } from './exercises'
import { RUNNING_PLAN } from './running-plan'
import {
  PLAN_END,
  PLAN_START,
  PLAN_WEEKS,
  PLANNED_SESSIONS,
  getChoiceGroup,
  getPlanWeek,
  getSessionsForDate,
} from './training-plan'
import { WORKOUT_TEMPLATES } from './workout-templates'

const byType = (type: string) => PLANNED_SESSIONS.filter((s) => s.type === type)
const dayTypes = (week: number) =>
  PLANNED_SESSIONS.filter((s) => s.week === week).map((s) => `${s.dayOfWeek}:${s.type}`)

describe('canonical training plan', () => {
  it('starts Monday 2026-09-21 and runs Monday weeks to Sunday 2027-04-18', () => {
    expect(PLAN_START).toBe('2026-09-21')
    expect(dayOfWeek(PLAN_START)).toBe(1)
    expect(PLAN_WEEKS.slice(0, 12).map((w) => w.start)).toEqual([
      '2026-09-21',
      '2026-09-28',
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26',
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
    ])
    expect(PLAN_WEEKS).toHaveLength(30)
    expect(PLAN_END).toBe('2027-04-18')
    expect(PLAN_WEEKS.at(-1)).toMatchObject({ week: 30, start: '2027-04-12', end: '2027-04-18' })
  })

  it('has no race, keeps history up to Nov 25 and starts the ACL plan on Nov 27', () => {
    expect(byType('race')).toHaveLength(0)
    expect(PLANNED_SESSIONS.every((s) => s.date <= PLAN_END)).toBe(true)
    expect(getSessionsForDate('2026-11-25').map((s) => s.id)).toEqual(['w10-wed-full'])
    expect(getSessionsForDate('2026-11-26')).toEqual([])
    const acl = PLANNED_SESSIONS.filter((s) => s.date >= ACL_PLAN_FROM)
    expect(acl[0]).toMatchObject({
      id: 'w10-fri-bike',
      date: '2026-11-27',
      title: 'Bike 30 min test',
    })
    expect(acl.at(-1)).toMatchObject({ id: 'w30-sat-bike', date: '2027-04-17' })
    expect(acl.some((s) => s.type === 'long' || s.type === 'full' || s.type === 'soc')).toBe(false)
  })

  it('uses valid date-only strings and matching weekdays for every session', () => {
    for (const s of PLANNED_SESSIONS) {
      expect(isIsoDate(s.date)).toBe(true)
      expect(dayOfWeek(s.date)).toBe(s.dayOfWeek)
      expect(getPlanWeek(s.date)?.week).toBe(s.week)
    }
  })

  it('has unique, stable, readable IDs', () => {
    const ids = PLANNED_SESSIONS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^w\d{2}-(mon|tue|wed|thu|fri|sat|sun)-[a-z]+$/)
  })

  it('follows the weekly base schedule, with hockey moving to Thursday from week 3', () => {
    expect(dayTypes(2)).toEqual([
      '1:leg',
      '2:run',
      '2:mob',
      '3:ice',
      '4:push',
      '4:run',
      '4:soc',
      '5:pull',
      '6:long',
      '7:ice',
    ])
    // Transition week: Wednesday hockey was played; Oct 8 keeps PUSH, then hockey, no run.
    expect(dayTypes(3)).toEqual([
      '1:leg',
      '2:run',
      '2:mob',
      '3:ice',
      '4:push',
      '4:ice',
      '5:pull',
      '6:long',
      '7:ice',
    ])
    expect(dayTypes(5)).toEqual([
      '1:leg',
      '2:run',
      '2:mob',
      '3:push',
      '3:run',
      '3:soc',
      '4:ice',
      '5:pull',
      '6:long',
      '7:ice',
    ])
    // From week 9: full body Mon/Wed, runs Tue/Thu/Sat, optional Thursday hockey, Friday rest.
    expect(dayTypes(9)).toEqual([
      '1:full',
      '2:run',
      '2:mob',
      '3:full',
      '4:run',
      '4:ice',
      '6:long',
      '7:ice',
    ])
    // Physio weeks: upper body Mon/Wed/Fri, easy bike in between.
    expect(dayTypes(12)).toEqual(['1:push', '2:bike', '3:pull', '4:bike', '5:push', '6:bike'])
    // Legs from Thursday Dec 17; Saturday conditioning bike + knee stability.
    expect(dayTypes(13)).toEqual([
      '1:pull',
      '2:bike',
      '3:push',
      '4:leg',
      '5:pull',
      '6:bike',
      '6:mob',
    ])
    // Build week: LEG-K A, PUSH, conditioning + STAB, PULL, LEG-K B, conditioning.
    expect(dayTypes(14)).toEqual([
      '1:leg',
      '2:push',
      '3:bike',
      '3:mob',
      '4:pull',
      '5:leg',
      '6:bike',
    ])
    // Rolling block week 2: Saturday LEG-K B, Friday walk–jog.
    expect(dayTypes(20)).toEqual(['1:leg', '2:push', '3:bike', '3:mob', '4:pull', '5:run', '6:leg'])
  })

  it('rests on Dec 31 and Jan 1 and moves that week’s LEG-K B and PULL to the weekend', () => {
    expect(getSessionsForDate('2026-12-31')).toEqual([])
    expect(getSessionsForDate('2027-01-01')).toEqual([])
    expect(getSessionsForDate('2027-01-02').map((s) => s.id)).toEqual(['w15-sat-leg'])
    expect(getSessionsForDate('2027-01-03').map((s) => s.id)).toEqual(['w15-sun-pull'])
  })

  it('has the IIHF Division IIB week as daily ICE and nothing else, Jan 17–23', () => {
    for (let d = 17; d <= 23; d++) {
      const sessions = getSessionsForDate(`2027-01-${d}`)
      expect(sessions.map((s) => [s.type, s.title, s.goal])).toEqual([
        ['ice', 'Ice Hockey', 'IIHF Division IIB'],
      ])
    }
    expect(getSessionsForDate('2027-01-24')).toEqual([])
    expect(getSessionsForDate('2027-01-25').map((s) => s.id)).toEqual(['w19-mon-leg'])
  })

  it('contains every run date from the running plan exactly', () => {
    const runDates = PLANNED_SESSIONS.filter((s) => s.run && s.date < ACL_PLAN_FROM).map(
      (s) => s.date,
    )
    expect(runDates).toEqual(RUNNING_PLAN.map((r) => r.date))
    // Week 3 lost its Thursday run when hockey moved; the ACL plan dropped Nov 26 onward.
    expect(runDates).toHaveLength(27)
    for (const entry of RUNNING_PLAN) {
      const expectedDay = { tue: 2, wed: 3, thu: 4, sat: 6 }[entry.slot]
      expect(dayOfWeek(entry.date), entry.date).toBe(expectedDay)
      expect(getPlanWeek(entry.date)?.week).toBe(entry.week)
    }
  })

  it('computes planned run durations from segments', () => {
    const duration = (id: string) =>
      runDurationRange(PLANNED_SESSIONS.find((s) => s.id === id)!.run!)
    expect(duration('w03-tue-run')).toEqual({ min: 39, max: 39 })
    expect(duration('w09-tue-run')).toEqual({ min: 30, max: 30 })
    expect(duration('w03-sat-long')).toEqual({ min: 45, max: 45 })
    // Walk–jog: reps × (jog + walk).
    expect(duration('w20-fri-run')).toEqual({ min: 24, max: 24 })
    expect(duration('w25-fri-run')).toEqual({ min: 20, max: 20 })
  })

  it('makes the midweek run-or-football an either/or group only where prescribed', () => {
    const groups = [...new Set(PLANNED_SESSIONS.map((s) => s.choiceGroupId).filter(Boolean))]
    expect(groups).toEqual([
      'w01-thu-choice',
      'w02-thu-choice',
      'w05-wed-choice',
      'w06-wed-choice',
      'w07-wed-choice',
    ])
    for (const g of groups) {
      expect(getChoiceGroup(g!).map((s) => s.type)).toEqual(['run', 'soc'])
    }
    expect(byType('soc')).toHaveLength(5)
    expect(PLANNED_SESSIONS.filter((s) => s.offAllowed).map((s) => s.id)).toEqual(['w08-wed-run'])
  })

  it('places PUSH before the midweek run and MOB after the Tuesday run', () => {
    expect(getSessionsForDate('2026-10-01').map((s) => s.type)).toEqual(['push', 'run', 'soc'])
    expect(getSessionsForDate('2026-10-21').map((s) => s.type)).toEqual(['push', 'run', 'soc'])
    expect(getSessionsForDate('2026-10-08').map((s) => s.type)).toEqual(['push', 'ice'])
    expect(getSessionsForDate('2026-09-29').map((s) => s.type)).toEqual(['run', 'mob'])
  })

  it('alternates core A/B weekly, on Wednesdays in the ACL plan', () => {
    const mob = byType('mob')
    expect(
      mob
        .filter((s) => s.week <= 10)
        .map((s) => s.coreSession)
        .join(''),
    ).toBe('ABABABABAB')
    const acl = mob.filter((s) => s.week > 10 && s.coreSession)
    expect(acl.every((s) => s.dayOfWeek === 3)).toBe(true)
    expect(
      acl
        .slice(0, 5)
        .map((s) => s.coreSession)
        .join(''),
    ).toBe('BABAB')
    for (let i = 1; i < acl.length; i++) {
      if (acl[i]!.week === acl[i - 1]!.week + 1)
        expect(acl[i]!.coreSession).not.toBe(acl[i - 1]!.coreSession)
    }
    expect(mob.filter((s) => s.twoSetsAllowed).map((s) => s.week)).toEqual([1, 2, 3, 4, 8, 9])
  })

  it('uses intro LEG volume in week 1 and adds pogo hops from week 3', () => {
    expect(
      byType('leg')
        .filter((s) => s.week <= 8)
        .map((s) => s.templateId),
    ).toEqual(['leg-intro', 'leg-base', ...Array<string>(6).fill('leg-full')])
    const ids = (id: string) =>
      WORKOUT_TEMPLATES.find((t) => t.id === id)!.exercises.map((e) => e.exerciseId)
    expect(ids('leg-intro')).not.toContain('low-pogo-hops')
    expect(ids('leg-base')).not.toContain('low-pogo-hops')
    expect(ids('leg-full')[0]).toBe('low-pogo-hops')
  })

  it('has full-body sessions only in weeks 9–10', () => {
    expect(byType('full').map((s) => s.id)).toEqual([
      'w09-mon-full',
      'w09-wed-full',
      'w10-mon-full',
      'w10-wed-full',
    ])
  })

  it('starts legs on Dec 17 with goblet LEG-K A and adds LEG-K B from Dec 25', () => {
    const legK = byType('leg').filter((s) => s.week >= 12)
    expect(legK[0]!.date).toBe('2026-12-17')
    expect(legK.filter((s) => s.templateId === 'leg-k-a-goblet').map((s) => s.id)).toEqual([
      'w13-thu-leg',
      'w14-mon-leg',
    ])
    expect(legK.find((s) => s.templateId === 'leg-k-b')!.date).toBe('2026-12-25')
    expect(
      legK
        .filter((s) => s.date >= '2027-01-25' && s.templateId === 'leg-k-b')
        .every((s) => s.dayOfWeek === 6),
    ).toBe(true)
    for (const s of [...legK, ...byType('bike')])
      expect(s.coachingNote, s.id).toMatch(/Knee routine twice a day/)
  })

  it('has knee-stability sessions logged with the gym form before the championship', () => {
    const stab = PLANNED_SESSIONS.filter((s) => s.templateId === 'knee-stab')
    expect(stab.map((s) => s.date)).toEqual([
      '2026-12-19',
      '2026-12-23',
      '2026-12-30',
      '2027-01-06',
    ])
    expect(stab.every((s) => s.type === 'mob' && !s.coreSession)).toBe(true)
  })

  it('gives every ACL run the run-test criteria and the ride-instead note', () => {
    const runs = byType('run').filter((s) => s.date >= ACL_PLAN_FROM)
    expect(runs.map((s) => s.date).slice(0, 2)).toEqual(['2027-01-29', '2027-02-05'])
    for (const s of runs) {
      expect(s.run?.returnToRun).toBe(true)
      expect(s.coachingNote).toMatch(/otherwise ride BIKE for the same time/)
    }
    expect(runs.filter((s) => s.date >= '2027-01-25').every((s) => s.dayOfWeek === 5)).toBe(true)
  })

  it('had ICE on Wednesdays (weeks 1-3), Thursdays (from Oct 8) and Sundays', () => {
    const ice = byType('ice').filter((s) => s.date < ACL_PLAN_FROM)
    const day = (s: (typeof ice)[number]) =>
      s.dayOfWeek === 7 || (s.dayOfWeek === 3 ? s.week <= 3 : s.dayOfWeek === 4 && s.week >= 3)
    expect(ice.every(day)).toBe(true)
    expect(ice).toHaveLength(19)
  })

  it('has only the championship as planned ICE after Nov 25', () => {
    const ice = byType('ice').filter((s) => s.date >= ACL_PLAN_FROM)
    expect(ice.every((s) => s.goal === 'IIHF Division IIB')).toBe(true)
    expect(ice).toHaveLength(7)
  })

  it('references only known exercises', () => {
    for (const t of WORKOUT_TEMPLATES) {
      for (const ex of t.exercises) expect(() => getExercise(ex.exerciseId)).not.toThrow()
      for (const item of [...t.warmUp, ...t.cooldown]) {
        if (item.exerciseId) expect(() => getExercise(item.exerciseId!)).not.toThrow()
      }
    }
  })

  it('returns null plan week outside the plan', () => {
    expect(getPlanWeek('2026-09-20')).toBeNull()
    expect(getPlanWeek('2027-04-19')).toBeNull()
    expect(getPlanWeek('2026-12-13')?.week).toBe(12)
    expect(getPlanWeek('2026-09-29')?.week).toBe(2)
  })
})
