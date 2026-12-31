import { useEffect, useRef, useState } from 'react'
import { packDrinks } from '../../shared/rules'
import { FRUIT_LOOK, LOCALE, PACK, formatPrice } from '../../shared/shop'
import { FRUITS, type Product } from '../../shared/types'
import { useShop } from '../shop-context'
import { AddToCart } from './AddToCart'
import { packStillOf } from './CanPicture'
import { useTumble } from './useTumble'

/** The drinks to show: the ones a pack would use, or the first of each flavour when it's sold out. */
export const packContents = (products: Product[]) =>
  packDrinks(products) ?? FRUITS.flatMap((fruit) => products.find((p) => p.fruit === fruit) ?? [])
export const listNames = (drinks: Product[]) => new Intl.ListFormat(LOCALE, { type: 'conjunction' }).format(drinks.map((p) => p.name)).replace(/, and /, ' and ')

export function PackPicture({ drinks, label }: { drinks: Product[], label: string }) {
  const [image, setImage] = useState<string | null>(null), key = JSON.stringify(drinks.map(({ name, fruit, juice, notes }) => [name, fruit, juice, notes]))
  useEffect(() => {
    let current = true
    void packStillOf(drinks).then((still) => { if (current) setImage(still) })
    return () => { current = false }
    // The key covers everything that is printed on the cans.
  }, [key])
  return (
    <div className="pack-pic" role={label ? 'img' : undefined} aria-label={label || undefined}>
      {image ? <img src={image} alt="" /> : drinks.map((p) => <span className="plain-can" key={p.id} style={{ background: FRUIT_LOOK[p.fruit].colour }} />)}
    </div>
  )
}
export function MixedPack() {
  const { products } = useShop(), box = useTumble<HTMLElement>(0), picture = useRef<HTMLDivElement>(null)
  const drinks = packContents(products), saving = drinks.reduce((sum, p) => sum + p.priceCents, 0) - PACK.priceCents
  if (drinks.length < FRUITS.length) return null
  return (
    <article ref={box} className="pack" aria-label={PACK.name}>
      <div ref={picture}><PackPicture drinks={drinks} label="One can of each flavour, side by side" /></div>
      <div>
        <span className="fruit">Four cans</span>
        <h3>{PACK.name}</h3>
        <p>Can't pick one? Get one of each: {listNames(drinks)}.</p>
        <div className="buy">
          <AddToCart id={PACK.id} name={PACK.name} picture={() => packStillOf(drinks)} from={() => picture.current?.getBoundingClientRect()}>Add to cart</AddToCart>
          <div className="cost"><b>{formatPrice(PACK.priceCents)}</b>{saving > 0 && <span>Save {formatPrice(saving)}</span>}</div>
        </div>
      </div>
    </article>
  )
}
