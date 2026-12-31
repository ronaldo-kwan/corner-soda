import { roomFor } from '../../shared/rules'
import { PACK, formatPrice } from '../../shared/shop'
import type { Product, Quantity } from '../../shared/types'
import { useCart } from '../cart-context'
import { useShop } from '../shop-context'
import { CanPicture } from './CanPicture'
import { PackPicture, listNames, packContents } from './MixedPack'

type Line = Quantity & { product?: Product, name: string, priceCents: number, room: number, ok: boolean }
/** The cart matched with today's names, prices and stock. */
export function useCartLines() {
  const { products } = useShop(), { lines } = useCart()
  const full = lines.map((line): Line => {
    const product = products.find((p) => p.id === line.productId), known = line.productId === PACK.id ? PACK : product
    const room = roomFor(products, lines, line.productId)
    return { ...line, product, name: known?.name ?? 'this drink', priceCents: known?.priceCents ?? 0, room, ok: known !== undefined && line.quantity <= room }
  })
  return { lines: full, total: full.reduce((sum, l) => sum + l.priceCents * l.quantity, 0), ready: full.length > 0 && full.every((l) => l.ok) }
}

export function CartLines() {
  const { products } = useShop(), { setQuantity, remove } = useCart(), { lines } = useCartLines()
  return (
    <ul className="lines">
      {lines.map(({ productId: id, product, quantity, name, priceCents, room, ok }) => {
        const pack = id === PACK.id, gone = !pack && !product
        return (
          <li key={id}>
            <div className="line-pic">{product ? <CanPicture info={product} label="" /> : pack && <PackPicture drinks={packContents(products)} label="" />}</div>
            <div className="line-text">
              <b>{gone ? 'No longer available' : name}</b>
              {!gone && <span className="small">{pack ? listNames(packContents(products)) : '330 ml can'}</span>}
              {!gone && (
                <div className="count">
                  <button type="button" aria-label={`One less ${name}`} disabled={quantity <= 1} onClick={() => setQuantity(id, quantity - 1)}>−</button>
                  <span aria-label={`${quantity} of ${name}`}>{quantity}</span>
                  <button type="button" aria-label={`One more ${name}`} disabled={quantity >= room} onClick={() => setQuantity(id, quantity + 1)}>+</button>
                </div>
              )}
              {!gone && !ok && (
                <p className="problem"><span>{room ? `Only ${room} left` : 'Not enough left'}</span>
                  {room > 0 && <button type="button" onClick={() => setQuantity(id, room)}>Change to {room}</button>}</p>
              )}
            </div>
            <div className="line-end">
              {!gone && <b>{formatPrice(priceCents * quantity)}</b>}
              <button type="button" aria-label={`Remove ${name}`} onClick={() => remove(id)}>Remove</button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
export const Totals = ({ total }: { total: number }) => (
  <dl className="totals"><div><dt>Delivery in Australia</dt><dd>Free</dd></div><div className="total"><dt>Total (AUD)</dt><dd>{formatPrice(total)}</dd></div></dl>
)
