// @vitest-environment happy-dom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import type { NewProduct } from '../shared/types'
import { createLocalStore } from '../src/store/local'
import { renderApp } from './render-app'

const { id: _, ...lemon } = SAMPLE_PRODUCTS[0]
const store = () => createLocalStore(localStorage)
const setStock = (id: string, stock: number) => {
  const { id: _, ...rest } = SAMPLE_PRODUCTS.find((p) => p.id === id)!
  return store().saveProduct({ ...rest, stock } as NewProduct, id)
}
const headline = (text: string) => screen.findByRole('heading', { level: 1, name: text })
const shelf = () => screen.getByRole('region', { name: 'Our drinks' })
const hero = () => screen.getByRole('region', { name: 'Pick your fizz' })

test('the shop opens on Loud Lemon with all four drinks below', async () => {
  renderApp('/')
  expect(await headline('Squeeze the day.')).toBeTruthy()
  expect(within(hero()).getByText('Loud Lemon')).toBeTruthy()
  expect(within(hero()).getByText('$2.50')).toBeTruthy()
  for (const { name } of SAMPLE_PRODUCTS) expect(within(shelf()).getByRole('link', { name })).toBeTruthy()
})
test('choosing a flavour changes the page at once', async () => {
  renderApp('/')
  await userEvent.click(await screen.findByRole('radio', { name: 'Blueberry' }))
  expect(await headline('Out of the blue.')).toBeTruthy()
  expect(within(hero()).getByText('Deep Blue')).toBeTruthy()
  expect(within(hero()).getByText('$3.00')).toBeTruthy()
  expect(screen.getByText('Medium')).toBeTruthy()
  expect(screen.getByText('18%')).toBeTruthy()
  expect(document.documentElement.style.getPropertyValue('--c')).toBe('#2A3FD6')
  expect(within(shelf()).getAllByRole('article')).toHaveLength(5)
})
test('the flavour can come from the address', async () => {
  renderApp('/?flavour=Lime')
  expect(await headline('Stay sharp.')).toBeTruthy()
  expect((screen.getByRole('radio', { name: 'Lime' }) as HTMLInputElement).checked).toBe(true)
  expect(within(hero()).getByText('Only 3 left')).toBeTruthy()
})
test('a sold out drink gives way to another of the same flavour', async () => {
  await setStock('loud-lemon', 0)
  await store().saveProduct({ ...lemon, name: 'Lemon Two' })
  renderApp('/')
  await waitFor(() => expect(within(hero()).getByText('Lemon Two')).toBeTruthy())
})
test('when a whole flavour is sold out, it says so', async () => {
  await setStock('loud-lemon', 0)
  renderApp('/')
  await headline('Squeeze the day.')
  expect(within(hero()).getByText('Loud Lemon')).toBeTruthy()
  expect((within(hero()).getByRole('button', { name: 'Sold out' }) as HTMLButtonElement).disabled).toBe(true)
  expect(within(shelf()).getAllByText('Sold out').length).toBeGreaterThan(1)
})
test('adding a drink counts it and says so', async () => {
  renderApp('/')
  await userEvent.click(within(await screen.findByRole('region', { name: 'Pick your fizz' })).getByRole('button', { name: 'Add to cart' }))
  expect(await screen.findByRole('button', { name: 'Cart, 1 item' })).toBeTruthy()
  expect(screen.getByText('Loud Lemon added to cart')).toBeTruthy()
})
test('a fourth Super Lime is refused', async () => {
  renderApp('/')
  const add = await screen.findByRole('button', { name: 'Add Super Lime to cart' })
  for (let i = 0; i < 4; i++) await userEvent.click(add)
  expect(screen.getByText('You already have all 3 in your cart.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeTruthy()
})
test('the mixed pack shows its saving, and sells out with its flavours', async () => {
  const view = renderApp('/')
  const pack = () => screen.getByRole('article', { name: 'The Mixed Four' })
  await headline('Squeeze the day.')
  expect(within(pack()).getByText('$9.50')).toBeTruthy()
  expect(within(pack()).getByText('Save $1.25')).toBeTruthy()
  await userEvent.click(within(pack()).getByRole('button', { name: 'Add to cart' }))
  expect(screen.getByText('The Mixed Four added to cart')).toBeTruthy()
  view.unmount()
  await setStock('super-lime', 0)
  renderApp('/')
  await headline('Squeeze the day.')
  expect(within(pack()).getByRole('button', { name: 'Sold out' })).toBeTruthy()
})
test('the ingredients panel opens for the right drink and closes', async () => {
  renderApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Ingredients in Very Cherry' }))
  const panel = screen.getByRole('dialog', { name: 'Very Cherry' })
  expect(within(panel).getByText(/cherry juice \(15%\)/)).toBeTruthy()
  expect(within(panel).getByText('418 kJ (100 Cal)')).toBeTruthy()
  expect(within(panel).getByText('24 g')).toBeTruthy()
  await userEvent.click(within(panel).getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Very Cherry' })).toBeNull())
})
test('the buy bar is out of reach while the first button is on screen', async () => {
  renderApp('/')
  await headline('Squeeze the day.')
  expect(document.querySelector('.dock')?.hasAttribute('inert')).toBe(true)
})
test('typed names are shown as text, never run', async () => {
  const name = '<img src=x onerror=alert(1)>'
  await store().saveProduct({ ...lemon, name })
  renderApp('/')
  expect(await screen.findByRole('link', { name })).toBeTruthy()
  expect(document.querySelector('img[src="x"]')).toBeNull()
})
test('a drink page shows everything about it', async () => {
  renderApp('/product/loud-lemon')
  expect(await screen.findByRole('heading', { level: 1, name: /Loud Lemon/ })).toBeTruthy()
  for (const text of ['Cloudy, sharp and properly sour.', 'Big', '12%', 'Zesty, cloudy and sour', '$2.50', '48 in stock']) expect(screen.getByText(text)).toBeTruthy()
  expect(screen.getByText(/lemon juice \(12%\)/)).toBeTruthy()
})
test('a missing drink says so', async () => {
  renderApp('/product/missing')
  expect(await screen.findByRole('heading', { name: /^Drink not found/ })).toBeTruthy()
})
test('an empty shop points to admin', async () => {
  for (const { id } of SAMPLE_PRODUCTS) await store().deleteProduct(id)
  renderApp('/')
  expect(await screen.findByText('No drinks yet.')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Add one in admin' })).toBeTruthy()
})
test('with less motion, nothing is animated', async () => {
  const animate = vi.fn()
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const before = Element.prototype.animate
  Element.prototype.animate = animate as never
  renderApp('/')
  await userEvent.click(await screen.findByRole('radio', { name: 'Cherry' }))
  await userEvent.click(within(hero()).getByRole('button', { name: 'Add to cart' }))
  expect(animate).not.toHaveBeenCalled()
  Element.prototype.animate = before
  vi.unstubAllGlobals()
})
test('the header is solid when the page opens scrolled down', async () => {
  vi.stubGlobal('scrollY', 400)
  renderApp('/')
  await headline('Squeeze the day.')
  expect(document.querySelector('.bar')?.classList.contains('solid')).toBe(true)
  vi.unstubAllGlobals()
})
