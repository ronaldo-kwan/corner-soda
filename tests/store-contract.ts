import { beforeEach, describe, expect, test } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import type { NewProduct, OrderRequest, ShopStore } from '../shared/types'

const customer = { name: 'Sam Reed', email: 'sam@example.com', address: '1 High Street' }
export const requestFor = (lines: Record<string, number>): OrderRequest => ({
  customer, payment: { brand: 'Visa', last4: '4242' },
  lines: Object.entries(lines).map(([productId, quantity]) => ({ productId, quantity }))
})
export const anOrderRequest = requestFor({ 'loud-lemon': 2 })
const { id: _, ...lemon } = SAMPLE_PRODUCTS[0]
const extra: NewProduct = { ...lemon, name: 'Lemon Two', priceCents: 199 }

/** The same checks for both stores, so the two versions of the shop can't drift apart. */
export function storeContract(name: string, makeStore: () => Promise<ShopStore>) {
  describe(name, () => {
    let store: ShopStore
    beforeEach(async () => { store = await makeStore() })
    const stockOf = async (id: string) => (await store.listProducts()).find((p) => p.id === id)?.stock

    test('starts with the sample products', async () => expect(await store.listProducts()).toEqual(SAMPLE_PRODUCTS))
    test('adds a product at the end', async () => {
      const saved = await store.saveProduct(extra)
      expect(saved).toEqual({ ...extra, id: expect.stringMatching(/.+/) })
      expect((await store.listProducts()).at(-1)).toEqual(saved)
    })
    test('edits a product in place', async () => {
      await store.saveProduct({ ...lemon, name: 'Quiet Lemon' }, 'loud-lemon')
      const products = await store.listProducts()
      expect(products).toHaveLength(4)
      expect(products[0]).toEqual({ ...lemon, name: 'Quiet Lemon', id: 'loud-lemon' })
    })
    test('editing or deleting a missing product fails', async () => {
      await expect(store.saveProduct(extra, 'missing')).rejects.toMatchObject({ code: 'not_found' })
      await expect(store.deleteProduct('missing')).rejects.toMatchObject({ code: 'not_found' })
    })
    test('deletes a product', async () => {
      await store.deleteProduct('loud-lemon')
      expect(await stockOf('loud-lemon')).toBeUndefined()
    })
    test('placing an order lowers stock', async () => {
      const order = await store.placeOrder(anOrderRequest)
      expect(order).toMatchObject({ totalCents: 500, status: 'new', customer })
      expect(await stockOf('loud-lemon')).toBe(46)
      expect(await store.listOrders()).toEqual([order])
    })
    test('a refused order changes nothing', async () => {
      await expect(store.placeOrder(requestFor({ 'loud-lemon': 1, 'super-lime': 4 }))).rejects.toMatchObject({ code: 'out_of_stock' })
      expect(await stockOf('loud-lemon')).toBe(48)
      expect(await store.listOrders()).toEqual([])
    })
    test('old orders keep their prices', async () => {
      const { id } = await store.placeOrder(anOrderRequest)
      await store.saveProduct({ ...lemon, name: 'Changed', priceCents: 999 }, 'loud-lemon')
      expect((await store.getOrders([id]))[0].lines[0]).toMatchObject({ name: 'Loud Lemon', priceCents: 250 })
    })
    test('lists newest orders first', async () => {
      const first = await store.placeOrder(anOrderRequest), second = await store.placeOrder(anOrderRequest)
      expect((await store.listOrders()).map((o) => o.id)).toEqual([second.id, first.id])
    })
    test('finds orders by ID', async () => {
      const { id } = await store.placeOrder(anOrderRequest)
      expect((await store.getOrders([id, 'missing'])).map((o) => o.id)).toEqual([id])
      expect(await store.getOrders([])).toEqual([])
    })
    test('cancelling returns stock once', async () => {
      const { id } = await store.placeOrder(anOrderRequest)
      await store.setOrderStatus(id, 'cancelled')
      expect((await store.setOrderStatus(id, 'cancelled')).status).toBe('cancelled')
      expect(await stockOf('loud-lemon')).toBe(48)
    })
    test('a mixed pack is stored and cancelled correctly', async () => {
      const { id } = await store.placeOrder(requestFor({ 'mixed-four': 1 }))
      expect((await store.getOrders([id]))[0].cans).toEqual(SAMPLE_PRODUCTS.map((p) => ({ productId: p.id, quantity: 1 })))
      expect(await stockOf('super-lime')).toBe(2)
      await store.setOrderStatus(id, 'cancelled')
      expect(await store.listProducts()).toEqual(SAMPLE_PRODUCTS)
    })
    test('an order can be cancelled after its drink was deleted', async () => {
      const { id } = await store.placeOrder(anOrderRequest)
      await store.deleteProduct('loud-lemon')
      expect((await store.setOrderStatus(id, 'cancelled')).status).toBe('cancelled')
    })
    test('a cancelled order stays cancelled', async () => {
      const { id } = await store.placeOrder(anOrderRequest)
      await store.setOrderStatus(id, 'cancelled')
      await expect(store.setOrderStatus(id, 'new')).rejects.toMatchObject({ code: 'conflict' })
      await expect(store.setOrderStatus('missing', 'sent')).rejects.toMatchObject({ code: 'not_found' })
    })
    test('bad input is refused', async () => {
      await expect(store.saveProduct({ ...extra, priceCents: -1 })).rejects.toMatchObject({ code: 'invalid' })
    })
    test('reset brings back the samples', async () => {
      await store.placeOrder(anOrderRequest)
      await store.deleteProduct('deep-blue')
      await store.reset()
      expect(await store.listProducts()).toEqual(SAMPLE_PRODUCTS)
      expect(await store.listOrders()).toEqual([])
    })
    test('deleting every product is remembered', async () => {
      for (const { id } of SAMPLE_PRODUCTS) await store.deleteProduct(id)
      expect(await store.listProducts()).toEqual([])
    })
  })
}
