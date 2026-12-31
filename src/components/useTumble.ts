import { useEffect, useRef } from 'react'
import { isCalm, play } from '../motion/calm'

/** Makes a card tumble into place the first time it scrolls into view. */
export function useTumble<T extends HTMLElement>(index: number) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || isCalm() || typeof IntersectionObserver === 'undefined') return
    element.classList.add('wait')
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      element.classList.remove('wait')
      play(element, [{ opacity: 0, transform: `translateY(170px) rotate(${index % 2 ? 7 : -7}deg) scale(.84)` }, { opacity: 1, transform: 'none' }], { duration: 950, delay: index % 4 * 110, easing: 'cubic-bezier(.2,1.25,.35,1)' })
    }, { rootMargin: '0px 0px -8% 0px' })
    seen.observe(element)
    return () => {
      seen.disconnect()
      element.classList.remove('wait')
    }
  }, [index])
  return ref
}
