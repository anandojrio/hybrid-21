import type { AgendaRepository, SettingsRepository } from '../db/repositories/types'
import type { AgendaItem } from '../domain/types'
import { addMinutesLocal, agendaEvent, syncCalendar } from './calendar-sync'
import { CalendarSyncError } from './calendar-api'

const item = (over: Partial<AgendaItem>): AgendaItem => ({
  id: 'a1',
  kind: 'physio',
  date: '2026-12-04',
  time: '09:00',
  durationMin: 180,
  title: '',
  createdAt: 't0',
  updatedAt: 't1',
  syncState: 'pending',
  ...over,
})

function fakes(items: AgendaItem[]) {
  let overrides: Record<string, string> = {}
  const agenda = {
    list: async () => items,
    markSynced: vi.fn(async (id: string, eventId: string | undefined) => {
      const i = items.find((x) => x.id === id)!
      Object.assign(i, { calendarEventId: eventId, syncState: 'synced' })
    }),
    purge: vi.fn(
      async (id: string) =>
        void items.splice(
          items.findIndex((x) => x.id === id),
          1,
        ),
    ),
  } as unknown as AgendaRepository
  const settings = {
    getCalendarOverrides: async () => ({ ...overrides }),
    setCalendarOverrides: async (o: Record<string, string>) => void (overrides = { ...o }),
  } as unknown as SettingsRepository
  return { agenda, settings, overrides: () => overrides }
}

describe('agenda calendar events', () => {
  it('turns physio into a timed event and crosses midnight correctly', () => {
    expect(agendaEvent(item({}), 'Europe/Belgrade')).toMatchObject({
      summary: 'PHYSIO · Physiotherapy',
      start: { dateTime: '2026-12-04T09:00' },
      end: { dateTime: '2026-12-04T12:00' },
    })
    expect(addMinutesLocal('2026-12-31', '23:00', 150)).toBe('2027-01-01T01:30')
  })

  it('keeps done reminders and plain notes out of the calendar', () => {
    expect(agendaEvent(item({ kind: 'reminder', done: true }), 'UTC')).toBeUndefined()
    expect(agendaEvent(item({ kind: 'reminder', date: undefined }), 'UTC')).toBeUndefined()
    expect(agendaEvent(item({ kind: 'reminder', time: undefined }), 'UTC')).toMatchObject({
      start: { date: '2026-12-04' },
      end: { date: '2026-12-05' },
    })
  })
})

describe('syncCalendar', () => {
  it('creates, deletes tombstones, and patches then restores plan events for a game', async () => {
    const items = [
      item({ id: 'p' }),
      item({ id: 'gone', deleted: true, calendarEventId: 'old1' }),
      item({ id: 'g', kind: 'game', date: '2026-12-25', time: '19:30', durationMin: 150 }),
    ]
    const f = fakes(items)
    const request = vi.fn(async (body: { op: string }) =>
      body.op === 'upsert' ? { eventId: 'new1' } : { ok: true },
    )
    expect(await syncCalendar({ ...f, request: request as never })).toBe(true)
    const ops = request.mock.calls.map(([b]) => b.op)
    expect(ops.filter((o) => o === 'upsert')).toHaveLength(2)
    expect(request).toHaveBeenCalledWith({ op: 'delete', eventId: 'old1' })
    expect(items.map((i) => i.id)).toEqual(['p', 'g'])
    expect(f.overrides()['w14-fri-leg']).toBe('LEG · Leg Strength — Knee B · replaced by game')
    expect(f.overrides()['w14-sat-bike']).toBe('BIKE · Easy 30 min (game)')

    // Game deleted: titles go back to the plan's.
    items[1]!.deleted = true
    items[1]!.syncState = 'pending'
    request.mockClear()
    await syncCalendar({ ...f, request: request as never })
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'patch', event: { summary: 'LEG · Leg Strength — Knee B' } }),
    )
    expect(f.overrides()).toEqual({})
  })

  it('stops quietly without a key and keeps items pending', async () => {
    const items = [item({})]
    const f = fakes(items)
    const request = vi.fn(async () => {
      throw new CalendarSyncError('no key', false)
    })
    expect(await syncCalendar({ ...f, request: request as never })).toBe(false)
    expect(items[0]!.syncState).toBe('pending')
  })
})
