import { ChevronLeft, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { cn } from 'cn'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'

interface ScreenHeaderProps {
  title: string
  /** Date line above the title. */
  subtitle?: ReactNode
  /** Tab screens show the Settings button; pushed screens show Back. */
  variant?: 'tab' | 'pushed'
  /** Screen name read before the title when the title is content (Today: the session). */
  srPrefix?: string
  /** Shows the Scoreboard wordmark above the date line (Today only). */
  brand?: boolean
  /** Extra content inside the hero, below the stripe. */
  children?: ReactNode
  className?: string
}

/**
 * Blend A hero for every screen that is not about one session: navy block with 28px bottom
 * corners reaching under the status bar, date line, League Gothic title, brand stripe.
 */
export function ScreenHeader({
  title,
  subtitle,
  variant = 'tab',
  brand = false,
  srPrefix,
  children,
  className,
}: ScreenHeaderProps) {
  const navigate = useNavigate()
  const location = useLocation()
  // 'default' means this screen was opened directly, so there is no in-app page to go back to.
  const canGoBack = location.key !== 'default'
  return (
    <header
      className={cn(
        'bg-navy -mx-3 -mt-[max(12px,env(safe-area-inset-top))] flex flex-col gap-3 rounded-b-(--radius-hero) px-4 pt-[calc(max(12px,env(safe-area-inset-top))+8px)] pb-3 text-white',
        className,
      )}
    >
      <div className="flex items-start gap-2">
        {variant === 'pushed' ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back"
            className="-ml-2 text-white hover:bg-white/10"
            onClick={() => (canGoBack ? navigate(-1) : navigate('/'))}
          >
            <ChevronLeft className="size-6" />
          </Button>
        ) : null}
        <div className="min-w-0 flex-1">
          {brand ? <BrandLogo variant="wordmark-navy" decorative className="mb-3 h-9" /> : null}
          {subtitle ? <p className="tabular text-sm">{subtitle}</p> : null}
          <h1 className="font-display mt-1.5 text-[50px] leading-[0.9] tracking-[0.01em] uppercase">
            {srPrefix ? <span className="sr-only">{`${srPrefix} · `}</span> : null}
            {title}
          </h1>
        </div>
        {variant === 'tab' ? (
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="-mr-2 text-white hover:bg-white/10"
          >
            <Link to="/settings" aria-label="Settings">
              <Settings className="size-6" />
            </Link>
          </Button>
        ) : null}
      </div>
      <div aria-hidden className="brand-stripe" />
      {children}
    </header>
  )
}
