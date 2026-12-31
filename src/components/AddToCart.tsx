import type { ReactNode } from 'react'
import { roomFor } from '../../shared/rules'
import { useCart } from '../cart-context'
import { flyToCart } from '../motion/fly'
import { useShop } from '../shop-context'

/** Adds one, says what happened, and sends the picture flying to the cart. */
export function AddToCart({ id, name, picture, from, className = 'main', label, soldOut = 'Sold out', onAdded, children }: {
  id: string, name: string, picture(): Promise<string | null>, from(): DOMRect | undefined
  className?: string, label?: string, soldOut?: ReactNode, onAdded?(): void, children: ReactNode
}) {
  const { products } = useShop(), { add, say, lines } = useCart()
  const none = roomFor(products, [], id) === 0
  const click = () => {
    if (!add(id)) {
      const have = lines.find((line) => line.productId === id)?.quantity
      return say(have ? `You already have all ${have} in your cart.` : `There are no more ${name} to add.`)
    }
    say('')
    // The box is measured now, before a panel has time to close.
    const box = from()
    if (box) void picture().then((image) => flyToCart(image, box))
    queueMicrotask(() => say(`${name} added to cart`))
    onAdded?.()
  }
  return <button className={className} type="button" aria-label={none && label ? `${name} is sold out` : label} disabled={none} onClick={click}>{none ? soldOut : children}</button>
}
