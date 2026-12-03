/**
 * Client for POST /api/calendar (Vercel function, see server/calendar-handler.ts).
 * The sync key lives only in this device's localStorage; it is not part of backups.
 */
const KEY = 'hybrid21.syncKey'

export const getSyncKey = (): string => globalThis.localStorage?.getItem(KEY) ?? ''

export function setSyncKey(value: string): void {
  const v = value.trim()
  if (v) localStorage.setItem(KEY, v)
  else localStorage.removeItem(KEY)
}

export type CalendarEventInput = {
  summary: string
  description?: string
  colorId?: string
  start: { date: string } | { dateTime: string; timeZone: string }
  end: { date: string } | { dateTime: string; timeZone: string }
  notify?: boolean
}

export type CalendarRequest =
  | { op: 'ping' }
  | { op: 'upsert'; eventId?: string; event: CalendarEventInput }
  | { op: 'patch'; eventId: string; event: { summary: string; description?: string } }
  | { op: 'delete'; eventId: string }

export class CalendarSyncError extends Error {
  /** Retrying later can help (offline, server or Google down). */
  readonly retryable: boolean
  constructor(message: string, retryable: boolean) {
    super(message)
    this.retryable = retryable
  }
}

export async function calendarRequest<T = unknown>(body: CalendarRequest): Promise<T> {
  const key = getSyncKey()
  if (!key) throw new CalendarSyncError('Add the sync key in Settings.', false)
  let res: Response
  try {
    res = await fetch('/api/calendar', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sync-key': key },
      body: JSON.stringify(body),
    })
  } catch {
    throw new CalendarSyncError('No connection. It syncs when you are back online.', true)
  }
  if (res.status === 401) throw new CalendarSyncError('The sync key is wrong.', false)
  if (!res.ok) throw new CalendarSyncError('Google Calendar did not answer. Try again later.', true)
  return (await res.json()) as T
}
