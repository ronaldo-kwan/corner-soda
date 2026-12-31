import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { formatPrice, formatTime } from '../../shared/shop'
import type { Order, OrderStatus } from '../../shared/types'
import { useCart } from '../cart-context'
import { Confirm, type Question } from '../components/Confirm'
import { forgetMyOrders, myOrderIds } from '../my-orders'
import { useColour, useTitle } from '../page'
import { toShopError, useShop } from '../shop-context'

export const STATUS_NAMES: Record<OrderStatus, string> = { new: 'New', sent: 'Sent', cancelled: 'Cancelled' }
export const orderDate = (order: Order) => formatTime(order.placedAt)
export const LineList = ({ order }: { order: Order }) => (
  <ul className="plain-list">{order.lines.map((l) => <li key={l.productId}>{l.quantity} × {l.name}<span>{formatPrice(l.priceCents * l.quantity)}</span></li>)}</ul>
)

export function Orders() {
  const { store } = useShop(), { say } = useCart(), placed = useLocation().state?.placed as string | undefined
  const [orders, setOrders] = useState<Order[] | null>(null), [error, setError] = useState(''), [tries, setTries] = useState(0)
  const [question, setQuestion] = useState<Question | null>(null), title = useRef<HTMLHeadingElement>(null)
  useTitle('Your orders')
  useColour()
  useEffect(() => {
    let current = true
    setError('')
    store.getOrders(myOrderIds()).then((found) => { if (current) setOrders(found) }, (e) => { if (current) setError(toShopError(e).message) })
    return () => { current = false }
  }, [store, tries, placed])
  async function forget(ids: string[], done: string) {
    setError('')
    try {
      await store.forgetOrders(ids)
      forgetMyOrders(ids)
      setOrders((old) => old?.filter((order) => !ids.includes(order.id)) ?? null)
      say(done)
      // The button that was pressed is gone, so focus moves somewhere that still exists.
      title.current?.focus()
    } catch (e) {
      setError(toShopError(e).message)
    }
  }
  const kept = window.SHOP_MODE === 'server' ? ' The shop keeps its own record.' : ''
  return (
    <div className="page wrap">
      <h1 tabIndex={-1} ref={title}>Your orders<span className="dot">.</span></h1>
      {placed && (!orders || orders.some((order) => order.id === placed)) && <p className="good" role="status">Order received. We're not taking payments yet, so you weren't charged and nothing will be sent out.</p>}
      {error && <p className="problem big" role="alert">{error} <button type="button" onClick={() => setTries(tries + 1)}>Try again</button></p>}
      {!error && !orders && <p className="lead">Loading</p>}
      {orders?.length === 0 && <><p className="lead">You haven't placed any orders yet.</p><Link className="main" to="/">Back to the drinks</Link></>}
      <div className="orders">{orders?.map((order) => (
        <article className="order" key={order.id} aria-label={`Order ${order.id.slice(0, 8)}`}>
          <header><span className="eyebrow">{order.id.slice(0, 8)}</span><span className={`status ${order.status}`}>{STATUS_NAMES[order.status]}</span></header>
          <p className="small">{orderDate(order)}{order.payment && `, ${order.payment.brand} ending ${order.payment.last4}`}</p>
          <LineList order={order} />
          <p className="order-total">Total <b>{formatPrice(order.totalCents)}</b></p>
          <p className="actions"><button type="button" aria-label={`Delete order ${order.id.slice(0, 8)}`} onClick={() => setQuestion({
            text: `Delete order ${order.id.slice(0, 8).toUpperCase()} from your history? This can't be undone and doesn't cancel the order.${kept}`,
            yes: 'Delete', run: () => forget([order.id], 'Order deleted from your history')
          })}>Delete</button></p>
        </article>
      ))}</div>
      {orders && orders.length > 0 && <button className="plain" type="button" onClick={() => setQuestion({
        text: `Delete your whole order history? This can't be undone and doesn't cancel any orders.${kept}`,
        yes: 'Delete all', run: () => forget(orders.map((order) => order.id), 'Order history deleted')
      })}>Delete all history</button>}
      <Confirm question={question} onDone={() => setQuestion(null)} />
    </div>
  )
}
