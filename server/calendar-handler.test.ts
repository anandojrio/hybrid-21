import { describe, expect, it, vi } from 'vitest'
import { handleCalendarRequest } from './calendar-handler'
import type { CalendarClient } from './google-calendar'

const KEY = 'test-sync-key-0123456789'

function setup(patchFound = true) {
  const client = {
    insert: vi.fn(async () => 'newid123'),
    patch: vi.fn(async () => patchFound),
    remove: vi.fn(async () => undefined),
    ping: vi.fn(async () => undefined),
  } satisfies CalendarClient
  const call = (body: unknown, key = KEY) =>
    handleCalendarRequest(
      new Request('https://x/api/calendar', {
        method: 'POST',
        headers: { 'x-sync-key': key, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { syncKey: KEY, client: () => client },
    )
  return { client, call }
}

const event = {
  summary: 'PHYSIO · Physiotherapy',
  start: { dateTime: '2026-12-04T09:00', timeZone: 'Europe/Belgrade' },
  end: { dateTime: '2026-12-04T12:00', timeZone: 'Europe/Belgrade' },
  notify: true,
}

describe('calendar handler', () => {
  it('rejects a wrong or missing sync key before touching Google', async () => {
    const { client, call } = setup()
    expect((await call({ op: 'ping' }, 'wrong')).status).toBe(401)
    expect((await call({ op: 'ping' }, '')).status).toBe(401)
    expect(client.ping).not.toHaveBeenCalled()
  })

  it('rejects malformed requests', async () => {
    const { call } = setup()
    expect((await call({ op: 'upsert', event: { summary: '' } })).status).toBe(400)
    expect((await call({ op: 'delete', eventId: '../x' })).status).toBe(400)
  })

  it('inserts new events with default notifications', async () => {
    const { client, call } = setup()
    const res = await call({ op: 'upsert', event })
    expect(await res.json()).toEqual({ eventId: 'newid123' })
    expect(client.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        summary: event.summary,
        start: { dateTime: '2026-12-04T09:00:00', timeZone: 'Europe/Belgrade' },
        reminders: { useDefault: true },
      }),
    )
  })

  it('updates in place, and recreates an event deleted by hand', async () => {
    const found = setup(true)
    expect(await (await found.call({ op: 'upsert', eventId: 'abc123', event })).json()).toEqual({
      eventId: 'abc123',
    })
    expect(found.client.insert).not.toHaveBeenCalled()
    const gone = setup(false)
    expect(await (await gone.call({ op: 'upsert', eventId: 'abc123', event })).json()).toEqual({
      eventId: 'newid123',
    })
  })
})
