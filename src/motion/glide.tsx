import Lenis from 'lenis'
import { useEffect, type ReactNode } from 'react'
import { useCalm } from './calm'

let lenis: Lenis | null = null
let pauses = 0

/** Scrolling that glides to a stop. Phones keep their own natural scrolling. */
export function Glide({ children }: { children: ReactNode }) {
  const calm = useCalm()
  useEffect(() => {
    if (calm) return
    lenis = new Lenis({ lerp: 0.065, wheelMultiplier: 0.9, autoRaf: true })
    if (pauses) lenis.stop()
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [calm])
  return children
}
/** From -1 to 1. */
export const scrollSpeed = () => Math.max(-1, Math.min(1, (lenis?.velocity ?? 0) / 40))
/** Holds the page still while a dialog is open. Call the result to let go. */
export function pauseGlide() {
  pauses++
  lenis?.stop()
  return () => {
    pauses--
    if (!pauses) lenis?.start()
  }
}
export function glideTo(target: HTMLElement | number, immediate = false) {
  if (lenis) lenis.scrollTo(target, { immediate, force: true, offset: typeof target === 'number' ? 0 : -20 })
  else window.scrollTo(0, typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY - 20)
}
