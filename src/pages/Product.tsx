import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import { drinkTitle } from '../../shared/seo'
import { formatPrice } from '../../shared/shop'
import type { Product } from '../../shared/types'
import { AddToCart } from '../components/AddToCart'
import { CanPicture, stillOf } from '../components/CanPicture'
import { Nutrition } from '../components/Ingredients'
import { tasteLine } from '../components/Story'
import { useColour, useTitle } from '../page'
import { useShop } from '../shop-context'
import { NotFound } from './NotFound'

export function ProductPage() {
  const { products } = useShop(), { id } = useParams(), product = products.find((p) => p.id === id)
  return product ? <Details product={product} /> : <NotFound title="Drink not found" />
}
function Details({ product }: { product: Product }) {
  const picture = useRef<HTMLDivElement>(null)
  useTitle(drinkTitle(product))
  useColour(product.fruit)
  return (
    <div className="page wrap drink">
      <div className="drink-pic" ref={picture}><CanPicture info={product} label={`Can of ${product.name}`} spin /></div>
      <div>
        <Link className="back" to="/" state={{ to: 'drinks' }}>All drinks</Link>
        <h1 tabIndex={-1}>{product.name}<span className="dot">.</span></h1>
        <p className="lead">{product.description}</p>
        <div className="buy">
          <AddToCart id={product.id} name={product.name} picture={() => stillOf(product)} from={() => picture.current?.getBoundingClientRect()}>Add to cart</AddToCart>
          <div className="cost"><b>{formatPrice(product.priceCents)}</b><span>{product.stock} in stock</span></div>
        </div>
        <dl className="rows"><div><dt>Fizz</dt><dd>{product.fizz}</dd></div><div><dt>Tastes</dt><dd>{tasteLine(product.notes)}</dd></div></dl>
        <Nutrition product={product} />
      </div>
    </div>
  )
}
