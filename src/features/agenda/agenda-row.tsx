import { Check, CloudOff } from 'lucide-react'
import { useRef } from 'react'
import { cn } from 'cn'
import type { AgendaItem } from '@/domain/types'
import { formatIsoDate } from '@/lib/dates'
import { gsap, MOTION, useOnChange } from '@/lib/motion'
import { useGSAP } from '@gsap/react'
import { useReduceMotion } from '@/app/motion-preference'
import { AGENDA_META, agendaTimeRange } from './agenda-meta'

interface AgendaRowProps {
  item: AgendaItem
  onEdit: (item: AgendaItem) => void
  /** Reminders only: tick done / undo. */
  onToggle?: (item: AgendaItem) => void
  /** Show the date in the caption (Notes screen). */
  showDate?: boolean
}

/** Option-1 row: family tile, text, time or check circle; a cloud marks unsynced items. */
// GSAP tweens colors only from literal values, not CSS variables (tokens.css --amber, --navy).
const AMBER = '#FFB001'
const NAVY = '#1A2D72'

export function AgendaRow({ item, onEdit, onToggle, showDate = false }: AgendaRowProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReduceMotion()

  // A row saved a moment ago opens up with an amber glow, so the eye finds it.
  useGSAP(
    () => {
      if (reduce || Date.now() - Date.parse(item.createdAt) > 2000) return
      gsap.from(ref.current, {
        height: 0,
        opacity: 0,
        duration: MOTION.base,
        ease: MOTION.ease,
        clearProps: 'all',
      })
      gsap.fromTo(
        ref.current,
        { backgroundColor: 'rgba(255, 176, 1, 0.35)' },
        {
          backgroundColor: 'rgba(255, 176, 1, 0)',
          duration: MOTION.slow * 2,
          delay: MOTION.base,
          clearProps: 'backgroundColor',
        },
      )
    },
    { scope: ref },
  )

  // Ticking a reminder: amber pop, settles navy, and an amber-to-navy sweep runs under the row.
  useOnChange(ref, !!item.done, () => {
    if (!item.done) {
      gsap.fromTo(
        '[data-check]',
        { scale: 0.8 },
        { scale: 1, duration: MOTION.base, ease: MOTION.ease, clearProps: 'transform' },
      )
      return
    }
    gsap
      .timeline({ defaults: { ease: MOTION.ease } })
      .fromTo(
        '[data-check]',
        { scale: 0.6, backgroundColor: AMBER, borderColor: AMBER },
        { scale: 1.2, duration: MOTION.fast },
      )
      .to('[data-check]', {
        scale: 1,
        backgroundColor: NAVY,
        borderColor: NAVY,
        duration: MOTION.base,
        clearProps: 'all',
      })
      .fromTo(
        '[data-sweep]',
        { scaleX: 0, opacity: 1 },
        { scaleX: 1, duration: MOTION.slow, ease: MOTION.easeInOut },
        0,
      )
      .to('[data-sweep]', { opacity: 0, duration: MOTION.base })
  })

  const meta = AGENDA_META[item.kind]
  const Icon = meta.icon
  const reminder = item.kind === 'reminder'
  const title = reminder ? item.title : item.title || meta.label
  const time = agendaTimeRange(item)
  const caption = [
    reminder || !item.title ? undefined : meta.label,
    showDate && item.date ? formatIsoDate(item.date, 'EEE, MMM d') : undefined,
    reminder ? (time ?? (item.date ? undefined : 'No date')) : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div
      ref={ref}
      data-agenda-row={item.id}
      className="relative flex min-h-11 items-center overflow-hidden"
    >
      <span
        aria-hidden
        data-sweep
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 opacity-0"
        style={{ background: 'linear-gradient(90deg, var(--amber), var(--navy))' }}
      />
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="press flex min-h-11 min-w-0 flex-1 items-center gap-2.5 py-[11px] pr-2 pl-3.5 text-left text-[15px]"
      >
        <span
          aria-hidden
          className="flex size-[26px] shrink-0 items-center justify-center rounded-md"
          style={meta.style}
        >
          <Icon className="size-4" strokeWidth={2.25} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className={cn('text-ink truncate', item.done && 'text-ink-muted line-through')}
            data-agenda-title
          >
            {title}
          </span>
          {caption ? <span className="text-ink-muted truncate text-[13px]">{caption}</span> : null}
        </span>
        {item.syncState === 'pending' ? (
          <CloudOff
            aria-label="Not in Google Calendar yet"
            className="text-ink-muted size-4 shrink-0"
          />
        ) : null}
        {!reminder && time ? (
          <span className="font-numeral text-navy shrink-0 text-[26px] leading-none">{time}</span>
        ) : null}
      </button>
      {reminder && onToggle ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={!!item.done}
          aria-label={`Done: ${item.title}`}
          onClick={() => onToggle(item)}
          className="flex size-11 shrink-0 items-center justify-center"
        >
          <span
            data-check
            className={cn(
              'border-navy flex size-[22px] items-center justify-center rounded-full border-2',
              item.done && 'bg-navy',
            )}
          >
            {item.done ? (
              <Check aria-hidden className="size-3.5 text-white" strokeWidth={3} />
            ) : null}
          </span>
        </button>
      ) : null}
    </div>
  )
}
