import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { FRUIT_LOOK, formatPrice } from '../../shared/shop'
import type { Product } from '../../shared/types'
import { AddToCart } from './AddToCart'
import { CanPicture, stillOf } from './CanPicture'
import { useTumble } from './useTumble'

export function ProductCard({ product, index, onIngredients }: { product: Product, index: number, onIngredients(): void }) {
  const { id, name, fruit, notes, priceCents, stock } = product
  const card = useTumble<HTMLElement>(index), picture = useRef<HTMLDivElement>(null)
  return (
    <article ref={card} className="card" aria-label={name} style={{ '--p': FRUIT_LOOK[fruit].colour } as CSSProperties}>
      <div ref={picture}><CanPicture info={product} label="" spin /></div>
      <span className="fruit">{fruit}</span>
      <h3><Link to={`/product/${id}`}>{name}</Link></h3>
      <div className="notes">{notes.join(', ')}</div>
      <div className="price">{formatPrice(priceCents)}{stock === 0 && <span> Sold out</span>}{stock > 0 && stock < 5 && <span> Only {stock} left</span>}</div>
      <button className="what" type="button" aria-label={`Ingredients in ${name}`} onClick={onIngredients}>Ingredients</button>
      <AddToCart className="plus" id={id} name={name} label={`Add ${name} to cart`} soldOut={<Plus />}
        picture={() => stillOf(product)} from={() => picture.current?.getBoundingClientRect()}><Plus /></AddToCart>
    </article>
  )
}
const Plus = () => <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 2v14M2 9h14" /></svg>
