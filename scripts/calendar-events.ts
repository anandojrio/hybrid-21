/**
 * Dumps the Google Calendar event list derived from the canonical plan.
 * Claude reads the output and writes the events through the Google Calendar connector.
 *
 *   npm run calendar:events -- --from 2026-09-29
 */
import { writeFileSync } from 'node:fs'
import { PLANNED_SESSIONS } from '../src/data/training-plan'
import { deriveCalendarEvents } from '../src/lib/calendar-events'
import { isIsoDate, todayIso } from '../src/lib/dates'

/** Google Calendar event colorIds, closest match to each session family color. */
const GOOGLE_COLOR_ID: Record<string, string> = {
  // Scoreboard families (2026-11-26): strength navy, cardio amber, ice black, mobility.
  leg: '9', // Blueberry
  full: '9',
  push: '9',
  pull: '9',
  bike: '5', // Banana
  run: '5',
  long: '5',
  'run/soc': '5',
  ice: '8', // Graphite
  soc: '8',
  mob: '1', // Lavender
  race: '11', // Tomato
}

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
