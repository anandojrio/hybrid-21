import type { AgendaItem } from '@/domain/types'
import { dueReminders, groupReminders } from './agenda-meta'
import { weekStripDays } from '@/features/sessions/week-days'

const item = (id: string, extra: Partial<AgendaItem>): AgendaItem => ({
  id,
  kind: 'reminder',
  title: id,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  ...extra,
})

describe('reminders', () => {
  const agenda = [
    item('late', { date: '2026-12-02' }),
    item('now', { date: '2026-12-03' }),
    item('soon', { date: '2026-12-09' }),
    item('someday', {}),
    item('finished', { date: '2026-12-01', done: true }),
    item('physio', { kind: 'physio', date: '2026-12-03', time: '09:00' }),
  ]

  it('groups open reminders by due date and puts done ones last', () => {
    expect(
      groupReminders(agenda, '2026-12-03').map((g) => [g.title, g.items.map((i) => i.id)]),
    ).toEqual([
      ['Overdue', ['late']],
      ['Today', ['now']],
      ['Upcoming', ['soon']],
      ['No date', ['someday']],
      ['Done', ['finished']],
    ])
  })

  it('badge counts open reminders due today or earlier', () => {
    expect(dueReminders(agenda, '2026-12-03')).toBe(2)
  })
})

describe('week strip with a game', () => {
  it('marks the game day and hides the planned sessions the game replaces', () => {
    // Dec 19 (Sat): conditioning bike + STAB, both replaced by a game.
    const days = weekStripDays('2026-12-14', [], new Set(['2026-12-19']))
    const sat = days.find((d) => d.date === '2026-12-19')!
    expect(sat.game).toBe(true)
    expect(sat.sessions).toEqual([])
    expect(days.find((d) => d.date === '2026-12-18')!.sessions.map((s) => s.type)).toEqual(['pull'])
  })
})
