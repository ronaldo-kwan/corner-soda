import { formatPrice } from '../../shared/shop'
import { STATUSES, type Order, type OrderStatus } from '../../shared/types'
import { LineList, STATUS_NAMES, orderDate } from '../pages/Orders'

export function OrderTable({ orders, onStatus }: { orders: Order[], onStatus(id: string, status: OrderStatus): Promise<void> }) {
  if (!orders.length) return <p className="lead">No orders yet.</p>
  return (
    <div className="orders">{orders.map((order) => {
      const short = order.id.slice(0, 8)
      return (
        <article className="order" key={order.id} aria-label={`Order ${short}`}>
          <header><span className="eyebrow">{short}</span>
            {order.status === 'cancelled' ? <span className="status cancelled">{STATUS_NAMES.cancelled}</span> : (
              <select aria-label={`Status of order ${short}`} value={order.status} onChange={(e) => void onStatus(order.id, e.target.value as OrderStatus)}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_NAMES[s]}</option>)}
              </select>
            )}</header>
          <p className="small">{orderDate(order)}{order.payment && `, ${order.payment.brand} ending ${order.payment.last4}`}</p>
          <p className="who"><b>{order.customer.name}</b><br />{order.customer.email}<br />{order.customer.address}</p>
          <LineList order={order} />
          <p className="order-total">Total <b>{formatPrice(order.totalCents)}</b></p>
        </article>
      )
    })}</div>
  )
}
