// @vitest-environment happy-dom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ShopError } from '../shared/types'
import { DATA_KEY, createLocalStore } from '../src/store/local'
import { createServerStore } from '../src/store/server'
import { browserStorage, createStore } from '../src/store'
import { renderApp } from './render-app'

test('the header has the shop name, links and the cart', async () => {
  renderApp('/orders')
  expect(await within(screen.getByRole('banner')).findByRole('link', { name: 'Corner Soda' })).toBeTruthy()
  expect(screen.getAllByRole('link', { name: 'Orders' }).length).toBeGreaterThan(0)
  expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeTruthy()
})
test('a lost server can be tried again', async () => {
  const store = createLocalStore(localStorage), list = store.listProducts
  store.listProducts = async () => { throw new ShopError('unreachable', 'The shop can\'t reach its server.') }
  renderApp('/', store)
  expect(await screen.findByText('The shop can\'t reach its server.')).toBeTruthy()
  store.listProducts = list
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.queryByText('The shop can\'t reach its server.')).toBeNull())
})
test('damaged data can be reset', async () => {
  localStorage.setItem(DATA_KEY, '{oops')
  renderApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Reset the shop' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Reset the shop' })).toBeNull())
})
test('an unknown address says so', async () => {
  renderApp('/nowhere')
  expect(await screen.findByRole('heading', { name: /^Page not found/ })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Back to the shop' })).toBeTruthy()
})
test('only "server" picks the server store', () => {
  expect(String(createStore('server').listProducts)).toBe(String(createServerStore('').listProducts))
  expect(String(createStore('local').listProducts)).toBe(String(createLocalStore(null).listProducts))
  expect(String(createStore(undefined).listProducts)).toBe(String(createLocalStore(null).listProducts))
})
test('blocked local storage is reported as null', () => {
  const real = Object.getOwnPropertyDescriptor(window, 'localStorage')
  Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError') } })
  expect(browserStorage()).toBeNull()
  if (real) Object.defineProperty(window, 'localStorage', real)
  else delete (window as { localStorage?: Storage }).localStorage
})
