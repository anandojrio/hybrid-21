import type React from 'react'
import { cn } from 'cn'
import type { SessionType } from '@/domain/types'
import { familyStyle, SESSION_TYPE_META } from '@/lib/session-types'

interface SessionTypeBadgeProps {
  type: SessionType
  size?: 'sm' | 'md'
  className?: string
}

/** Slug + icon in the session's palette family. Color is never the only signal. */
export function SessionTypeBadge({ type, size = 'md', className }: SessionTypeBadgeProps) {
  const meta = SESSION_TYPE_META[type]
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'font-label inline-flex items-center gap-1 rounded-[8px] font-semibold tracking-wide',
        size === 'sm' ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5 text-xs',
        className,
      )}
      style={familyStyle(type)}
      title={meta.label}
    >
      <Icon aria-hidden className={size === 'sm' ? 'size-3.5' : 'size-4'} strokeWidth={2} />
      {meta.slug}
    </span>
  )
}

interface SessionTypeIconProps {
  type: SessionType
  /** Tile size in px; the blend A week strip uses 26. */
  size?: number
  className?: string
  /** Extra inline style, e.g. a separating ring when tiles overlap. */
  style?: React.CSSProperties
}

/** Square family tile with the session icon (blend A `.t`): radius 8, icon at ~58%. */
export function SessionTypeIcon({ type, size = 26, className, style }: SessionTypeIconProps) {
  const Icon = SESSION_TYPE_META[type].icon
  return (
    <span
      aria-hidden
      className={cn('inline-grid shrink-0 place-items-center rounded-[8px]', className)}
      style={{
        width: size,
        height: size,
        ...familyStyle(type),
        // Mobility keeps its navy outline; a separating ring is added outside it.
        boxShadow:
          [familyStyle(type).boxShadow, style?.boxShadow].filter(Boolean).join(', ') || undefined,
      }}
    >
      <Icon style={{ width: size * 0.58, height: size * 0.58 }} strokeWidth={2} />
    </span>
  )
}
