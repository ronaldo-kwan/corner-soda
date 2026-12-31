import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { SHOP_NAME } from '../../shared/shop'
import { FRUITS, type Product } from '../../shared/types'
import { BuyBar } from '../components/BuyBar'
import { Ingredients } from '../components/Ingredients'
import { MixedPack } from '../components/MixedPack'
import { ProductCard } from '../components/ProductCard'
import { Story } from '../components/Story'
import { loading } from '../loading'
import { glideTo } from '../motion/glide'
import { useColour, useTitle } from '../page'
import { useShop } from '../shop-context'

export function Shop() {
  const { products } = useShop(), [params, setParams] = useSearchParams(), location = useLocation()
  const [asked, setAsked] = useState<Product | null>(null), [docked, setDocked] = useState(false)
  const firstButton = useRef<HTMLDivElement>(null), shelf = useRef<HTMLElement>(null), pack = useRef<HTMLDivElement>(null)
  const fruits = FRUITS.filter((fruit) => products.some((p) => p.fruit === fruit))
  const fruit = fruits.find((f) => f === params.get('flavour')) ?? fruits[0]
  const featured = products.find((p) => p.fruit === fruit && p.stock > 0) ?? products.find((p) => p.fruit === fruit)
  useTitle(SHOP_NAME)
  useColour(fruit)

  useEffect(() => {
    // The bar steps aside for the mixed pack and the footer, which it would cover.
    const check = () => {
      const first = firstButton.current?.getBoundingClientRect(), end = pack.current?.getBoundingClientRect()
      setDocked(Boolean(first && end && scrollY > 0 && first.bottom < 70 && end.top > innerHeight - 20))
    }
    check()
    addEventListener('scroll', check, { passive: true })
    addEventListener('resize', check)
    return () => {
      removeEventListener('scroll', check)
      removeEventListener('resize', check)
    }
  }, [])
  useEffect(() => {
    const target = { drinks: shelf.current, top: 0 }[location.state?.to as string]
    if (target != null) glideTo(target)
  }, [location.key, location.state])

  useEffect(() => { if (!featured) loading.ready() }, [featured])

  if (!featured) {
    return (
      <div className="page wrap">
        <h1 tabIndex={-1}>All out<span className="dot">.</span></h1>
        <p className="lead">No drinks yet.</p>
        <Link className="main" to="/admin">Add one in admin</Link>
      </div>
    )
  }
  return (
    <>
      <Story product={featured} fruits={fruits} firstButton={firstButton} onIngredients={() => setAsked(featured)}
        onFlavour={(next) => setParams({ flavour: next }, { preventScrollReset: true })} />
      <section className="goods wrap" ref={shelf} aria-label="Our drinks">
        <h2>{products.length === 4 && fruits.length === 4 ? <>Four flavours<br />all fizz</> : 'All our drinks'}<span className="dot">.</span></h2>
        <p className="lead">Australian soft drinks made with real fruit juice.</p>
        <div className="grid">{products.map((p, i) => <ProductCard key={p.id} product={p} index={i} onIngredients={() => setAsked(p)} />)}</div>
        <div ref={pack}><MixedPack /></div>
      </section>
      <BuyBar product={featured} shown={docked} />
      <Ingredients product={asked} onClose={() => setAsked(null)} />
    </>
  )
}
