import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { SHOP_NAME } from '../../shared/shop'
import { useCart } from '../cart-context'

const isDown = () => window.scrollY > 30
export function Header() {
  const { count, setOpen } = useCart()
  // Checked straight away too, because a page can open already scrolled down.
  const [solid, setSolid] = useState(isDown)
  useEffect(() => {
    const check = () => setSolid(isDown())
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])
  return (
    <div className={solid ? 'bar solid' : 'bar'}>
      <header className="wrap">
        <Link className="logo" to="/" state={{ to: 'top' }}>{SHOP_NAME}</Link>
        <nav aria-label="Main">
          <Link className="wide-only" to="/" state={{ to: 'drinks' }}>Our drinks</Link>
          <Link to="/orders">Orders</Link>
          <Link className="narrow-hide" to="/about">About</Link>
        </nav>
        <button className="bag" data-cart type="button" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setOpen(true)}>
          <svg width="29" height="29" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h16l-1.3 12.5H5.300Z" /><path d="M8.500 8a3.500 4.500 0 0 1 7 0" /></svg>
          <b>{count}</b>
        </button>
      </header>
    </div>
  )
}
