import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FRUIT_LOOK } from '../../shared/shop'
import { useCalm } from '../motion/calm'
import type { CanInfo } from '../three/can'

const stills = () => import('../three/stills')
export const stillOf = (info: CanInfo) => stills().then((s) => s.canStill(info)).catch(() => null)
/** The cart can ask before the drinks have loaded, when there is nothing to draw yet. */
export const packStillOf = async (infos: CanInfo[]) => !infos.length ? null : stills().then((s) => s.packStill(infos)).catch(() => null)

/** A 3D picture of the can. A plain can shape stands in until it's drawn, or when 3D isn't available. */
export function CanPicture({ info, label, spin }: { info: CanInfo, label: string, spin?: boolean }) {
  const [image, setImage] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null), letGo = useRef(() => {}), calm = useCalm()
  const { name, fruit, juice, notes } = info, [a, b, c] = notes
  useEffect(() => {
    let current = true
    void stillOf({ name, fruit, juice, notes: [a, b, c] }).then((still) => { if (current) setImage(still) })
    return () => { current = false }
  }, [name, fruit, juice, a, b, c])
  const start = async () => {
    let inside = true
    letGo.current = () => { inside = false }
    const { spinIn } = await stills()
    if (inside && box.current) letGo.current = spinIn(box.current, info)
  }
  return (
    <div ref={box} className="pic" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}
      onPointerEnter={spin && !calm && image ? (e) => { if (e.pointerType !== 'touch') void start().catch(() => {}) } : undefined}
      onPointerLeave={() => letGo.current()}>
      {image ? <img src={image} alt="" /> : <span className="plain-can" style={{ '--p': FRUIT_LOOK[fruit].colour } as CSSProperties} />}
    </div>
  )
}
