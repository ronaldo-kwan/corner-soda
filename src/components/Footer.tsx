import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { SHOP_NAME } from '../../shared/shop'
import { useCalm } from '../motion/calm'
import { clamp } from '../motion/path'
import { EmailLink } from './EmailLink'

export function Footer() {
  const foot = useRef<HTMLElement>(null), big = useRef<HTMLDivElement>(null), calm = useCalm()
  useEffect(() => {
    if (calm) {
      big.current!.style.transform = ''
      return
    }
    const slide = () => {
      const box = foot.current!.getBoundingClientRect()
      if (box.top < innerHeight) big.current!.style.transform = `translateX(${(1 - clamp((innerHeight - box.top) / (box.height || 1))) * 34}%)`
    }
    slide()
    addEventListener('scroll', slide, { passive: true })
    return () => removeEventListener('scroll', slide)
  }, [calm])
  return (
    <footer ref={foot}><div className="wrap">
      <div><div className="big" ref={big}><Link to="/" state={{ to: 'top' }}>{SHOP_NAME}</Link></div><p>Real juice, loud flavours, delivered across Australia.</p><p className="email"><EmailLink /></p><p>© {new Date().getFullYear()} {SHOP_NAME}</p></div>
      <nav aria-label="Footer"><Link to="/" state={{ to: 'drinks' }}>Our drinks</Link><Link to="/about">About</Link><Link to="/orders">Orders</Link></nav>
    </div></footer>
  )
}
