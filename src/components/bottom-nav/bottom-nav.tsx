import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { useReduceMotion } from '@/app/motion-preference'

export interface BottomNavItem {
  key: string
  label: string
  href: string
  icon: LucideIcon
}

interface BottomNavProps {
  items: readonly BottomNavItem[]
  activeKey: string
  onSelect: (key: string, href: string) => void
  className?: string
}

const SPRING = { type: 'spring', stiffness: 520, damping: 34, mass: 0.8 } as const

/**
 * Blend A floating glass bar: navy at 80 % with a 16px blur (opaque under Reduce
 * Transparency, see tokens.css). The active tab is an amber pill with its label that slides to
 * the tapped tab (2026-12-03: labels on the active tab only, the HIG's icon-only concern);
 * the other tabs stay icon-only with aria-label.
 */
export function BottomNav({ items, activeKey, onSelect, className }: BottomNavProps) {
  const reduceMotion = useReduceMotion()
  return (
    <nav aria-label="Main" className={cn('relative', className)}>
      <ul
        className="flex h-(--nav-height) items-center justify-around rounded-[30px] border text-white"
        style={{
          background: 'var(--glass-nav)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderColor: 'var(--glass-border)',
        }}
      >
        {items.map((item) => {
          const active = item.key === activeKey
          const Icon = item.icon
          return (
            <motion.li
              key={item.key}
              layout={!reduceMotion}
              transition={SPRING}
              className="flex items-center justify-center"
            >
              <a
                href={item.href}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  onSelect(item.key, item.href)
                }}
                className={cn(
                  'focus-visible:outline-amber relative flex h-11 min-w-11 items-center justify-center rounded-full transition-colors duration-200',
                  active ? 'gap-1.5 px-3.5 text-black' : 'text-white',
                )}
              >
                {active ? (
                  <motion.span
                    aria-hidden
                    layoutId="bottom-nav-active"
                    transition={reduceMotion ? { duration: 0 } : SPRING}
                    className="bg-amber absolute inset-0 rounded-full"
                  />
                ) : null}
                <motion.span
                  key={active ? 'active' : 'idle'}
                  initial={reduceMotion || !active ? false : { scale: 0.7, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={reduceMotion ? { duration: 0 } : { ...SPRING, delay: 0.05 }}
                  className="relative flex"
                >
                  <Icon aria-hidden className="size-5" strokeWidth={2} />
                </motion.span>
                {active ? (
                  <motion.span
                    aria-hidden
                    initial={reduceMotion ? false : { opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: reduceMotion ? 0 : 0.12 }}
                    className="relative text-[14px] font-semibold"
                  >
                    {item.label}
                  </motion.span>
                ) : null}
              </a>
            </motion.li>
          )
        })}
      </ul>
    </nav>
  )
}
