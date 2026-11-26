import submarkUrl from '@/assets/logo-submark.svg'
import wordmarkUrl from '@/assets/logo-wordmark.svg'
import wordmarkNavyUrl from '@/assets/logo-wordmark-navy.svg'
import { cn } from 'cn'

const SOURCES = {
  /** Scoreboard wordmark for light surfaces: amber + navy emblem, navy text. */
  wordmark: wordmarkUrl,
  /** Scoreboard wordmark for navy surfaces: amber + red emblem, white text. */
  'wordmark-navy': wordmarkNavyUrl,
  /** Emblem alone (amber body, navy facets) for light surfaces. */
  mark: submarkUrl,
} as const

interface BrandLogoProps {
  variant?: keyof typeof SOURCES
  /** Decorative logos are hidden from assistive technology. */
  decorative?: boolean
  className?: string
}

export function BrandLogo({ variant = 'wordmark', decorative = false, className }: BrandLogoProps) {
  return (
    <img
      src={SOURCES[variant]}
      alt={decorative ? '' : 'Hybrid 21'}
      aria-hidden={decorative || undefined}
      draggable={false}
      className={cn('block select-none', className)}
    />
  )
}
