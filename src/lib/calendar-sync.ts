import syncedCalendar from '../../calendar/google-events.json'
import { PLANNED_SESSIONS } from '../data/training-plan'
import type { AgendaRepository, SettingsRepository } from '../db/repositories/types'
import type { AgendaItem, IsoDate } from '../domain/types'
import { calendarRequest, CalendarSyncError, type CalendarEventInput } from './calendar-api'
import { deriveCalendarEvents } from './calendar-events'
import { addDays } from './dates'
import { adjustedSummary, gameAdjustment, gameDates } from './game-day'

const PLAN_EVENTS = syncedCalendar.events as Record<string, { eventId: string; summary: string }>

export const AGENDA_COLOR: Record<AgendaItem['kind'], string> = {
  physio: '1', // Lavender, like MOB
  game: '8', // Graphite, like ICE
  reminder: '6', // Tangerine
}

export function agendaSummary(item: AgendaItem): string {
  const extra = item.title.trim()
  if (item.kind === 'physio') return `PHYSIO · Physiotherapy${extra ? ` · ${extra}` : ''}`
  if (item.kind === 'game') return `ICE · Referee game${extra ? ` · ${extra}` : ''}`
  return `NOTE · ${extra}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Local `YYYY-MM-DDTHH:MM` plus minutes, across midnight and DST. */
export function addMinutesLocal(date: IsoDate, time: string, minutes: number): string {
  const d = new Date(`${date}T${time}:00`)
  d.setMinutes(d.getMinutes() + minutes)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** The calendar event for an item, or undefined when it should not be in the calendar. */
export function agendaEvent(item: AgendaItem, timeZone: string): CalendarEventInput | undefined {
  if (item.deleted || item.done || !item.date) return undefined
  const base = { summary: agendaSummary(item), colorId: AGENDA_COLOR[item.kind], notify: true }
  if (!item.time)
    return { ...base, start: { date: item.date }, end: { date: addDays(item.date, 1) } }
  const duration = item.durationMin ?? (item.kind === 'reminder' ? 15 : 60)
  return {
    ...base,
    start: { dateTime: `${item.date}T${item.time}`, timeZone },
    end: { dateTime: addMinutesLocal(item.date, item.time, duration), timeZone },
  }
}

/** Plan-event titles the games require (event key → title); past days keep theirs too. */
export function desiredOverrides(agenda: readonly AgendaItem[]) {
  const games = gameDates(agenda)
  const base = new Map(deriveCalendarEvents(PLANNED_SESSIONS).map((e) => [e.key, e.summary]))
  const out: Record<string, string> = {}
  for (const s of PLANNED_SESSIONS) {
    if (!base.has(s.id)) continue
    const a = gameAdjustment(s, games)
    if (a) out[s.id] = adjustedSummary(base.get(s.id)!, a)
  }
  return { out, base }
}

export interface SyncDeps {
  agenda: AgendaRepository
  settings: SettingsRepository
  request?: typeof calendarRequest
  timeZone?: string
}

/**
 * Pushes pending agenda changes and game-day title changes to Google Calendar. Safe to run
 * any time: it stops quietly without a sync key or connection and continues next time.
 * Returns true when everything is in sync.
 */
export async function syncCalendar(deps: SyncDeps): Promise<boolean> {
  const request = deps.request ?? calendarRequest
  const timeZone = deps.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  try {
    const items = await deps.agenda.list()
    for (const item of items.filter((i) => i.syncState === 'pending')) {
      const event = agendaEvent(item, timeZone)
      if (event) {
        const { eventId } = await request<{ eventId: string }>({
          op: 'upsert',
          eventId: item.calendarEventId,
          event,
        })
        await deps.agenda.markSynced(item.id, eventId, item.updatedAt)
        continue
      }
      if (item.calendarEventId) await request({ op: 'delete', eventId: item.calendarEventId })
      if (item.deleted) await deps.agenda.purge(item.id)
      else await deps.agenda.markSynced(item.id, undefined, item.updatedAt)
    }

    const applied = await deps.settings.getCalendarOverrides()
    const { out: desired, base } = desiredOverrides(items)
    const keys = new Set([...Object.keys(applied), ...Object.keys(desired)])
    for (const key of keys) {
      const target = desired[key] ?? base.get(key)
      const planEvent = PLAN_EVENTS[key]
      if (!planEvent || !target || (applied[key] ?? base.get(key)) === target) {
        if (!desired[key]) delete applied[key]
        continue
      }
      await request({ op: 'patch', eventId: planEvent.eventId, event: { summary: target } })
      if (desired[key]) applied[key] = target
      else delete applied[key]
      await deps.settings.setCalendarOverrides(applied)
    }
    await deps.settings.setCalendarOverrides(applied)
    return true
  } catch (error) {
    if (error instanceof CalendarSyncError) return false
    throw error
  }
}
