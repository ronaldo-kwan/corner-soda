import { useSyncExternalStore } from 'react'

const query = () => typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
/** True when the person asks their device for less motion. */
export const isCalm = () => query()?.matches ?? false
function listen(changed: () => void) {
  const q = query()
  q?.addEventListener('change', changed)
  return () => q?.removeEventListener('change', changed)
}
export const useCalm = () => useSyncExternalStore(listen, isCalm)

/** Runs a small animation, or nothing at all when less motion is wanted. */
export function play(element: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) {
  if (!element || isCalm() || typeof element.animate !== 'function') return null
  return element.animate(frames, { easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards', ...options })
}
