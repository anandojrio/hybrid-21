import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef, type RefObject } from 'react'
import { useReduceMotion } from '@/app/motion-preference'

gsap.registerPlugin(useGSAP)

/**
 * In-screen motion (GSAP). `motion` keeps tabs, screens, nav and sheets. Owner asked for
 * smooth and calm, so timings are slower than typical UI defaults.
 */
export const MOTION = {
  fast: 0.24,
  base: 0.45,
  slow: 0.7,
  stagger: 0.06,
  ease: 'power3.out',
  easeInOut: 'power2.inOut',
} as const

const staggered = new Set<string>()

/**
 * The scope's children rise in one after another the first time a screen opens in this app
 * session; tab switches back to it stay still (HIG motion.md: no motion on frequent actions).
 */
export function useStaggerIn<T extends HTMLElement>(scope: RefObject<T | null>, key: string) {
  const reduce = useReduceMotion()
  useGSAP(
    () => {
      if (reduce || !scope.current || staggered.has(key)) return
      staggered.add(key)
      gsap.from(scope.current.children, {
        y: 14,
        opacity: 0,
        duration: MOTION.base,
        ease: MOTION.ease,
        stagger: MOTION.stagger,
        clearProps: 'transform,opacity',
      })
    },
    { scope },
  )
}

/** Counts a whole number up from 0 once, on mount; ranges and decimals stay static. */
export function useCountUp<T extends HTMLElement>(
  ref: RefObject<T | null>,
  text: string | undefined,
) {
  const reduce = useReduceMotion()
  useGSAP(() => {
    // Writes to React's own text node, so React can still update it later.
    const node = ref.current?.firstChild
    if (reduce || !(node instanceof Text) || !text || !/^\d+$/.test(text)) return
    const state = { n: 0 }
    gsap.to(state, {
      n: Number(text),
      duration: MOTION.slow,
      ease: MOTION.ease,
      onUpdate: () => {
        node.nodeValue = String(Math.round(state.n))
      },
      onComplete: () => {
        node.nodeValue = text
      },
    })
    return () => {
      node.nodeValue = text
    }
  })
}

/** Runs `animate` when `value` changes after mount (not on first render). */
export function useOnChange<T extends HTMLElement, V>(
  scope: RefObject<T | null>,
  value: V,
  animate: (previous: V) => void,
) {
  const reduce = useReduceMotion()
  const previous = useRef(value)
  useGSAP(
    () => {
      const before = previous.current
      previous.current = value
      if (reduce || before === value) return
      animate(before)
    },
    { scope, dependencies: [value] },
  )
}

export { gsap }
