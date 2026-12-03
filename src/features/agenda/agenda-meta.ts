import { Bell, HeartPulse, Whistle, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { familyStyle } from '@/lib/session-types'
import type { AgendaItem, AgendaKind, IsoDate } from '@/domain/types'
import { addMinutesLocal } from '@/lib/calendar-sync'

export interface AgendaKindMeta {
  slug: string
  label: string
  icon: LucideIcon
  /** Physio joins the mobility family, games the ice family; reminders are amber notes. */
  style: CSSProperties
  defaultDuration?: number
  durations?: readonly number[]
}

export const AGENDA_META: Record<AgendaKind, AgendaKindMeta> = {
  physio: {
    slug: 'PHYSIO',
    label: 'Physio',
    icon: HeartPulse,
    style: familyStyle('mob'),
    defaultDuration: 180,
    durations: [60, 90, 120, 180],
  },
  game: {
    slug: 'GAME',
    label: 'Game',
    icon: Whistle,
    style: familyStyle('ice'),
    defaultDuration: 150,
    durations: [120, 150, 180],
  },
  reminder: {
    slug: 'NOTE',
    label: 'Reminder',
    icon: Bell,
    style: { backgroundColor: 'var(--amber)', color: 'var(--black)' },
  },
}

/** `09:00–12:00` for timed items. */
export function agendaTimeRange(item: AgendaItem): string | undefined {
  if (!item.time || !item.date) return item.time
  if (!item.durationMin) return item.time
  return `${item.time}–${addMinutesLocal(item.date, item.time, item.durationMin).slice(11)}`
}

export const byTime = (a: AgendaItem, b: AgendaItem) =>
  (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
  (a.time ?? '99').localeCompare(b.time ?? '99') ||
  a.createdAt.localeCompare(b.createdAt)

/** Physio and games on `date`, by time. */
export const dayAgenda = (agenda: readonly AgendaItem[], date: IsoDate) =>
  agenda.filter((a) => a.kind !== 'reminder' && a.date === date).sort(byTime)

/** Open reminders due today or earlier: the header badge count. */
export const dueReminders = (agenda: readonly AgendaItem[], today: IsoDate) =>
  agenda.filter((a) => a.kind === 'reminder' && !a.done && a.date && a.date <= today).length

export interface ReminderGroup {
  title: 'Overdue' | 'Today' | 'Upcoming' | 'No date' | 'Done'
  items: AgendaItem[]
}

/**
 * Reminders for the Notes screen, in display order; empty groups are left out. `settling`
 * reminders were just ticked and stay in place until their check animation ends.
 */
export function groupReminders(
  agenda: readonly AgendaItem[],
  today: IsoDate,
  settling: ReadonlySet<string> = new Set(),
): ReminderGroup[] {
  const groups: ReminderGroup[] = [
    { title: 'Overdue', items: [] },
    { title: 'Today', items: [] },
    { title: 'Upcoming', items: [] },
    { title: 'No date', items: [] },
    { title: 'Done', items: [] },
  ]
  for (const item of agenda) {
    if (item.kind !== 'reminder') continue
    const index =
      item.done && !settling.has(item.id)
        ? 4
        : !item.date
          ? 3
          : item.date < today
            ? 0
            : item.date === today
              ? 1
              : 2
    groups[index]!.items.push(item)
  }
  return groups.filter((g) => g.items.length > 0)
}
