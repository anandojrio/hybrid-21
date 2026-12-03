import { Bell, ChevronLeft, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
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
  // Backup reminder lives on the gear (moved off Today on 2026-12-03); Settings explains it.
  const backupDue = useBackupStatus().reminderDue && variant === 'tab'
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
      <div aria-hidden className="brand-stripe" />
      {children}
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
