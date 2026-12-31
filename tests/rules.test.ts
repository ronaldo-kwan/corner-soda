import { expect, test, vi } from 'vitest'
import { buildOrder, changeStatus, checkOrderRequest, checkProduct, checkStatus, newId, packDrinks, roomFor } from '../shared/rules'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { FRUITS, type Order, type OrderRequest, type Product } from '../shared/types'

const now = '2026-12-31T10:00:00.000Z'
const customer = { name: 'Sam Reed', email: 'sam@example.com', address: '1 High Street' }
const request = (lines: [string, number][]): OrderRequest => ({ customer, payment: { brand: 'Visa', last4: '4242' }, lines: lines.map(([productId, quantity]) => ({ productId, quantity })) })
const lemon: Product = { ...SAMPLE_PRODUCTS[0], id: 'lemon', stock: 3 }
const cherry: Product = { ...SAMPLE_PRODUCTS[1], id: 'cherry', stock: 1 }
const anOrder: Order = buildOrder([lemon], request([['lemon', 1]]), 'o1', now).order

test('building an order copies prices, totals them and lowers stock', () => {
  const { order, products } = buildOrder([lemon, cherry], request([['lemon', 2], ['cherry', 1]]), 'o1', now)
  expect(order.totalCents).toBe(775)
  expect(order.status).toBe('new')
  expect(order.lines[0]).toEqual({ productId: 'lemon', name: 'Loud Lemon', priceCents: 250, quantity: 2 })
  expect(products.map((p) => p.stock)).toEqual([1, 0])
  expect(lemon.stock).toBe(3)
})
test('an order keeps only the card brand and last four digits', () => {
  const messy = { ...request([['lemon', 1]]), payment: { brand: 'Visa', last4: '4242', number: '4242424242424242', code: '123' } }
  const { order } = buildOrder([lemon], checkOrderRequest(messy), 'o1', now)
  expect(order.payment).toEqual({ brand: 'Visa', last4: '4242' })
  expect(JSON.stringify(order)).not.toContain('42424242')
})
test('an order for too many is refused', () => {
  expect(() => buildOrder([lemon], request([['lemon', 4]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'Only 3 of Loud Lemon left.' }))
})
test('an order for a missing product is refused', () => {
  expect(() => buildOrder([], request([['lemon', 1]]), 'o1', now)).toThrow(expect.objectContaining({ code: 'not_found' }))
})
test('the same product on two lines counts once', () => {
  expect(checkOrderRequest(request([['lemon', 1], ['lemon', 2]])).lines).toEqual([{ productId: 'lemon', quantity: 3 }])
})
test('a mixed pack takes one of each drink, and cancelling returns them', () => {
  const placed = buildOrder(SAMPLE_PRODUCTS, request([['mixed-four', 1], ['loud-lemon', 1]]), 'o1', now)
  expect(placed.order.totalCents).toBe(1200)
  expect(placed.order.lines[0]).toEqual({ productId: 'mixed-four', name: 'The Mixed Four', priceCents: 950, quantity: 1 })
  expect(placed.products.map((p) => p.stock)).toEqual([46, 35, 2, 23])
  expect(changeStatus(placed.order, 'cancelled', placed.products).products).toEqual(SAMPLE_PRODUCTS)
})
test('packs and single cans share the same stock', () => {
  expect(() => buildOrder(SAMPLE_PRODUCTS, request([['mixed-four', 1], ['super-lime', 3]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'Only 3 of Super Lime left.' }))
  expect(roomFor(SAMPLE_PRODUCTS, [{ productId: 'super-lime', quantity: 3 }], 'mixed-four')).toBe(0)
  expect(roomFor(SAMPLE_PRODUCTS, [{ productId: 'mixed-four', quantity: 1 }], 'super-lime')).toBe(2)
  expect(roomFor(SAMPLE_PRODUCTS, [], 'mixed-four')).toBe(3)
  expect(roomFor(SAMPLE_PRODUCTS, [], 'missing')).toBe(0)
})
test('a pack is sold out when a flavour is', () => {
  const short = SAMPLE_PRODUCTS.map((p) => p.fruit === 'Lime' ? { ...p, stock: 0 } : p)
  expect(packDrinks(short)).toBeNull()
  expect(roomFor(short, [], 'mixed-four')).toBe(0)
  expect(() => buildOrder(short, request([['mixed-four', 1]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'The Mixed Four is sold out.' }))
})
test('cancelling returns stock, and skips products that were deleted', () => {
  const placed = buildOrder([lemon, cherry], request([['lemon', 2], ['cherry', 1]]), 'o1', now)
  const left = placed.products.filter((p) => p.id === 'lemon')
  const result = changeStatus(placed.order, 'cancelled', left)
  expect(result.order.status).toBe('cancelled')
  expect(result.products.map((p) => p.stock)).toEqual([3])
})
test('returned stock never goes above the most a drink can have', () => {
  expect(changeStatus(anOrder, 'cancelled', [{ ...lemon, stock: 9999 }]).products[0].stock).toBe(9999)
})
test('a cancelled order cannot be reopened', () => {
  expect(() => changeStatus({ ...anOrder, status: 'cancelled' }, 'new', [])).toThrow(expect.objectContaining({ code: 'conflict' }))
})
test('setting the same status twice changes nothing', () => {
  expect(changeStatus({ ...anOrder, status: 'cancelled' }, 'cancelled', [lemon]).products).toEqual([lemon])
})
test('IDs work without crypto.randomUUID', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  expect(newId()).toMatch(/^[0-9a-f]{32}$/)
  vi.unstubAllGlobals()
})
test('there is one valid sample drink for each fruit', () => {
  expect(SAMPLE_PRODUCTS.map((p) => p.fruit)).toEqual([...FRUITS])
  SAMPLE_PRODUCTS.forEach(({ id, ...rest }) => expect(checkProduct(rest)).toEqual(rest))
})

const { id: _, ...good } = SAMPLE_PRODUCTS[0]
const invalid = expect.objectContaining({ code: 'invalid' })
test.each<[string, unknown]>([
  ['null', null], ['a blank name', { ...good, name: '  ' }], ['a long name', { ...good, name: 'a'.repeat(81) }],
  ['price -1', { ...good, priceCents: -1 }], ['price 1.5', { ...good, priceCents: 1.5 }], ['price as text', { ...good, priceCents: '12' }],
  ['stock -1', { ...good, stock: -1 }], ['fruit Potato', { ...good, fruit: 'Potato' }], ['fizz Flat', { ...good, fizz: 'Flat' }],
  ['juice -1', { ...good, juice: -1 }], ['juice 101', { ...good, juice: 101 }], ['juice 1.5', { ...good, juice: 1.5 }],
  ['two notes', { ...good, notes: ['a', 'b'] }], ['a blank note', { ...good, notes: ['a', 'b', ' '] }],
  ['blank ingredients', { ...good, ingredients: '' }], ['calories -1', { ...good, calories: -1 }],
  ['calories 1.5', { ...good, calories: 1.5 }], ['sugar 100', { ...good, sugar: 100 }]
])('refuses a product with %s', (_name, input) => expect(() => checkProduct(input)).toThrow(invalid))
test.each<[string, unknown]>([
  ['nothing', null], ['no lines', request([])], ['quantity 0', request([['lemon', 0]])], ['quantity 1.5', request([['lemon', 1.5]])],
  ['a blank name', { ...request([['lemon', 1]]), customer: { ...customer, name: ' ' } }],
  ['a bad email', { ...request([['lemon', 1]]), customer: { ...customer, email: 'nope' } }],
  ['no payment', { ...request([['lemon', 1]]), payment: undefined }],
  ['a full card number', { ...request([['lemon', 1]]), payment: { brand: 'Visa', last4: '4242424242424242' } }],
  ['another card brand', { ...request([['lemon', 1]]), payment: { brand: 'Other', last4: '4242' } }],
  ['a blank address', { ...request([['lemon', 1]]), customer: { ...customer, address: '' } }]
])('refuses an order with %s', (_name, input) => expect(() => checkOrderRequest(input)).toThrow(invalid))
test('refuses an unknown status', () => expect(() => checkStatus('lost')).toThrow(invalid))
