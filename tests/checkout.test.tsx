// @vitest-environment happy-dom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { ShopError, type NewProduct, type OrderRequest } from '../shared/types'
import { CART_KEY } from '../src/cart-context'
import { myOrderIds, rememberOrder } from '../src/my-orders'
import { createLocalStore } from '../src/store/local'
import { renderApp } from './render-app'

const fill = (lines: Record<string, number>) => localStorage.setItem(CART_KEY, JSON.stringify(Object.entries(lines).map(([productId, quantity]) => ({ productId, quantity }))))
const click = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const setStock = (id: string, stock: number) => {
  const { id: _, ...rest } = SAMPLE_PRODUCTS.find((p) => p.id === id)!
  return createLocalStore(localStorage).saveProduct({ ...rest, stock } as NewProduct, id)
}
const type = async (label: string, text: string) => {
  const field = await screen.findByLabelText(label)
  await userEvent.clear(field)
  if (text) await userEvent.type(field, text)
}
/** Fills in every step, and stops at the last button. */
async function fillDetails() {
  await type('Name', 'Sam Reed')
  await type('Email', 'sam@example.com')
  await click('Continue to delivery')
  await type('Street address', '1 High Street')
  await type('Suburb', 'Carlton')
  await userEvent.selectOptions(screen.getByLabelText('State'), 'VIC')
  await type('Postcode', '3053')
  await click('Continue to payment')
  await click('Use a test Visa')
}
async function openCart() {
  await click(/^Cart, /)
  return screen.getByRole('dialog', { name: 'Your cart' })
}

