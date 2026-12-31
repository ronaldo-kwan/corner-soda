import { buildOrder, changeStatus, checkOrderRequest, checkProduct, checkStatus, newId } from '../../shared/rules'
import { SAMPLE_PRODUCTS } from '../../shared/sample-products'
import { ShopError, type Order, type Product, type ShopStore } from '../../shared/types'

export const DATA_KEY = 'corner-soda:data'
type Data = { version: 1, products: Product[], orders: Order[] }
const fresh = (): Data => ({ version: 1, products: structuredClone(SAMPLE_PRODUCTS), orders: [] })

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const areQuantities = (value: unknown) => Array.isArray(value) && value.every((item) => isObject(item) && typeof item.productId === 'string' && Number.isInteger(item.quantity))
function isOrder(value: unknown): value is Order {
  return isObject(value) && typeof value.id === 'string' && typeof value.placedAt === 'string' && Number.isInteger(value.totalCents)
    && isObject(value.customer) && ['name', 'email', 'address'].every((key) => typeof (value.customer as Record<string, unknown>)[key] === 'string')
    && areQuantities(value.lines) && (value.lines as unknown[]).every((line) => isObject(line) && typeof line.name === 'string' && Number.isInteger(line.priceCents))
    && areQuantities(value.cans) && Boolean(checkStatus(value.status))
}

export function createLocalStore(storage: Storage | null): ShopStore {
  function read(): Data {
    const text = storage?.getItem(DATA_KEY)
    if (text == null) return fresh()
    try {
      const data = JSON.parse(text)
      if (data.version !== 1) throw new Error('version')
      const products = data.products.map((p: Product) => {
        if (typeof p.id !== 'string') throw new Error('id')
        return { id: p.id, ...checkProduct(p) }
      })
      if (!data.orders.every(isOrder)) throw new Error('order')
      return { version: 1, products, orders: data.orders }
    } catch {
      throw new ShopError('storage_damaged', 'The shop data saved in this browser is damaged.')
    }
  }
  function write(data: Data) {
    try {
      if (!storage) throw new Error('blocked')
      storage.setItem(DATA_KEY, JSON.stringify(data))
    } catch {
      throw new ShopError('storage_unavailable', 'This browser can\'t save changes. Its storage is full or turned off.')
    }
  }
  const missing = (what: string) => new ShopError('not_found', `That ${what} no longer exists.`)

  // Each change reads and writes without waiting in between, so two tabs can't overwrite each other.
  return {
    async listProducts() { return read().products },
    async saveProduct(input, id) {
      const data = read(), product = { id: id ?? newId(), ...checkProduct(input) }
      if (id === undefined) data.products.push(product)
      else {
        const at = data.products.findIndex((p) => p.id === id)
        if (at < 0) throw missing('drink')
        data.products[at] = product
      }
      write(data)
      return product
    },
    async deleteProduct(id) {
      const data = read(), products = data.products.filter((p) => p.id !== id)
      if (products.length === data.products.length) throw missing('drink')
      write({ ...data, products })
    },
    async placeOrder(request) {
      const data = read()
      const built = buildOrder(data.products, checkOrderRequest(request), newId(), new Date().toISOString())
      const order: Order = { ...built.order, payment: null }
      write({ ...data, products: built.products, orders: [order, ...data.orders] })
      return order
    },
    async listOrders() { return read().orders },
    async getOrders(ids) { return read().orders.filter((order) => ids.includes(order.id)) },
    async setOrderStatus(id, status) {
      const data = read(), old = data.orders.find((order) => order.id === id)
      if (!old) throw missing('order')
      const { order, products } = changeStatus(old, checkStatus(status), data.products)
      write({ ...data, products, orders: data.orders.map((o) => o.id === id ? order : o) })
      return order
    },
    async forgetOrders(ids) {
      const data = read()
      write({ ...data, orders: data.orders.filter((order) => !ids.includes(order.id)) })
    },
    async reset() { write(fresh()) }
  }
}
