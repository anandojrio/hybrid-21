import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

const EDGE_PX = 24
const SWIPE_PX = 70

/**
 * Swipe right from the left edge goes back, like iOS. Only in the installed app: Safari has
 * its own back swipe, and two gestures on the same edge would fight (ui-ux-pro-max: gesture
 * conflicts). Ignored while a sheet or dialog is open; the Back button stays the alternative.
 */
export function useEdgeSwipeBack(enabled: boolean) {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!enabled || !window.matchMedia?.('(display-mode: standalone)').matches) return
    let start: { x: number; y: number } | null = null
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      const overlay = document.querySelector(
        '[data-vaul-drawer][data-state="open"], [role="alertdialog"]',
      )
      start = t && t.clientX <= EDGE_PX && !overlay ? { x: t.clientX, y: t.clientY } : null
    }
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      if (!start || !t) return
      const dx = t.clientX - start.x
      const dy = Math.abs(t.clientY - start.y)
      start = null
      if (dx < SWIPE_PX || dy > dx / 2) return
      if (location.key !== 'default') navigate(-1)
      else navigate('/')
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
    }
  }, [enabled, navigate, location.key])
}
