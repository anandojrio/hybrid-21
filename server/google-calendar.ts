/**
 * Minimal Google Calendar client for a service account (Node only: scripts and Vercel functions).
 * The Hybrid21 calendar is shared with the service account ("Make changes to events").
 */
import { createSign } from 'node:crypto'

export interface ServiceAccount {
  client_email: string
  private_key: string
  token_uri: string
}

export interface CalendarEventBody {
  summary: string
  description?: string
  colorId?: string
  start: { date: string } | { dateTime: string; timeZone: string }
  end: { date: string } | { dateTime: string; timeZone: string }
  transparency?: 'opaque' | 'transparent'
  reminders?: { useDefault: boolean; overrides?: { method: 'popup'; minutes: number }[] }
}

const API = 'https://www.googleapis.com/calendar/v3'
const SCOPE = 'https://www.googleapis.com/auth/calendar.events'

let cached: { token: string; expires: number } | undefined

async function accessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  if (cached && cached.expires - 60 > now) return cached.token
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const claims = {
    iss: sa.client_email,
    scope: SCOPE,
    aud: sa.token_uri,
    iat: now,
    exp: now + 3600,
  }
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(claims)}`
  const signature = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url')
  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  })
  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!res.ok || !json.access_token) throw new Error(`Google token request failed (${res.status})`)
  cached = { token: json.access_token, expires: now + (json.expires_in ?? 3600) }
  return json.access_token
}

export type CalendarClient = ReturnType<typeof createCalendarClient>

export function createCalendarClient(sa: ServiceAccount, calendarId: string) {
  const base = `${API}/calendars/${encodeURIComponent(calendarId)}/events`
  async function call(method: string, path: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: {
        authorization: `Bearer ${await accessToken(sa)}`,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    // An event that is already gone: a delete is done, a patch reports "not found".
    if ((method === 'DELETE' || method === 'PATCH') && (res.status === 404 || res.status === 410))
      return null
    if (!res.ok)
      throw new Error(`Google Calendar ${method} failed (${res.status}): ${await res.text()}`)
    return res.status === 204 ? undefined : ((await res.json()) as { id?: string })
  }
  return {
    insert: async (event: CalendarEventBody) => (await call('POST', '', event))!.id!,
    /** False when the event no longer exists (e.g. deleted by hand in Google Calendar). */
    patch: async (eventId: string, event: Partial<CalendarEventBody>) =>
      (await call('PATCH', `/${encodeURIComponent(eventId)}`, event)) !== null,
    /** Throws unless the calendar is reachable with write-capable credentials. */
    ping: async () => {
      await call('GET', '?maxResults=1')
    },
    remove: async (eventId: string) => {
      await call('DELETE', `/${encodeURIComponent(eventId)}`)
    },
  }
}
