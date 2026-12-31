// @vitest-environment happy-dom
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { CART_KEY, CartProvider, useCart } from '../src/cart-context'
import { ShopProvider, useShop } from '../src/shop-context'
import { createLocalStore } from '../src/store/local'

async function cart() {
  const store = createLocalStore(localStorage)
  const wrapper = ({ children }: { children: ReactNode }) => <ShopProvider store={store}><CartProvider>{children}</CartProvider></ShopProvider>
  const view = renderHook(() => ({ ...useCart(), state: useShop().state }), { wrapper })
  await waitFor(() => expect(view.result.current.state).toBe('ready'))
  return view
}
function add(result: { current: { add(id: string): boolean } }, id: string) {
  let added = false
  act(() => { added = result.current.add(id) })
  return added
}

test('adding the same drink twice gives one line', async () => {
  const { result } = await cart()
  add(result, 'loud-lemon')
  add(result, 'loud-lemon')
  expect(result.current.lines).toEqual([{ productId: 'loud-lemon', quantity: 2 }])
  expect(result.current.count).toBe(2)
})
test('two quick adds in one go both count', async () => {
  const { result } = await cart()
  act(() => {
    result.current.add('loud-lemon')
    result.current.add('loud-lemon')
  })
  expect(result.current.count).toBe(2)
})
test('the cart never holds more than the stock, including cans inside packs', async () => {
  const { result } = await cart()
  expect([1, 2, 3, 4].map(() => add(result, 'mixed-four'))).toEqual([true, true, true, false])
  expect(add(result, 'super-lime')).toBe(false)
  expect(add(result, 'loud-lemon')).toBe(true)
})
test('the cart is still there later', async () => {
  const first = await cart()
  add(first.result, 'deep-blue')
  first.unmount()
  expect((await cart()).result.current.count).toBe(1)
})
test.each(['{oops', '{}', '[{"productId":1}]', '[{"productId":"loud-lemon","quantity":-2}]'])('a damaged cart %s becomes empty', async (text) => {
  localStorage.setItem(CART_KEY, text)
  expect((await cart()).result.current.lines).toEqual([])
})
test('another tab changes this cart', async () => {
  const { result } = await cart()
  localStorage.setItem(CART_KEY, '[{"productId":"loud-lemon","quantity":4}]')
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: CART_KEY })) })
  expect(result.current.count).toBe(4)
})
