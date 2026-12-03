import { Check } from 'lucide-react'
import { useState } from 'react'
import { ListGroup } from '@/components/list-group'
import type { IsoDate } from '@/domain/types'
import { cn } from 'cn'

// Copy proposed by Claude on 2026-12-03, pending the owner's approval.
const ITEMS = [
  'Knee brace packed',
  'Skates, helmet and whistle',
  'Eat 2–3 h before the game',
  'Warm up 15 min before the ice',
] as const

const key = (date: IsoDate) => `hybrid21.pregame.${date}`

function read(date: IsoDate): number[] {
  try {
    return JSON.parse(localStorage.getItem(key(date)) ?? '[]') as number[]
  } catch {
    return []
  }
}

/** Pre-game list on game days. Ticks are per day on this device; nothing is synced. */
export function GameDayChecklist({ date }: { date: IsoDate }) {
  const [done, setDone] = useState<number[]>(() => read(date))
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((d) => d !== i) : [...done, i]
    setDone(next)
    try {
      localStorage.setItem(key(date), JSON.stringify(next))
    } catch {
      // Storage unavailable: the ticks last for this visit only.
    }
  }
  return (
    <ListGroup title={`Before the game · ${done.length}/${ITEMS.length}`}>
      {ITEMS.map((label, i) => {
        const checked = done.includes(i)
        return (
          <button
            key={label}
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => toggle(i)}
            className="press flex min-h-11 w-full items-center gap-3 px-3.5 py-[11px] text-left text-[15px]"
          >
            <span
              aria-hidden
              className={cn(
                'border-navy flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-(--dur-base)',
                checked && 'bg-navy',
              )}
            >
              {checked ? <Check className="size-3.5 text-white" strokeWidth={3} /> : null}
            </span>
            <span className={cn('text-ink', checked && 'text-ink-muted line-through')}>
              {label}
            </span>
          </button>
        )
      })}
    </ListGroup>
  )
}
