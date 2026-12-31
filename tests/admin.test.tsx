// @vitest-environment happy-dom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { ShopError } from '../shared/types'
import { createLocalStore } from '../src/store/local'
import { renderApp } from './render-app'
import { anOrderRequest } from './store-contract'

afterEach(() => { delete window.SHOP_MODE })
const click = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const type = async (label: string, text: string) => {
  const field = screen.getByLabelText(label)
  await userEvent.clear(field)
  if (text) await userEvent.type(field, text)
}
async function fillNew(price: string) {
  await click('Add a drink')
  for (const [label, text] of [['Name', 'Lemon Two'], ['Price', price], ['Stock', '7'], ['Real juice (%)', '5'], ['First taste', 'Bright'], ['Second taste', 'Light'], ['Third taste', 'Cold'],
    ['Ingredients', 'Water, lemon'], ['Calories', '40'], ['Sugar (g)', '9']]) await type(label, text)
  await click('Save drink')
}

test('a new drink is saved and appears in the shop', async () => {
  const { store, unmount } = renderApp('/admin')
  await fillNew('19.99')
  await waitFor(async () => expect((await store.listProducts()).at(-1)).toMatchObject({ name: 'Lemon Two', priceCents: 1999, stock: 7, notes: ['Bright', 'Light', 'Cold'], calories: 40, sugar: 9 }))
  unmount()
  renderApp('/')
  expect(await screen.findByRole('link', { name: 'Lemon Two' })).toBeTruthy()
})
test.each(['12,50', '-1', '1.999', ''])('the price "%s" is refused', async (price) => {
  const { store } = renderApp('/admin')
  await fillNew(price)
  expect(screen.getByText('Enter a price like 12.50.')).toBeTruthy()
  expect(await store.listProducts()).toHaveLength(4)
})
test('missing details are pointed out beside their fields', async () => {
  renderApp('/admin')
  await click('Add a drink')
  await click('Save drink')
  for (const text of ['Enter a name of 1 to 80 characters.', 'Enter ingredients of 1 to 300 characters.', 'Enter the calories as a whole number from 0 to 999.']) expect(screen.getByText(text)).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Name'))
})
test('editing starts with the current values', async () => {
  const { store } = renderApp('/admin')
  await click('Edit Loud Lemon')
  expect((screen.getByLabelText('Price') as HTMLInputElement).value).toBe('2.50')
  expect((screen.getByLabelText('Ingredients') as HTMLTextAreaElement).value).toContain('lemon juice (12%)')
  await type('Name', 'Quiet Lemon')
  await click('Save drink')
  await waitFor(async () => expect((await store.listProducts())[0]).toMatchObject({ id: 'loud-lemon', name: 'Quiet Lemon', priceCents: 250 }))
})
test('deleting asks first', async () => {
  const { store } = renderApp('/admin')
  await click('Delete Loud Lemon')
  const ask = () => screen.getByRole('dialog', { name: 'Delete Loud Lemon? This can\'t be undone.' })
  await userEvent.click(within(ask()).getByRole('button', { name: 'Cancel' }))
  expect(await store.listProducts()).toHaveLength(4)
  await click('Delete Loud Lemon')
  await userEvent.click(within(ask()).getByRole('button', { name: 'Delete' }))
  await waitFor(async () => expect(await store.listProducts()).toHaveLength(3))
})
test('orders can be sent, then cancelled, which returns the stock', async () => {
  const store = createLocalStore(localStorage)
  const { id } = await store.placeOrder(anOrderRequest)
  renderApp('/admin', store)
  const status = await screen.findByLabelText(`Status of order ${id.slice(0, 8)}`)
  await userEvent.selectOptions(status, 'sent')
  await waitFor(async () => expect((await store.listOrders())[0].status).toBe('sent'))
  await userEvent.selectOptions(screen.getByLabelText(`Status of order ${id.slice(0, 8)}`), 'cancelled')
  await waitFor(() => expect(screen.queryByLabelText(`Status of order ${id.slice(0, 8)}`)).toBeNull())
  expect((await store.listProducts())[0].stock).toBe(48)
})
test('reset asks first, then brings everything back', async () => {
  const store = createLocalStore(localStorage)
  await store.placeOrder(anOrderRequest)
  await store.deleteProduct('deep-blue')
  renderApp('/admin', store)
  await click('Reset the shop')
  await userEvent.click(within(screen.getByRole('dialog', { name: /^Reset the shop\?/ })).getByRole('button', { name: 'Reset' }))
  await waitFor(async () => expect(await store.listProducts()).toHaveLength(4))
  expect(await store.listOrders()).toEqual([])
})
test('when saving fails, the typed values stay', async () => {
  const store = createLocalStore(localStorage)
  store.saveProduct = async () => { throw new ShopError('unreachable', 'The shop can\'t reach its server.') }
  renderApp('/admin', store)
  await fillNew('3')
  expect((await screen.findByRole('alert')).textContent).toBe('The shop can\'t reach its server.')
  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Lemon Two')
})
test('the page says who changes affect', async () => {
  const { unmount } = renderApp('/admin')
  expect(await screen.findByText('Changes here only affect this browser.')).toBeTruthy()
  unmount()
  window.SHOP_MODE = 'server'
  renderApp('/admin')
  expect(await screen.findByText('Changes here affect everyone using this server.')).toBeTruthy()
})
