import syncedCalendar from '../../calendar/google-events.json'
import { PLANNED_SESSIONS } from '../data/training-plan'
import { deriveCalendarEvents, planCalendarSync } from './calendar-events'

describe('Hybrid21 Google Calendar mapping', () => {
  it('matches the plan exactly: same keys, dates and titles as the synced events', () => {
    const derived = deriveCalendarEvents(PLANNED_SESSIONS, { from: syncedCalendar.syncedFrom })
    const synced = syncedCalendar.events as Record<
      string,
      { eventId: string; date: string; summary: string }
    >
    expect(Object.keys(synced).sort()).toEqual(derived.map((e) => e.key).sort())
    for (const e of derived) {
      expect(synced[e.key], e.key).toMatchObject({ date: e.date, summary: e.summary })
    }
    const eventIds = Object.values(synced).map((e) => e.eventId)
    expect(new Set(eventIds).size).toBe(eventIds.length)
  })
})

describe('calendar event derivation', () => {
  const all = deriveCalendarEvents(PLANNED_SESSIONS)
  const byKey = (key: string) => all.find((e) => e.key === key)!

  it('creates one all-day event per session, merging either/or pairs', () => {
    const socCount = PLANNED_SESSIONS.filter((s) => s.type === 'soc').length
    expect(all).toHaveLength(PLANNED_SESSIONS.length - socCount)
    expect(new Set(all.map((e) => e.key)).size).toBe(all.length)
  })

  it('ends each event on the following date, across DST and month ends', () => {
    const byDate = (d: string) => all.find((e) => e.date === d)!
    expect(byDate('2026-10-25').endDate).toBe('2026-10-26')
    expect(byDate('2026-10-31').endDate).toBe('2026-11-01')
    for (const e of all) expect(e.endDate > e.date).toBe(true)
  })

  it('uses stable keys and the expected titles', () => {
    expect(byKey('w02-tue-run').summary).toBe('RUN · Easy 35 min')
    expect(byKey('w02-tue-mob').summary).toBe('MOB · Mobility + Core B')
    expect(byKey('w03-mon-leg').summary).toBe('LEG · Leg Strength')
    expect(byKey('w05-wed-push').summary).toBe('PUSH · Upper Body')
    expect(byKey('w03-fri-pull').summary).toBe('PULL · Upper Body')
    expect(byKey('w03-thu-ice').summary).toBe('ICE · Ice Hockey')
    expect(byKey('w02-thu-choice').summary).toBe('RUN · Recovery/Easy 25–30 min or Football')
    expect(byKey('w02-thu-choice').sessionIds).toEqual(['w02-thu-run', 'w02-thu-soc'])
    expect(byKey('w10-fri-bike').summary).toBe('BIKE · Bike 30 min test')
    expect(byKey('w13-thu-leg').summary).toBe('LEG · Leg Strength — Knee A')
    expect(byKey('w13-sat-mob').summary).toBe('MOB · Knee Stability + Core')
    expect(byKey('w18-mon-ice').summary).toBe('ICE · Ice Hockey')
    expect(byKey('w18-mon-ice').description.split(/\n/)).toEqual([
      'IIHF Division IIB',
      'Hybrid 21 · w18-mon-ice',
    ])
    expect(all.some((e) => e.slug === 'race')).toBe(false)
    expect(byKey('w03-tue-run').description).toContain('Hybrid 21 · w03-tue-run')
  })

  it('skips past days when a start date is given', () => {
    const upcoming = deriveCalendarEvents(PLANNED_SESSIONS, { from: '2026-09-29' })
    expect(upcoming[0]).toMatchObject({ key: 'w02-tue-run', date: '2026-09-29' })
    expect(upcoming.every((e) => e.date >= '2026-09-29')).toBe(true)
    expect(upcoming).toHaveLength(209)
  })
})

describe('planCalendarSync', () => {
  const ev = (key: string, date: string, summary = `RUN · ${key}`) => ({
    key,
    sessionIds: [key],
    slug: 'run',
    date,
    endDate: date,
    summary,
    description: '',
  })
  const synced = (date: string, summary: string) => ({
    eventId: `id-${date}`,
    date,
    summary,
    colorId: '5',
  })

  it('never touches the past, creates new keys, deletes dropped ones, patches changes', () => {
    const derived = [ev('keep', '2026-12-05'), ev('moved', '2026-12-07'), ev('new', '2026-12-08')]
    const plan = planCalendarSync(
      derived,
      {
        past: synced('2026-12-01', 'RUN · past'),
        keep: synced('2026-12-05', 'RUN · keep'),
        moved: synced('2026-12-06', 'RUN · moved'),
        gone: synced('2026-12-09', 'RUN · gone'),
      },
      '2026-12-04',
    )
    expect(plan.toDelete.map(([k]) => k)).toEqual(['gone'])
    expect(plan.toCreate.map((e) => e.key)).toEqual(['new'])
    expect(plan.toPatch.map((e) => e.key)).toEqual(['moved'])
  })
})
