import { useNavigate } from 'react-router'
import { useCart } from '../cart-context'
import { useShop } from '../shop-context'
import { CartLines, Totals, useCartLines } from './CartLines'
import { CloseButton, Modal } from './Modal'

export function CartDrawer() {
  const { open, setOpen } = useCart(), { state } = useShop(), { lines, total, ready } = useCartLines(), go = useNavigate()
  const close = () => setOpen(false)
  return (
    <Modal open={open && state === 'ready'} onClose={close} label="Your cart" className="panel">
      <div className="panel-body cart">
        <h2 className="eyebrow">Your cart</h2>
        <CloseButton onClick={close} />
        {lines.length ? <CartLines /> : <div className="empty"><p>Your cart is empty.</p><button className="plain" type="button" onClick={close}>Keep looking</button></div>}
        {lines.length > 0 && (
          <div className="cart-end">
            <Totals total={total} />
            <button className="main" type="button" disabled={!ready} onClick={() => {
              close()
              void go('/checkout')
            }}>Checkout</button>
          </div>
        )}
      </div>
    </Modal>
  )
}
