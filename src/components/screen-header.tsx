import { Bell, ChevronLeft, Settings } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReduceMotion } from '@/app/motion-preference'
import { Link, useLocation, useNavigate } from 'react-router'
import { cn } from 'cn'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'
import { useLogs } from '@/app/logs-store'
import { dueReminders } from '@/features/agenda/agenda-meta'
import { useToday } from '@/hooks/use-today'
import { useBackupStatus } from '@/hooks/use-backup-status'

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
  /** Today: the brand stripe doubles as this week's progress (done of total sessions). */
  progress?: { done: number; total: number }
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
  progress,
}: ScreenHeaderProps) {
  const heroRef = useRef<HTMLElement>(null)
  const compact = useScrolledPast(heroRef)
  const navigate = useNavigate()
  const location = useLocation()
  // 'default' means this screen was opened directly, so there is no in-app page to go back to.
  const canGoBack = location.key !== 'default'
  // Backup reminder lives on the gear (moved off Today on 2026-12-03); Settings explains it.
  const backupDue = useBackupStatus().reminderDue && variant === 'tab'
  return (
    <header
      ref={heroRef}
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
        {variant === 'tab' ? <NotesButton /> : null}
        {variant === 'tab' ? (
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative -mr-2 text-white hover:bg-white/10"
          >
            <Link to="/settings" aria-label={backupDue ? 'Settings, backup due' : 'Settings'}>
              <Settings className="size-6" />
              {backupDue ? (
                <span
                  aria-hidden
                  data-backup-dot
                  className="bg-amber ring-navy absolute top-2 right-1.5 size-2.5 rounded-full ring-2"
                />
              ) : null}
            </Link>
          </Button>
        ) : null}
      </div>
      {progress && progress.total > 0 ? (
        <WeekProgress {...progress} />
      ) : (
        <div aria-hidden className="brand-stripe" />
      )}
      {children}
      <CompactBar
        show={compact}
        title={title}
        onBack={variant === 'pushed' ? () => (canGoBack ? navigate(-1) : navigate('/')) : undefined}
      />
    </header>
  )
}

/** Bell to the Notes screen; the amber badge counts open reminders due today or earlier. */
function NotesButton() {
  const { agenda } = useLogs()
  const due = dueReminders(agenda, useToday())
  return (
    <Button variant="ghost" size="icon" asChild className="relative text-white hover:bg-white/10">
      <Link to="/notes" aria-label={due ? `Notes, ${due} due` : 'Notes'}>
        <Bell className="size-6" />
        {due ? (
          <span
            aria-hidden
            data-badge
            className="bg-amber font-numeral absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[14px] leading-none text-black"
          >
            {due > 9 ? '9+' : due}
          </span>
        ) : null}
      </Link>
    </Button>
  )
}

/** True once the hero has scrolled up under the status bar. */
function useScrolledPast(ref: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0),
      // The bar appears when only its own height of the hero is left.
      { rootMargin: '-64px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return past
}

/** iOS large-title behaviour: a slim navy bar with the title once the hero scrolls away. */
function CompactBar({
  show,
  title,
  onBack,
}: {
  show: boolean
  title: string
  onBack?: () => void
}) {
  const reduceMotion = useReduceMotion()
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          data-compact-bar
          initial={reduceMotion ? { opacity: 0 } : { y: '-100%' }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { y: '-100%' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="bg-navy fixed inset-x-0 top-0 z-30 mx-auto flex max-w-(--app-max-width) items-center gap-1 rounded-b-2xl px-3 pt-[env(safe-area-inset-top)] pb-1 text-white"
        >
          {onBack ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Back"
              className="text-white hover:bg-white/10"
              onClick={onBack}
            >
              <ChevronLeft className="size-6" />
            </Button>
          ) : null}
          <p
            aria-hidden
            className="font-display min-w-0 flex-1 truncate py-2.5 text-[26px] leading-none uppercase"
          >
            {title}
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

/** The brand stripe as a progress bar: the done part keeps the stripe, the rest is faint. */
function WeekProgress({ done, total }: { done: number; total: number }) {
  const share = Math.min(1, done / total)
  return (
    <div
      role="progressbar"
      aria-label="This week"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${total} sessions done this week`}
      className="flex items-center gap-2.5"
    >
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-[3px] bg-white/20">
        <div
          data-week-progress
          className="brand-stripe absolute inset-y-0 left-0 transition-[width] duration-700 ease-(--ease-out)"
          style={{
            width: `${share * 100}%`,
            backgroundSize: `${100 / Math.max(share, 0.01)}% 100%`,
          }}
        />
      </div>
      <span aria-hidden className="font-numeral text-[18px] leading-none">
        {done}/{total}
      </span>
    </div>
  )
}
