import { useEffect, useRef, type ReactNode } from 'react'
import { pauseGlide } from '../motion/glide'

/** A panel on top of the page. The browser handles Escape and gives focus back when it closes. */
export function Modal({ open, onClose, label, className, children }: { open: boolean, onClose(): void, label: string, className: string, children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!open) return
    const element = dialog.current!, resume = pauseGlide()
    if (!element.open) element.showModal()
    return () => {
      resume()
      if (element.open) element.close()
    }
  }, [open])
  return (
    <dialog ref={dialog} className={className} aria-label={label} onClose={() => { if (open) onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {children}
    </dialog>
  )
}
export const CloseButton = ({ onClick }: { onClick(): void }) => (
  <button className="close" type="button" aria-label="Close" onClick={onClick} autoFocus>
    <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" /></svg>
  </button>
)
