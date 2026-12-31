import { useRef } from 'react'
import { formatPrice } from '../../shared/shop'
import type { Product } from '../../shared/types'
import { AddToCart } from './AddToCart'
import { CanPicture, stillOf } from './CanPicture'

/** Keeps the chosen drink in reach once the first "Add to cart" has scrolled away. */
export function BuyBar({ product, shown }: { product: Product, shown: boolean }) {
  const picture = useRef<HTMLDivElement>(null)
  return (
    <div className={shown ? 'dock up' : 'dock'} role="region" aria-label="Buy this drink" inert={!shown}>
      <div className="dock-pic" ref={picture}><CanPicture info={product} label="" /></div>
      <div className="dock-text"><b>{product.name}</b><span>{formatPrice(product.priceCents)}</span></div>
      <AddToCart className="dock-add" id={product.id} name={product.name} picture={() => stillOf(product)} from={() => picture.current?.getBoundingClientRect()}>Add to cart</AddToCart>
    </div>
  )
}
