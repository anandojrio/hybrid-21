import { getSessionsForDate } from '../data/training-plan'
import type { AgendaItem } from '../domain/types'
import { adjustedSummary, gameAdjustment, gameDates } from './game-day'

const game = (date: string, deleted = false): AgendaItem => ({
  id: date,
  kind: 'game',
  date,
  time: '19:30',
  title: '',
  createdAt: '',
  updatedAt: '',
  deleted,
})

describe('game-day adjustments', () => {
  // Thu Dec 24 PULL, Fri Dec 25 LEG-K B, Sat Dec 26 conditioning bike.
  const games = gameDates([game('2026-12-25'), game('2026-12-30', true)])
  const on = (date: string) =>
    getSessionsForDate(date).map((s) => [s.type, gameAdjustment(s, games)?.kind])

  it('replaces lower-body and bike work on game day, never upper body', () => {
    expect(on('2026-12-25')).toEqual([['leg', 'replaced']])
    expect(on('2026-12-24')).toEqual([['pull', undefined]])
  })

  it('makes hard bike sessions easy and legs light the day after', () => {
    expect(on('2026-12-26')).toEqual([['bike', 'easy-bike']])
  })

  it('ignores deleted games', () => {
    expect(on('2026-12-30').every(([, a]) => a === undefined)).toBe(true)
  })

  it('titles adjusted calendar events', () => {
    expect(adjustedSummary('LEG · Leg Strength — Knee B', { kind: 'replaced' })).toBe(
      'LEG · Leg Strength — Knee B · replaced by game',
    )
  })
})
