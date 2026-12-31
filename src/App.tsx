import { useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import type { ShopStore } from '../shared/types'
import { CartProvider, useCart } from './cart-context'
import { CartDrawer } from './components/CartDrawer'
import { ErrorPanel } from './components/ErrorPanel'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { loading } from './loading'
import { Glide, glideTo } from './motion/glide'
import { About } from './pages/About'
import { Admin } from './pages/Admin'
import { Checkout } from './pages/Checkout'
import { NotFound } from './pages/NotFound'
import { Orders } from './pages/Orders'
import { ProductPage } from './pages/Product'
import { Shop } from './pages/Shop'
import { ShopProvider, toShopError, useShop } from './shop-context'

function Frame() {
  const { store, state, error, reload } = useShop()
  const { said, say, setOpen } = useCart()
  // Some hosts add a / to the end of an address.
  const pathname = useLocation().pathname.replace(/(.)\/+$/, '$1'), main = useRef<HTMLElement>(null), before = useRef(pathname)
  useEffect(() => {
    if (before.current === pathname) return
    before.current = pathname
    setOpen(false)
    glideTo(0, true)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname, setOpen])
  useEffect(() => {
    // The shop page waits for its 3D can, so it says when it is ready itself.
    if (state === 'failed' || (state === 'ready' && pathname !== '/')) loading.ready()
  }, [state, pathname])
  const reset = async () => {
    await store.reset().catch((e) => say(toShopError(e).message))
    await reload()
  }
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => {
        // Keeps #main out of the address.
        e.preventDefault()
        main.current?.focus()
      }}>Skip to content</a>
      {pathname !== '/checkout' && <Header />}
      <main ref={main} tabIndex={-1}>
        {state === 'loading' && <p className="page wrap lead">Loading</p>}
        {state === 'failed' && error && <ErrorPanel error={error} onRetry={reload} onReset={reset} />}
        {state === 'ready' && (
          <Routes>
            <Route path="/" element={<Shop />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/about" element={<About />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>
      {pathname !== '/checkout' && <Footer />}
      <CartDrawer />
      <div className="sr" aria-live="polite">{said}</div>
    </>
  )
}
export const App = ({ store }: { store: ShopStore }) => (
  <ShopProvider store={store}><CartProvider><Glide><Frame /></Glide></CartProvider></ShopProvider>
)
