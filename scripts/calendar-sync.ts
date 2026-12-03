/**
 * Syncs the Hybrid21 Google Calendar with the canonical plan through the service account.
 * Updates events in place by their stable key, deletes events the plan dropped and creates
 * new ones, then rewrites calendar/google-events.json. Past days are never touched.
 *
 *   npm run calendar:sync -- --from 2026-12-04 [--dry] [--all]
 *
 * --all patches every existing future event (e.g. after description-only changes).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { PLANNED_SESSIONS } from '../src/data/training-plan'
import {
  deriveCalendarEvents,
  planCalendarSync,
  type SyncedEvent,
} from '../src/lib/calendar-events'
import { isIsoDate, todayIso } from '../src/lib/dates'
import { createCalendarClient, type ServiceAccount } from '../server/google-calendar'

interface Mapping {
  calendarName: string
  calendarId: string
  syncedFrom: string
  syncedAt: string
  events: Record<string, SyncedEvent>
}

const arg = (name: string) => process.argv.includes(name)
const fromIdx = process.argv.indexOf('--from')
const from = fromIdx > -1 ? process.argv[fromIdx + 1] : todayIso()
if (!from || !isIsoDate(from)) throw new Error(`Invalid --from date: ${from}`)

const MAPPING = 'calendar/google-events.json'
const mapping = JSON.parse(readFileSync(MAPPING, 'utf8')) as Mapping
const sa = JSON.parse(readFileSync('secrets/google-sa.json', 'utf8')) as ServiceAccount
const calendar = createCalendarClient(sa, mapping.calendarId)

const derived = deriveCalendarEvents(PLANNED_SESSIONS, { from })
const { toDelete, toCreate, toPatch, colorOf } = planCalendarSync(
  derived,
  mapping.events,
  from,
  arg('--all'),
)

console.log(
  `From ${from}: ${toPatch.length} update, ${toCreate.length} create, ${toDelete.length} delete`,
)
if (arg('--dry')) {
  for (const [key, e] of toDelete) console.log(`  - ${e.date} ${e.summary} (${key})`)
  for (const e of toPatch) console.log(`  ~ ${e.date} ${e.summary} (${e.key})`)
  for (const e of toCreate) console.log(`  + ${e.date} ${e.summary} (${e.key})`)
  process.exit(0)
}

const save = () => {
  mapping.syncedAt = todayIso()
  mapping.events = Object.fromEntries(
    Object.entries(mapping.events).sort(([a], [b]) => a.localeCompare(b)),
  )
  writeFileSync(MAPPING, JSON.stringify(mapping, null, 2) + '\n')
}

try {
  for (const [key, e] of toDelete) {
    await calendar.remove(e.eventId)
    delete mapping.events[key]
  }
  for (const e of [...toPatch, ...toCreate]) {
    const colorId = colorOf(e)
    const body = {
      summary: e.summary,
      description: e.description,
      colorId,
      start: { date: e.date },
      end: { date: e.endDate },
      transparency: 'transparent' as const,
      reminders: { useDefault: false, overrides: [] },
    }
    const existing = mapping.events[e.key]
    // Recreate events that were deleted by hand in Google Calendar.
    const eventId =
      existing && (await calendar.patch(existing.eventId, body))
        ? existing.eventId
        : await calendar.insert(body)
    mapping.events[e.key] = { eventId, date: e.date, summary: e.summary, colorId }
  }
} finally {
  // Keep the mapping truthful even if a request fails halfway.
  save()
}
console.log('Done.')
