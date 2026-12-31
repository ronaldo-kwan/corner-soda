export const FRUITS = ['Lemon', 'Cherry', 'Lime', 'Blueberry'] as const
export const FIZZ = ['Soft', 'Medium', 'Big'] as const
export const STATUSES = ['new', 'sent', 'cancelled'] as const
export const CARD_BRANDS = ['Visa', 'Mastercard'] as const
export type CardBrand = (typeof CARD_BRANDS)[number]
export type Fruit = (typeof FRUITS)[number]
export type Fizz = (typeof FIZZ)[number]
export type OrderStatus = (typeof STATUSES)[number]

export type NewProduct = {
  name: string, description: string, fruit: Fruit
  fizz: Fizz, juice: number, notes: [string, string, string]
  ingredients: string, calories: number, sugar: number
  priceCents: number, stock: number
}
export type Product = NewProduct & { id: string }
export type Customer = { name: string, email: string, address: string }
/** All that is ever kept of a card. The full number, expiry and code never leave the checkout form. */
export type Payment = { brand: CardBrand, last4: string }
export type Quantity = { productId: string, quantity: number }
export type OrderRequest = { customer: Customer, payment: Payment, lines: Quantity[] }
export type OrderLine = { productId: string, name: string, priceCents: number, quantity: number }
export type Order = {
  id: string, placedAt: string, customer: Customer
  /** Kept only by the server version. Local storage saves nothing about the card. */
  payment: Payment | null
  lines: OrderLine[], totalCents: number, status: OrderStatus
  /** How many of each drink the order took from stock, including those inside mixed packs. */
  cans: Quantity[]
}

export type ErrorCode = 'invalid' | 'not_found' | 'out_of_stock' | 'conflict'
  | 'storage_unavailable' | 'storage_damaged' | 'unreachable' | 'unexpected'
export class ShopError extends Error {
  code: ErrorCode
  constructor(code: ErrorCode, message: string) {
    super(message)
    this.name = 'ShopError'
    this.code = code
  }
}

export interface ShopStore {
  listProducts(): Promise<Product[]>
  saveProduct(input: NewProduct, id?: string): Promise<Product>
  deleteProduct(id: string): Promise<void>
  placeOrder(request: OrderRequest): Promise<Order>
  listOrders(): Promise<Order[]>
  getOrders(ids: string[]): Promise<Order[]>
  setOrderStatus(id: string, status: OrderStatus): Promise<Order>
  /** Removes orders from this person's own history. A server keeps the shop's record. Stock never changes. */
  forgetOrders(ids: string[]): Promise<void>
  reset(): Promise<void>
}
/** What the server's database does. Forgetting an order only happens in a visitor's browser. */
export type ShopDatabase = Omit<ShopStore, 'forgetOrders'>
