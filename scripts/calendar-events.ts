/**
 * Dumps the Google Calendar event list derived from the canonical plan.
 * Claude reads the output and writes the events through the Google Calendar connector.
 *
 *   npm run calendar:events -- --from 2026-09-29
 */
import { writeFileSync } from 'node:fs'
import { PLANNED_SESSIONS } from '../src/data/training-plan'
import { deriveCalendarEvents, GOOGLE_COLOR_ID } from '../src/lib/calendar-events'
import { isIsoDate, todayIso } from '../src/lib/dates'

const fromArg = process.argv.indexOf('--from')
const from = fromArg > -1 ? process.argv[fromArg + 1] : todayIso()
if (!from || !isIsoDate(from)) throw new Error(`Invalid --from date: ${from}`)

const events = deriveCalendarEvents(PLANNED_SESSIONS, { from }).map((e) => ({
  ...e,
  colorId: GOOGLE_COLOR_ID[e.slug] ?? '8',
}))

const out = 'calendar/events-plan.json'
writeFileSync(out, JSON.stringify({ from, count: events.length, events }, null, 2) + '\n')
console.log(`${events.length} events from ${from} → ${out}`)
