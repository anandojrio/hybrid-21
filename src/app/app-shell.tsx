import { AnimatePresence, motion } from 'motion/react'
import { useCalendarSync } from './use-calendar-sync'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useNavigationType, useOutlet } from 'react-router'
import { useEdgeSwipeBack } from './use-edge-swipe-back'
import { BottomNav } from '@/components/bottom-nav/bottom-nav'
import { OfflineIndicator } from '@/components/offline-indicator'
import { Toaster } from '@/components/ui/sonner'
import { UpdatePrompt } from '@/components/update-prompt'
import { NAV_ITEMS, tabForPath } from './nav-items'
import { MotionPreferenceProvider, useReduceMotion } from './motion-preference'
import { preloadScreens } from './routes'
import { SessionTransitionProvider } from './session-transition'

/**
 * Mobile shell: centered 480 px column, safe areas, animated screen transitions and the
 * floating bottom navigation. Screens without a tab (Settings, Notes, details) hide it.
 *
 * Transitions (owner choice 2026-12-03, option 1 "native push"): a screen opened from another
 * slides in from the right over the previous one, which drifts left and dims; Back reverses
 * it. Tabs crossfade with a small shift in tab order.
 */
const EASE = [0.22, 1, 0.36, 1] as const
const PUSH_S = 0.45

type Move = { kind: 'push' | 'pop' | 'tab'; dir: number }

const screenVariants = {
  enter: ({ kind, dir }: Move) =>
    kind === 'push'
      ? { x: '100%', opacity: 1, zIndex: 2 }
      : kind === 'pop'
        ? { x: '-30%', zIndex: 0, opacity: 0.6 }
        : { x: dir * 12, opacity: 0, zIndex: 1 },
  center: ({ kind }: Move) => ({
    x: 0,
    opacity: 1,
    transition: {
      duration: kind === 'tab' ? 0.4 : PUSH_S,
      ease: EASE,
      delay: kind === 'tab' ? 0.06 : 0,
    },
  }),
  exit: ({ kind, dir }: Move) =>
    kind === 'push'
      ? {
          x: '-30%',
          zIndex: 0,
          opacity: 0.6,
          transition: { duration: PUSH_S, ease: EASE },
        }
      : kind === 'pop'
        ? { x: '100%', zIndex: 2, transition: { duration: 0.4, ease: EASE } }
        : { x: dir * -12, opacity: 0, transition: { duration: 0.24, ease: EASE } },
}

/** Tab screens are the root level; everything else is pushed on top of them. */
const depthOf = (pathname: string) => (tabForPath(pathname) ? 0 : 1)

/** Follows iPhone Reduce Motion unless the owner turns animations always on (Settings). */
export function AppShell() {
  return (
    <MotionPreferenceProvider>
      <Shell />
    </MotionPreferenceProvider>
  )
}

function Shell() {
  useCalendarSync()
  const location = useLocation()
  const navigate = useNavigate()
  const outlet = useOutlet()
  const activeTab = tabForPath(location.pathname)
  const tabIndex = NAV_ITEMS.findIndex((item) => item.key === activeTab)
  const reduceMotion = useReduceMotion()

  const navigationType = useNavigationType()
  const [move, setMove] = useState<Move & { path: string; index: number }>({
    kind: 'tab',
    dir: 0,
    path: location.pathname,
    index: tabIndex,
  })
  if (move.path !== location.pathname) {
    const from = depthOf(move.path)
    const to = depthOf(location.pathname)
    const kind: Move['kind'] =
      to > from
        ? 'push'
        : to < from
          ? 'pop'
          : to === 0
            ? 'tab'
            : navigationType === 'POP'
              ? 'pop'
              : 'push'
    setMove({
      kind,
      dir: Math.sign(tabIndex - move.index),
      path: location.pathname,
      index: tabIndex,
    })
  }
  const custom: Move = { kind: move.kind, dir: move.dir }
  useEdgeSwipeBack(depthOf(location.pathname) > 0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    const id = setTimeout(preloadScreens, 400)
    return () => clearTimeout(id)
  }, [])

  return (
    <SessionTransitionProvider>
      <div className="bg-page relative mx-auto flex min-h-dvh max-w-(--app-max-width) flex-col overflow-x-clip">
        <OfflineIndicator />
        <UpdatePrompt />
        <Toaster />
        <AnimatePresence mode="popLayout" initial={false} custom={custom}>
          <motion.main
            key={location.pathname}
            custom={custom}
            variants={screenVariants}
            initial={reduceMotion ? false : 'enter'}
            animate="center"
            exit={reduceMotion ? undefined : 'exit'}
            className="bg-page flex min-h-dvh flex-1 flex-col gap-2.5 px-3 pt-[max(12px,env(safe-area-inset-top))]"
            style={{
              paddingBottom: activeTab
                ? 'calc(var(--nav-height) + 32px + env(safe-area-inset-bottom))'
                : 'calc(24px + env(safe-area-inset-bottom))',
            }}
          >
            {outlet}
          </motion.main>
        </AnimatePresence>

        {activeTab ? (
          // Blend A: the glass bar floats 14px from the edges over the content.
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-(--app-max-width) px-3.5 pb-[max(14px,env(safe-area-inset-bottom))]">
            <BottomNav
              className="pointer-events-auto"
              items={NAV_ITEMS}
              activeKey={activeTab}
              onSelect={(_, href) => navigate(href)}
            />
          </div>
        ) : null}
      </div>
    </SessionTransitionProvider>
  )
}
