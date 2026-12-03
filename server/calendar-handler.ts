/**
 * The app's only server endpoint: writes timed items (physio, games, reminders) and game-day
 * adjustments into the Hybrid21 Google Calendar. Protected by a shared sync key that the
 * owner pastes once into Settings; the Google key never leaves the server.
 */
import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { CalendarClient } from './google-calendar.js'

const when = z.union([
  z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  z.object({
    // Google wants seconds (RFC 3339); the app sends HH:MM.
    dateTime: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/)
      .transform((v) => (v.length === 16 ? `${v}:00` : v)),
    timeZone: z.string().min(1).max(64),
  }),
])

const eventSchema = z.object({
  summary: z.string().min(1).max(200),
  description: z.string().max(4000).optional(),
  colorId: z
    .string()
    .regex(/^\d{1,2}$/)
    .optional(),
  start: when,
  end: when,
  /** Timed items use the calendar's default notifications; all-day plan events have none. */
  notify: z.boolean().optional(),
})

const eventId = z.string().regex(/^[a-v0-9]{5,1024}$/)

const requestSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('ping') }),
  z.object({ op: z.literal('upsert'), eventId: eventId.optional(), event: eventSchema }),
  z.object({
    op: z.literal('patch'),
    eventId,
    event: eventSchema.pick({ summary: true, description: true }),
  }),
  z.object({ op: z.literal('delete'), eventId }),
])

export type CalendarRequest = z.infer<typeof requestSchema>

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function sameKey(given: string | null, expected: string): boolean {
  if (!given || !expected) return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function handleCalendarRequest(
  request: Request,
  deps: { syncKey: string; client: () => CalendarClient },
): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!sameKey(request.headers.get('x-sync-key'), deps.syncKey))
    return json({ error: 'Wrong sync key' }, 401)

  const parsed = requestSchema.safeParse(await request.json().catch(() => undefined))
  if (!parsed.success) return json({ error: 'Invalid request' }, 400)
  const body = parsed.data
  const client = deps.client()

  try {
    switch (body.op) {
      case 'ping':
        await client.ping()
        return json({ ok: true })
      case 'upsert': {
        const { notify, ...event } = body.event
        const full = {
          ...event,
          transparency: 'transparent' as const,
          reminders: notify ? { useDefault: true } : { useDefault: false, overrides: [] },
        }
        // An event deleted by hand in Google Calendar is created again.
        if (body.eventId && (await client.patch(body.eventId, full)))
          return json({ eventId: body.eventId })
        return json({ eventId: await client.insert(full) })
      }
      case 'patch':
        return json({ found: await client.patch(body.eventId, body.event) })
      case 'delete':
        await client.remove(body.eventId)
        return json({ ok: true })
    }
  } catch (error) {
    console.error(error)
    return json({ error: 'Google Calendar request failed' }, 502)
  }
}
