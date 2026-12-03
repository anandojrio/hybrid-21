import { useRef } from 'react'
import { cn } from 'cn'
import { gsap, MOTION, useOnChange } from '@/lib/motion'
import type { SessionStatus } from '@/domain/types'
import { STATUS_LABEL } from '@/lib/session-types'

/**
 * Status shapes from the design system (styles-v2, "Session types in the brand palette"):
 * planned = empty circle, completed = filled navy circle with a check,
 * modified = half-filled amber circle, skipped = triangle.
 */
export function StatusShape({ status, className }: { status: SessionStatus; className?: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: cn('shrink-0', className),
  }
  switch (status) {
    case 'planned':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      )
    case 'completed':
      return (
        <svg {...common} style={{ fill: 'var(--navy)', stroke: 'var(--navy)' }}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" stroke="#fff" fill="none" />
        </svg>
      )
    case 'modified':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="var(--amber)" stroke="none" />
        </svg>
      )
    case 'skipped':
      return (
        <svg {...common}>
          <path d="M12 3 22 20H2z" />
          <path d="M12 10v4M12 17v.5" />
        </svg>
      )
  }
}

interface StatusMarkerProps {
  status: SessionStatus
  /** `pill` shows shape + text; `dot` shows only the shape with a screen-reader label. */
  variant?: 'pill' | 'dot'
  /** `hero` sits on a family-colored hero: the shape and text go on a white chip. */
  tone?: 'default' | 'hero'
  className?: string
}

/** Status is always a shape + text (or shape + accessible label), never color alone. */
export function StatusMarker({
  status,
  variant = 'pill',
  tone = 'default',
  className,
}: StatusMarkerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  // Completing a session: the shape pops in, the one moment worth celebrating.
  useOnChange(ref, status, () => {
    if (status !== 'completed' || !ref.current) return
    gsap.fromTo(
      ref.current.querySelector('svg'),
      { scale: 0.5, rotate: -30 },
      {
        scale: 1,
        rotate: 0,
        duration: MOTION.slow,
        ease: 'back.out(2.2)',
        clearProps: 'transform',
      },
    )
  })
  if (variant === 'dot') {
    return (
      <span ref={ref} className={cn('inline-flex', className)}>
        <StatusShape status={status} className="size-3.5" />
        <span className="sr-only">{STATUS_LABEL[status]}</span>
      </span>
    )
  }
  return (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center gap-2.5 text-sm',
        tone === 'hero' && 'bg-surface text-ink h-8 rounded-full px-3',
        className,
      )}
    >
      <StatusShape status={status} className="size-5" />
      {STATUS_LABEL[status]}
    </span>
  )
}
