import { useCallback, useEffect, useState } from 'react'
import { formatPrice } from '../../shared/shop'
import type { NewProduct, Order, Product } from '../../shared/types'
import { useCart } from '../cart-context'
import { CanPicture } from '../components/CanPicture'
import { Confirm, type Question } from '../components/Confirm'
import { CloseButton, Modal } from '../components/Modal'
import { OrderTable } from '../components/OrderTable'
import { ProductForm } from '../components/ProductForm'
import { useColour, useTitle } from '../page'
import { toShopError, useShop } from '../shop-context'

export function Admin() {
  const { store, products, reload } = useShop(), { say } = useCart()
  const [orders, setOrders] = useState<Order[]>([]), [error, setError] = useState(''), [question, setQuestion] = useState<Question | null>(null)
  const [editing, setEditing] = useState<{ product?: Product, key: number } | null>(null), [open, setOpen] = useState(false)
  useTitle('Admin')
  useColour()
  const loadOrders = useCallback(async () => { setOrders(await store.listOrders()) }, [store])
  useEffect(() => { loadOrders().catch((e) => setError(toShopError(e).message)) }, [loadOrders])
  /** Runs a change, then loads everything again, even after a failure, so the page shows what is really saved. */
  async function change(work: () => Promise<unknown>, done: string) {
    setError('')
    try {
      await work()
      say(done)
    } catch (e) {
      setError(toShopError(e).message)
    }
    await Promise.all([reload(), loadOrders().catch(() => {})])
  }
  async function save(input: NewProduct) {
    await store.saveProduct(input, editing?.product?.id)
    setOpen(false)
    say(`${input.name} saved`)
    await reload()
  }
  const edit = (product?: Product) => {
    setEditing({ product, key: Date.now() })
    setOpen(true)
  }
  return (
    <div className="page wrap admin">
      <h1 tabIndex={-1}>Admin<span className="dot">.</span></h1>
      <p className="lead">{window.SHOP_MODE === 'server' ? 'Changes here affect everyone using this server.' : 'Changes here only affect this browser.'}</p>
      {error && <p className="problem big" role="alert">{error}</p>}
      <section aria-label="Drinks">
        <div className="section-top"><h2>Drinks</h2><button className="main" type="button" onClick={() => edit()}>Add a drink</button></div>
        <ul className="stock-list">{products.map((p) => (
          <li key={p.id}>
            <div className="line-pic"><CanPicture info={p} label="" /></div>
            <div><b>{p.name}</b><span className="small">{p.fruit}, {p.fizz.toLowerCase()} fizz</span></div>
            <span>{formatPrice(p.priceCents)}</span>
            <span>{p.stock} in stock</span>
            <span className="actions">
              <button type="button" aria-label={`Edit ${p.name}`} onClick={() => edit(p)}>Edit</button>
              <button type="button" aria-label={`Delete ${p.name}`} onClick={() => setQuestion({
                text: `Delete ${p.name}? This can't be undone.`, yes: 'Delete', run: () => change(() => store.deleteProduct(p.id), `${p.name} deleted`)
              })}>Delete</button>
            </span>
          </li>
        ))}</ul>
        {!products.length && <p className="lead">No drinks yet.</p>}
      </section>
      <section aria-label="Orders">
        <h2>Orders</h2>
        <OrderTable orders={orders} onStatus={(id, status) => change(() => store.setOrderStatus(id, status), 'Order updated')} />
      </section>
      <button className="plain" type="button" onClick={() => setQuestion({
        text: 'Reset the shop? This removes every order and brings back the four original drinks.', yes: 'Reset', run: () => change(() => store.reset(), 'Shop reset')
      })}>Reset the shop</button>
      <Modal open={open} onClose={() => setOpen(false)} label={editing?.product ? `Edit ${editing.product.name}` : 'Add a drink'} className="panel wide">
        <div className="panel-body">
          <CloseButton onClick={() => setOpen(false)} />
          <h2>{editing?.product ? 'Edit drink' : 'New drink'}</h2>
          {editing && <ProductForm key={editing.key} product={editing.product} onSave={save} onCancel={() => setOpen(false)} />}
        </div>
      </Modal>
      <Confirm question={question} onDone={() => setQuestion(null)} />
    </div>
  )
}