test('an empty cart says so', async () => {
  renderApp('/')
  expect(within(await openCart()).getByText('Your cart is empty.')).toBeTruthy()
})
test('quantities change the total and stop at the stock', async () => {
  fill({ 'loud-lemon': 1, 'super-lime': 2 })
  renderApp('/')
  const cart = await openCart()
  await userEvent.click(within(cart).getByRole('button', { name: 'One more Loud Lemon' }))
  await userEvent.click(within(cart).getByRole('button', { name: 'One more Loud Lemon' }))
  await userEvent.click(within(cart).getByRole('button', { name: 'One more Super Lime' }))
  expect(within(cart).getAllByText('$15.00')).toHaveLength(1)
  expect((within(cart).getByRole('button', { name: 'One more Super Lime' }) as HTMLButtonElement).disabled).toBe(true)
  await userEvent.click(within(cart).getByRole('button', { name: 'Remove Super Lime' }))
  expect(within(cart).queryByText('Super Lime')).toBeNull()
})
test('a mixed pack shows what is in it', async () => {
  fill({ 'mixed-four': 1 })
  renderApp('/')
  const cart = await openCart()
  expect(within(cart).getByText('The Mixed Four')).toBeTruthy()
  expect(within(cart).getByText('Loud Lemon, Very Cherry, Super Lime and Deep Blue')).toBeTruthy()
  expect(within(cart).getAllByText('$9.50').length).toBeGreaterThan(0)
})
test('a deleted drink blocks checkout until it is removed', async () => {
  fill({ 'loud-lemon': 1, 'deep-blue': 1 })
  await createLocalStore(localStorage).deleteProduct('deep-blue')
  renderApp('/')
  const cart = await openCart(), checkout = () => within(cart).getByRole('button', { name: 'Checkout' }) as HTMLButtonElement
  expect(within(cart).getByText('No longer available')).toBeTruthy()
  expect(checkout().disabled).toBe(true)
  await userEvent.click(within(cart).getByRole('button', { name: 'Remove this drink' }))
  expect(checkout().disabled).toBe(false)
})
test('a drink that ran low can be fixed with one press', async () => {
  fill({ 'loud-lemon': 5 })
  await setStock('loud-lemon', 2)
  renderApp('/')
  const cart = await openCart()
  expect(within(cart).getByText('Only 2 left')).toBeTruthy()
  await userEvent.click(within(cart).getByRole('button', { name: 'Change to 2' }))
  expect(within(cart).queryByText('Only 2 left')).toBeNull()
})
test('packs and single cans that need too many are caught together', async () => {
  fill({ 'mixed-four': 1, 'super-lime': 3 })
  renderApp('/')
  const cart = await openCart()
  await userEvent.click(within(cart).getByRole('button', { name: 'Change to 2' }))
  expect((within(cart).getByRole('button', { name: 'Checkout' }) as HTMLButtonElement).disabled).toBe(false)
})
test('checkout with nothing in the cart points back to the shop', async () => {
  renderApp('/checkout')
  expect(await screen.findByText('Your cart is empty.')).toBeTruthy()
})
test('empty steps show messages and focus the first field', async () => {
  fill({ 'loud-lemon': 1 })
  const { store } = renderApp('/checkout')
  await click('Continue to delivery')
  expect(screen.getByText('Enter a name of 1 to 100 characters.')).toBeTruthy()
  expect(screen.getByText('Enter an email of 1 to 200 characters.')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Name'))
  expect(await store.listOrders()).toEqual([])
})
test('someone can type their own card, and none of it is kept', async () => {
  fill({ 'loud-lemon': 2 })
  const { store } = renderApp('/checkout')
  await type('Name', 'Sam Reed')
  await type('Email', 'sam@example.com')
  await click('Continue to delivery')
  await click('Continue to payment')
  for (const text of ['Enter a street address of 1 to 200 characters.', 'Choose a state or territory.', 'Enter a 4-digit postcode.']) expect(screen.getByText(text)).toBeTruthy()
  await type('Street address', '1 High Street')
  await type('Suburb', 'Carlton')
  await userEvent.selectOptions(screen.getByLabelText('State'), 'VIC')
  await type('Postcode', '3053')
  await click('Continue to payment')
  expect(screen.getByText('Sam Reed, sam@example.com')).toBeTruthy()
  await type('Card number', '5555555555554444')
  expect((screen.getByLabelText('Card number') as HTMLInputElement).value).toBe('5555 5555 5555 4444')
  expect(screen.getByText('Mastercard')).toBeTruthy()
  await type('Expiry', '1239')
  await type('Security code', '987')
  for (const label of ['Card number', 'Expiry', 'Security code']) expect(screen.getByLabelText(label).getAttribute('autocomplete')).toBe('off')
  await click(/^Place order/)
  expect(await screen.findByText('Order received. We\'re not taking payments yet, so you weren\'t charged and nothing will be sent out.')).toBeTruthy()
  const [order] = await store.listOrders()
  expect(order).toMatchObject({ totalCents: 500, customer: { name: 'Sam Reed', address: '1 High Street, Carlton VIC 3053' }, payment: null })
  expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeTruthy()
  const saved = JSON.stringify(Object.values({ ...localStorage })) + document.body.innerHTML
  expect(saved).not.toMatch(/5555|4444|12\/39/)
})
test('the store gets only the card brand and last four digits', async () => {
  fill({ 'loud-lemon': 1 })
  const store = createLocalStore(localStorage), place = store.placeOrder
  let sent: OrderRequest | null = null
  store.placeOrder = (request) => {
    sent = request
    return place(request)
  }
  renderApp('/checkout', store)
  await fillDetails()
  await click(/^Place order/)
  await screen.findByText('Order received. We\'re not taking payments yet, so you weren\'t charged and nothing will be sent out.')
  expect(sent!.payment).toEqual({ brand: 'Visa', last4: '4242' })
  expect(JSON.stringify(sent)).not.toMatch(/42424242|4242 4242/)
})
test('a bad card is refused with messages', async () => {
  fill({ 'loud-lemon': 1 })
  const { store } = renderApp('/checkout')
  await fillDetails()
  await type('Card number', '378282246310005')
  await type('Expiry', '0120')
  await type('Security code', '1')
  await click(/^Place order/)
  for (const text of ['Use a Visa or Mastercard number.', 'This card has expired.', 'Enter the 3 digits on the back of the card.']) expect(screen.getByText(text)).toBeTruthy()
  expect(await store.listOrders()).toEqual([])
  await click('Use a test Mastercard')
  expect((screen.getByLabelText('Card number') as HTMLInputElement).value).toBe('5555 5555 5555 4444')
})
test('double-clicking places one order', async () => {
  fill({ 'loud-lemon': 1 })
  const store = createLocalStore(localStorage), place = store.placeOrder
  let calls = 0
  store.placeOrder = async (request) => {
    calls++
    await new Promise((done) => setTimeout(done, 40))
    return place(request)
  }
  renderApp('/checkout', store)
  await fillDetails()
  await userEvent.dblClick(screen.getByRole('button', { name: /^Place order/ }))
  await screen.findByText('Order received. We\'re not taking payments yet, so you weren\'t charged and nothing will be sent out.')
  expect(calls).toBe(1)
})
test('when stock runs out at the last moment, nothing typed is lost', async () => {
  fill({ 'loud-lemon': 3 })
  const store = createLocalStore(localStorage)
  renderApp('/checkout', store)
  await fillDetails()
  await setStock('loud-lemon', 1)
  await click(/^Place order/)
  expect((await screen.findByRole('alert')).textContent).toContain('Only 1 of Loud Lemon left.')
  expect((screen.getByLabelText('Card number') as HTMLInputElement).value).toBe('4242 4242 4242 4242')
  await click('Change to 1')
  await click(/^Place order/)
  await screen.findByText('Order received. We\'re not taking payments yet, so you weren\'t charged and nothing will be sent out.')
})
test('a server that stops keeps the cart and the form', async () => {
  fill({ 'loud-lemon': 1 })
  const store = createLocalStore(localStorage)
  store.placeOrder = async () => { throw new ShopError('unreachable', 'The shop can\'t reach its server.') }
  renderApp('/checkout', store)
  await fillDetails()
  await click(/^Place order/)
  expect((await screen.findByRole('alert')).textContent).toContain('The shop can\'t reach its server.')
  expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toHaveLength(1)
})
test('orders shows only this browser\'s orders', async () => {
  const store = createLocalStore(localStorage)
  await store.placeOrder({ customer: { name: 'A', email: 'a@b.co', address: 'x' }, payment: { brand: 'Visa', last4: '4242' }, lines: [{ productId: 'loud-lemon', quantity: 1 }] })
  renderApp('/orders', store)
  await waitFor(() => expect(screen.getByText('You haven\'t placed any orders yet.')).toBeTruthy())
})

const placeTwo = async (store: ReturnType<typeof createLocalStore>) => {
  const ids: string[] = []
  for (const productId of ['loud-lemon', 'deep-blue']) {
    const { id } = await store.placeOrder({ customer: { name: 'A', email: 'a@b.co', address: 'x' }, payment: { brand: 'Visa', last4: '4242' }, lines: [{ productId, quantity: 1 }] })
    rememberOrder(id)
    ids.push(id)
  }
  return ids
}
const answer = async (question: RegExp, button: string) => userEvent.click(within(screen.getByRole('dialog', { name: question })).getByRole('button', { name: button }))

test('one order can be deleted from the history, after a question', async () => {
  const store = createLocalStore(localStorage), [first, second] = await placeTwo(store)
  renderApp('/orders', store)
  const name = `Delete order ${first.slice(0, 8)}`
  await click(name)
  await answer(/^Delete order/, 'Cancel')
  expect(await store.listOrders()).toHaveLength(2)
  await click(name)
  await answer(/^Delete order/, 'Delete')
  await waitFor(() => expect(screen.queryByRole('button', { name })).toBeNull())
  expect((await store.listOrders()).map((o) => o.id)).toEqual([second])
  expect(myOrderIds()).not.toContain(first)
  expect(screen.getByRole('button', { name: `Delete order ${second.slice(0, 8)}` })).toBeTruthy()
})
test('the whole history can be deleted, and stock stays as it was', async () => {
  const store = createLocalStore(localStorage)
  await placeTwo(store)
  renderApp('/orders', store)
  await click('Delete all history')
  await answer(/^Delete your whole order history/, 'Delete all')
  expect(await screen.findByText('You haven\'t placed any orders yet.')).toBeTruthy()
  expect(await store.listOrders()).toEqual([])
  expect(screen.queryByRole('button', { name: 'Delete all history' })).toBeNull()
  expect((await store.listProducts())[0].stock).toBe(47)
})
test('with a server, the question says the shop keeps its copy', async () => {
  const store = createLocalStore(localStorage)
  await placeTwo(store)
  window.SHOP_MODE = 'server'
  renderApp('/orders', store)
  await click('Delete all history')
  expect(screen.getByRole('dialog', { name: /The shop keeps its own record/ })).toBeTruthy()
  delete window.SHOP_MODE
})
test('when deleting fails, the order stays in the history', async () => {
  const store = createLocalStore(localStorage), [first] = await placeTwo(store)
  store.forgetOrders = async () => { throw new ShopError('storage_unavailable', 'This browser can\'t save changes.') }
  renderApp('/orders', store)
  await click(`Delete order ${first.slice(0, 8)}`)
  await answer(/^Delete order/, 'Delete')
  expect((await screen.findByRole('alert')).textContent).toContain('This browser can\'t save changes.')
  expect(screen.getByRole('button', { name: `Delete order ${first.slice(0, 8)}` })).toBeTruthy()
  expect(myOrderIds()).toContain(first)
})
test('every checkout step says that payments are not open and what happens to the card', async () => {
  fill({ 'loud-lemon': 1 })
  renderApp('/checkout')
  const notice = /We're not taking payments yet\. You won't be charged, nothing will be sent out, and your card is not saved\./
  expect(await screen.findByText(notice)).toBeTruthy()
  await fillDetails()
  expect(screen.getByText(notice)).toBeTruthy()
})
test.each(['/', '/about', '/product/loud-lemon', '/checkout', '/orders', '/admin', '/nowhere'])('%s reads like a real shop', async (path) => {
  fill({ 'loud-lemon': 1 })
  renderApp(path)
  await screen.findByRole('heading', { level: 1 })
  expect(document.body.textContent).not.toMatch(/demo|sample|example|mockup/i)
})
