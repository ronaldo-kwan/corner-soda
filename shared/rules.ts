import { PACK } from './shop'
import { CARD_BRANDS, FIZZ, FRUITS, STATUSES, ShopError, type Customer, type NewProduct, type Order, type OrderRequest, type OrderStatus, type Payment, type Product, type Quantity } from './types'

export const MAX_STOCK = 9999
const refuse = (message: string): never => { throw new ShopError('invalid', message) }
const fields = (input: unknown, what: string) =>
  typeof input === 'object' && input !== null && !Array.isArray(input) ? input as Record<string, unknown> : refuse(`Enter ${what}.`)

function text(value: unknown, what: string, max: number, min = 1): string {
  const clean = typeof value === 'string' ? value.trim() : null
  if (clean === null || clean.length < min || clean.length > max) return refuse(min ? `Enter ${what} of 1 to ${max} characters.` : `Enter ${what} of up to ${max} characters.`)
  return clean
}
function whole(value: unknown, what: string, max: number, min = 0): number {
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) return refuse(`Enter ${what} as a whole number from ${min} to ${max}.`)
  return value as number
}
function oneOf<T extends string>(value: unknown, options: readonly T[], what: string): T {
  return options.includes(value as T) ? value as T : refuse(`Choose ${what}: ${options.join(', ')}.`)
}

/** Works on plain http too, where crypto.randomUUID is missing. */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')

export function checkProduct(input: unknown): NewProduct {
  const p = fields(input, 'the drink details')
  const notes = Array.isArray(p.notes) && p.notes.length === 3 ? p.notes : refuse('Enter three taste words.')
  return {
    name: text(p.name, 'a name', 80),
    description: text(p.description, 'a description', 500, 0),
    fruit: oneOf(p.fruit, FRUITS, 'a flavour'),
    fizz: oneOf(p.fizz, FIZZ, 'a fizz level'),
    juice: whole(p.juice, 'the juice percentage', 100),
    notes: notes.map((note: unknown) => text(note, 'each taste word', 20)) as [string, string, string],
    ingredients: text(p.ingredients, 'ingredients', 300),
    calories: whole(p.calories, 'the calories', 999),
    sugar: whole(p.sugar, 'the grams of sugar', 99),
    priceCents: whole(p.priceCents, 'the price in cents', 1_000_000),
    stock: whole(p.stock, 'the stock', MAX_STOCK)
  }
}
export function checkCustomer(input: unknown): Customer {
  const c = fields(input, 'your details')
  const email = text(c.email, 'an email', 200)
  if (!/^\S+@\S+\.\S+$/.test(email)) refuse('Enter an email like name@example.com.')
  return { name: text(c.name, 'a name', 100), email, address: text(c.address, 'an address', 500) }
}
export function checkPayment(input: unknown): Payment {
  const { brand, last4 } = fields(input, 'the card details')
  if (typeof last4 !== 'string' || !/^\d{4}$/.test(last4)) return refuse('Enter only the last four digits of the card.')
  return { brand: oneOf(brand, CARD_BRANDS, 'a card'), last4 }
}
export function checkOrderRequest(input: unknown): OrderRequest {
  const r = fields(input, 'the order details')
  const lines = Array.isArray(r.lines) && r.lines.length ? r.lines : refuse('Add something to the order first.')
  const totals = new Map<string, number>()
  for (const line of lines) {
    const { productId, quantity } = fields(line, 'the order lines')
    const id = text(productId, 'a product ID', 100)
    totals.set(id, whole((totals.get(id) ?? 0) + whole(quantity, 'the quantity', MAX_STOCK, 1), 'the quantity', MAX_STOCK, 1))
  }
  return { customer: checkCustomer(r.customer), payment: checkPayment(r.payment), lines: Array.from(totals, ([productId, quantity]) => ({ productId, quantity })) }
}
export const checkStatus = (input: unknown): OrderStatus => oneOf(input, STATUSES, 'a status')

/** The four drinks a mixed pack would use now, or null when a flavour has run out. */
export function packDrinks(products: Product[]): Product[] | null {
  const drinks = FRUITS.map((fruit) => products.find((p) => p.fruit === fruit && p.stock > 0))
  return drinks.every((drink) => drink !== undefined) ? drinks : null
}
/** How many cans of each drink these lines use, with mixed packs opened up. */
function cansIn(products: Product[], lines: Quantity[]): Map<string, number> {
  const cans = new Map<string, number>()
  for (const { productId, quantity } of lines) {
    const ids = productId === PACK.id ? packDrinks(products)?.map((p) => p.id) ?? [] : [productId]
    for (const id of ids) cans.set(id, (cans.get(id) ?? 0) + quantity)
  }
  return cans
}
/** The largest quantity one line could have while the other lines stay as they are. */
export function roomFor(products: Product[], lines: Quantity[], productId: string): number {
  const used = cansIn(products, lines.filter((line) => line.productId !== productId))
  const drinks = productId === PACK.id ? packDrinks(products) : products.filter((p) => p.id === productId)
  return drinks?.length ? Math.max(0, Math.min(...drinks.map((p) => p.stock - (used.get(p.id) ?? 0)))) : 0
}

export function buildOrder(products: Product[], request: OrderRequest, id: string, placedAt: string): { order: Order, products: Product[] } {
  const lines = request.lines.map(({ productId, quantity }) => {
    if (productId === PACK.id) {
      if (!packDrinks(products)) throw new ShopError('out_of_stock', `${PACK.name} is sold out.`)
      return { productId, name: PACK.name, priceCents: PACK.priceCents, quantity }
    }
    const product = products.find((p) => p.id === productId)
    if (!product) throw new ShopError('not_found', 'A drink in your cart is no longer available.')
    return { productId, name: product.name, priceCents: product.priceCents, quantity }
  })
  const cans = cansIn(products, request.lines)
  const left = products.map((p) => {
    const taken = cans.get(p.id) ?? 0
    if (taken > p.stock) throw new ShopError('out_of_stock', p.stock ? `Only ${p.stock} of ${p.name} left.` : `${p.name} is sold out.`)
    return taken ? { ...p, stock: p.stock - taken } : p
  })
  return {
    order: {
      id, placedAt, customer: request.customer, payment: request.payment, lines, status: 'new',
      totalCents: lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0),
      cans: Array.from(cans, ([productId, quantity]) => ({ productId, quantity }))
    },
    products: left
  }
}
export function changeStatus(order: Order, status: OrderStatus, products: Product[]): { order: Order, products: Product[] } {
  if (order.status === status) return { order, products }
  if (order.status === 'cancelled') throw new ShopError('conflict', 'A cancelled order can\'t be reopened.')
  const back = new Map(status === 'cancelled' ? order.cans.map((can) => [can.productId, can.quantity]) : [])
  return {
    order: { ...order, status },
    products: products.map((p) => back.has(p.id) ? { ...p, stock: Math.min(MAX_STOCK, p.stock + back.get(p.id)!) } : p)
  }
}
