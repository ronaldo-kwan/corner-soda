import { useRef, type CSSProperties } from 'react'
import { FRUIT_LOOK, formatEnergy, formatPrice } from '../../shared/shop'
import type { Product } from '../../shared/types'
import { AddToCart } from './AddToCart'
import { CanPicture, stillOf } from './CanPicture'
import { CloseButton, Modal } from './Modal'

export const Nutrition = ({ product }: { product: Product }) => (
  <>
    <h3>Ingredients</h3>
    <p>{product.ingredients}.</p>
    <h3>In each 330 ml can</h3>
    <dl className="rows">
      <div><dt>Energy</dt><dd>{formatEnergy(product.calories)}</dd></div>
      <div><dt>Sugar</dt><dd>{product.sugar} g</dd></div>
      <div><dt>Real juice</dt><dd>{product.juice}%</dd></div>
    </dl>
  </>
)
export function Ingredients({ product, onClose }: { product: Product | null, onClose(): void }) {
  // The last drink stays in the panel while it slides away.
  const last = useRef(product), picture = useRef<HTMLDivElement>(null)
  if (product) last.current = product
  const shown = last.current
  return (
    <Modal open={product !== null} onClose={onClose} label={shown?.name ?? 'Ingredients'} className="panel tinted">
      {shown && (
        <div className="panel-body" style={{ '--p': FRUIT_LOOK[shown.fruit].colour } as CSSProperties}>
          <CloseButton onClick={onClose} />
          <div className="panel-pic" ref={picture}><CanPicture info={shown} label="" /></div>
          <h2>{shown.name}</h2>
          <Nutrition product={shown} />
          <AddToCart id={shown.id} name={shown.name} picture={() => stillOf(shown)} from={() => picture.current?.getBoundingClientRect()} onAdded={onClose}>
            Add to cart <b>{formatPrice(shown.priceCents)}</b>
          </AddToCart>
        </div>
      )}
    </Modal>
  )
}
