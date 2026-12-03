import { handleCalendarRequest } from '../server/calendar-handler.js'
import { createCalendarClient, type ServiceAccount } from '../server/google-calendar.js'

/** Vercel function: POST /api/calendar. Env: GOOGLE_SA_KEY (JSON), CALENDAR_ID, SYNC_KEY. */
export function POST(request: Request): Promise<Response> {
  return handleCalendarRequest(request, {
    syncKey: process.env.SYNC_KEY ?? '',
    client: () =>
      createCalendarClient(
        JSON.parse(process.env.GOOGLE_SA_KEY ?? '{}') as ServiceAccount,
        process.env.CALENDAR_ID ?? '',
      ),
  })
}
